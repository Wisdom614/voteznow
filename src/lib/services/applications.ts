import { randomBytes } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { z } from 'zod';
import type { SessionUser } from '@/lib/auth/session';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import {
  getCachedEventById,
  getCachedEventBySlug,
} from '@/lib/services/competitions';
import { getOrganizerSettings } from '@/lib/services/organizer-settings';
import {
  ADMIN_OVERVIEW_TAG,
  revalidateAdminOverviewCache,
  revalidatePublicCompetitionCache,
} from '@/lib/services/public-cache';
import { isEventAcceptingApplications } from '@/lib/utils/event-lifecycle';
import type {
  ApplicationStatus,
  ContestantApplicationDocument,
  ContestantDocument,
  EventDocument,
} from '@/types/domain';
import type { createApplicationSchema, reviewApplicationSchema } from '@/validations/schemas';

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return (value.toDate() as Date).toISOString();
  }
  return null;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

function makeRefCode(): string {
  return `APP-${randomBytes(2).toString('hex').toUpperCase()}`;
}

function normalizePhoneDigits(value: string): string {
  const digits = value.replace(/\D+/g, '');
  if (digits.length === 9 && digits.startsWith('6')) return `237${digits}`;
  return digits;
}

function toApplicationDoc(
  id: string,
  data: Record<string, unknown>,
): ContestantApplicationDocument {
  const status: ApplicationStatus =
    data.status === 'approved' || data.status === 'rejected' ? data.status : 'pending';
  return {
    id,
    refCode: String(data.refCode ?? `APP-${id.slice(0, 4).toUpperCase()}`),
    eventId: String(data.eventId ?? ''),
    name: String(data.name ?? ''),
    slug: String(data.slug ?? ''),
    category: String(data.category ?? ''),
    bio: String(data.bio ?? ''),
    city: (data.city as string | null | undefined) ?? null,
    tagline: (data.tagline as string | null | undefined) ?? null,
    websiteUrl: (data.websiteUrl as string | null | undefined) ?? null,
    color: String(data.color ?? '#b76e59'),
    photoUrl: (data.photoUrl as string | null | undefined) ?? null,
    photoPublicId: (data.photoPublicId as string | null | undefined) ?? null,
    applicantPhone: String(data.applicantPhone ?? ''),
    applicantEmail: (data.applicantEmail as string | null | undefined) ?? null,
    status,
    assignedNumber: (data.assignedNumber as string | null | undefined) ?? null,
    approvedContestantId: (data.approvedContestantId as string | null | undefined) ?? null,
    rejectionReason: (data.rejectionReason as string | null | undefined) ?? null,
    reviewedBy: (data.reviewedBy as string | null | undefined) ?? null,
    reviewedAt: toIso(data.reviewedAt),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function nextAvailableNumber(existingNumbers: string[]): string {
  let maxNum = 0;
  for (const raw of existingNumbers) {
    const parsed = parseInt(String(raw).replace(/\D+/g, ''), 10);
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return String(maxNum + 1).padStart(2, '0');
}

const loadEventApplicationsCached = unstable_cache(
  async (eventId: string): Promise<ContestantApplicationDocument[]> => {
    const snapshot = await getFirebaseAdminFirestore()
      .collection('events')
      .doc(eventId)
      .collection('applications')
      .orderBy('createdAt', 'desc')
      .limit(200)
      .get();

    const docs = snapshot.docs.map((doc) => toApplicationDoc(doc.id, doc.data()));
    return docs.sort((a, b) => {
      const aMs = a.createdAt ? Date.parse(a.createdAt) : 0;
      const bMs = b.createdAt ? Date.parse(b.createdAt) : 0;
      return bMs - aMs;
    });
  },
  ['event-applications'],
  { revalidate: 60, tags: [ADMIN_OVERVIEW_TAG] },
);

export const listEventApplications = cache(
  async (eventId: string): Promise<ContestantApplicationDocument[]> => {
    return loadEventApplicationsCached(eventId);
  },
);

export async function submitContestantApplication(
  eventIdOrSlug: string,
  input: z.infer<typeof createApplicationSchema>,
): Promise<{
  application: ContestantApplicationDocument;
  event: EventDocument;
  organizerWhatsappPhone: string | null;
}> {
  const event =
    (await getCachedEventBySlug(eventIdOrSlug)) ?? (await getCachedEventById(eventIdOrSlug));
  if (!event) {
    throw new Error('EVENT_NOT_FOUND');
  }
  if (!isEventAcceptingApplications(event)) {
    throw new Error('APPLICATIONS_CLOSED');
  }

  const db = getFirebaseAdminFirestore();
  const appsRef = db.collection('events').doc(event.id).collection('applications');

  const normalizedPhone = normalizePhoneDigits(input.applicantPhone);
  const normalizedName = input.name.trim().toLowerCase();

  const existingPending = await appsRef.where('status', '==', 'pending').limit(150).get();
  if (existingPending.size >= 150) {
    throw new Error('APPLICATIONS_QUEUE_FULL');
  }
  let pendingForPhone = 0;
  const isDuplicate = existingPending.docs.some((doc) => {
    const data = doc.data() as Record<string, unknown>;
    const samePhone = normalizePhoneDigits(String(data.applicantPhone ?? '')) === normalizedPhone;
    if (samePhone) pendingForPhone += 1;
    return samePhone && String(data.name ?? '').trim().toLowerCase() === normalizedName;
  });
  if (isDuplicate || pendingForPhone >= 2) {
    throw new Error('DUPLICATE_PENDING');
  }

  const refCode = makeRefCode();
  const appRef = appsRef.doc();
  const auditRef = db.collection('auditLogs').doc();
  const baseSlug = slugify(input.name) || refCode.toLowerCase();

  const payload = {
    refCode,
    eventId: event.id,
    name: input.name.trim(),
    slug: baseSlug,
    category: input.category.trim(),
    bio: input.bio.trim(),
    city: input.city?.trim() || null,
    tagline: input.tagline?.trim() || null,
    websiteUrl: input.websiteUrl ?? null,
    color: input.color || '#b76e59',
    photoUrl: input.photoUrl ?? null,
    photoPublicId: input.photoPublicId ?? null,
    applicantPhone: input.applicantPhone.trim(),
    applicantEmail: input.applicantEmail ?? null,
    status: 'pending' as ApplicationStatus,
    assignedNumber: null,
    approvedContestantId: null,
    rejectionReason: null,
    reviewedBy: null,
    reviewedAt: null,
  };

  await db.runTransaction(async (trx) => {
    trx.set(appRef, {
      ...payload,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    trx.set(auditRef, {
      action: 'application.submitted',
      actorUid: 'public_applicant',
      targetType: 'application',
      targetId: appRef.id,
      details: { eventId: event.id, refCode, name: payload.name, category: payload.category },
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  let organizerWhatsappPhone =
    event.applicationWhatsappPhone?.trim() || event.supportPhone?.trim() || null;
  if (!organizerWhatsappPhone && event.organizerId) {
    const settings = await getOrganizerSettings(event.organizerId).catch(() => null);
    organizerWhatsappPhone = settings?.whatsappPhone?.trim() || null;
  }

  const nowIso = new Date().toISOString();
  revalidateAdminOverviewCache();
  return {
    application: {
      id: appRef.id,
      ...payload,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    event,
    organizerWhatsappPhone,
  };
}

export async function reviewContestantApplication(
  eventId: string,
  applicationId: string,
  decision: z.infer<typeof reviewApplicationSchema>,
  actor: SessionUser,
): Promise<{
  application: ContestantApplicationDocument;
  contestant: ContestantDocument | null;
}> {
  const db = getFirebaseAdminFirestore();
  const eventRef = db.collection('events').doc(eventId);
  const appRef = eventRef.collection('applications').doc(applicationId);
  const contestantsCol = eventRef.collection('contestants');
  const auditRef = db.collection('auditLogs').doc();

  const result = await db.runTransaction(async (trx) => {
    const [eventSnap, appSnap] = await Promise.all([
      trx.get(eventRef),
      trx.get(appRef),
    ]);

    if (!eventSnap.exists) throw new Error('EVENT_NOT_FOUND');
    if (!appSnap.exists) throw new Error('APPLICATION_NOT_FOUND');

    const eventData = eventSnap.data() as Record<string, unknown>;
    if (actor.role !== 'super_admin' && eventData.organizerId !== actor.uid) {
      throw new Error('FORBIDDEN');
    }

    const appData = appSnap.data() as Record<string, unknown>;
    if (appData.status !== 'pending') {
      throw new Error('ALREADY_REVIEWED');
    }

    const nowIso = new Date().toISOString();

    if (decision.action === 'reject') {
      const reason = decision.rejectionReason?.trim() || null;
      trx.update(appRef, {
        status: 'rejected',
        rejectionReason: reason,
        reviewedBy: actor.uid,
        reviewedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      trx.set(auditRef, {
        action: 'application.rejected',
        actorUid: actor.uid,
        actorRole: actor.role,
        targetType: 'application',
        targetId: applicationId,
        details: { eventId, name: appData.name ?? null, reason },
        createdAt: FieldValue.serverTimestamp(),
      });

      return {
        application: toApplicationDoc(applicationId, {
          ...appData,
          status: 'rejected',
          rejectionReason: reason,
          reviewedBy: actor.uid,
          reviewedAt: nowIso,
          updatedAt: nowIso,
        }),
        contestant: null,
      };
    }

    const existingSnap = await trx.get(contestantsCol);
    const existingNumbers = existingSnap.docs.map((d) => String(d.data().number ?? ''));
    const existingSlugs = new Set(existingSnap.docs.map((d) => String(d.data().slug ?? '')));

    const assignedNumber =
      decision.assignedNumber?.trim() || nextAvailableNumber(existingNumbers);
    const rawSlug = String(appData.slug ?? slugify(String(appData.name ?? ''))) || 'contestant';
    const finalSlug = existingSlugs.has(rawSlug) ? `${rawSlug}-${assignedNumber}` : rawSlug;

    const contestantRef = contestantsCol.doc();
    const contestantPayload: Omit<ContestantDocument, 'id'> = {
      eventId,
      slug: finalSlug,
      name: String(appData.name ?? ''),
      number: assignedNumber,
      category: String(appData.category ?? 'Finalist'),
      bio: String(appData.bio ?? ''),
      city: (appData.city as string | null | undefined) ?? null,
      tagline: (appData.tagline as string | null | undefined) ?? null,
      websiteUrl: (appData.websiteUrl as string | null | undefined) ?? null,
      color: String(appData.color ?? '#b76e59'),
      photoUrl: (appData.photoUrl as string | null | undefined) ?? null,
      photoPublicId: (appData.photoPublicId as string | null | undefined) ?? null,
      userId: null,
      votes: 0,
    };

    trx.set(contestantRef, {
      ...contestantPayload,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    trx.update(eventRef, {
      contestantCount: FieldValue.increment(1),
      updatedAt: FieldValue.serverTimestamp(),
    });
    trx.update(appRef, {
      status: 'approved',
      assignedNumber,
      approvedContestantId: contestantRef.id,
      reviewedBy: actor.uid,
      reviewedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    trx.set(auditRef, {
      action: 'application.approved',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'application',
      targetId: applicationId,
      details: {
        eventId,
        contestantId: contestantRef.id,
        name: contestantPayload.name,
        assignedNumber,
      },
      createdAt: FieldValue.serverTimestamp(),
    });

    return {
      application: toApplicationDoc(applicationId, {
        ...appData,
        status: 'approved',
        assignedNumber,
        approvedContestantId: contestantRef.id,
        reviewedBy: actor.uid,
        reviewedAt: nowIso,
        updatedAt: nowIso,
      }),
      contestant: {
        id: contestantRef.id,
        ...contestantPayload,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    };
  });

  if (result.contestant) {
    revalidatePublicCompetitionCache();
  } else {
    revalidateAdminOverviewCache();
  }

  return result;
}
