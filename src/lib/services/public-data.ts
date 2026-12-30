import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type {
  ContestantRegistrationMode,
  EventColorPalette,
  EventDefaultLanguage,
  EventHeroVisualMode,
  EventLogoMode,
  EventStatus,
  EventTemplateKey,
  EventVotingPhase,
  WinnerDisplayMode,
} from '@/types/domain';
import { DEFAULT_PRICE_PER_VOTE_FCFA } from '@/lib/constants/voting-packages';
import { formatShortDate } from '@/lib/i18n/locale';
import {
  getActiveCompetition,
  getCachedEventBySlug,
  getEventBySlug,
  listEventContestants,
} from '@/lib/services/competitions';
import { getOrganizerSettings } from '@/lib/services/organizer-settings';
import { PUBLIC_COMPETITION_TAG } from '@/lib/services/public-cache';
import { getSafeExternalHref } from '@/lib/security/external-url';
import { normalizeColorPalette } from '@/lib/theme/color-palette';
import {
  getEventVotingPhase,
  isEventAcceptingApplications,
} from '@/lib/utils/event-lifecycle';
import { computeCompetitionRanks, sortContestantsByVotes } from '@/lib/utils/ranking';

export interface PublicEvent {
  id: string;
  slug: string;
  title: string;
  organizer: string;
  description: string;
  status: EventStatus;
  votingStartsAt: string | null;
  votingPaused: boolean;
  closesAt: string | null;
  votingClosedAt: string | null;
  winnersAnnouncedAt: string | null;
  winnerAnnouncementNote: string | null;
  winnerDisplayMode: WinnerDisplayMode;
  announcedWinnerIds: string[];
  votingPhase: EventVotingPhase;
  template: EventTemplateKey;
  colorPalette: EventColorPalette | null;
  contestants: number;
  totalVotes: number;
  pricePerVoteFcfa: number;
  resultsVisible: boolean;
  coverImageUrl?: string | null;
  heroVisualMode: EventHeroVisualMode;
  logoMode: EventLogoMode;
  logoUrl?: string | null;
  logoLetters?: string | null;
  defaultLanguage: EventDefaultLanguage;
  supportEmail?: string | null;
  supportPhone?: string | null;
  contestantRegistrationMode: ContestantRegistrationMode;
  applicationWhatsappPhone?: string | null;
  heroKicker?: string | null;
  ctaLabel?: string | null;
  rules: string[];
}

export interface PublicContestant {
  id: string;
  slug: string;
  name: string;
  number: string;
  bio: string;
  city?: string | null;
  tagline?: string | null;
  websiteUrl?: string | null;
  votes: number | null;
  rank: number | null;
  category: string;
  color: string;
  photoUrl?: string | null;
}

function mapLiveEventAndContestants(
  eventDoc: NonNullable<Awaited<ReturnType<typeof getEventBySlug>>>,
  contestantDocs: Awaited<ReturnType<typeof listEventContestants>>,
): { event: PublicEvent; contestants: PublicContestant[] } {
  const resultsVisible =
    eventDoc.resultVisibility === 'live' || Boolean(eventDoc.winnersAnnouncedAt);
  const sorted = resultsVisible
    ? sortContestantsByVotes(contestantDocs)
    : [...contestantDocs].sort((a, b) =>
        a.number.localeCompare(b.number, undefined, { numeric: true }),
      );
  const ranks = resultsVisible ? computeCompetitionRanks(sorted) : [];
  const totalVotes = resultsVisible
    ? eventDoc.totalVotes || sorted.reduce((sum, item) => sum + (item.votes ?? 0), 0)
    : 0;

  return {
    event: {
      id: eventDoc.id,
      slug: eventDoc.slug,
      title: eventDoc.title,
      organizer: eventDoc.organizerName,
      description: eventDoc.description,
      status: eventDoc.status,
      votingStartsAt: eventDoc.votingStartsAt ?? null,
      votingPaused: Boolean(eventDoc.votingPaused),
      closesAt: eventDoc.closesAt ?? null,
      votingClosedAt: eventDoc.votingClosedAt ?? null,
      winnersAnnouncedAt: eventDoc.winnersAnnouncedAt ?? null,
      winnerAnnouncementNote: eventDoc.winnerAnnouncementNote ?? null,
      winnerDisplayMode: eventDoc.winnerDisplayMode === 'champion' ? 'champion' : 'podium',
      announcedWinnerIds: Array.isArray(eventDoc.announcedWinnerIds)
        ? eventDoc.announcedWinnerIds.map(String)
        : [],
      votingPhase: getEventVotingPhase(eventDoc),
      template: eventDoc.template,
      colorPalette: normalizeColorPalette(eventDoc.colorPalette),
      contestants: Math.max(eventDoc.contestantCount || 0, sorted.length),
      totalVotes,
      pricePerVoteFcfa:
        Number.isFinite(Number(eventDoc.pricePerVoteFcfa)) && Number(eventDoc.pricePerVoteFcfa) >= 10
          ? Number(eventDoc.pricePerVoteFcfa)
          : DEFAULT_PRICE_PER_VOTE_FCFA,
      resultsVisible,
      coverImageUrl: eventDoc.coverImageUrl ?? null,
      heroVisualMode:
        eventDoc.heroVisualMode === 'minimal' || eventDoc.heroVisualMode === 'poster'
          ? eventDoc.heroVisualMode
          : 'stage',
      logoMode: eventDoc.logoMode === 'image' && eventDoc.logoUrl ? 'image' : 'letter',
      logoUrl: eventDoc.logoUrl ?? null,
      logoLetters: eventDoc.logoLetters ?? null,
      defaultLanguage:
        eventDoc.defaultLanguage === 'en' || eventDoc.defaultLanguage === 'fr'
          ? eventDoc.defaultLanguage
          : 'auto',
      supportEmail: eventDoc.supportEmail ?? null,
      supportPhone: eventDoc.supportPhone ?? null,
      contestantRegistrationMode:
        eventDoc.contestantRegistrationMode === 'self_apply' ? 'self_apply' : 'manual',
      applicationWhatsappPhone:
        eventDoc.applicationWhatsappPhone ?? eventDoc.supportPhone ?? null,
      heroKicker: eventDoc.heroKicker ?? null,
      ctaLabel: eventDoc.ctaLabel ?? null,
      rules: Array.isArray(eventDoc.rules)
        ? eventDoc.rules.map((r) => String(r).trim()).filter(Boolean)
        : [],
    },
    contestants: sorted.map((item, index) => ({
      id: item.id,
      slug: item.slug,
      name: item.name,
      number: item.number,
      bio: item.bio,
      city: item.city ?? null,
      tagline: item.tagline ?? null,
      websiteUrl: getSafeExternalHref(item.websiteUrl),
      votes: resultsVisible ? item.votes ?? 0 : null,
      rank: resultsVisible ? ranks[index] : null,
      category: item.category,
      color: item.color,
      photoUrl: item.photoUrl ?? null,
    })),
  };
}

const loadActiveDataCached = unstable_cache(
  async (): Promise<{
    event: PublicEvent | null;
    contestants: PublicContestant[];
  }> => {
    const { event } = await getActiveCompetition();
    if (!event) return { event: null, contestants: [] };
    const contestants = await listEventContestants(event.id);
    return mapLiveEventAndContestants(event, contestants);
  },
  ['public-active-data'],
  { revalidate: 300, tags: [PUBLIC_COMPETITION_TAG] },
);

const loadEventBySlugCached = unstable_cache(
  async (
    slug: string,
  ): Promise<{
    event: PublicEvent | null;
    contestants: PublicContestant[];
  }> => {
    const liveEvent = await getCachedEventBySlug(slug);
    if (!liveEvent || !liveEvent.published) {
      return { event: null, contestants: [] };
    }
    const contestants = await listEventContestants(liveEvent.id);
    return mapLiveEventAndContestants(liveEvent, contestants);
  },
  ['public-event-by-slug'],
  { revalidate: 300, tags: [PUBLIC_COMPETITION_TAG] },
);

export const getPublicActiveData = cache(
  async (): Promise<{
    event: PublicEvent | null;
    contestants: PublicContestant[];
  }> => {
    try {
      const data = await loadActiveDataCached();
      if (!data.event) return data;
      return {
        ...data,
        event: {
          ...data.event,
          votingPhase: getEventVotingPhase(data.event),
        },
      };
    } catch (error) {
      console.error('Unable to load active competition from Firestore:', error);
      return { event: null, contestants: [] };
    }
  },
);

export const getPublicEventBySlug = cache(
  async (
    slug: string,
  ): Promise<{
    event: PublicEvent | null;
    contestants: PublicContestant[];
  }> => {
    try {
      const data = await loadEventBySlugCached(slug);
      if (!data.event) return data;
      return {
        ...data,
        event: {
          ...data.event,
          votingPhase: getEventVotingPhase(data.event),
        },
      };
    } catch (error) {
      console.error('Unable to fetch event by slug:', error);
      return { event: null, contestants: [] };
    }
  },
);

export const getPublicContestantById = cache(
  async (
    contestantId: string,
  ): Promise<{
    event: PublicEvent | null;
    contestant: PublicContestant | null;
  }> => {
    const active = await getPublicActiveData();
    if (!active.event) return { event: null, contestant: null };
    const match = active.contestants.find((item) => item.id === contestantId) ?? null;
    return {
      event: active.event,
      contestant: match,
    };
  },
);

const loadApplyEventBySlugCached = unstable_cache(
  async (
    slug: string,
  ): Promise<{
    event: PublicEvent | null;
    status: 'open' | 'closed' | 'not_found';
    categories: string[];
    organizerWhatsappPhone: string | null;
  }> => {
    const liveEvent = await getCachedEventBySlug(slug);
    if (!liveEvent) {
      return { event: null, status: 'not_found', categories: [], organizerWhatsappPhone: null };
    }
    const isOpen = isEventAcceptingApplications(liveEvent);
    if (!liveEvent.published && !isOpen) {
      return { event: null, status: 'not_found', categories: [], organizerWhatsappPhone: null };
    }
    const contestants = await listEventContestants(liveEvent.id);
    const { event } = mapLiveEventAndContestants(liveEvent, contestants);

    const categories = Array.from(
      new Set(contestants.map((c) => c.category?.trim()).filter(Boolean) as string[]),
    );

    let organizerWhatsappPhone =
      liveEvent.applicationWhatsappPhone?.trim() ||
      liveEvent.supportPhone?.trim() ||
      null;

    if (!organizerWhatsappPhone && liveEvent.organizerId) {
      const orgSettings = await getOrganizerSettings(liveEvent.organizerId).catch(() => null);
      organizerWhatsappPhone = orgSettings?.whatsappPhone?.trim() || null;
    }

    return {
      event,
      status: isOpen ? 'open' : 'closed',
      categories,
      organizerWhatsappPhone,
    };
  },
  ['public-apply-event-by-slug'],
  { revalidate: 180, tags: [PUBLIC_COMPETITION_TAG] },
);

export const getApplyEventBySlug = cache(
  async (
    slug: string,
  ): Promise<{
    event: PublicEvent | null;
    status: 'open' | 'closed' | 'not_found';
    categories: string[];
    organizerWhatsappPhone: string | null;
  }> => {
    try {
      return await loadApplyEventBySlugCached(slug);
    } catch (error) {
      console.error('Unable to load apply event by slug:', error);
      return { event: null, status: 'not_found', categories: [], organizerWhatsappPhone: null };
    }
  },
);

export function formatClosesAt(iso: string | null, locale = 'en'): string {
  return formatShortDate(iso, locale);
}

export function daysUntilClose(iso: string | null, nowMs: number = Date.now()): string {
  if (!iso) return '—';
  const target = new Date(iso).getTime();
  if (Number.isNaN(target)) return '—';
  const diffDays = Math.max(0, Math.floor((target - nowMs) / (1000 * 60 * 60 * 24)));
  return String(diffDays).padStart(2, '0');
}
