import { FieldValue } from 'firebase-admin/firestore';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { z } from 'zod';
import type { SessionUser } from '@/lib/auth/session';
import {
  ADMIN_FINANCE_TAG,
  revalidateAdminFinanceCache,
} from '@/lib/services/public-cache';
import {
  FapshiPayoutError,
  getFapshiPayoutBalance,
  getFapshiPayoutStatus,
  initiateFapshiPayout,
  isFapshiPayoutConfigured,
} from '@/lib/fapshi/client';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import {
  HIGH_AMOUNT_THRESHOLD_FCFA,
  PHONE_CHANGE_COOLING_OFF_MS,
  isReservedPayoutStatus,
  isTransitionAllowed,
  maskCameroonPhone,
  type PayoutDisbursementMethod,
  type PayoutRiskFlag,
  type PayoutStatus,
} from '@/lib/services/payout-helpers';
import type { adminPayoutActionSchema, createPayoutRequestSchema } from '@/validations/schemas';
import type { PaymentMethod } from './voting';

export {
  isTransitionAllowed,
  maskCameroonPhone,
  type PayoutDisbursementMethod,
  type PayoutRiskFlag,
  type PayoutStatus,
};

export interface PayoutRequestDoc {
  id: string;
  eventId: string;
  eventTitle: string;
  organizerId: string;
  organizerName: string;
  amountFcfa: number;
  channel: PaymentMethod;
  phoneLast4: string;
  phoneMasked: string;
  phoneNumber?: string;
  accountName: string | null;
  status: PayoutStatus;
  disbursementMethod: PayoutDisbursementMethod | null;
  providerTransId: string | null;
  settlementRef: string | null;
  failureReason: string | null;
  idempotencyKey: string | null;
  riskFlags: PayoutRiskFlag[];
  note: string | null;
  reviewedBy: string | null;
  settledAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface PlatformFinanceSummary {
  grossRevenueFcfa: number;
  platformFeesFcfa: number;
  organizerNetTotalFcfa: number;
  settledPayoutsFcfa: number;
  pendingPayoutsFcfa: number;
  availablePayoutPoolFcfa: number;
  pendingCount: number;
}

export interface OrganizerFinanceSummary {
  grossRevenueFcfa: number;
  platformFeesFcfa: number;
  netEarnedFcfa: number;
  pendingPayoutsFcfa: number;
  settledPayoutsFcfa: number;
  availableBalanceFcfa: number;
}

export class PayoutError extends Error {
  readonly code: string;
  readonly availableBalanceFcfa?: number;

  constructor(code: string, message: string, availableBalanceFcfa?: number) {
    super(message);
    this.name = 'PayoutError';
    this.code = code;
    this.availableBalanceFcfa = availableBalanceFcfa;
  }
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

function normalizeLocalDigits(value: string): string {
  return value.replace(/\D+/g, '').replace(/^237/, '');
}

const VALID_STATUSES = new Set<PayoutStatus>([
  'pending',
  'approved',
  'processing',
  'settled',
  'failed',
  'rejected',
  'on_hold',
]);

function toPayoutDoc(
  id: string,
  data: Record<string, unknown>,
  options?: { includeSensitivePhone?: boolean },
): PayoutRequestDoc {
  const rawPhone = typeof data.phoneNumber === 'string' ? data.phoneNumber : '';
  const phoneLast4 = String(data.phoneLast4 ?? (rawPhone ? rawPhone.slice(-4) : ''));
  const phoneMasked = String(
    data.phoneMasked ?? (rawPhone ? maskCameroonPhone(rawPhone) : `••• ${phoneLast4}`),
  );
  const rawStatus = String(data.status ?? 'pending') as PayoutStatus;
  const status: PayoutStatus = VALID_STATUSES.has(rawStatus) ? rawStatus : 'pending';
  const disbursementMethod: PayoutDisbursementMethod | null =
    data.disbursementMethod === 'fapshi' || data.disbursementMethod === 'manual'
      ? data.disbursementMethod
      : null;

  const doc: PayoutRequestDoc = {
    id,
    eventId: String(data.eventId ?? ''),
    eventTitle: String(data.eventTitle ?? 'Event'),
    organizerId: String(data.organizerId ?? ''),
    organizerName: String(data.organizerName ?? 'Organiser'),
    amountFcfa: Number(data.amountFcfa ?? 0),
    channel: data.channel === 'orange' ? 'orange' : 'mtn',
    phoneLast4,
    phoneMasked,
    accountName: (data.accountName as string | null) ?? null,
    status,
    disbursementMethod,
    providerTransId: (data.providerTransId as string | null) ?? null,
    settlementRef: (data.settlementRef as string | null) ?? null,
    failureReason: (data.failureReason as string | null) ?? null,
    idempotencyKey: (data.idempotencyKey as string | null) ?? null,
    riskFlags: Array.isArray(data.riskFlags)
      ? (data.riskFlags.filter((f) => typeof f === 'string') as PayoutRiskFlag[])
      : [],
    note: (data.note as string | null) ?? null,
    reviewedBy: (data.reviewedBy as string | null) ?? null,
    settledAt: toIso(data.settledAt),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };

  if (options?.includeSensitivePhone && rawPhone) {
    doc.phoneNumber = rawPhone;
  }

  return doc;
}

const loadPayoutRequestsCached = unstable_cache(
  async (organizerKey: string, includeSensitivePhone: boolean): Promise<PayoutRequestDoc[]> => {
    const db = getFirebaseAdminFirestore();
    let query: FirebaseFirestore.Query = db.collection('payoutRequests');
    if (organizerKey) {
      query = query.where('organizerId', '==', organizerKey);
    }

    const snap = await query.orderBy('createdAt', 'desc').limit(150).get();
    const items = snap.docs.map((doc) =>
      toPayoutDoc(doc.id, doc.data(), { includeSensitivePhone }),
    );
    return items.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
  },
  ['payout-requests-list'],
  { revalidate: 60, tags: [ADMIN_FINANCE_TAG] },
);

export const listPayoutRequests = cache(
  async (
    organizerId?: string,
    options?: { includeSensitivePhone?: boolean },
  ): Promise<PayoutRequestDoc[]> => {
    return loadPayoutRequestsCached(
      organizerId ?? '',
      Boolean(options?.includeSensitivePhone),
    );
  },
);

const loadPlatformFinanceSummaryCached = unstable_cache(
  async (): Promise<PlatformFinanceSummary> => {
    const db = getFirebaseAdminFirestore();
    const [ledgerSnap, payoutsSnap] = await Promise.all([
      db.collection('commissionLedger').limit(2000).get(),
      db.collection('payoutRequests').limit(500).get(),
    ]);

    let grossRevenueFcfa = 0;
    let platformFeesFcfa = 0;
    let organizerNetTotalFcfa = 0;

    for (const doc of ledgerSnap.docs) {
      const data = doc.data();
      grossRevenueFcfa += Number(data.grossAmountFcfa ?? 0);
      platformFeesFcfa += Number(data.platformFeeFcfa ?? 0);
      organizerNetTotalFcfa += Number(data.organizerNetFcfa ?? 0);
    }

    let settledPayoutsFcfa = 0;
    let pendingPayoutsFcfa = 0;
    let pendingCount = 0;

    for (const doc of payoutsSnap.docs) {
      const data = doc.data();
      const amount = Number(data.amountFcfa ?? 0);
      const status = String(data.status ?? 'pending');
      if (status === 'settled') {
        settledPayoutsFcfa += amount;
      } else if (isReservedPayoutStatus(status)) {
        pendingPayoutsFcfa += amount;
        if (status === 'pending' || status === 'approved' || status === 'processing') {
          pendingCount += 1;
        }
      }
    }

    return {
      grossRevenueFcfa,
      platformFeesFcfa,
      organizerNetTotalFcfa,
      settledPayoutsFcfa,
      pendingPayoutsFcfa,
      availablePayoutPoolFcfa: Math.max(0, organizerNetTotalFcfa - settledPayoutsFcfa),
      pendingCount,
    };
  },
  ['platform-finance-summary'],
  { revalidate: 60, tags: [ADMIN_FINANCE_TAG] },
);

export const getPlatformFinanceSummary = cache(async (): Promise<PlatformFinanceSummary> => {
  return loadPlatformFinanceSummaryCached();
});

const loadOrganizerFinanceSummaryCached = unstable_cache(
  async (organizerKey: string): Promise<OrganizerFinanceSummary> => {
    const db = getFirebaseAdminFirestore();
    const ledgerQuery = organizerKey
      ? db
          .collection('commissionLedger')
          .where('organizerId', '==', organizerKey)
          .orderBy('createdAt', 'desc')
          .limit(2000)
      : db.collection('commissionLedger').orderBy('createdAt', 'desc').limit(2000);
    const payoutQuery = organizerKey
      ? db
          .collection('payoutRequests')
          .where('organizerId', '==', organizerKey)
          .orderBy('createdAt', 'desc')
          .limit(500)
      : db.collection('payoutRequests').orderBy('createdAt', 'desc').limit(500);

    const [ledgerSnap, payoutsSnap] = await Promise.all([ledgerQuery.get(), payoutQuery.get()]);

    let grossRevenueFcfa = 0;
    let platformFeesFcfa = 0;
    let netEarnedFcfa = 0;

    for (const doc of ledgerSnap.docs) {
      const data = doc.data();
      grossRevenueFcfa += Number(data.grossAmountFcfa ?? 0);
      platformFeesFcfa += Number(data.platformFeeFcfa ?? 0);
      netEarnedFcfa += Number(data.organizerNetFcfa ?? 0);
    }

    let pendingPayoutsFcfa = 0;
    let settledPayoutsFcfa = 0;

    for (const doc of payoutsSnap.docs) {
      const data = doc.data();
      const amount = Number(data.amountFcfa ?? 0);
      const status = String(data.status ?? 'pending');
      if (status === 'settled') {
        settledPayoutsFcfa += amount;
      } else if (isReservedPayoutStatus(status)) {
        pendingPayoutsFcfa += amount;
      }
      // Rejected and failed payouts are excluded so reserved funds return automatically.
    }

    return {
      grossRevenueFcfa,
      platformFeesFcfa,
      netEarnedFcfa,
      pendingPayoutsFcfa,
      settledPayoutsFcfa,
      availableBalanceFcfa: Math.max(0, netEarnedFcfa - pendingPayoutsFcfa - settledPayoutsFcfa),
    };
  },
  ['organizer-finance-summary'],
  { revalidate: 60, tags: [ADMIN_FINANCE_TAG] },
);

export const getOrganizerFinanceSummary = cache(
  async (organizerId?: string): Promise<OrganizerFinanceSummary> => {
    return loadOrganizerFinanceSummaryCached(organizerId ?? '');
  },
);

export async function createPayoutRequest(
  input: z.infer<typeof createPayoutRequestSchema>,
  actor: SessionUser,
): Promise<PayoutRequestDoc> {
  const db = getFirebaseAdminFirestore();
  const eventRef = db.collection('events').doc(input.eventId);
  const normalizedPhone = normalizeLocalDigits(input.phoneNumber);

  // Atomic transaction guarded by a per-organizer lock document so concurrent
  // requests can never race past the available-balance check.
  return db.runTransaction(async (trx) => {
    const eventSnap = await trx.get(eventRef);
    if (!eventSnap.exists) {
      throw new PayoutError('EVENT_NOT_FOUND', 'Event not found.');
    }

    const eventData = eventSnap.data() as Record<string, unknown>;
    const eventOrganizerId = String(eventData.organizerId ?? '');

    if (actor.role !== 'super_admin' && eventOrganizerId !== actor.uid) {
      throw new PayoutError('FORBIDDEN', 'You do not own this event.');
    }

    const lockRef = db.collection('organizerPayoutLocks').doc(eventOrganizerId);
    const settingsRef = db.collection('organizerSettings').doc(eventOrganizerId);
    const ledgerQuery = db
      .collection('commissionLedger')
      .where('organizerId', '==', eventOrganizerId);
    const payoutQuery = db
      .collection('payoutRequests')
      .where('organizerId', '==', eventOrganizerId);

    const [, settingsSnap, ledgerSnap, payoutsSnap] = await Promise.all([
      trx.get(lockRef),
      trx.get(settingsRef),
      trx.get(ledgerQuery),
      trx.get(payoutQuery),
    ]);

    // Idempotency replay protection
    const duplicateDoc = payoutsSnap.docs.find(
      (doc) => String(doc.data().idempotencyKey ?? '') === input.idempotencyKey,
    );
    if (duplicateDoc) {
      return toPayoutDoc(duplicateDoc.id, duplicateDoc.data());
    }

    let netEarnedFcfa = 0;
    for (const doc of ledgerSnap.docs) {
      netEarnedFcfa += Number(doc.data().organizerNetFcfa ?? 0);
    }
    let reservedFcfa = 0;
    let settledFcfa = 0;
    for (const doc of payoutsSnap.docs) {
      const data = doc.data();
      const amount = Number(data.amountFcfa ?? 0);
      const status = String(data.status ?? 'pending');
      if (status === 'settled') {
        settledFcfa += amount;
      } else if (isReservedPayoutStatus(status)) {
        reservedFcfa += amount;
      }
    }

    const availableBalanceFcfa = Math.max(0, netEarnedFcfa - reservedFcfa - settledFcfa);
    if (input.amountFcfa > availableBalanceFcfa) {
      throw new PayoutError(
        'INSUFFICIENT_BALANCE',
        'Requested amount exceeds your available balance.',
        availableBalanceFcfa,
      );
    }

    const settingsData = settingsSnap.exists
      ? (settingsSnap.data() as Record<string, unknown>)
      : {};
    const savedPhone = normalizeLocalDigits(String(settingsData.payoutPhone ?? ''));
    const phoneChangedAtIso = toIso(settingsData.payoutPhoneChangedAt);
    const riskFlags: PayoutRiskFlag[] = [];

    if (
      phoneChangedAtIso &&
      Date.now() - toMs(phoneChangedAtIso) < PHONE_CHANGE_COOLING_OFF_MS
    ) {
      riskFlags.push('phone_changed_recently');
    }
    if (savedPhone && normalizedPhone !== savedPhone) {
      riskFlags.push('different_destination_phone');
    }
    if (input.amountFcfa >= HIGH_AMOUNT_THRESHOLD_FCFA) {
      riskFlags.push('high_amount');
    }

    let resolvedAccountName = input.accountName?.trim() || null;
    if (!resolvedAccountName && typeof settingsData.payoutAccountName === 'string') {
      const saved = settingsData.payoutAccountName.trim();
      if (saved) resolvedAccountName = saved;
    }

    const payoutRef = db.collection('payoutRequests').doc();
    const auditRef = db.collection('auditLogs').doc();
    const nowIso = new Date().toISOString();

    const payload = {
      eventId: input.eventId,
      eventTitle: String(eventData.title ?? 'Event'),
      organizerId: eventOrganizerId,
      organizerName: String(
        eventData.organizerName ?? actor.displayName ?? actor.email ?? 'Organiser',
      ),
      amountFcfa: input.amountFcfa,
      channel: input.channel,
      phoneNumber: normalizedPhone,
      phoneLast4: normalizedPhone.slice(-4),
      phoneMasked: maskCameroonPhone(normalizedPhone),
      accountName: resolvedAccountName,
      status: 'pending' as PayoutStatus,
      disbursementMethod: null,
      providerTransId: null,
      settlementRef: null,
      failureReason: null,
      idempotencyKey: input.idempotencyKey,
      riskFlags,
      note: input.note?.trim() || null,
      reviewedBy: null,
      settledAt: null,
    };

    trx.set(
      lockRef,
      {
        organizerId: eventOrganizerId,
        lastPayoutId: payoutRef.id,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    trx.set(payoutRef, {
      ...payload,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    trx.set(auditRef, {
      action: 'payout.requested',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'event',
      targetId: input.eventId,
      details: {
        payoutId: payoutRef.id,
        amountFcfa: input.amountFcfa,
        channel: input.channel,
        phoneLast4: payload.phoneLast4,
        riskFlags,
      },
      createdAt: FieldValue.serverTimestamp(),
    });

    const created = toPayoutDoc(payoutRef.id, {
      ...payload,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    revalidateAdminFinanceCache();
    return created;
  });
}

async function applyRemotePayoutOutcome(
  payoutId: string,
  remoteStatus: string,
  opts: {
    financialTransId?: string | null;
    providerTransId?: string | null;
    reason?: string | null;
    actorUid: string;
    actorRole?: SessionUser['role'];
    source: 'fapshi_sync' | 'fapshi_webhook' | 'fapshi_init';
  },
): Promise<PayoutRequestDoc> {
  const db = getFirebaseAdminFirestore();
  const payoutRef = db.collection('payoutRequests').doc(payoutId);
  const auditRef = db.collection('auditLogs').doc();

  return db.runTransaction(async (trx) => {
    const snap = await trx.get(payoutRef);
    if (!snap.exists) {
      throw new PayoutError('PAYOUT_NOT_FOUND', 'Payout request not found.');
    }
    const existing = snap.data() as Record<string, unknown>;
    const currentStatus = String(existing.status ?? 'pending') as PayoutStatus;
    const nowIso = new Date().toISOString();

    const nextProviderTransId =
      opts.providerTransId ?? (existing.providerTransId as string | null) ?? null;

    if (remoteStatus === 'SUCCESSFUL') {
      if (currentStatus === 'settled') {
        return toPayoutDoc(payoutId, existing, { includeSensitivePhone: true });
      }
      if (!isTransitionAllowed(currentStatus, 'settled')) {
        return toPayoutDoc(payoutId, existing, { includeSensitivePhone: true });
      }

      const ref = opts.financialTransId ?? nextProviderTransId;
      trx.update(payoutRef, {
        status: 'settled',
        disbursementMethod: 'fapshi',
        providerTransId: nextProviderTransId,
        settlementRef: ref,
        failureReason: null,
        settledAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      trx.set(auditRef, {
        action: 'payout.settled.fapshi',
        actorUid: opts.actorUid,
        actorRole: opts.actorRole,
        targetType: 'event',
        targetId: String(existing.eventId ?? payoutId),
        details: {
          payoutId,
          amountFcfa: existing.amountFcfa ?? 0,
          providerTransId: nextProviderTransId,
          settlementRef: ref,
          source: opts.source,
        },
        createdAt: FieldValue.serverTimestamp(),
      });

      return toPayoutDoc(
        payoutId,
        {
          ...existing,
          status: 'settled',
          disbursementMethod: 'fapshi',
          providerTransId: nextProviderTransId,
          settlementRef: ref,
          failureReason: null,
          settledAt: nowIso,
          updatedAt: nowIso,
        },
        { includeSensitivePhone: true },
      );
    }

    if (remoteStatus === 'FAILED' || remoteStatus === 'EXPIRED') {
      if (currentStatus === 'failed' || currentStatus === 'settled') {
        return toPayoutDoc(payoutId, existing, { includeSensitivePhone: true });
      }
      if (!isTransitionAllowed(currentStatus, 'failed')) {
        return toPayoutDoc(payoutId, existing, { includeSensitivePhone: true });
      }
      const failureReason = opts.reason ?? `Fapshi status: ${remoteStatus}`;
      trx.update(payoutRef, {
        status: 'failed',
        providerTransId: nextProviderTransId,
        failureReason,
        updatedAt: FieldValue.serverTimestamp(),
      });
      trx.set(auditRef, {
        action: 'payout.failed.fapshi',
        actorUid: opts.actorUid,
        actorRole: opts.actorRole,
        targetType: 'event',
        targetId: String(existing.eventId ?? payoutId),
        details: {
          payoutId,
          amountFcfa: existing.amountFcfa ?? 0,
          providerTransId: nextProviderTransId,
          failureReason,
          source: opts.source,
        },
        createdAt: FieldValue.serverTimestamp(),
      });

      return toPayoutDoc(
        payoutId,
        {
          ...existing,
          status: 'failed',
          providerTransId: nextProviderTransId,
          failureReason,
          updatedAt: nowIso,
        },
        { includeSensitivePhone: true },
      );
    }

    // Still PENDING / CREATED
    if (opts.providerTransId && !existing.providerTransId) {
      trx.update(payoutRef, {
        providerTransId: opts.providerTransId,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    return toPayoutDoc(
      payoutId,
      {
        ...existing,
        providerTransId: nextProviderTransId,
        updatedAt: nowIso,
      },
      { includeSensitivePhone: true },
    );
  });
}

async function applyRemotePayoutOutcomeAndRevalidate(
  payoutId: string,
  remoteStatus: string,
  opts: {
    financialTransId?: string | null;
    providerTransId?: string | null;
    reason?: string | null;
    actorUid: string;
    actorRole?: SessionUser['role'];
    source: 'fapshi_sync' | 'fapshi_webhook' | 'fapshi_init';
  },
): Promise<PayoutRequestDoc> {
  const result = await applyRemotePayoutOutcome(payoutId, remoteStatus, opts);
  revalidateAdminFinanceCache();
  return result;
}

export async function reviewOrDisbursePayout(
  payoutId: string,
  input: z.infer<typeof adminPayoutActionSchema>,
  actor: SessionUser,
): Promise<{ payout: PayoutRequestDoc; fapshiBalanceFcfa?: number | null }> {
  const db = getFirebaseAdminFirestore();
  const payoutRef = db.collection('payoutRequests').doc(payoutId);
  const auditRef = db.collection('auditLogs').doc();

  if (
    input.action === 'approve' ||
    input.action === 'hold' ||
    input.action === 'reject' ||
    input.action === 'settle_manual'
  ) {
    const targetStatus: PayoutStatus =
      input.action === 'approve'
        ? 'approved'
        : input.action === 'hold'
          ? 'on_hold'
          : input.action === 'reject'
            ? 'rejected'
            : 'settled';

    const payout = await db.runTransaction(async (trx) => {
      const snap = await trx.get(payoutRef);
      if (!snap.exists) {
        throw new PayoutError('PAYOUT_NOT_FOUND', 'Payout request not found.');
      }

      const existing = snap.data() as Record<string, unknown>;
      const currentStatus = String(existing.status ?? 'pending') as PayoutStatus;

      if (!isTransitionAllowed(currentStatus, targetStatus)) {
        throw new PayoutError(
          'INVALID_TRANSITION',
          `Cannot move payout from "${currentStatus}" to "${targetStatus}".`,
        );
      }

      const nextNote =
        input.note !== undefined ? input.note?.trim() || null : ((existing.note as string | null) ?? null);
      const nowIso = new Date().toISOString();

      const updates: Record<string, unknown> = {
        status: targetStatus,
        note: nextNote,
        reviewedBy: actor.uid,
        updatedAt: FieldValue.serverTimestamp(),
      };

      if (input.action === 'settle_manual') {
        updates.disbursementMethod = 'manual';
        updates.settlementRef = input.settlementRef?.trim() || null;
        updates.settledAt = FieldValue.serverTimestamp();
      }
      if (input.action === 'reject') {
        updates.failureReason = nextNote ?? 'Rejected by admin. Funds returned to balance.';
      }

      trx.update(payoutRef, updates);
      trx.set(auditRef, {
        action:
          input.action === 'settle_manual'
            ? 'payout.settled.manual'
            : `payout.${targetStatus}`,
        actorUid: actor.uid,
        actorRole: actor.role,
        targetType: 'event',
        targetId: String(existing.eventId ?? payoutId),
        details: {
          payoutId,
          previousStatus: currentStatus,
          nextStatus: targetStatus,
          amountFcfa: existing.amountFcfa ?? 0,
          settlementRef: updates.settlementRef ?? null,
        },
        createdAt: FieldValue.serverTimestamp(),
      });

      return toPayoutDoc(
        payoutId,
        {
          ...existing,
          ...updates,
          settledAt: input.action === 'settle_manual' ? nowIso : existing.settledAt,
          updatedAt: nowIso,
        },
        { includeSensitivePhone: true },
      );
    });

    revalidateAdminFinanceCache();
    return { payout };
  }

  if (input.action === 'sync_fapshi') {
    if (!isFapshiPayoutConfigured()) {
      throw new PayoutError(
        'FAPSHI_PAYOUT_NOT_CONFIGURED',
        'Fapshi payout credentials are not configured.',
      );
    }
    const snap = await payoutRef.get();
    if (!snap.exists) {
      throw new PayoutError('PAYOUT_NOT_FOUND', 'Payout request not found.');
    }
    const existing = snap.data() as Record<string, unknown>;
    const transId = typeof existing.providerTransId === 'string' ? existing.providerTransId : '';
    if (!transId) {
      throw new PayoutError(
        'NO_PROVIDER_REF',
        'This payout does not have a Fapshi transaction ID yet.',
      );
    }
    const remote = await getFapshiPayoutStatus(transId);
    const updated = await applyRemotePayoutOutcomeAndRevalidate(payoutId, remote.status, {
      providerTransId: remote.transId,
      financialTransId: remote.financialTransId,
      reason: remote.reason,
      actorUid: actor.uid,
      actorRole: actor.role,
      source: 'fapshi_sync',
    });
    return { payout: updated };
  }

  // action === 'disburse_fapshi'
  if (!isFapshiPayoutConfigured()) {
    throw new PayoutError(
      'FAPSHI_PAYOUT_NOT_CONFIGURED',
      'Fapshi payout service keys are not configured yet. Use Manual Settlement instead.',
    );
  }

  const preSnap = await payoutRef.get();
  if (!preSnap.exists) {
    throw new PayoutError('PAYOUT_NOT_FOUND', 'Payout request not found.');
  }
  const preData = preSnap.data() as Record<string, unknown>;
  const preAmount = Number(preData.amountFcfa ?? 0);
  const prePhone = normalizeLocalDigits(String(preData.phoneNumber ?? ''));

  if (!prePhone || !/^6[0-9]{8}$/.test(prePhone)) {
    throw new PayoutError(
      'MISSING_PHONE',
      'Full Mobile Money number is missing on this payout. Please settle manually.',
    );
  }

  const balanceInfo = await getFapshiPayoutBalance();
  if (balanceInfo.balanceFcfa < preAmount) {
    throw new PayoutError(
      'INSUFFICIENT_FAPSHI_BALANCE',
      `Fapshi payout wallet has ${balanceInfo.balanceFcfa.toLocaleString('en-US')} FCFA, which is less than ${preAmount.toLocaleString('en-US')} FCFA. Transfer funds in your Fapshi dashboard first.`,
      balanceInfo.balanceFcfa,
    );
  }

  // Atomic single-flight lock before calling Fapshi POST /payout (Fapshi has no idempotency!)
  const locked = await db.runTransaction(async (trx) => {
    const snap = await trx.get(payoutRef);
    if (!snap.exists) {
      throw new PayoutError('PAYOUT_NOT_FOUND', 'Payout request not found.');
    }
    const existing = snap.data() as Record<string, unknown>;
    const currentStatus = String(existing.status ?? 'pending') as PayoutStatus;
    if (existing.providerTransId) {
      throw new PayoutError(
        'ALREADY_SUBMITTED',
        'This payout was already sent to Fapshi. Use Sync Status instead of retrying.',
      );
    }
    if (!isTransitionAllowed(currentStatus, 'processing')) {
      throw new PayoutError(
        'INVALID_TRANSITION',
        `Cannot disburse a payout with status "${currentStatus}".`,
      );
    }

    trx.update(payoutRef, {
      status: 'processing',
      disbursementMethod: 'fapshi',
      reviewedBy: actor.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
    trx.set(auditRef, {
      action: 'payout.disbursement.started',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'event',
      targetId: String(existing.eventId ?? payoutId),
      details: {
        payoutId,
        amountFcfa: existing.amountFcfa ?? 0,
        channel: existing.channel ?? 'mtn',
        phoneLast4: existing.phoneLast4 ?? '',
      },
      createdAt: FieldValue.serverTimestamp(),
    });

    return existing;
  });

  // Single non-retried POST /payout call
  try {
    const channelMedium =
      locked.channel === 'orange' ? 'orange money' : 'mobile money';
    const init = await initiateFapshiPayout({
      amountFcfa: Number(locked.amountFcfa ?? 0),
      phoneNumber: prePhone,
      medium: channelMedium,
      name: typeof locked.accountName === 'string' ? locked.accountName : null,
      userId: String(locked.organizerId ?? actor.uid),
      externalId: payoutId,
      message: `VotezNow payout — ${String(locked.eventTitle ?? 'Event')}`.slice(0, 120),
    });

    // Persist providerTransId immediately
    await payoutRef.update({
      providerTransId: init.transId,
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Best-effort instant status check
    try {
      const remote = await getFapshiPayoutStatus(init.transId);
      const payout = await applyRemotePayoutOutcome(payoutId, remote.status, {
        providerTransId: init.transId,
        financialTransId: remote.financialTransId,
        reason: remote.reason,
        actorUid: actor.uid,
        actorRole: actor.role,
        source: 'fapshi_init',
      });
      revalidateAdminFinanceCache();
      return {
        payout,
        fapshiBalanceFcfa: Math.max(0, balanceInfo.balanceFcfa - preAmount),
      };
    } catch {
      const freshSnap = await payoutRef.get();
      revalidateAdminFinanceCache();
      return {
        payout: toPayoutDoc(payoutId, freshSnap.data() ?? {}, { includeSensitivePhone: true }),
        fapshiBalanceFcfa: Math.max(0, balanceInfo.balanceFcfa - preAmount),
      };
    }
  } catch (err) {
    if (err instanceof FapshiPayoutError && err.definiteFailure) {
      const payout = await applyRemotePayoutOutcomeAndRevalidate(payoutId, 'FAILED', {
        reason: err.message,
        actorUid: actor.uid,
        actorRole: actor.role,
        source: 'fapshi_init',
      });
      return { payout, fapshiBalanceFcfa: balanceInfo.balanceFcfa };
    }

    // Network timeout / ambiguous 5xx: keep status as 'processing' so admin reconciles safely.
    await payoutRef.update({
      note: 'Fapshi response timed out or was unclear. Check your Fapshi dashboard before retrying.',
      updatedAt: FieldValue.serverTimestamp(),
    });
    const ambiguousSnap = await payoutRef.get();
    revalidateAdminFinanceCache();
    return {
      payout: toPayoutDoc(payoutId, ambiguousSnap.data() ?? {}, { includeSensitivePhone: true }),
      fapshiBalanceFcfa: balanceInfo.balanceFcfa,
    };
  }
}

export async function findPayoutIdByProviderRef(transId: string): Promise<string | null> {
  const snap = await getFirebaseAdminFirestore()
    .collection('payoutRequests')
    .where('providerTransId', '==', transId)
    .limit(1)
    .get();
  return snap.empty ? null : snap.docs[0].id;
}

export async function findPayoutById(payoutId: string): Promise<PayoutRequestDoc | null> {
  const snap = await getFirebaseAdminFirestore().collection('payoutRequests').doc(payoutId).get();
  if (!snap.exists) return null;
  return toPayoutDoc(snap.id, snap.data() ?? {});
}

export async function syncPayoutFromWebhook(
  payoutId: string,
  remoteStatus: string,
  financialTransId: string | null,
  reason: string | null,
): Promise<PayoutRequestDoc> {
  return applyRemotePayoutOutcomeAndRevalidate(payoutId, remoteStatus, {
    financialTransId,
    reason,
    actorUid: 'fapshi_webhook',
    source: 'fapshi_webhook',
  });
}
