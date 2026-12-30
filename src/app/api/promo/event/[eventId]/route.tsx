import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import { displayPublicHost, resolvePublicAppOrigin } from '@/lib/app-origin';
import { getServerSession } from '@/lib/auth/session';
import {
  getCachedEventById,
  getEventById,
  listEventContestants,
} from '@/lib/services/competitions';
import { formatShortDate } from '@/lib/i18n/locale';
import {
  renderEventLaunchPosterElement,
  renderVenueA4PosterElement,
  type EventPosterContestant,
} from '@/lib/promo/event-poster-template';
import { loadPosterFonts } from '@/lib/promo/poster-fonts';
import { normalizeColorPalette } from '@/lib/theme/color-palette';
import {
  safeEventPosterFilename,
  toPosterPhotoUrl,
  type EventPosterVariant,
  type PosterFormat,
} from '@/lib/promo/poster-themes';
import {
  renderRushPosterElement,
  type RushPosterLeader,
} from '@/lib/promo/rush-poster-template';
import {
  renderWinnerPosterElement,
  type WinnerPosterMember,
} from '@/lib/promo/winner-poster-template';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';
import {
  getEventVotingPhase,
  resolveOfficialWinners,
} from '@/lib/utils/event-lifecycle';
import {
  computeCompetitionRanks,
  sortContestantsByVotes,
} from '@/lib/utils/ranking';
import type { EventTemplateKey, WinnerDisplayMode } from '@/types/domain';

export const runtime = 'nodejs';

const VALID_TEMPLATES = new Set<EventTemplateKey>([
  'royal',
  'spotlight',
  'champion',
  'campus',
  'prestige',
  'traditional',
  'church',
  'startup',
]);

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return (value.toDate() as Date).toISOString();
  }
  return null;
}

const SAFE_EVENT_ID_RE = /^[a-zA-Z0-9_-]{4,128}$/;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`promo-event:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many poster requests. Please wait a moment.',
    );
  }

  const { eventId } = await context.params;
  if (!SAFE_EVENT_ID_RE.test(eventId)) {
    return new Response('Invalid event ID.', { status: 400 });
  }

  const sp = request.nextUrl.searchParams;
  const rawVariant = sp.get('variant');
  const variant: EventPosterVariant =
    rawVariant === 'venue-a4'
      ? 'venue-a4'
      : rawVariant === 'winner'
        ? 'winner'
        : rawVariant === 'countdown'
          ? 'countdown'
          : rawVariant === 'standings'
            ? 'standings'
            : 'launch';
  const format: PosterFormat = sp.get('format') === 'square' ? 'square' : 'story';
  const shouldDownload = sp.get('download') === '1';

  const [cachedEvent, fonts] = await Promise.all([
    getCachedEventById(eventId),
    loadPosterFonts(),
  ]);

  let eventData = cachedEvent;
  let sessionCache: Awaited<ReturnType<typeof getServerSession>> | undefined;
  if (!eventData) {
    sessionCache = await getServerSession();
    if (sessionCache && (sessionCache.role === 'super_admin' || sessionCache.role === 'organizer')) {
      eventData = await getEventById(eventId);
    }
  }

  if (!eventData) {
    return new Response('Event not found.', { status: 404 });
  }

  const isPublic = Boolean(eventData.published) || eventData.status === 'active';
  const closesAtIso = toIso(eventData.closesAt);
  const votingClosedAtIso = toIso(eventData.votingClosedAt);
  const winnersAnnouncedAtIso = toIso(eventData.winnersAnnouncedAt);
  const phase = getEventVotingPhase({
    status: String(eventData.status ?? ''),
    votingStartsAt: toIso(eventData.votingStartsAt),
    votingPaused: Boolean(eventData.votingPaused),
    closesAt: closesAtIso,
    votingClosedAt: votingClosedAtIso,
    winnersAnnouncedAt: winnersAnnouncedAtIso,
  });

  // Protect unpublished drafts and unannounced winner posters.
  const needsOwnerAuth = !isPublic || (variant === 'winner' && phase !== 'announced');
  if (needsOwnerAuth) {
    const session = sessionCache !== undefined ? sessionCache : await getServerSession();
    const organizerId = String(eventData.organizerId ?? '');
    if (!session || (session.role !== 'super_admin' && session.uid !== organizerId)) {
      return new Response(
        variant === 'winner'
          ? 'Winners have not been announced yet.'
          : 'Event poster is not published yet.',
        { status: 403 },
      );
    }
  }

  const langParam = sp.get('lang');
  const locale: 'en' | 'fr' =
    langParam === 'fr' || langParam === 'en'
      ? langParam
      : eventData.defaultLanguage === 'fr'
        ? 'fr'
        : 'en';

  const rawTemplate = String(eventData.template ?? 'royal') as EventTemplateKey;
  const template: EventTemplateKey = VALID_TEMPLATES.has(rawTemplate)
    ? rawTemplate
    : 'royal';
  const colorPalette = normalizeColorPalette(eventData.colorPalette);
  const eventTitle = String(eventData.title ?? 'VotezNow');
  const eventSlug = String(eventData.slug ?? eventId);
  const organizerName =
    typeof eventData.organizerName === 'string' ? eventData.organizerName : null;
  const logoMode = eventData.logoMode === 'image' ? 'image' : 'letters';
  const rawLogoUrl =
    logoMode === 'image' && typeof eventData.logoUrl === 'string' ? eventData.logoUrl : null;
  const logoUrl = toPosterPhotoUrl(rawLogoUrl, 180, 180);
  const logoLetters =
    typeof eventData.logoLetters === 'string' ? eventData.logoLetters : null;
  const rawPrice = Number(eventData.pricePerVoteFcfa ?? 100);
  const pricePerVoteFcfa = Number.isFinite(rawPrice) && rawPrice > 0 ? Math.round(rawPrice) : 100;
  const closesAtLabel = closesAtIso ? formatShortDate(closesAtIso, locale) : null;

  const baseOrigin = resolvePublicAppOrigin({ request });
  const shortHost = displayPublicHost(baseOrigin);
  const filename = safeEventPosterFilename(eventSlug, variant, format);
  const width = variant === 'venue-a4' ? 1240 : 1080;
  const height = variant === 'venue-a4' ? 1754 : format === 'square' ? 1080 : 1920;

  const headers: Record<string, string> = {
    'Cache-Control': needsOwnerAuth
      ? 'private, no-store'
      : 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600',
    'X-Content-Type-Options': 'nosniff',
  };
  if (shouldDownload) {
    headers['Content-Disposition'] = `attachment; filename="${filename}"`;
  }

  try {
    if (variant === 'winner') {
      const cachedContestants = await listEventContestants(eventId);
      const rawList = cachedContestants.slice(0, 25).map((c) => ({
        id: c.id,
        name: String(c.name ?? 'Finalist'),
        number: String(c.number ?? '00'),
        category: typeof c.category === 'string' ? c.category : null,
        city: typeof c.city === 'string' ? c.city : null,
        votes: Number(c.votes ?? 0),
        photoUrl: typeof c.photoUrl === 'string' ? c.photoUrl : null,
      }));

      const announcedIds = Array.isArray(eventData.announcedWinnerIds)
        ? (eventData.announcedWinnerIds as string[])
        : undefined;
      const { champions, runnersUp } = resolveOfficialWinners(
        rawList,
        phase === 'announced' ? announcedIds : undefined,
      );

      if (champions.length === 0) {
        return new Response('No finalists available for winner poster.', { status: 404 });
      }

      const toMember = (
        c: (typeof rawList)[number] & { rank?: number },
        fallbackRank: number,
        w: number,
        h: number,
      ): WinnerPosterMember => ({
        id: c.id,
        name: c.name,
        number: c.number,
        category: c.category,
        city: c.city,
        votes: c.votes,
        rank: c.rank ?? fallbackRank,
        photoUrl: toPosterPhotoUrl(c.photoUrl, w, h),
      });

      const totalVotes = Math.max(
        Number(eventData.totalVotes ?? 0),
        rawList.reduce((sum, item) => sum + item.votes, 0),
      );
      const displayMode: WinnerDisplayMode =
        eventData.winnerDisplayMode === 'champion' ? 'champion' : 'podium';
      const winnersUrl = `${baseOrigin}/events/${encodeURIComponent(eventSlug)}#winners`;
      const announcedDateLabel = winnersAnnouncedAtIso
        ? formatShortDate(winnersAnnouncedAtIso, locale)
        : null;

      const element = renderWinnerPosterElement({
        template,
        colorPalette,
        format,
        locale,
        eventTitle,
        eventSlug,
        announcedDateLabel,
        displayMode,
        totalVotes,
        champions: champions.map((c) => toMember(c, 1, 520, 600)),
        runnersUp: runnersUp.map((r, i) => toMember(r, i + champions.length + 1, 360, 420)),
        eventUrl: winnersUrl,
        shortHost,
      });

      return new ImageResponse(element, {
        width,
        height,
        headers,
        fonts: fonts.length > 0 ? fonts : undefined,
      });
    }

    if (variant === 'countdown' || variant === 'standings') {
      const cachedContestants = await listEventContestants(eventId);
      const resultsVisible =
        eventData.resultVisibility === 'live' || Boolean(winnersAnnouncedAtIso);

      const rawList = cachedContestants.slice(0, 10).map((c) => ({
        id: c.id,
        name: String(c.name ?? 'Finalist'),
        number: String(c.number ?? '00'),
        category: typeof c.category === 'string' ? c.category : null,
        votes: Number(c.votes ?? 0),
        photoUrl: typeof c.photoUrl === 'string' ? c.photoUrl : null,
      }));

      const sorted = resultsVisible
        ? sortContestantsByVotes(rawList)
        : [...rawList].sort((a, b) =>
            a.number.localeCompare(b.number, undefined, { numeric: true }),
          );
      const ranks = resultsVisible ? computeCompetitionRanks(sorted) : [];
      const leaders: RushPosterLeader[] = sorted.slice(0, 3).map((item, idx) => ({
        name: item.name,
        number: item.number,
        category: item.category,
        votes: resultsVisible ? item.votes : 0,
        rank: resultsVisible ? (ranks[idx] ?? idx + 1) : 0,
        photoUrl: toPosterPhotoUrl(item.photoUrl, 220, 220),
      }));

      const totalVotes = resultsVisible
        ? Math.max(
            Number(eventData.totalVotes ?? 0),
            sorted.reduce((sum, item) => sum + item.votes, 0),
          )
        : 0;

      const element = renderRushPosterElement({
        mode: variant,
        template,
        colorPalette,
        format,
        locale,
        eventTitle,
        eventSlug,
        pricePerVoteFcfa,
        closesAtIso,
        closesAtLabel,
        resultsVisible,
        totalVotes,
        leaders,
        eventUrl: `${baseOrigin}/events/${encodeURIComponent(eventSlug)}`,
        shortHost,
      });

      return new ImageResponse(element, {
        width,
        height,
        headers,
        fonts: fonts.length > 0 ? fonts : undefined,
      });
    }

    let contestants: EventPosterContestant[] = [];
    let totalContestants = 0;

    if (variant === 'launch') {
      const cachedContestants = await listEventContestants(eventId);
      const byNumber = [...cachedContestants]
        .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }))
        .slice(0, 12);
      totalContestants = byNumber.length;
      contestants = byNumber.slice(0, 3).map((c) => ({
        name: String(c.name ?? 'Finalist'),
        number: String(c.number ?? '00'),
        photoUrl: toPosterPhotoUrl(
          typeof c.photoUrl === 'string' ? c.photoUrl : null,
          360,
          440,
        ),
      }));
    }

    const eventUrl = `${baseOrigin}/events/${encodeURIComponent(eventSlug)}`;
    const input = {
      template,
      colorPalette,
      format,
      locale,
      eventTitle,
      eventSlug,
      organizerName,
      logoUrl,
      logoLetters,
      pricePerVoteFcfa,
      closesAtLabel,
      contestants,
      totalContestants,
      eventUrl,
      shortHost,
    };

    const element =
      variant === 'venue-a4'
        ? renderVenueA4PosterElement(input)
        : renderEventLaunchPosterElement(input);

    return new ImageResponse(element, {
      width,
      height,
      headers,
      fonts: fonts.length > 0 ? fonts : undefined,
    });
  } catch (error) {
    console.error('Failed to render event promo poster:', error);
    return new Response('Unable to generate event poster right now.', { status: 500 });
  }
}
