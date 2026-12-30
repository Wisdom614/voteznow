import { FieldValue } from 'firebase-admin/firestore';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { z } from 'zod';
import type {
  ActiveCompetitionPointer,
  ContestantDocument,
  EventDocument,
} from '@/types/domain';
import type { SessionUser } from '@/lib/auth/session';
import { DEFAULT_PRICE_PER_VOTE_FCFA } from '@/lib/constants/voting-packages';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import {
  ADMIN_OVERVIEW_TAG,
  PUBLIC_COMPETITION_TAG,
  revalidatePublicCompetitionCache,
} from '@/lib/services/public-cache';
import { normalizeColorPalette } from '@/lib/theme/color-palette';
import { isStopDatePassed, resolveOfficialWinners } from '@/lib/utils/event-lifecycle';
import type {
  createContestantSchema,
  createEventSchema,
  eventWinnersActionSchema,
  updateContestantSchema,
  updateEventSchema,
} from '@/validations/schemas';

const ACTIVE_DOC_PATH = 'platform/activeCompetition';

function serializeTimestamps<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;

  if ('toDate' in value && typeof (value as { toDate?: unknown }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString() as unknown as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => serializeTimestamps(item)) as unknown as T;
  }

  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    out[key] = serializeTimestamps(entry);
  }
  return out as T;
}

function toEventDocument(id: string, data: Record<string, unknown>): EventDocument {
  const mode = data.contestantRegistrationMode === 'self_apply' ? 'self_apply' : 'manual';
  return serializeTimestamps({
    ...(data as Omit<EventDocument, 'id'>),
    colorPalette: normalizeColorPalette(data.colorPalette),
    contestantRegistrationMode: mode,
    applicationWhatsappPhone: (data.applicationWhatsappPhone as string | null | undefined) ?? null,
    votingStartsAt: (data.votingStartsAt as string | null | undefined) ?? null,
    votingPaused: Boolean(data.votingPaused),
    votingClosedAt: (data.votingClosedAt as string | null | undefined) ?? null,
    winnersAnnouncedAt: (data.winnersAnnouncedAt as string | null | undefined) ?? null,
    winnerAnnouncementNote: (data.winnerAnnouncementNote as string | null | undefined) ?? null,
    winnerDisplayMode: data.winnerDisplayMode === 'champion' ? 'champion' : 'podium',
    announcedWinnerIds: Array.isArray(data.announcedWinnerIds)
      ? data.announcedWinnerIds.map(String)
      : [],
    id,
  });
}

function toContestantDocument(id: string, data: Record<string, unknown>): ContestantDocument {
  return serializeTimestamps({
    ...(data as Omit<ContestantDocument, 'id'>),
    id,
  });
}

function timestampToMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === 'object' && 'toMillis' in value && typeof value.toMillis === 'function') {
    return value.toMillis() as number;
  }
  return 0;
}

const loadActiveCompetitionCached = unstable_cache(
  async (): Promise<{
    pointer: ActiveCompetitionPointer | null;
    event: EventDocument | null;
  }> => {
    const db = getFirebaseAdminFirestore();
    const pointerSnap = await db.doc(ACTIVE_DOC_PATH).get();

    if (!pointerSnap.exists) {
      return { pointer: null, event: null };
    }

    const pointer = serializeTimestamps(pointerSnap.data() as ActiveCompetitionPointer);
    if (!pointer.eventId) {
      return { pointer, event: null };
    }

    const eventSnap = await db.collection('events').doc(pointer.eventId).get();
    if (!eventSnap.exists) {
      return { pointer, event: null };
    }

    return {
      pointer,
      event: toEventDocument(eventSnap.id, eventSnap.data() ?? {}),
    };
  },
  ['active-competition-doc'],
  { revalidate: 180, tags: [PUBLIC_COMPETITION_TAG] },
);

export const getActiveCompetition = cache(async () => {
  return loadActiveCompetitionCached();
});

export async function getEventById(eventId: string): Promise<EventDocument | null> {
  const snap = await getFirebaseAdminFirestore().collection('events').doc(eventId).get();
  if (!snap.exists) return null;
  return toEventDocument(snap.id, snap.data() ?? {});
}

export async function getEventBySlug(slug: string): Promise<EventDocument | null> {
  const snapshot = await getFirebaseAdminFirestore()
    .collection('events')
    .where('slug', '==', slug)
    .limit(1)
    .get();

  if (snapshot.empty) return null;
  const doc = snapshot.docs[0];
  return toEventDocument(doc.id, doc.data());
}

const loadEventsCached = unstable_cache(
  async (organizerKey: string): Promise<EventDocument[]> => {
    const db = getFirebaseAdminFirestore();
    let query: FirebaseFirestore.Query = db.collection('events');

    if (organizerKey) {
      query = query.where('organizerId', '==', organizerKey);
    }

    const snapshot = await query.orderBy('updatedAt', 'desc').limit(100).get();
    const items = snapshot.docs.map((doc) => toEventDocument(doc.id, doc.data()));

    return items.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
  },
  ['events-list'],
  { revalidate: 60, tags: [ADMIN_OVERVIEW_TAG, PUBLIC_COMPETITION_TAG] },
);

export const listEvents = cache(async (organizerId?: string): Promise<EventDocument[]> => {
  return loadEventsCached(organizerId ?? '');
});

/**
 * Resolves an event by slug from the cached events list (0 Firestore reads on cache hits and 404 scans).
 */
export async function getCachedEventBySlug(slug: string): Promise<EventDocument | null> {
  const normalized = slug.trim();
  if (!normalized) return null;
  const events = await listEvents();
  return events.find((event) => event.slug === normalized) ?? null;
}

/**
 * Resolves an event by ID from the cached events list (0 Firestore reads on cache hits and 404 scans).
 */
export async function getCachedEventById(eventId: string): Promise<EventDocument | null> {
  const normalized = eventId.trim();
  if (!normalized) return null;
  const events = await listEvents();
  return events.find((event) => event.id === normalized) ?? null;
}

export async function createDraftEvent(
  input: z.infer<typeof createEventSchema>,
  actor: SessionUser,
): Promise<EventDocument> {
  const db = getFirebaseAdminFirestore();
  const eventRef = db.collection('events').doc();
  const auditRef = db.collection('auditLogs').doc();

  const eventData: Omit<EventDocument, 'id'> = {
    slug: input.slug,
    title: input.title,
    organizerId: actor.uid,
    organizerName: input.organizerName,
    description: input.description,
    template: input.template,
    colorPalette: input.colorPalette ? normalizeColorPalette(input.colorPalette) : null,
    votingMode: input.votingMode,
    pricePerVoteFcfa: input.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA,
    resultVisibility: input.resultVisibility,
    commercialModel:
      actor.role === 'super_admin' ? input.commercialModel : 'revenue_share',
    status: 'draft',
    published: false,
    coverImageUrl: input.coverImageUrl ?? null,
    heroVisualMode: input.heroVisualMode ?? 'stage',
    logoMode: input.logoMode ?? 'letter',
    logoUrl: input.logoUrl ?? null,
    logoLetters: input.logoLetters ?? null,
    defaultLanguage: input.defaultLanguage ?? 'auto',
    supportEmail: input.supportEmail ?? null,
    supportPhone: input.supportPhone ?? null,
    contestantRegistrationMode: input.contestantRegistrationMode ?? 'manual',
    applicationWhatsappPhone: input.applicationWhatsappPhone ?? null,
    heroKicker: input.heroKicker ?? null,
    ctaLabel: input.ctaLabel ?? null,
    votingStartsAt: input.votingStartsAt ?? null,
    votingPaused: Boolean(input.votingPaused),
    closesAt: input.closesAt ?? null,
    rules: input.rules,
    contestantCount: 0,
    totalVotes: 0,
  };

  await db.runTransaction(async (transaction) => {
    transaction.set(eventRef, {
      ...eventData,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    transaction.set(auditRef, {
      action: 'event.draft.created',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'event',
      targetId: eventRef.id,
      details: { title: input.title, slug: input.slug },
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  const nowIso = new Date().toISOString();
  revalidatePublicCompetitionCache();
  return { id: eventRef.id, ...eventData, createdAt: nowIso, updatedAt: nowIso };
}

export async function updateEventDetails(
  eventId: string,
  input: z.infer<typeof updateEventSchema>,
  actor: SessionUser,
): Promise<EventDocument> {
  const db = getFirebaseAdminFirestore();
  const eventRef = db.collection('events').doc(eventId);
  const auditRef = db.collection('auditLogs').doc();

  const result = await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(eventRef);
    if (!snap.exists) {
      throw new Error('EVENT_NOT_FOUND');
    }

    const existing = snap.data() as Record<string, unknown>;
    if (actor.role !== 'super_admin' && existing.organizerId !== actor.uid) {
      throw new Error('FORBIDDEN');
    }

    const updates: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };
    const changedKeys: string[] = [];

    const ADMIN_ONLY_EVENT_FIELDS = new Set(['commercialModel', 'published', 'status']);
    for (const [key, value] of Object.entries(input)) {
      if (value !== undefined) {
        if (actor.role !== 'super_admin' && ADMIN_ONLY_EVENT_FIELDS.has(key)) {
          continue;
        }
        updates[key] = value;
        changedKeys.push(key);
      }
    }

    transaction.update(eventRef, updates);
    transaction.set(auditRef, {
      action: 'event.updated',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'event',
      targetId: eventId,
      details: { changedKeys },
      createdAt: FieldValue.serverTimestamp(),
    });

    return toEventDocument(eventId, {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  });

  revalidatePublicCompetitionCache();
  return result;
}

/**
 * Enforces the VotezNow single-active-competition invariant transactionally.
 */
export async function activateCompetition(
  eventId: string,
  actor: SessionUser,
): Promise<EventDocument> {
  const db = getFirebaseAdminFirestore();
  const pointerRef = db.doc(ACTIVE_DOC_PATH);
  const eventRef = db.collection('events').doc(eventId);
  const competitionRef = db.collection('competitions').doc(eventId);
  const auditRef = db.collection('auditLogs').doc();

  const result = await db.runTransaction(async (transaction) => {
    const [pointerSnap, eventSnap] = await Promise.all([
      transaction.get(pointerRef),
      transaction.get(eventRef),
    ]);

    if (!eventSnap.exists) {
      throw new Error('EVENT_NOT_FOUND');
    }

    const currentPointer = pointerSnap.exists
      ? (pointerSnap.data() as ActiveCompetitionPointer)
      : null;

    if (currentPointer?.eventId && currentPointer.eventId !== eventId) {
      throw new Error('ANOTHER_COMPETITION_ACTIVE');
    }

    const eventData = eventSnap.data() ?? {};

    transaction.set(
      pointerRef,
      {
        eventId,
        competitionId: eventId,
        updatedBy: actor.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    transaction.set(
      competitionRef,
      {
        id: eventId,
        eventId,
        isActive: true,
        activatedBy: actor.uid,
        activatedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    transaction.update(eventRef, {
      status: 'active',
      published: true,
      updatedAt: FieldValue.serverTimestamp(),
    });

    transaction.set(auditRef, {
      action: 'competition.activated',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'competition',
      targetId: eventId,
      details: { title: eventData.title ?? null },
      createdAt: FieldValue.serverTimestamp(),
    });

    return toEventDocument(eventId, {
      ...eventData,
      status: 'active',
      published: true,
      updatedAt: new Date().toISOString(),
    });
  });

  revalidatePublicCompetitionCache();
  return result;
}

export async function closeCompetition(
  eventId: string,
  actor: SessionUser,
): Promise<EventDocument> {
  const db = getFirebaseAdminFirestore();
  const pointerRef = db.doc(ACTIVE_DOC_PATH);
  const eventRef = db.collection('events').doc(eventId);
  const competitionRef = db.collection('competitions').doc(eventId);
  const auditRef = db.collection('auditLogs').doc();

  const result = await db.runTransaction(async (transaction) => {
    const [pointerSnap, eventSnap] = await Promise.all([
      transaction.get(pointerRef),
      transaction.get(eventRef),
    ]);

    if (!eventSnap.exists) {
      throw new Error('EVENT_NOT_FOUND');
    }

    const eventData = eventSnap.data() ?? {};
    const currentPointer = pointerSnap.exists
      ? (pointerSnap.data() as ActiveCompetitionPointer)
      : null;

    if (currentPointer?.eventId === eventId) {
      transaction.set(
        pointerRef,
        {
          eventId: null,
          competitionId: null,
          updatedBy: actor.uid,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    }

    transaction.set(
      competitionRef,
      {
        id: eventId,
        eventId,
        isActive: false,
        closedBy: actor.uid,
        closedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    transaction.update(eventRef, {
      status: 'completed',
      updatedAt: FieldValue.serverTimestamp(),
    });

    transaction.set(auditRef, {
      action: 'competition.closed',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'competition',
      targetId: eventId,
      details: { title: eventData.title ?? null },
      createdAt: FieldValue.serverTimestamp(),
    });

    return toEventDocument(eventId, {
      ...eventData,
      status: 'completed',
      updatedAt: new Date().toISOString(),
    });
  });

  revalidatePublicCompetitionCache();
  return result;
}

/**
 * Counts pending Mobile Money transactions for an event using a server-side
 * aggregation query backed by the (eventId, status) composite index.
 */
export async function countPendingEventTransactions(eventId: string): Promise<number> {
  const db = getFirebaseAdminFirestore();
  const snapshot = await db
    .collection('paymentTransactions')
    .where('eventId', '==', eventId)
    .where('status', '==', 'pending')
    .count()
    .get();
  return snapshot.data().count;
}

/**
 * Manages voting close/reopen and official winner announcement transitions transactionally.
 */
export async function manageEventWinnersAndClosing(
  eventId: string,
  input: z.infer<typeof eventWinnersActionSchema>,
  actor: SessionUser,
): Promise<EventDocument> {
  const db = getFirebaseAdminFirestore();
  const eventRef = db.collection('events').doc(eventId);
  const auditRef = db.collection('auditLogs').doc();

  // Pre-load contestants outside the transaction only for announce_winners.
  const preloadedContestants =
    input.action === 'announce_winners' ? await listEventContestants(eventId) : [];

  const result = await db.runTransaction(async (transaction) => {
    const eventSnap = await transaction.get(eventRef);
    if (!eventSnap.exists) {
      throw new Error('EVENT_NOT_FOUND');
    }

    const existing = eventSnap.data() ?? {};
    const ownerId = String(existing.organizerId ?? '');
    if (actor.role !== 'super_admin' && ownerId !== actor.uid) {
      throw new Error('FORBIDDEN');
    }

    const existingSerialized = toEventDocument(eventId, existing);
    const updates: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };
    const nowIso = new Date().toISOString();
    let auditAction = 'event.updated';
    const auditDetails: Record<string, unknown> = {};

    if (input.action === 'pause_voting') {
      if (existingSerialized.winnersAnnouncedAt) {
        throw new Error('ALREADY_ANNOUNCED');
      }
      if (existingSerialized.status === 'completed') {
        throw new Error('EVENT_COMPLETED');
      }
      if (existingSerialized.votingClosedAt) {
        throw new Error('VOTING_CLOSED');
      }
      const nextStartsAt = input.votingStartsAt?.trim() || null;
      if (nextStartsAt) {
        const startMs = Date.parse(nextStartsAt);
        const closeMs = existingSerialized.closesAt
          ? Date.parse(existingSerialized.closesAt)
          : Number.NaN;
        if (Number.isFinite(closeMs) && startMs >= closeMs) {
          throw new Error('INVALID_SCHEDULE');
        }
        updates.votingStartsAt = nextStartsAt;
        updates.votingPaused = false;
      } else {
        updates.votingPaused = true;
        updates.votingStartsAt = null;
      }
      auditAction = 'event.voting_paused';
      auditDetails.votingStartsAt = updates.votingStartsAt ?? null;
      auditDetails.votingPaused = updates.votingPaused;
    } else if (input.action === 'resume_voting') {
      if (existingSerialized.winnersAnnouncedAt) {
        throw new Error('ALREADY_ANNOUNCED');
      }
      if (existingSerialized.status === 'completed') {
        throw new Error('EVENT_COMPLETED');
      }
      if (existingSerialized.votingClosedAt) {
        throw new Error('VOTING_CLOSED');
      }
      if (isStopDatePassed(existingSerialized.closesAt)) {
        throw new Error('STOP_DATE_PASSED');
      }
      updates.votingPaused = false;
      updates.votingStartsAt = null;
      auditAction = 'event.voting_resumed';
    } else if (input.action === 'close_voting') {
      updates.votingClosedAt = FieldValue.serverTimestamp();
      auditAction = 'event.voting_closed';
    } else if (input.action === 'reopen_voting') {
      if (existingSerialized.winnersAnnouncedAt) {
        throw new Error('ALREADY_ANNOUNCED');
      }
      if (existingSerialized.status === 'completed') {
        throw new Error('EVENT_COMPLETED');
      }
      if (isStopDatePassed(existingSerialized.closesAt)) {
        throw new Error('STOP_DATE_PASSED');
      }
      updates.votingClosedAt = null;
      auditAction = 'event.voting_reopened';
    } else if (input.action === 'announce_winners') {
      if (preloadedContestants.length === 0) {
        throw new Error('NO_CONTESTANTS');
      }
      const { champions } = resolveOfficialWinners(preloadedContestants);
      const championIds = champions.map((c) => c.id);
      updates.winnersAnnouncedAt = FieldValue.serverTimestamp();
      if (!existingSerialized.votingClosedAt) {
        updates.votingClosedAt = FieldValue.serverTimestamp();
      }
      updates.resultVisibility = 'live';
      updates.winnerAnnouncementNote = input.note?.trim() || null;
      updates.winnerDisplayMode = input.displayMode;
      updates.announcedWinnerIds = championIds;
      auditAction = 'event.winners_announced';
      auditDetails.announcedWinnerIds = championIds;
      auditDetails.displayMode = input.displayMode;
    } else if (input.action === 'update_announcement') {
      if (!existingSerialized.winnersAnnouncedAt) {
        throw new Error('NOT_ANNOUNCED');
      }
      updates.winnerAnnouncementNote = input.note?.trim() || null;
      updates.winnerDisplayMode = input.displayMode;
      auditAction = 'event.announcement_updated';
      auditDetails.displayMode = input.displayMode;
    } else if (input.action === 'retract_announcement') {
      updates.winnersAnnouncedAt = null;
      updates.announcedWinnerIds = [];
      auditAction = 'event.announcement_retracted';
    }

    transaction.update(eventRef, updates);
    transaction.set(auditRef, {
      action: auditAction,
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'event',
      targetId: eventId,
      details: auditDetails,
      createdAt: FieldValue.serverTimestamp(),
    });

    return toEventDocument(eventId, {
      ...existing,
      ...updates,
      votingClosedAt:
        updates.votingClosedAt === null
          ? null
          : updates.votingClosedAt
            ? nowIso
            : existingSerialized.votingClosedAt,
      winnersAnnouncedAt:
        updates.winnersAnnouncedAt === null
          ? null
          : updates.winnersAnnouncedAt
            ? nowIso
            : existingSerialized.winnersAnnouncedAt,
      updatedAt: nowIso,
    });
  });

  revalidatePublicCompetitionCache();
  return result;
}

const loadEventContestantsCached = unstable_cache(
  async (eventId: string): Promise<ContestantDocument[]> => {
    const db = getFirebaseAdminFirestore();
    const snapshot = await db
      .collection('events')
      .doc(eventId)
      .collection('contestants')
      .limit(250)
      .get();

    const items = snapshot.docs.map((doc) => toContestantDocument(doc.id, doc.data()));
    return items.sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0));
  },
  ['event-contestants'],
  { revalidate: 180, tags: [PUBLIC_COMPETITION_TAG] },
);

export const listEventContestants = cache(
  async (eventId: string): Promise<ContestantDocument[]> => {
    return loadEventContestantsCached(eventId);
  },
);

export async function addEventContestant(
  eventId: string,
  input: z.infer<typeof createContestantSchema>,
  actor: SessionUser,
): Promise<ContestantDocument> {
  const db = getFirebaseAdminFirestore();
  const eventRef = db.collection('events').doc(eventId);
  const contestantRef = eventRef.collection('contestants').doc();
  const auditRef = db.collection('auditLogs').doc();

  const result = await db.runTransaction(async (transaction) => {
    const eventSnap = await transaction.get(eventRef);
    if (!eventSnap.exists) {
      throw new Error('EVENT_NOT_FOUND');
    }

    const eventData = eventSnap.data() as Omit<EventDocument, 'id'>;
    if (actor.role !== 'super_admin' && eventData.organizerId !== actor.uid) {
      throw new Error('FORBIDDEN');
    }

    const contestant: Omit<ContestantDocument, 'id'> = {
      eventId,
      slug: input.slug,
      name: input.name,
      number: input.number,
      category: input.category,
      bio: input.bio,
      city: input.city ?? null,
      tagline: input.tagline ?? null,
      websiteUrl: input.websiteUrl ?? null,
      color: input.color,
      photoUrl: input.photoUrl ?? null,
      photoPublicId: input.photoPublicId ?? null,
      userId: input.userId ?? null,
      votes: 0,
    };

    transaction.set(contestantRef, {
      ...contestant,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    transaction.update(eventRef, {
      contestantCount: FieldValue.increment(1),
      updatedAt: FieldValue.serverTimestamp(),
    });

    transaction.set(auditRef, {
      action: 'contestant.created',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'contestant',
      targetId: contestantRef.id,
      details: { eventId, name: input.name, number: input.number },
      createdAt: FieldValue.serverTimestamp(),
    });

    const nowIso = new Date().toISOString();
    return { id: contestantRef.id, ...contestant, createdAt: nowIso, updatedAt: nowIso };
  });

  revalidatePublicCompetitionCache();
  return result;
}

const CONTESTANT_SELF_FIELDS = new Set([
  'name',
  'city',
  'tagline',
  'websiteUrl',
  'bio',
  'photoUrl',
  'photoPublicId',
]);

export async function updateContestantDetails(
  eventId: string,
  contestantId: string,
  input: z.infer<typeof updateContestantSchema>,
  actor: SessionUser,
): Promise<ContestantDocument> {
  const db = getFirebaseAdminFirestore();
  const eventRef = db.collection('events').doc(eventId);
  const contestantRef = eventRef.collection('contestants').doc(contestantId);
  const auditRef = db.collection('auditLogs').doc();

  const result = await db.runTransaction(async (transaction) => {
    const [eventSnap, contestantSnap] = await Promise.all([
      transaction.get(eventRef),
      transaction.get(contestantRef),
    ]);

    if (!eventSnap.exists) throw new Error('EVENT_NOT_FOUND');
    if (!contestantSnap.exists) throw new Error('CONTESTANT_NOT_FOUND');

    const eventData = eventSnap.data() as Record<string, unknown>;
    const existing = contestantSnap.data() as Record<string, unknown>;

    const isAdmin = actor.role === 'super_admin';
    const isOrganizer = actor.role === 'organizer' && eventData.organizerId === actor.uid;
    const isSelf = actor.role === 'contestant' && existing.userId === actor.uid;

    if (!isAdmin && !isOrganizer && !isSelf) {
      throw new Error('FORBIDDEN');
    }

    const updates: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };
    const changedKeys: string[] = [];

    for (const [key, value] of Object.entries(input)) {
      if (value === undefined) continue;
      if (isSelf && !isAdmin && !isOrganizer && !CONTESTANT_SELF_FIELDS.has(key)) {
        continue;
      }
      updates[key] = value;
      changedKeys.push(key);
    }

    transaction.update(contestantRef, updates);
    transaction.set(auditRef, {
      action: 'contestant.updated',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'contestant',
      targetId: contestantId,
      details: { eventId, changedKeys },
      createdAt: FieldValue.serverTimestamp(),
    });

    return toContestantDocument(contestantId, {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  });

  revalidatePublicCompetitionCache();
  return result;
}

export async function deleteContestant(
  eventId: string,
  contestantId: string,
  actor: SessionUser,
): Promise<{ deletedId: string }> {
  const db = getFirebaseAdminFirestore();
  const eventRef = db.collection('events').doc(eventId);
  const contestantRef = eventRef.collection('contestants').doc(contestantId);
  const auditRef = db.collection('auditLogs').doc();

  const result = await db.runTransaction(async (transaction) => {
    const [eventSnap, contestantSnap] = await Promise.all([
      transaction.get(eventRef),
      transaction.get(contestantRef),
    ]);

    if (!eventSnap.exists) throw new Error('EVENT_NOT_FOUND');
    if (!contestantSnap.exists) throw new Error('CONTESTANT_NOT_FOUND');

    const eventData = eventSnap.data() as Record<string, unknown>;
    const existing = contestantSnap.data() as Record<string, unknown>;

    const isAdmin = actor.role === 'super_admin';
    const isOrganizer = actor.role === 'organizer' && eventData.organizerId === actor.uid;
    if (!isAdmin && !isOrganizer) {
      throw new Error('FORBIDDEN');
    }

    if (Number(existing.votes ?? 0) > 0) {
      throw new Error('CONTESTANT_HAS_VOTES');
    }

    const currentCount = Number(eventData.contestantCount ?? 1);
    transaction.delete(contestantRef);
    transaction.update(eventRef, {
      contestantCount: Math.max(0, currentCount - 1),
      updatedAt: FieldValue.serverTimestamp(),
    });
    transaction.set(auditRef, {
      action: 'contestant.deleted',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'contestant',
      targetId: contestantId,
      details: { eventId, name: existing.name ?? null, number: existing.number ?? null },
      createdAt: FieldValue.serverTimestamp(),
    });

    return { deletedId: contestantId };
  });

  revalidatePublicCompetitionCache();
  return result;
}

export const findContestantForUser = cache(
  async (
    uid: string,
  ): Promise<{ event: EventDocument; contestant: ContestantDocument } | null> => {
    const { event } = await getActiveCompetition();
    if (!event) return null;

    const contestants = await listEventContestants(event.id);
    const match = contestants.find((item) => item.userId === uid) ?? null;
    if (!match) return null;
    return { event, contestant: match };
  },
);
