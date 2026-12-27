import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import { loadPosterFonts } from '@/lib/promo/poster-fonts';
import { renderContestantPosterElement } from '@/lib/promo/poster-template';
import {
  safeDownloadFilename,
  toPosterPhotoUrl,
  type PosterFormat,
} from '@/lib/promo/poster-themes';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';
import {
  getPublicActiveData,
  getPublicEventBySlug,
} from '@/lib/services/public-data';

export const runtime = 'nodejs';

function displayHost(origin: string): string {
  try {
    return new URL(origin).host;
  } catch {
    return 'voteznow.vercel.app';
  }
}

const SAFE_CONTESTANT_ID_RE = /^[a-zA-Z0-9_-]{4,128}$/;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ contestantId: string }> },
) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`promo-poster:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many poster requests. Please wait a moment.',
    );
  }

  const { contestantId } = await context.params;
  if (!SAFE_CONTESTANT_ID_RE.test(contestantId)) {
    return new Response('Invalid contestant ID.', { status: 400 });
  }
  const sp = request.nextUrl.searchParams;
  const format: PosterFormat = sp.get('format') === 'square' ? 'square' : 'story';
  const eventSlug = sp.get('eventSlug')?.trim() || '';
  const shouldDownload = sp.get('download') === '1';

  const [data, fonts] = await Promise.all([
    eventSlug ? getPublicEventBySlug(eventSlug) : getPublicActiveData(),
    loadPosterFonts(),
  ]);

  const event = data.event;
  const contestant = data.contestants.find((c) => c.id === contestantId) ?? null;

  if (!event || !contestant) {
    return new Response('Contestant poster not found.', { status: 404 });
  }

  const langParam = sp.get('lang');
  const locale: 'en' | 'fr' =
    langParam === 'fr' || langParam === 'en'
      ? langParam
      : event.defaultLanguage === 'fr'
        ? 'fr'
        : 'en';

  const width = 1080;
  const height = format === 'story' ? 1920 : 1080;
  const baseOrigin = (
    process.env.NEXT_PUBLIC_APP_URL ||
    request.nextUrl.origin ||
    'https://voteznow.vercel.app'
  ).replace(/\/+$/, '');
  const voteUrl = `${baseOrigin}/vote/${encodeURIComponent(contestant.id)}`;
  const shortHost = displayHost(baseOrigin);
  const photoUrl =
    format === 'story'
      ? toPosterPhotoUrl(contestant.photoUrl, 640, 760)
      : toPosterPhotoUrl(contestant.photoUrl, 520, 820);

  const filename = safeDownloadFilename(contestant.number, contestant.name, format, locale);
  const headers: Record<string, string> = {
    'Cache-Control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600',
    'X-Content-Type-Options': 'nosniff',
  };
  if (shouldDownload) {
    headers['Content-Disposition'] = `attachment; filename="${filename}"`;
  }

  try {
    const element = renderContestantPosterElement({
      template: event.template,
      format,
      locale,
      eventTitle: event.title,
      contestantName: contestant.name,
      contestantNumber: contestant.number,
      category: contestant.category,
      city: contestant.city,
      pricePerVoteFcfa: event.pricePerVoteFcfa,
      photoUrl,
      voteUrl,
      shortHost,
    });

    return new ImageResponse(element, {
      width,
      height,
      headers,
      fonts: fonts.length > 0 ? fonts : undefined,
    });
  } catch (error) {
    console.error('Failed to render contestant promo poster:', error);
    return new Response('Unable to generate poster right now.', { status: 500 });
  }
}
