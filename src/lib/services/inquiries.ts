import { FieldValue } from 'firebase-admin/firestore';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { SessionUser } from '@/lib/auth/session';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import {
  ADMIN_OVERVIEW_TAG,
  revalidateAdminOverviewCache,
} from '@/lib/services/public-cache';

export type InquiryStatus = 'new' | 'reviewed' | 'resolved';

export interface InquiryDoc {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  topic: string;
  eventDate: string | null;
  message: string;
  status: InquiryStatus;
  reviewedBy: string | null;
  createdAt: string | null;
}

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return (value.toDate() as Date).toISOString();
  }
  return null;
}

function toInquiryDoc(id: string, data: Record<string, unknown>): InquiryDoc {
  const rawStatus = String(data.status ?? 'new');
  const status: InquiryStatus =
    rawStatus === 'reviewed' || rawStatus === 'resolved' ? rawStatus : 'new';

  return {
    id,
    name: String(data.name ?? 'Sender'),
    email: String(data.email ?? ''),
    phone: typeof data.phone === 'string' && data.phone.trim() ? data.phone : null,
    topic: String(data.topic ?? 'other'),
    eventDate: typeof data.eventDate === 'string' && data.eventDate.trim() ? data.eventDate : null,
    message: String(data.message ?? ''),
    status,
    reviewedBy: typeof data.reviewedBy === 'string' ? data.reviewedBy : null,
    createdAt: toIso(data.createdAt),
  };
}

const loadInquiriesCached = unstable_cache(
  async (maxItems: number): Promise<InquiryDoc[]> => {
    const snap = await getFirebaseAdminFirestore()
      .collection('inquiries')
      .orderBy('createdAt', 'desc')
      .limit(maxItems)
      .get();

    return snap.docs
      .map((doc) => toInquiryDoc(doc.id, doc.data()))
      .sort((a, b) => Date.parse(b.createdAt ?? '0') - Date.parse(a.createdAt ?? '0'));
  },
  ['admin-inquiries'],
  { revalidate: 60, tags: [ADMIN_OVERVIEW_TAG] },
);

export const listInquiries = cache(async (maxItems = 30): Promise<InquiryDoc[]> => {
  return loadInquiriesCached(maxItems);
});

export async function updateInquiryStatus(
  inquiryId: string,
  status: InquiryStatus,
  actor: SessionUser,
): Promise<InquiryDoc> {
  const db = getFirebaseAdminFirestore();
  const ref = db.collection('inquiries').doc(inquiryId);
  const auditRef = db.collection('auditLogs').doc();

  const updated = await db.runTransaction(async (trx) => {
    const snap = await trx.get(ref);
    if (!snap.exists) {
      throw new Error('INQUIRY_NOT_FOUND');
    }

    const existing = snap.data() as Record<string, unknown>;
    trx.update(ref, {
      status,
      reviewedBy: actor.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
    trx.set(auditRef, {
      action: 'inquiry.status.updated',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'user',
      targetId: inquiryId,
      details: {
        inquiryId,
        previousStatus: existing.status ?? 'new',
        nextStatus: status,
        topic: existing.topic ?? 'other',
      },
      createdAt: FieldValue.serverTimestamp(),
    });

    return toInquiryDoc(inquiryId, {
      ...existing,
      status,
      reviewedBy: actor.uid,
    });
  });

  revalidateAdminOverviewCache();
  return updated;
}
