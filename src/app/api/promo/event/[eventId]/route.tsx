import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import { getServerSession } from '@/lib/auth/session';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { formatShortDate } from '@/lib/i18n/locale';
import {
  renderEventLaunchPosterElement,
  renderVenueA4PosterElement,
  type EventPosterContestant,
} from '@/lib/promo/event-poster-template';
import { loadPosterFonts } from '@/lib/promo/poster-fonts';
import {
  safeEventPosterFilename,
  toPosterPhotoUrl,
  type EventPosterVariant,
  type PosterFormat,
} from '@/lib/promo/poster-themes';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';
import type { EventTemplateKey } from '@/types/domain';

export const runtime = 'nodejs';

const VALID_TEMPLATES = new Set<EventTemplateKey>([
  'royal',
  'spotlight',
  'champion',
  'campus',
  'prestige',
  'traditional',
  'church',
]);

function displayHost(origin: string): string {
  try {
    return new URL(origin).host;
  } catch {
    return 'voteznow.vercel.app';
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`promo-event:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many poster requests. Please wait a moment.',
    );
  }

  const { eventId } = await context.params;
  if (!eventId || eventId.length > 128) {
    return new Response('Invalid event ID.', { status: 400 });
  }

  const sp = request.nextUrl.searchParams;
  const variant: EventPosterVariant = sp.get('variant') === 'venue-a4' ? 'venue-a4' : 'launch';
  const format: PosterFormat = sp.get('format') === 'square' ? 'square' : 'story';
  const shouldDownload = sp.get('download') === '1';

  const db = getFirebaseAdminFirestore();
  const [eventSnap, fonts] = await Promise.all([
    db.collection('events').doc(eventId).get(),
    loadPosterFonts(),
  ]);

  if (!eventSnap.exists) {
    return new Response('Event not found.', { status: 404 });
  }

  const eventData = eventSnap.data() as Record<string, unknown>;
  const isPublic = Boolean(eventData.published) || eventData.status === 'active';

  // Protect unpublished drafts: only owner organizer or admin can render them.
  if (!isPublic) {
    const session = await getServerSession();
    const organizerId = String(eventData.organizerId ?? '');
    if (!session || (session.role !== 'super_admin' && session.uid !== organizerId)) {
      return new Response('Event poster is not published yet.', { status: 403 });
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
  const closesAtIso = toIso(eventData.closesAt);
  const closesAtLabel = closesAtIso ? formatShortDate(closesAtIso, locale) : null;

  let contestants: EventPosterContestant[] = [];
  let totalContestants = 0;

  if (variant === 'launch') {
    const cSnap = await db
      .collection('events')
      .doc(eventId)
      .collection('contestants')
      .orderBy('number', 'asc')
      .limit(12)
      .get();
    totalContestants = cSnap.size;
    contestants = cSnap.docs.slice(0, 3).map((doc) => {
      const c = doc.data() as Record<string, unknown>;
      return {
        name: String(c.name ?? 'Finalist'),
        number: String(c.number ?? '00'),
        photoUrl: toPosterPhotoUrl(
          typeof c.photoUrl === 'string' ? c.photoUrl : null,
          360,
          440,
        ),
      };
    });
  }

  const baseOrigin = (
    process.env.NEXT_PUBLIC_APP_URL ||
    request.nextUrl.origin ||
    'https://voteznow.vercel.app'
  ).replace(/\/+$/, '');
  const eventUrl = `${baseOrigin}/events/${encodeURIComponent(eventSlug)}`;
  const shortHost = displayHost(baseOrigin);

  const width = variant === 'venue-a4' ? 1240 : 1080;
  const height = variant === 'venue-a4' ? 1754 : format === 'square' ? 1080 : 1920;
  const filename = safeEventPosterFilename(eventSlug, variant, format);

  const headers: Record<string, string> = {
    'Cache-Control': isPublic
      ? 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600'
      : 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  if (shouldDownload) {
    headers['Content-Disposition'] = `attachment; filename="${filename}"`;
  }

  try {
    const input = {
      template,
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
