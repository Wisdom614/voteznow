import { FieldValue } from 'firebase-admin/firestore';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { z } from 'zod';
import type {
  ActiveCompetitionPointer,
  OrganizerCommercialModel,
} from '@/types/domain';
import { resolvePublicAppOrigin } from '@/lib/app-origin';
import {
  detectCameroonCarrier,
} from '@/lib/constants/cameroon-carriers';
import {
  DEFAULT_PRICE_PER_VOTE_FCFA,
  PLATFORM_COMMISSION_RATE,
} from '@/lib/constants/voting-packages';
import {
  FAPSHI_MIN_AMOUNT_FCFA,
  getFapshiPaymentStatus,
  initiateFapshiDirectPay,
  initiateFapshiHostedCheckout,
  isFapshiConfigured,
  isSandboxVotingAllowed,
} from '@/lib/fapshi/client';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { APP_TIMEZONE } from '@/lib/i18n/locale';
import { getPlatformSettings } from '@/lib/services/platform-settings';
import { getPublicActiveData } from '@/lib/services/public-data';
import {
  ADMIN_FINANCE_TAG,
  ADMIN_OVERVIEW_TAG,
  revalidateAdminFinanceCache,
  revalidatePublicCompetitionCache,
} from '@/lib/services/public-cache';
import { getEventVotingPhase } from '@/lib/utils/event-lifecycle';
import type { initializeVoteSchema } from '@/validations/schemas';

export type PaymentMethod = 'mtn' | 'orange';
export type TransactionStatus = 'pending' | 'fulfilled' | 'failed';
export type PaymentMode = 'fapshi' | 'sandbox';
export type PaymentFlow = 'direct_pay' | 'hosted_checkout' | 'sandbox';

export interface PaymentTransactionDoc {
  id: string;
  eventId: string;
  eventTitle: string;
  organizerId: string;
  commercialModel: OrganizerCommercialModel;
  contestantId: string;
  contestantName: string;
  packageId: string;
  packageName: string;
  votes: number;
  unitPriceFcfa?: number;
  amountFcfa: number;
  paymentMethod: PaymentMethod;
  phoneLast4: string;
  voterName: string | null;
  voterUid: string | null;
  mode: PaymentMode;
  paymentFlow?: PaymentFlow;
  checkoutUrl?: string | null;
  failureReason?: string | null;
  lastCheckedAt?: string | null;
  status: TransactionStatus;
  providerRef?: string | null;
  externalRef?: string | null;
  createdAt?: string | null;
  fulfilledAt?: string | null;
}

export interface VoteTransactionStatusView {
  transactionId: string;
  status: TransactionStatus;
  mode: PaymentMode;
  paymentFlow: PaymentFlow;
  checkoutUrl: string | null;
  votes: number;
  amountFcfa: number;
  paymentMethod: PaymentMethod;
  contestantName: string;
  voterName: string | null;
  failureReason: string | null;
}

export interface VoteRecordDoc {
  id: string;
  transactionId: string;
  eventId: string;
  contestantId: string;
  contestantName: string;
  packageId: string;
  packageName: string;
  votes: number;
  unitPriceFcfa?: number;
  amountFcfa: number;
  paymentMethod: PaymentMethod;
  voterName: string | null;
  voterUid: string | null;
  mode: PaymentMode;
  createdAt: string | null;
}

export interface CommissionLedgerDoc {
  id: string;
  eventId: string;
  organizerId: string;
  grossAmountFcfa: number;
  commissionRate: number;
  platformFeeFcfa: number;
  organizerNetFcfa: number;
  paymentMethod: PaymentMethod;
  createdAt: string | null;
}

export interface EventFinanceSummary {
  grossRevenueFcfa: number;
  platformFeesFcfa: number;
  organizerNetFcfa: number;
  transactionCount: number;
  totalVotes: number;
  mtnVotes: number;
  orangeVotes: number;
}

export interface AuditLogView {
  id: string;
  action: string;
  actorUid: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown>;
  createdAt: string | null;
}

const ACTIVE_DOC_PATH = 'platform/activeCompetition';
const MISSING_TX_CACHE_MAX = 1000;
const MISSING_TX_TTL_MS = 30_000;
const missingTxCache = new Map<string, number>();

function isKnownMissingTransaction(transactionId: string, now = Date.now()): boolean {
  const expiresAt = missingTxCache.get(transactionId);
  if (expiresAt === undefined) return false;
  if (expiresAt <= now) {
    missingTxCache.delete(transactionId);
    return false;
  }
  return true;
}

function markTransactionMissing(transactionId: string, now = Date.now()): void {
  if (missingTxCache.size >= MISSING_TX_CACHE_MAX) {
    for (const [key, exp] of missingTxCache) {
      if (exp <= now) missingTxCache.delete(key);
    }
    while (missingTxCache.size >= MISSING_TX_CACHE_MAX) {
      const oldest = missingTxCache.keys().next().value;
      if (oldest === undefined) break;
      missingTxCache.delete(oldest);
    }
  }
  missingTxCache.set(transactionId, now + MISSING_TX_TTL_MS);
}

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return (value.toDate() as Date).toISOString();
  }
  return null;
}

function toMs(iso: string | null): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export async function initializeVoteTransaction(
  input: z.infer<typeof initializeVoteSchema>,
  voterUid: string | null = null,
  options?: { voterEmail?: string | null; origin?: string | null },
): Promise<{
  transaction: PaymentTransactionDoc;
  providerMessage: string | null;
}> {
  const detectedCarrier = detectCameroonCarrier(input.phoneNumber);
  if (!detectedCarrier) throw new Error('UNSUPPORTED_CARRIER');

  const fapshiReady = isFapshiConfigured();
  if (!fapshiReady && !isSandboxVotingAllowed()) {
    throw new Error('PAYMENTS_NOT_CONFIGURED');
  }

  // Fast cache-backed pre-flight gate before entering a Firestore transaction
  // so invalid or flooded requests cannot burn transactional Firestore reads/writes.
  const [cachedSettings, cachedActive] = await Promise.all([
    getPlatformSettings().catch(() => null),
    getPublicActiveData().catch(() => null),
  ]);
  if (cachedSettings?.votingPaused) {
    throw new Error('VOTING_PAUSED');
  }
  if (cachedActive) {
    if (!cachedActive.event || cachedActive.event.id !== input.eventId) {
      throw new Error('EVENT_NOT_ACTIVE');
    }
    const preflightPhase = getEventVotingPhase(cachedActive.event);
    if (preflightPhase === 'paused') {
      throw new Error('VOTING_PAUSED');
    }
    if (preflightPhase === 'upcoming') {
      throw new Error('VOTING_NOT_STARTED');
    }
    if (preflightPhase !== 'open') {
      throw new Error('VOTING_CLOSED');
    }
    if (!cachedActive.contestants.some((c) => c.id === input.contestantId)) {
      throw new Error('CONTESTANT_NOT_FOUND');
    }
  }

  const mode: PaymentMode = fapshiReady ? 'fapshi' : 'sandbox';
  const db = getFirebaseAdminFirestore();
  const txRef = db.collection('paymentTransactions').doc(input.idempotencyKey);
  const pointerRef = db.doc(ACTIVE_DOC_PATH);
  const settingsRef = db.doc('platform/settings');
  const eventRef = db.collection('events').doc(input.eventId);
  const contestantRef = eventRef.collection('contestants').doc(input.contestantId);

  const { transaction, createdInThisCall } = await db.runTransaction(async (trx) => {
    const [existingTxSnap, pointerSnap, settingsSnap, eventSnap, contestantSnap] =
      await Promise.all([
        trx.get(txRef),
        trx.get(pointerRef),
        trx.get(settingsRef),
        trx.get(eventRef),
        trx.get(contestantRef),
      ]);

    if (settingsSnap.exists && Boolean(settingsSnap.data()?.votingPaused)) {
      throw new Error('VOTING_PAUSED');
    }

    if (existingTxSnap.exists) {
      const existing = existingTxSnap.data() ?? {};
      const sameOrder =
        String(existing.eventId ?? '') === input.eventId &&
        String(existing.contestantId ?? '') === input.contestantId &&
        Number(existing.votes ?? 0) === input.voteCount &&
        String(existing.phoneLast4 ?? '') === input.phoneNumber.slice(-4);
      if (!sameOrder) {
        throw new Error('IDEMPOTENCY_KEY_CONFLICT');
      }
      return {
        createdInThisCall: false,
        transaction: {
          ...(existing as Omit<PaymentTransactionDoc, 'id'>),
          id: existingTxSnap.id,
          createdAt: toIso(existing.createdAt),
          fulfilledAt: toIso(existing.fulfilledAt),
        } satisfies PaymentTransactionDoc,
      };
    }

    const pointer = pointerSnap.exists
      ? (pointerSnap.data() as ActiveCompetitionPointer)
      : null;

    if (!eventSnap.exists) throw new Error('EVENT_NOT_FOUND');
    const eventData = eventSnap.data() as Record<string, unknown>;

    if (pointer?.eventId !== input.eventId || eventData.status !== 'active') {
      throw new Error('EVENT_NOT_ACTIVE');
    }

    const txPhase = getEventVotingPhase({
      status: String(eventData.status ?? ''),
      votingStartsAt: toIso(eventData.votingStartsAt),
      votingPaused: Boolean(eventData.votingPaused),
      closesAt: toIso(eventData.closesAt),
      votingClosedAt: toIso(eventData.votingClosedAt),
      winnersAnnouncedAt: toIso(eventData.winnersAnnouncedAt),
    });
    if (txPhase === 'paused') {
      throw new Error('VOTING_PAUSED');
    }
    if (txPhase === 'upcoming') {
      throw new Error('VOTING_NOT_STARTED');
    }
    if (txPhase !== 'open') {
      throw new Error('VOTING_CLOSED');
    }

    if (!contestantSnap.exists) throw new Error('CONTESTANT_NOT_FOUND');
    const contestantData = contestantSnap.data() as Record<string, unknown>;

    const rawPrice = Number(eventData.pricePerVoteFcfa);
    const unitPriceFcfa =
      Number.isFinite(rawPrice) && rawPrice >= 10 ? Math.round(rawPrice) : DEFAULT_PRICE_PER_VOTE_FCFA;
    const voteCount = input.voteCount;
    const amountFcfa = voteCount * unitPriceFcfa;

    if (fapshiReady && amountFcfa < FAPSHI_MIN_AMOUNT_FCFA) {
      throw new Error('AMOUNT_BELOW_MINIMUM');
    }

    const doc: Omit<PaymentTransactionDoc, 'id' | 'createdAt' | 'fulfilledAt'> = {
      eventId: input.eventId,
      eventTitle: String(eventData.title ?? 'Competition'),
      organizerId: String(eventData.organizerId ?? ''),
      commercialModel:
        eventData.commercialModel === 'fixed_subscription'
          ? 'fixed_subscription'
          : 'revenue_share',
      contestantId: input.contestantId,
      contestantName: String(contestantData.name ?? 'Contestant'),
      packageId: 'custom',
      packageName: voteCount === 1 ? '1 vote' : `${voteCount.toLocaleString()} votes`,
      votes: voteCount,
      unitPriceFcfa,
      amountFcfa,
      paymentMethod: detectedCarrier,
      phoneLast4: input.phoneNumber.slice(-4),
      voterName: input.voterName?.trim() || null,
      voterUid,
      mode,
      paymentFlow: mode === 'sandbox' ? 'sandbox' : 'direct_pay',
      checkoutUrl: null,
      failureReason: null,
      status: 'pending',
      providerRef: null,
      externalRef: null,
    };

    trx.set(txRef, {
      ...doc,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return {
      createdInThisCall: true,
      transaction: {
        ...doc,
        id: input.idempotencyKey,
        createdAt: new Date().toISOString(),
        fulfilledAt: null,
      } satisfies PaymentTransactionDoc,
    };
  });

  if (
    createdInThisCall &&
    mode === 'fapshi' &&
    transaction.status === 'pending' &&
    !transaction.providerRef
  ) {
    const paymentMessage = `${transaction.votes} votes for ${transaction.contestantName} (${transaction.eventTitle})`;

    try {
      const fapshiResult = await initiateFapshiDirectPay({
        amountFcfa: transaction.amountFcfa,
        phoneNumber: input.phoneNumber,
        medium: transaction.paymentMethod === 'mtn' ? 'mobile money' : 'orange money',
        externalId: transaction.id,
        userId: voterUid,
        name: transaction.voterName,
        message: paymentMessage,
      });

      await txRef.update({
        providerRef: fapshiResult.transId,
        paymentFlow: 'direct_pay',
        checkoutUrl: null,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return {
        transaction: {
          ...transaction,
          providerRef: fapshiResult.transId,
          paymentFlow: 'direct_pay',
          checkoutUrl: null,
        },
        providerMessage: fapshiResult.message,
      };
    } catch (directErr) {
      console.warn('Fapshi direct pay failed, falling back to hosted checkout:', directErr);

      const baseOrigin = resolvePublicAppOrigin({ requestOrigin: options?.origin });
      const redirectUrl = `${baseOrigin}/vote/${encodeURIComponent(
        transaction.contestantId,
      )}?tx=${encodeURIComponent(transaction.id)}`;
      const fallbackEmail = options?.voterEmail?.trim() || 'voter@voteznow.app';

      try {
        const hosted = await initiateFapshiHostedCheckout({
          amountFcfa: transaction.amountFcfa,
          email: fallbackEmail,
          redirectUrl,
          externalId: transaction.id,
          userId: voterUid,
          message: paymentMessage,
        });

        await txRef.update({
          providerRef: hosted.transId,
          paymentFlow: 'hosted_checkout',
          checkoutUrl: hosted.link,
          updatedAt: FieldValue.serverTimestamp(),
        });

        return {
          transaction: {
            ...transaction,
            providerRef: hosted.transId,
            paymentFlow: 'hosted_checkout',
            checkoutUrl: hosted.link,
          },
          providerMessage: hosted.message,
        };
      } catch (hostedErr) {
        const msg =
          hostedErr instanceof Error
            ? hostedErr.message
            : 'Payment provider could not initialize this transaction.';
        await txRef.update({
          status: 'failed',
          failureReason: msg,
          updatedAt: FieldValue.serverTimestamp(),
        });
        throw new Error(`PAYMENT_PROVIDER_ERROR:${msg}`);
      }
    }
  }

  return { transaction, providerMessage: null };
}

export async function failVoteTransaction(
  transactionId: string,
  reason?: string | null,
): Promise<void> {
  const db = getFirebaseAdminFirestore();
  const txRef = db.collection('paymentTransactions').doc(transactionId);

  await db.runTransaction(async (trx) => {
    const snap = await trx.get(txRef);
    if (!snap.exists) throw new Error('TRANSACTION_NOT_FOUND');

    const data = snap.data() as Record<string, unknown>;
    if (data.status === 'fulfilled') return;

    trx.update(txRef, {
      status: 'failed',
      failureReason: reason?.trim() || 'Payment failed or cancelled.',
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}

export async function findTransactionIdByProviderRef(
  providerRef: string,
): Promise<string | null> {
  const snapshot = await getFirebaseAdminFirestore()
    .collection('paymentTransactions')
    .where('providerRef', '==', providerRef)
    .limit(1)
    .get();
  if (snapshot.empty) return null;
  return snapshot.docs[0].id;
}

export async function findTransactionById(transactionId: string): Promise<{
  id: string;
  providerRef: string | null;
  status: string;
  mode: PaymentMode;
  amountFcfa: number;
} | null> {
  const snap = await getFirebaseAdminFirestore()
    .collection('paymentTransactions')
    .doc(transactionId)
    .get();
  if (!snap.exists) return null;
  const data = snap.data() as Record<string, unknown>;
  return {
    id: snap.id,
    providerRef: typeof data.providerRef === 'string' ? data.providerRef : null,
    status: String(data.status ?? 'pending'),
    mode: data.mode === 'fapshi' ? 'fapshi' : 'sandbox',
    amountFcfa: Number(data.amountFcfa ?? 0),
  };
}

function toStatusView(
  id: string,
  data: Record<string, unknown>,
  overrideStatus?: TransactionStatus,
  overrideReason?: string | null,
): VoteTransactionStatusView {
  const mode: PaymentMode = data.mode === 'fapshi' ? 'fapshi' : 'sandbox';
  const paymentFlow: PaymentFlow =
    data.paymentFlow === 'hosted_checkout'
      ? 'hosted_checkout'
      : data.paymentFlow === 'sandbox' || mode === 'sandbox'
        ? 'sandbox'
        : 'direct_pay';

  const resolvedStatus: TransactionStatus =
    overrideStatus ??
    (data.status === 'fulfilled'
      ? 'fulfilled'
      : data.status === 'failed'
        ? 'failed'
        : 'pending');

  return {
    transactionId: id,
    status: resolvedStatus,
    mode,
    paymentFlow,
    checkoutUrl:
      resolvedStatus === 'pending' ? ((data.checkoutUrl as string | null) ?? null) : null,
    votes: Number(data.votes ?? 0),
    amountFcfa: Number(data.amountFcfa ?? 0),
    paymentMethod: data.paymentMethod === 'orange' ? 'orange' : 'mtn',
    contestantName: String(data.contestantName ?? 'Contestant'),
    voterName:
      typeof data.voterName === 'string' && data.voterName.trim()
        ? data.voterName.trim()
        : null,
    failureReason:
      overrideReason !== undefined
        ? overrideReason
        : ((data.failureReason as string | null) ?? null),
  };
}

export async function syncVoteTransactionStatus(
  transactionId: string,
  forceRemoteCheck = false,
): Promise<VoteTransactionStatusView> {
  if (isKnownMissingTransaction(transactionId)) {
    throw new Error('TRANSACTION_NOT_FOUND');
  }

  const db = getFirebaseAdminFirestore();
  const txRef = db.collection('paymentTransactions').doc(transactionId);
  const snap = await txRef.get();

  if (!snap.exists) {
    markTransactionMissing(transactionId);
    throw new Error('TRANSACTION_NOT_FOUND');
  }

  const data = snap.data() as Record<string, unknown>;
  if (data.status === 'fulfilled' || data.status === 'failed') {
    return toStatusView(snap.id, data);
  }

  const providerRef = typeof data.providerRef === 'string' ? data.providerRef : null;
  if (data.mode === 'fapshi' && providerRef && isFapshiConfigured()) {
    const lastCheckedIso = toIso(data.lastCheckedAt);
    const lastCheckedMs = toMs(lastCheckedIso);
    const minCooldownMs = forceRemoteCheck ? 4_000 : 9_000;
    const shouldPollRemote = Date.now() - lastCheckedMs >= minCooldownMs;

    if (shouldPollRemote) {
      await txRef.update({ lastCheckedAt: FieldValue.serverTimestamp() }).catch(() => {});
      try {
        const remote = await getFapshiPaymentStatus(providerRef);
        const expectedAmount = Number(data.amountFcfa ?? 0);

        if (remote.externalId && remote.externalId !== snap.id) {
          console.warn(
            'SECURITY: Fapshi status externalId mismatch during poll:',
            snap.id,
            remote.externalId,
          );
          return toStatusView(snap.id, data);
        }

        if (
          remote.status === 'SUCCESSFUL' &&
          typeof remote.amount === 'number' &&
          remote.amount >= expectedAmount
        ) {
          await fulfillVoteTransaction(
            snap.id,
            remote.financialTransId ?? remote.transId,
            remote.amount,
          );
          return toStatusView(snap.id, data, 'fulfilled', null);
        }

        if (remote.status === 'FAILED' || remote.status === 'EXPIRED') {
          const reason = remote.reason ?? remote.status;
          await failVoteTransaction(snap.id, reason);
          return toStatusView(snap.id, data, 'failed', reason);
        }
      } catch (err) {
        console.warn('Unable to sync Fapshi transaction status:', err);
      }
    }
  }

  return toStatusView(snap.id, data);
}

/**
 * Atomically fulfills a paid vote transaction, increments contestant and event vote
 * counters, records the immutable vote + commission ledger entry, and writes an audit log.
 * Idempotent: repeating fulfillment on an already-fulfilled transaction is a safe no-op.
 */
export async function fulfillVoteTransaction(
  transactionId: string,
  externalRef?: string | null,
  verifiedPaidAmountFcfa?: number | null,
): Promise<{
  alreadyFulfilled: boolean;
  transaction: PaymentTransactionDoc;
  newContestantVotes: number;
}> {
  const db = getFirebaseAdminFirestore();
  const txRef = db.collection('paymentTransactions').doc(transactionId);

  const result = await db.runTransaction(async (trx) => {
    const txSnap = await trx.get(txRef);
    if (!txSnap.exists) throw new Error('TRANSACTION_NOT_FOUND');

    const txData = txSnap.data() as Record<string, unknown>;
    const eventId = String(txData.eventId);
    const contestantId = String(txData.contestantId);
    const eventRef = db.collection('events').doc(eventId);
    const contestantRef = eventRef.collection('contestants').doc(contestantId);
    const pointerRef = db.doc(ACTIVE_DOC_PATH);
    const settingsRef = db.doc('platform/settings');

    const [eventSnap, contestantSnap, pointerSnap, settingsSnap] = await Promise.all([
      trx.get(eventRef),
      trx.get(contestantRef),
      trx.get(pointerRef),
      trx.get(settingsRef),
    ]);

    const currentContestantVotes = contestantSnap.exists
      ? Number((contestantSnap.data() as Record<string, unknown>).votes ?? 0)
      : 0;

    if (txData.status === 'fulfilled') {
      return {
        alreadyFulfilled: true,
        transaction: {
          ...(txData as Omit<PaymentTransactionDoc, 'id'>),
          id: txSnap.id,
          createdAt: toIso(txData.createdAt),
          fulfilledAt: toIso(txData.fulfilledAt),
        },
        newContestantVotes: currentContestantVotes,
      };
    }

    const pointer = pointerSnap.exists
      ? (pointerSnap.data() as ActiveCompetitionPointer)
      : null;

    if (!eventSnap.exists || pointer?.eventId !== eventId) {
      throw new Error('EVENT_NOT_ACTIVE');
    }
    if (!contestantSnap.exists) {
      throw new Error('CONTESTANT_NOT_FOUND');
    }

    const amountFcfa = Number(txData.amountFcfa ?? 0);
    const votes = Number(txData.votes ?? 0);
    if (!Number.isFinite(amountFcfa) || amountFcfa <= 0 || !Number.isFinite(votes) || votes <= 0) {
      throw new Error('INVALID_TRANSACTION_AMOUNT');
    }

    if (txData.mode === 'fapshi') {
      if (
        typeof verifiedPaidAmountFcfa !== 'number' ||
        !Number.isFinite(verifiedPaidAmountFcfa) ||
        verifiedPaidAmountFcfa < amountFcfa
      ) {
        throw new Error('PAYMENT_AMOUNT_MISMATCH');
      }
    } else if (
      verifiedPaidAmountFcfa !== undefined &&
      verifiedPaidAmountFcfa !== null &&
      verifiedPaidAmountFcfa < amountFcfa
    ) {
      throw new Error('PAYMENT_AMOUNT_MISMATCH');
    }
    const commercialModel: OrganizerCommercialModel =
      txData.commercialModel === 'fixed_subscription'
        ? 'fixed_subscription'
        : 'revenue_share';
    const rawRatePercent = settingsSnap.exists
      ? Number(settingsSnap.data()?.commissionRatePercent)
      : Number.NaN;
    const activeCommissionRate = Number.isFinite(rawRatePercent)
      ? Math.min(50, Math.max(0, rawRatePercent)) / 100
      : PLATFORM_COMMISSION_RATE;
    const commissionRate =
      commercialModel === 'revenue_share' ? activeCommissionRate : 0;
    const platformFeeFcfa = Math.round(amountFcfa * commissionRate);
    const organizerNetFcfa = amountFcfa - platformFeeFcfa;
    const resolvedExternalRef = externalRef ?? String(txData.providerRef ?? 'confirmed');

    trx.update(txRef, {
      status: 'fulfilled',
      externalRef: resolvedExternalRef,
      fulfilledAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const voteRef = db.collection('votes').doc(transactionId);
    trx.set(voteRef, {
      transactionId,
      eventId,
      contestantId,
      contestantName: String(txData.contestantName ?? 'Contestant'),
      packageId: txData.packageId,
      packageName: String(txData.packageName ?? ''),
      votes,
      amountFcfa,
      paymentMethod: txData.paymentMethod === 'orange' ? 'orange' : 'mtn',
      voterName: txData.voterName ?? null,
      voterUid: txData.voterUid ?? null,
      mode: txData.mode === 'fapshi' ? 'fapshi' : 'sandbox',
      createdAt: FieldValue.serverTimestamp(),
    });

    trx.update(contestantRef, {
      votes: FieldValue.increment(votes),
      updatedAt: FieldValue.serverTimestamp(),
    });

    trx.update(eventRef, {
      totalVotes: FieldValue.increment(votes),
      totalRevenueFcfa: FieldValue.increment(amountFcfa),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const ledgerRef = db.collection('commissionLedger').doc(transactionId);
    trx.set(ledgerRef, {
      eventId,
      organizerId: String(txData.organizerId ?? ''),
      grossAmountFcfa: amountFcfa,
      commissionRate,
      platformFeeFcfa,
      organizerNetFcfa,
      paymentMethod: txData.paymentMethod === 'orange' ? 'orange' : 'mtn',
      createdAt: FieldValue.serverTimestamp(),
    });

    const auditRef = db.collection('auditLogs').doc();
    trx.set(auditRef, {
      action: 'vote.fulfilled',
      actorUid: String(txData.voterUid ?? 'voter'),
      targetType: 'event',
      targetId: eventId,
      details: {
        transactionId,
        contestantId,
        contestantName: txData.contestantName ?? null,
        votes,
        amountFcfa,
        paymentMethod: txData.paymentMethod,
        mode: txData.mode,
      },
      createdAt: FieldValue.serverTimestamp(),
    });

    return {
      alreadyFulfilled: false,
      transaction: {
        ...(txData as Omit<PaymentTransactionDoc, 'id'>),
        id: txSnap.id,
        status: 'fulfilled' as const,
        externalRef: resolvedExternalRef,
        createdAt: toIso(txData.createdAt),
        fulfilledAt: new Date().toISOString(),
      },
      newContestantVotes: currentContestantVotes + votes,
    };
  });

  if (!result.alreadyFulfilled) {
    revalidatePublicCompetitionCache();
    revalidateAdminFinanceCache();
  }
  return result;
}

const loadEventVotesCached = unstable_cache(
  async (eventId: string): Promise<VoteRecordDoc[]> => {
    const snapshot = await getFirebaseAdminFirestore()
      .collection('votes')
      .where('eventId', '==', eventId)
      .orderBy('createdAt', 'desc')
      .limit(1000)
      .get();

    const items: VoteRecordDoc[] = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        transactionId: String(data.transactionId ?? doc.id),
        eventId: String(data.eventId ?? eventId),
        contestantId: String(data.contestantId ?? ''),
        contestantName: String(data.contestantName ?? 'Contestant'),
        packageId: String(data.packageId ?? 'custom'),
        packageName: String(data.packageName ?? ''),
        votes: Number(data.votes ?? 0),
        unitPriceFcfa: Number.isFinite(Number(data.unitPriceFcfa))
          ? Number(data.unitPriceFcfa)
          : undefined,
        amountFcfa: Number(data.amountFcfa ?? 0),
        paymentMethod: data.paymentMethod === 'orange' ? 'orange' : 'mtn',
        voterName: (data.voterName as string | null) ?? null,
        voterUid: (data.voterUid as string | null) ?? null,
        mode: data.mode === 'fapshi' ? 'fapshi' : 'sandbox',
        createdAt: toIso(data.createdAt),
      };
    });

    items.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
    return items;
  },
  ['event-votes-raw'],
  { revalidate: 60, tags: [ADMIN_FINANCE_TAG] },
);

const loadContestantVotesCached = unstable_cache(
  async (eventId: string, contestantId: string): Promise<VoteRecordDoc[]> => {
    const snapshot = await getFirebaseAdminFirestore()
      .collection('votes')
      .where('eventId', '==', eventId)
      .where('contestantId', '==', contestantId)
      .orderBy('createdAt', 'desc')
      .limit(500)
      .get();

    const items: VoteRecordDoc[] = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        transactionId: String(data.transactionId ?? doc.id),
        eventId: String(data.eventId ?? eventId),
        contestantId: String(data.contestantId ?? contestantId),
        contestantName: String(data.contestantName ?? 'Contestant'),
        packageId: String(data.packageId ?? 'custom'),
        packageName: String(data.packageName ?? ''),
        votes: Number(data.votes ?? 0),
        unitPriceFcfa: Number.isFinite(Number(data.unitPriceFcfa))
          ? Number(data.unitPriceFcfa)
          : undefined,
        amountFcfa: Number(data.amountFcfa ?? 0),
        paymentMethod: data.paymentMethod === 'orange' ? 'orange' : 'mtn',
        voterName: (data.voterName as string | null) ?? null,
        voterUid: (data.voterUid as string | null) ?? null,
        mode: data.mode === 'fapshi' ? 'fapshi' : 'sandbox',
        createdAt: toIso(data.createdAt),
      };
    });

    items.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
    return items;
  },
  ['contestant-votes-raw'],
  { revalidate: 60, tags: [ADMIN_FINANCE_TAG] },
);

export const listEventVotes = cache(
  async (
    eventId: string,
    options?: { contestantId?: string; limit?: number },
  ): Promise<VoteRecordDoc[]> => {
    const items = options?.contestantId
      ? await loadContestantVotesCached(eventId, options.contestantId)
      : await loadEventVotesCached(eventId);
    if (options?.limit && options.limit > 0) {
      return items.slice(0, options.limit);
    }
    return items;
  },
);

const loadEventFinanceSummaryCached = unstable_cache(
  async (eventId: string): Promise<EventFinanceSummary> => {
    const db = getFirebaseAdminFirestore();
    const [ledgerSnap, votes] = await Promise.all([
      db
        .collection('commissionLedger')
        .where('eventId', '==', eventId)
        .orderBy('createdAt', 'desc')
        .limit(2000)
        .get(),
      loadEventVotesCached(eventId),
    ]);

    let grossRevenueFcfa = 0;
    let platformFeesFcfa = 0;
    let organizerNetFcfa = 0;

    for (const doc of ledgerSnap.docs) {
      const data = doc.data();
      grossRevenueFcfa += Number(data.grossAmountFcfa ?? 0);
      platformFeesFcfa += Number(data.platformFeeFcfa ?? 0);
      organizerNetFcfa += Number(data.organizerNetFcfa ?? 0);
    }

    let totalVotes = 0;
    let mtnVotes = 0;
    let orangeVotes = 0;

    for (const vote of votes) {
      totalVotes += vote.votes;
      if (vote.paymentMethod === 'orange') {
        orangeVotes += vote.votes;
      } else {
        mtnVotes += vote.votes;
      }
    }

    return {
      grossRevenueFcfa,
      platformFeesFcfa,
      organizerNetFcfa,
      transactionCount: ledgerSnap.size,
      totalVotes,
      mtnVotes,
      orangeVotes,
    };
  },
  ['event-finance-summary'],
  { revalidate: 60, tags: [ADMIN_FINANCE_TAG] },
);

export const getEventFinanceSummary = cache(
  async (eventId: string): Promise<EventFinanceSummary> => {
    return loadEventFinanceSummaryCached(eventId);
  },
);

const loadRecentAuditLogsCached = unstable_cache(
  async (limitCount: number): Promise<AuditLogView[]> => {
    const snapshot = await getFirebaseAdminFirestore()
      .collection('auditLogs')
      .orderBy('createdAt', 'desc')
      .limit(limitCount)
      .get();

    return snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        action: String(data.action ?? 'activity'),
        actorUid: String(data.actorUid ?? ''),
        targetType: String(data.targetType ?? ''),
        targetId: String(data.targetId ?? ''),
        details: (data.details as Record<string, unknown> | undefined) ?? undefined,
        createdAt: toIso(data.createdAt),
      };
    });
  },
  ['recent-audit-logs'],
  { revalidate: 60, tags: [ADMIN_OVERVIEW_TAG] },
);

export const listRecentAuditLogs = cache(async (limitCount = 8): Promise<AuditLogView[]> => {
  return loadRecentAuditLogsCached(limitCount);
});

export interface DailyBucket {
  key?: string;
  isToday?: boolean;
  label: string;
  votes: number;
  heightPct: number;
}

export interface PeriodAnalytics {
  totalVotes: number;
  orderCount: number;
  avgPackageFcfa: number;
  todayVotes: number;
  mtnVotes: number;
  orangeVotes: number;
  mtnShare: number;
  orangeShare: number;
  dailyBuckets: DailyBucket[];
}

export interface EventAnalyticsBundle {
  '7d': PeriodAnalytics;
  '30d': PeriodAnalytics;
  all: PeriodAnalytics;
}

export interface PlatformAnalyticsSummary {
  totalVotes: number;
  votesLast7Days: number;
  totalOrders: number;
  avgOrderFcfa: number;
  mtnVotes: number;
  orangeVotes: number;
  mtnShare: number;
  orangeShare: number;
  registeredUsers: number;
  organizerCount: number;
  totalEvents: number;
  dailyBuckets: DailyBucket[];
}

function formatWatDayKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function buildDailyBuckets(votes: VoteRecordDoc[], numDays = 7): DailyBucket[] {
  const now = new Date();
  const buckets: { key: string; isToday: boolean; label: string; votes: number }[] = [];

  for (let i = numDays - 1; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 86_400_000);
    const key = formatWatDayKey(d);
    const isToday = i === 0;
    const label = isToday
      ? 'Today'
      : d.toLocaleDateString('en-GB', { timeZone: APP_TIMEZONE, weekday: 'short' });
    buckets.push({ key, isToday, label, votes: 0 });
  }

  const indexMap = new Map(buckets.map((b, idx) => [b.key, idx]));
  for (const vote of votes) {
    if (!vote.createdAt) continue;
    const parsed = new Date(vote.createdAt);
    if (Number.isNaN(parsed.getTime())) continue;
    const key = formatWatDayKey(parsed);
    const idx = indexMap.get(key);
    if (idx !== undefined) {
      buckets[idx].votes += vote.votes;
    }
  }

  const maxVotes = Math.max(1, ...buckets.map((b) => b.votes));
  return buckets.map((b) => ({
    key: b.key,
    isToday: b.isToday,
    label: b.label,
    votes: b.votes,
    heightPct: b.votes === 0 ? 4 : Math.max(10, Math.round((b.votes / maxVotes) * 100)),
  }));
}

function computePeriodAnalytics(votes: VoteRecordDoc[], allBuckets: DailyBucket[]): PeriodAnalytics {
  const totalVotes = votes.reduce((sum, v) => sum + v.votes, 0);
  const totalRevenue = votes.reduce((sum, v) => sum + v.amountFcfa, 0);
  const orderCount = votes.length;
  const avgPackageFcfa = orderCount > 0 ? Math.round(totalRevenue / orderCount) : 0;

  let mtnVotes = 0;
  let orangeVotes = 0;
  for (const v of votes) {
    if (v.paymentMethod === 'orange') orangeVotes += v.votes;
    else mtnVotes += v.votes;
  }

  const mtnShare = totalVotes > 0 ? Math.round((mtnVotes / totalVotes) * 100) : 0;
  const orangeShare = totalVotes > 0 ? 100 - mtnShare : 0;
  const todayVotes = allBuckets[allBuckets.length - 1]?.votes ?? 0;

  return {
    totalVotes,
    orderCount,
    avgPackageFcfa,
    todayVotes,
    mtnVotes,
    orangeVotes,
    mtnShare,
    orangeShare,
    dailyBuckets: allBuckets,
  };
}

export async function getEventAnalyticsBundle(eventId: string): Promise<EventAnalyticsBundle> {
  const allVotes = await listEventVotes(eventId);
  const nowMs = Date.now();
  const sevenDaysAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgo = nowMs - 30 * 24 * 60 * 60 * 1000;

  const votes7d = allVotes.filter((v) => toMs(v.createdAt) >= sevenDaysAgo);
  const votes30d = allVotes.filter((v) => toMs(v.createdAt) >= thirtyDaysAgo);
  const dailyBuckets = buildDailyBuckets(allVotes, 7);

  return {
    '7d': computePeriodAnalytics(votes7d, dailyBuckets),
    '30d': computePeriodAnalytics(votes30d, dailyBuckets),
    all: computePeriodAnalytics(allVotes, dailyBuckets),
  };
}

const loadPlatformAnalyticsSummaryCached = unstable_cache(
  async (): Promise<PlatformAnalyticsSummary> => {
    const db = getFirebaseAdminFirestore();
    const [votesSnap, usersCountSnap, organizersCountSnap, eventsCountSnap] =
      await Promise.all([
        db.collection('votes').orderBy('createdAt', 'desc').limit(2000).get(),
        db.collection('users').count().get(),
        db.collection('users').where('role', '==', 'organizer').count().get(),
        db.collection('events').count().get(),
      ]);

    const votes: VoteRecordDoc[] = votesSnap.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        transactionId: String(data.transactionId ?? doc.id),
        eventId: String(data.eventId ?? ''),
        contestantId: String(data.contestantId ?? ''),
        contestantName: String(data.contestantName ?? 'Contestant'),
        packageId: String(data.packageId ?? 'custom'),
        packageName: String(data.packageName ?? ''),
        votes: Number(data.votes ?? 0),
        amountFcfa: Number(data.amountFcfa ?? 0),
        paymentMethod: data.paymentMethod === 'orange' ? 'orange' : 'mtn',
        voterName: (data.voterName as string | null) ?? null,
        voterUid: (data.voterUid as string | null) ?? null,
        mode: data.mode === 'fapshi' ? 'fapshi' : 'sandbox',
        createdAt: toIso(data.createdAt),
      };
    });

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const totalVotes = votes.reduce((s, v) => s + v.votes, 0);
    const votesLast7Days = votes
      .filter((v) => toMs(v.createdAt) >= sevenDaysAgo)
      .reduce((s, v) => s + v.votes, 0);
    const totalRevenue = votes.reduce((s, v) => s + v.amountFcfa, 0);
    const mtnVotes = votes
      .filter((v) => v.paymentMethod === 'mtn')
      .reduce((s, v) => s + v.votes, 0);
    const orangeVotes = totalVotes - mtnVotes;
    const mtnShare = totalVotes > 0 ? Math.round((mtnVotes / totalVotes) * 100) : 0;
    const orangeShare = totalVotes > 0 ? 100 - mtnShare : 0;

    return {
      totalVotes,
      votesLast7Days,
      totalOrders: votes.length,
      avgOrderFcfa: votes.length > 0 ? Math.round(totalRevenue / votes.length) : 0,
      mtnVotes,
      orangeVotes,
      mtnShare,
      orangeShare,
      registeredUsers: usersCountSnap.data().count,
      organizerCount: organizersCountSnap.data().count,
      totalEvents: eventsCountSnap.data().count,
      dailyBuckets: buildDailyBuckets(votes, 7),
    };
  },
  ['platform-analytics-summary'],
  { revalidate: 90, tags: [ADMIN_FINANCE_TAG, ADMIN_OVERVIEW_TAG] },
);

export const getPlatformAnalyticsSummary = cache(
  async (): Promise<PlatformAnalyticsSummary> => {
    return loadPlatformAnalyticsSummaryCached();
  },
);

export async function listCommissionLedger(limitCount = 500): Promise<CommissionLedgerDoc[]> {
  const snapshot = await getFirebaseAdminFirestore()
    .collection('commissionLedger')
    .orderBy('createdAt', 'desc')
    .limit(limitCount)
    .get();

  const items: CommissionLedgerDoc[] = snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      eventId: String(data.eventId ?? ''),
      organizerId: String(data.organizerId ?? ''),
      grossAmountFcfa: Number(data.grossAmountFcfa ?? 0),
      commissionRate: Number(data.commissionRate ?? 0),
      platformFeeFcfa: Number(data.platformFeeFcfa ?? 0),
      organizerNetFcfa: Number(data.organizerNetFcfa ?? 0),
      paymentMethod: data.paymentMethod === 'orange' ? 'orange' : 'mtn',
      createdAt: toIso(data.createdAt),
    };
  });

  return items.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
}
