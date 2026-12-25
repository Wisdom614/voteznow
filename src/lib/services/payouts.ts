import { FieldValue } from 'firebase-admin/firestore';
import type { z } from 'zod';
import type { SessionUser } from '@/lib/auth/session';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import type { createPayoutRequestSchema, updatePayoutStatusSchema } from '@/validations/schemas';
import type { PaymentMethod } from './voting';

export type PayoutStatus = 'pending' | 'approved' | 'settled' | 'on_hold';

export interface PayoutRequestDoc {
  id: string;
  eventId: string;
  eventTitle: string;
  organizerId: string;
  organizerName: string;
  amountFcfa: number;
  channel: PaymentMethod;
  phoneLast4: string;
  accountName: string | null;
  status: PayoutStatus;
  note: string | null;
  reviewedBy: string | null;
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

function toPayoutDoc(id: string, data: Record<string, unknown>): PayoutRequestDoc {
  return {
    id,
    eventId: String(data.eventId ?? ''),
    eventTitle: String(data.eventTitle ?? 'Event'),
    organizerId: String(data.organizerId ?? ''),
    organizerName: String(data.organizerName ?? 'Organiser'),
    amountFcfa: Number(data.amountFcfa ?? 0),
    channel: data.channel === 'orange' ? 'orange' : 'mtn',
    phoneLast4: String(data.phoneLast4 ?? ''),
    accountName: (data.accountName as string | null) ?? null,
    status: (data.status as PayoutStatus) ?? 'pending',
    note: (data.note as string | null) ?? null,
    reviewedBy: (data.reviewedBy as string | null) ?? null,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function listPayoutRequests(organizerId?: string): Promise<PayoutRequestDoc[]> {
  const db = getFirebaseAdminFirestore();
  let query: FirebaseFirestore.Query = db.collection('payoutRequests');
  if (organizerId) {
    query = query.where('organizerId', '==', organizerId);
  }

  const snap = await query.limit(100).get();
  const items = snap.docs.map((doc) => toPayoutDoc(doc.id, doc.data()));
  return items.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
}

export async function getPlatformFinanceSummary(): Promise<PlatformFinanceSummary> {
  const db = getFirebaseAdminFirestore();
  const [ledgerSnap, payoutsSnap] = await Promise.all([
    db.collection('commissionLedger').get(),
    db.collection('payoutRequests').get(),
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
    if (data.status === 'settled') {
      settledPayoutsFcfa += amount;
    } else if (data.status === 'pending' || data.status === 'approved' || data.status === 'on_hold') {
      pendingPayoutsFcfa += amount;
      if (data.status === 'pending' || data.status === 'approved') {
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
}

export async function getOrganizerFinanceSummary(
  organizerId?: string,
): Promise<OrganizerFinanceSummary> {
  const db = getFirebaseAdminFirestore();
  const ledgerQuery = organizerId
    ? db.collection('commissionLedger').where('organizerId', '==', organizerId)
    : db.collection('commissionLedger');
  const payoutQuery = organizerId
    ? db.collection('payoutRequests').where('organizerId', '==', organizerId)
    : db.collection('payoutRequests');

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
    if (data.status === 'settled') {
      settledPayoutsFcfa += amount;
    } else {
      pendingPayoutsFcfa += amount;
    }
  }

  return {
    grossRevenueFcfa,
    platformFeesFcfa,
    netEarnedFcfa,
    pendingPayoutsFcfa,
    settledPayoutsFcfa,
    availableBalanceFcfa: Math.max(0, netEarnedFcfa - pendingPayoutsFcfa - settledPayoutsFcfa),
  };
}

export async function createPayoutRequest(
  input: z.infer<typeof createPayoutRequestSchema>,
  actor: SessionUser,
): Promise<PayoutRequestDoc> {
  const db = getFirebaseAdminFirestore();
  const eventSnap = await db.collection('events').doc(input.eventId).get();
  if (!eventSnap.exists) {
    throw new Error('EVENT_NOT_FOUND');
  }

  const eventData = eventSnap.data() as Record<string, unknown>;
  const eventOrganizerId = String(eventData.organizerId ?? '');

  if (actor.role !== 'super_admin' && eventOrganizerId !== actor.uid) {
    throw new Error('FORBIDDEN');
  }

  const summary = await getOrganizerFinanceSummary(eventOrganizerId);
  if (input.amountFcfa > summary.availableBalanceFcfa) {
    throw new Error('INSUFFICIENT_BALANCE');
  }

  let resolvedAccountName = input.accountName?.trim() || null;
  if (!resolvedAccountName && eventOrganizerId) {
    const settingsSnap = await db.collection('organizerSettings').doc(eventOrganizerId).get();
    if (settingsSnap.exists) {
      const saved = settingsSnap.data()?.payoutAccountName;
      if (typeof saved === 'string' && saved.trim()) {
        resolvedAccountName = saved.trim();
      }
    }
  }

  const payoutRef = db.collection('payoutRequests').doc();
  const auditRef = db.collection('auditLogs').doc();
  const nowIso = new Date().toISOString();

  const payload = {
    eventId: input.eventId,
    eventTitle: String(eventData.title ?? 'Event'),
    organizerId: eventOrganizerId,
    organizerName: String(eventData.organizerName ?? actor.displayName ?? actor.email ?? 'Organiser'),
    amountFcfa: input.amountFcfa,
    channel: input.channel,
    phoneLast4: input.phoneNumber.slice(-4),
    accountName: resolvedAccountName,
    status: 'pending' as PayoutStatus,
    note: input.note?.trim() || null,
    reviewedBy: null,
  };

  await db.runTransaction(async (trx) => {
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
      },
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  return {
    id: payoutRef.id,
    ...payload,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function updatePayoutStatus(
  payoutId: string,
  input: z.infer<typeof updatePayoutStatusSchema>,
  actor: SessionUser,
): Promise<PayoutRequestDoc> {
  const db = getFirebaseAdminFirestore();
  const payoutRef = db.collection('payoutRequests').doc(payoutId);
  const auditRef = db.collection('auditLogs').doc();

  return db.runTransaction(async (trx) => {
    const snap = await trx.get(payoutRef);
    if (!snap.exists) {
      throw new Error('PAYOUT_NOT_FOUND');
    }

    const existing = snap.data() as Record<string, unknown>;
    const nextNote = input.note !== undefined ? input.note?.trim() || null : (existing.note ?? null);

    trx.update(payoutRef, {
      status: input.status,
      note: nextNote,
      reviewedBy: actor.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });

    trx.set(auditRef, {
      action: 'payout.status.updated',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'event',
      targetId: String(existing.eventId ?? payoutId),
      details: {
        payoutId,
        previousStatus: existing.status ?? null,
        nextStatus: input.status,
        amountFcfa: existing.amountFcfa ?? 0,
      },
      createdAt: FieldValue.serverTimestamp(),
    });

    return toPayoutDoc(payoutId, {
      ...existing,
      status: input.status,
      note: nextNote,
      reviewedBy: actor.uid,
      updatedAt: new Date().toISOString(),
    });
  });
}
