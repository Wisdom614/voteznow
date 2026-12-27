import { FieldValue } from 'firebase-admin/firestore';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { z } from 'zod';
import type {
  ActiveCompetitionPointer,
  OrganizerCommercialModel,
} from '@/types/domain';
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
import {
  ADMIN_FINANCE_TAG,
  ADMIN_OVERVIEW_TAG,
  revalidateAdminFinanceCache,
  revalidatePublicCompetitionCache,
} from '@/lib/services/public-cache';
import { isEventAcceptingVotes } from '@/lib/utils/event-lifecycle';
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

  const mode: PaymentMode = fapshiReady ? 'fapshi' : 'sandbox';
  const db = getFirebaseAdminFirestore();
  const txRef = db.collection('paymentTransactions').doc(input.idempotencyKey);
  const pointerRef = db.doc(ACTIVE_DOC_PATH);
  const settingsRef = db.doc('platform/settings');
  const eventRef = db.collection('events').doc(input.eventId);
  const contestantRef = eventRef.collection('contestants').doc(input.contestantId);

  const transaction = await db.runTransaction(async (trx) => {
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
      return {
        ...(existing as Omit<PaymentTransactionDoc, 'id'>),
        id: existingTxSnap.id,
        createdAt: toIso(existing.createdAt),
        fulfilledAt: toIso(existing.fulfilledAt),
      } satisfies PaymentTransactionDoc;
    }

    const pointer = pointerSnap.exists
      ? (pointerSnap.data() as ActiveCompetitionPointer)
      : null;

    if (!eventSnap.exists) throw new Error('EVENT_NOT_FOUND');
    const eventData = eventSnap.data() as Record<string, unknown>;

    if (pointer?.eventId !== input.eventId || eventData.status !== 'active') {
      throw new Error('EVENT_NOT_ACTIVE');
    }

    if (
      !isEventAcceptingVotes({
        status: String(eventData.status ?? ''),
        closesAt: toIso(eventData.closesAt),
        votingClosedAt: toIso(eventData.votingClosedAt),
        winnersAnnouncedAt: toIso(eventData.winnersAnnouncedAt),
      })
    ) {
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
      ...doc,
      id: input.idempotencyKey,
      createdAt: new Date().toISOString(),
      fulfilledAt: null,
    } satisfies PaymentTransactionDoc;
  });

  if (mode === 'fapshi' && transaction.status === 'pending' && !transaction.providerRef) {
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

      const baseOrigin = (
        process.env.NEXT_PUBLIC_APP_URL ||
        options?.origin ||
        'https://voteznow.vercel.app'
      ).replace(/\/+$/, '');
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
  const db = getFirebaseAdminFirestore();
  const txRef = db.collection('paymentTransactions').doc(transactionId);
  const snap = await txRef.get();

  if (!snap.exists) {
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
    const shouldPollRemote = forceRemoteCheck || Date.now() - lastCheckedMs >= 9_000;

    if (shouldPollRemote) {
      await txRef.update({ lastCheckedAt: FieldValue.serverTimestamp() }).catch(() => {});
      try {
        const remote = await getFapshiPaymentStatus(providerRef);
        const expectedAmount = Number(data.amountFcfa ?? 0);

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
    if (
      verifiedPaidAmountFcfa !== undefined &&
      verifiedPaidAmountFcfa !== null &&
      verifiedPaidAmountFcfa < amountFcfa
    ) {
      throw new Error('PAYMENT_AMOUNT_MISMATCH');
    }
    const votes = Number(txData.votes ?? 0);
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

export const listEventVotes = cache(
  async (
    eventId: string,
    options?: { contestantId?: string; limit?: number },
  ): Promise<VoteRecordDoc[]> => {
    let items = await loadEventVotesCached(eventId);
    if (options?.contestantId) {
      items = items.filter((item) => item.contestantId === options.contestantId);
    }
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
      db.collection('commissionLedger').where('eventId', '==', eventId).limit(2000).get(),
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

function buildDailyBuckets(votes: VoteRecordDoc[], numDays = 7): DailyBucket[] {
  const now = new Date();
  const buckets: { key: string; isToday: boolean; label: string; votes: number }[] = [];

  for (let i = numDays - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const isToday = i === 0;
    const label = isToday ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'short' });
    buckets.push({ key, isToday, label, votes: 0 });
  }

  const indexMap = new Map(buckets.map((b, idx) => [b.key, idx]));
  for (const vote of votes) {
    if (!vote.createdAt) continue;
    const key = vote.createdAt.slice(0, 10);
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
        db.collection('votes').limit(2000).get(),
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
