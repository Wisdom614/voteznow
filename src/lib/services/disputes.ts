import { randomBytes } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { z } from 'zod';
import type { SessionUser } from '@/lib/auth/session';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import {
  getCachedEventById,
  getEventById,
  listEventContestants,
} from '@/lib/services/competitions';
import {
  ADMIN_OVERVIEW_TAG,
  revalidateAdminOverviewCache,
} from '@/lib/services/public-cache';
import {
  syncVoteTransactionStatus,
  type PaymentFlow,
  type PaymentMethod,
  type PaymentMode,
  type TransactionStatus,
  type VoteTransactionStatusView,
} from '@/lib/services/voting';
import type {
  createDisputeSchema,
  disputeCategorySchema,
  disputeResolutionSchema,
  disputeStatusSchema,
  updateDisputeSchema,
} from '@/validations/schemas';

export type DisputeCategory = z.infer<typeof disputeCategorySchema>;
export type DisputeStatus = z.infer<typeof disputeStatusSchema>;
export type DisputeResolution = z.infer<typeof disputeResolutionSchema>;

export interface AdminTransactionView {
  id: string;
  eventId: string;
  eventTitle: string;
  contestantId: string;
  contestantName: string;
  votes: number;
  amountFcfa: number;
  paymentMethod: PaymentMethod;
  phoneLast4: string;
  voterName: string | null;
  status: TransactionStatus;
  mode: PaymentMode;
  paymentFlow: PaymentFlow;
  providerRef: string | null;
  externalRef: string | null;
  failureReason: string | null;
  createdAt: string | null;
  fulfilledAt: string | null;
}

export interface DisputeDoc {
  id: string;
  refCode: string;
  category: DisputeCategory;
  status: DisputeStatus;
  subject: string;
  description: string;
  eventId: string | null;
  eventTitle: string | null;
  transactionId: string | null;
  payoutId: string | null;
  phoneLast4: string | null;
  reporterName: string | null;
  reporterContact: string | null;
  resolution: DisputeResolution | null;
  resolutionNote: string | null;
  createdBy: string;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface EventIntegrityInput {
  eventTotalVotes: number;
  contestantsVotesSum: number;
  voteRecordsSum: number;
  fulfilledTxVotesSum: number;
  voteRecordsRevenueFcfa: number;
  ledgerGrossRevenueFcfa: number;
}

export interface EventIntegrityReport extends EventIntegrityInput {
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  contestantCount: number;
  voteRecordCount: number;
  fulfilledTxCount: number;
  pendingTxCount: number;
  failedTxCount: number;
  isVerified: boolean;
  discrepancies: string[];
  checkedAt: string;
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

function normalizeOptional(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toAdminTransactionView(
  id: string,
  data: Record<string, unknown>,
): AdminTransactionView {
  const mode: PaymentMode = data.mode === 'fapshi' ? 'fapshi' : 'sandbox';
  const status: TransactionStatus =
    data.status === 'fulfilled'
      ? 'fulfilled'
      : data.status === 'failed'
        ? 'failed'
        : 'pending';
  const paymentFlow: PaymentFlow =
    data.paymentFlow === 'hosted_checkout'
      ? 'hosted_checkout'
      : data.paymentFlow === 'sandbox' || mode === 'sandbox'
        ? 'sandbox'
        : 'direct_pay';

  return {
    id,
    eventId: String(data.eventId ?? ''),
    eventTitle: String(data.eventTitle ?? 'Competition'),
    contestantId: String(data.contestantId ?? ''),
    contestantName: String(data.contestantName ?? 'Contestant'),
    votes: Number(data.votes ?? 0),
    amountFcfa: Number(data.amountFcfa ?? 0),
    paymentMethod: data.paymentMethod === 'orange' ? 'orange' : 'mtn',
    phoneLast4: String(data.phoneLast4 ?? ''),
    voterName: normalizeOptional(data.voterName as string | null | undefined),
    status,
    mode,
    paymentFlow,
    providerRef: normalizeOptional(data.providerRef as string | null | undefined),
    externalRef: normalizeOptional(data.externalRef as string | null | undefined),
    failureReason: normalizeOptional(data.failureReason as string | null | undefined),
    createdAt: toIso(data.createdAt),
    fulfilledAt: toIso(data.fulfilledAt),
  };
}

function toDisputeDoc(id: string, data: Record<string, unknown>): DisputeDoc {
  const rawCategory = String(data.category ?? 'other');
  const category: DisputeCategory =
    rawCategory === 'missing_votes' ||
    rawCategory === 'double_charge' ||
    rawCategory === 'payout_issue' ||
    rawCategory === 'fraud_report'
      ? rawCategory
      : 'other';

  const rawStatus = String(data.status ?? 'open');
  const status: DisputeStatus =
    rawStatus === 'investigating' || rawStatus === 'resolved' || rawStatus === 'rejected'
      ? rawStatus
      : 'open';

  const rawResolution = normalizeOptional(data.resolution as string | null | undefined);
  const resolution: DisputeResolution | null =
    rawResolution === 'votes_credited' ||
    rawResolution === 'already_fulfilled' ||
    rawResolution === 'provider_failed' ||
    rawResolution === 'refund_guided' ||
    rawResolution === 'payout_adjusted' ||
    rawResolution === 'invalid_claim' ||
    rawResolution === 'other'
      ? rawResolution
      : null;

  return {
    id,
    refCode: String(data.refCode ?? `DSP-${id.slice(0, 4).toUpperCase()}`),
    category,
    status,
    subject: String(data.subject ?? ''),
    description: String(data.description ?? ''),
    eventId: normalizeOptional(data.eventId as string | null | undefined),
    eventTitle: normalizeOptional(data.eventTitle as string | null | undefined),
    transactionId: normalizeOptional(data.transactionId as string | null | undefined),
    payoutId: normalizeOptional(data.payoutId as string | null | undefined),
    phoneLast4: normalizeOptional(data.phoneLast4 as string | null | undefined),
    reporterName: normalizeOptional(data.reporterName as string | null | undefined),
    reporterContact: normalizeOptional(data.reporterContact as string | null | undefined),
    resolution,
    resolutionNote: normalizeOptional(data.resolutionNote as string | null | undefined),
    createdBy: String(data.createdBy ?? ''),
    resolvedBy: normalizeOptional(data.resolvedBy as string | null | undefined),
    resolvedAt: toIso(data.resolvedAt),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

/**
 * Pure 4-way mathematical integrity evaluator comparing event vote counters,
 * contestant totals, immutable vote records, fulfilled transactions, and ledger gross revenue.
 */
export function evaluateEventIntegrity(input: EventIntegrityInput): {
  isVerified: boolean;
  discrepancies: string[];
} {
  const discrepancies: string[] = [];

  if (input.eventTotalVotes !== input.contestantsVotesSum) {
    discrepancies.push(
      `Event totalVotes (${input.eventTotalVotes}) does not match contestants sum (${input.contestantsVotesSum}).`,
    );
  }

  if (input.contestantsVotesSum !== input.voteRecordsSum) {
    discrepancies.push(
      `Contestants sum (${input.contestantsVotesSum}) does not match vote records sum (${input.voteRecordsSum}).`,
    );
  }

  if (input.voteRecordsSum !== input.fulfilledTxVotesSum) {
    discrepancies.push(
      `Vote records sum (${input.voteRecordsSum}) does not match fulfilled transactions sum (${input.fulfilledTxVotesSum}).`,
    );
  }

  if (input.voteRecordsRevenueFcfa !== input.ledgerGrossRevenueFcfa) {
    discrepancies.push(
      `Vote records revenue (${input.voteRecordsRevenueFcfa} FCFA) does not match commission ledger gross (${input.ledgerGrossRevenueFcfa} FCFA).`,
    );
  }

  return {
    isVerified: discrepancies.length === 0,
    discrepancies,
  };
}

export async function searchPaymentTransactions(params: {
  query?: string;
  eventId?: string;
  status?: 'all' | TransactionStatus;
  limit?: number;
}): Promise<AdminTransactionView[]> {
  const db = getFirebaseAdminFirestore();
  const limit = Math.min(100, Math.max(1, Math.round(params.limit ?? 50)));
  const rawQuery = params.query?.trim() ?? '';
  const eventId = params.eventId?.trim() ?? '';
  const statusFilter = params.status ?? 'all';
  const fetchLimit = rawQuery ? Math.max(limit * 3, 120) : Math.max(limit, 50);

  let baseQuery: FirebaseFirestore.Query = db.collection('paymentTransactions');
  if (eventId) {
    baseQuery = baseQuery.where('eventId', '==', eventId);
  }
  baseQuery = baseQuery.orderBy('createdAt', 'desc').limit(fetchLimit);

  const exactLookupEligible =
    rawQuery.length >= 6 && !/\s/.test(rawQuery) && !rawQuery.includes('/');

  const [listSnap, exactDocSnap, providerSnap] = await Promise.all([
    baseQuery.get(),
    exactLookupEligible
      ? db.collection('paymentTransactions').doc(rawQuery).get()
      : Promise.resolve(null),
    exactLookupEligible
      ? db
          .collection('paymentTransactions')
          .where('providerRef', '==', rawQuery)
          .limit(1)
          .get()
      : Promise.resolve(null),
  ]);

  const byId = new Map<string, AdminTransactionView>();

  for (const doc of listSnap.docs) {
    byId.set(doc.id, toAdminTransactionView(doc.id, doc.data()));
  }
  if (exactDocSnap?.exists) {
    byId.set(exactDocSnap.id, toAdminTransactionView(exactDocSnap.id, exactDocSnap.data() ?? {}));
  }
  if (providerSnap && !providerSnap.empty) {
    const doc = providerSnap.docs[0];
    byId.set(doc.id, toAdminTransactionView(doc.id, doc.data()));
  }

  let items = Array.from(byId.values());

  if (eventId) {
    items = items.filter((item) => item.eventId === eventId);
  }

  if (statusFilter !== 'all') {
    items = items.filter((item) => item.status === statusFilter);
  }

  if (rawQuery) {
    const needle = rawQuery.toLowerCase();
    items = items.filter((item) =>
      [
        item.id,
        item.providerRef ?? '',
        item.externalRef ?? '',
        item.phoneLast4,
        item.contestantName,
        item.voterName ?? '',
        item.eventTitle,
      ].some((field) => field.toLowerCase().includes(needle)),
    );
  }

  items.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
  return items.slice(0, limit);
}

export async function reconcileTransactionAsAdmin(
  transactionId: string,
  actor: SessionUser,
): Promise<{ statusView: VoteTransactionStatusView }> {
  const statusView = await syncVoteTransactionStatus(transactionId, true);

  const db = getFirebaseAdminFirestore();
  await db.collection('auditLogs').add({
    action: 'admin.transaction.reconciled',
    actorUid: actor.uid,
    actorRole: actor.role,
    targetType: 'transaction',
    targetId: transactionId,
    details: {
      status: statusView.status,
      votes: statusView.votes,
      amountFcfa: statusView.amountFcfa,
      paymentMethod: statusView.paymentMethod,
    },
    createdAt: FieldValue.serverTimestamp(),
  });

  revalidateAdminOverviewCache();
  return { statusView };
}

export async function verifyEventIntegrity(eventId: string): Promise<EventIntegrityReport> {
  const db = getFirebaseAdminFirestore();

  const [event, contestants, votesSnap, ledgerSnap, txSnap] = await Promise.all([
    getEventById(eventId),
    listEventContestants(eventId),
    db.collection('votes').where('eventId', '==', eventId).select('votes', 'amountFcfa').get(),
    db
      .collection('commissionLedger')
      .where('eventId', '==', eventId)
      .select('grossAmountFcfa')
      .get(),
    db
      .collection('paymentTransactions')
      .where('eventId', '==', eventId)
      .select('status', 'votes')
      .get(),
  ]);

  if (!event) {
    throw new Error('EVENT_NOT_FOUND');
  }

  const eventTotalVotes = Number(event.totalVotes ?? 0);
  const contestantsVotesSum = contestants.reduce((sum, c) => sum + Number(c.votes ?? 0), 0);

  let voteRecordsSum = 0;
  let voteRecordsRevenueFcfa = 0;
  for (const doc of votesSnap.docs) {
    const data = doc.data();
    voteRecordsSum += Number(data.votes ?? 0);
    voteRecordsRevenueFcfa += Number(data.amountFcfa ?? 0);
  }

  let ledgerGrossRevenueFcfa = 0;
  for (const doc of ledgerSnap.docs) {
    ledgerGrossRevenueFcfa += Number(doc.data().grossAmountFcfa ?? 0);
  }

  let fulfilledTxCount = 0;
  let pendingTxCount = 0;
  let failedTxCount = 0;
  let fulfilledTxVotesSum = 0;
  for (const doc of txSnap.docs) {
    const data = doc.data();
    const status = String(data.status ?? 'pending');
    if (status === 'fulfilled') {
      fulfilledTxCount += 1;
      fulfilledTxVotesSum += Number(data.votes ?? 0);
    } else if (status === 'failed') {
      failedTxCount += 1;
    } else {
      pendingTxCount += 1;
    }
  }

  const evaluation = evaluateEventIntegrity({
    eventTotalVotes,
    contestantsVotesSum,
    voteRecordsSum,
    fulfilledTxVotesSum,
    voteRecordsRevenueFcfa,
    ledgerGrossRevenueFcfa,
  });

  return {
    eventId: event.id,
    eventTitle: event.title,
    eventSlug: event.slug,
    contestantCount: contestants.length,
    voteRecordCount: votesSnap.size,
    eventTotalVotes,
    contestantsVotesSum,
    voteRecordsSum,
    fulfilledTxVotesSum,
    voteRecordsRevenueFcfa,
    ledgerGrossRevenueFcfa,
    fulfilledTxCount,
    pendingTxCount,
    failedTxCount,
    isVerified: evaluation.isVerified,
    discrepancies: evaluation.discrepancies,
    checkedAt: new Date().toISOString(),
  };
}

const loadDisputesCached = unstable_cache(
  async (limitCount: number): Promise<DisputeDoc[]> => {
    const snap = await getFirebaseAdminFirestore()
      .collection('disputes')
      .orderBy('createdAt', 'desc')
      .limit(limitCount)
      .get();

    return snap.docs.map((doc) => toDisputeDoc(doc.id, doc.data()));
  },
  ['admin-disputes'],
  { revalidate: 60, tags: [ADMIN_OVERVIEW_TAG] },
);

export const listDisputes = cache(async (limitCount = 60): Promise<DisputeDoc[]> => {
  const safeLimit = Math.min(200, Math.max(1, Math.round(limitCount)));
  return loadDisputesCached(safeLimit);
});

export async function createDispute(
  input: z.infer<typeof createDisputeSchema>,
  actor: SessionUser,
): Promise<DisputeDoc> {
  const db = getFirebaseAdminFirestore();
  const eventId = normalizeOptional(input.eventId);
  const event = eventId ? await getCachedEventById(eventId).catch(() => null) : null;
  const refCode = `DSP-${randomBytes(2).toString('hex').toUpperCase()}`;

  const disputeRef = db.collection('disputes').doc();
  const auditRef = db.collection('auditLogs').doc();
  const nowIso = new Date().toISOString();

  const payload = {
    refCode,
    category: input.category,
    status: 'open' as DisputeStatus,
    subject: input.subject.trim(),
    description: input.description.trim(),
    eventId,
    eventTitle: event?.title ?? null,
    transactionId: normalizeOptional(input.transactionId),
    payoutId: normalizeOptional(input.payoutId),
    phoneLast4: normalizeOptional(input.phoneLast4),
    reporterName: normalizeOptional(input.reporterName),
    reporterContact: normalizeOptional(input.reporterContact),
    resolution: null as DisputeResolution | null,
    resolutionNote: null as string | null,
    createdBy: actor.uid,
    resolvedBy: null as string | null,
    resolvedAt: null as string | null,
  };

  await db.runTransaction(async (trx) => {
    trx.set(disputeRef, {
      ...payload,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    trx.set(auditRef, {
      action: 'dispute.created',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'dispute',
      targetId: disputeRef.id,
      details: {
        refCode,
        category: payload.category,
        subject: payload.subject,
        eventId: payload.eventId,
        transactionId: payload.transactionId,
      },
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  revalidateAdminOverviewCache();
  return toDisputeDoc(disputeRef.id, {
    ...payload,
    createdAt: nowIso,
    updatedAt: nowIso,
  });
}

export async function updateDispute(
  disputeId: string,
  input: z.infer<typeof updateDisputeSchema>,
  actor: SessionUser,
): Promise<DisputeDoc> {
  const db = getFirebaseAdminFirestore();
  const disputeRef = db.collection('disputes').doc(disputeId);
  const auditRef = db.collection('auditLogs').doc();
  const nowIso = new Date().toISOString();

  const updated = await db.runTransaction(async (trx) => {
    const snap = await trx.get(disputeRef);
    if (!snap.exists) {
      throw new Error('DISPUTE_NOT_FOUND');
    }

    const existing = snap.data() as Record<string, unknown>;
    const updates: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };

    const nextStatus = input.status ?? (String(existing.status ?? 'open') as DisputeStatus);
    if (input.status !== undefined) {
      updates.status = input.status;
    }
    if (input.resolution !== undefined) {
      updates.resolution = input.resolution;
    }
    if (input.resolutionNote !== undefined) {
      updates.resolutionNote = normalizeOptional(input.resolutionNote);
    }

    const isTerminal = nextStatus === 'resolved' || nextStatus === 'rejected';
    if (isTerminal) {
      updates.resolvedBy = actor.uid;
      updates.resolvedAt = FieldValue.serverTimestamp();
    }

    trx.update(disputeRef, updates);
    trx.set(auditRef, {
      action: 'dispute.updated',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'dispute',
      targetId: disputeId,
      details: {
        refCode: existing.refCode ?? null,
        previousStatus: existing.status ?? 'open',
        nextStatus,
        resolution:
          input.resolution !== undefined ? input.resolution : (existing.resolution ?? null),
      },
      createdAt: FieldValue.serverTimestamp(),
    });

    return toDisputeDoc(disputeId, {
      ...existing,
      ...updates,
      resolvedAt: isTerminal ? nowIso : existing.resolvedAt,
      updatedAt: nowIso,
    });
  });

  revalidateAdminOverviewCache();
  return updated;
}
