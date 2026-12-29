import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import { displayPublicHost, resolvePublicAppOrigin } from '@/lib/app-origin';
import { getCachedEventById, listEventContestants } from '@/lib/services/competitions';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { sanitizeVoterDisplayName } from '@/lib/promo/captions';
import { renderIVotedCardElement } from '@/lib/promo/i-voted-template';
import { loadPosterFonts } from '@/lib/promo/poster-fonts';
import { safeIVotedFilename, toPosterPhotoUrl } from '@/lib/promo/poster-themes';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';

export const runtime = 'nodejs';

const SAFE_TX_ID_RE = /^[a-zA-Z0-9_-]{8,128}$/;
const MAX_INLINE_IMAGE_BYTES = 4 * 1024 * 1024;

function asciiFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 120) || 'voteznow-i-voted.png';
}

async function fetchSafePhotoDataUri(url: string | null): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('data:image/')) return url;
  if (!url.startsWith('https://')) return null;

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(4500),
      cache: 'force-cache',
    });
    if (!res.ok) return null;
    const rawType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (rawType !== 'image/jpeg' && rawType !== 'image/jpg' && rawType !== 'image/png') {
      return null;
    }
    const contentLength = Number(res.headers.get('content-length') || '0');
    if (contentLength > MAX_INLINE_IMAGE_BYTES) return null;

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0 || buf.byteLength > MAX_INLINE_IMAGE_BYTES) return null;

    const mime = rawType === 'image/jpg' ? 'image/jpeg' : rawType;
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ transactionId: string }> },
) {
  try {
    const ip = getClientIp(request.headers);
    const limit = checkRateLimit(`promo-ivoted:${ip}`, 15, 60_000);
    if (!limit.allowed) {
      return rateLimitResponse(
        limit.retryAfterSeconds,
        'Too many card requests. Please wait a moment.',
      );
    }

    const { transactionId } = await context.params;
    if (!SAFE_TX_ID_RE.test(transactionId)) {
      return new Response('Invalid transaction ID.', { status: 400 });
    }

    const sp = request.nextUrl.searchParams;
    const shouldDownload = sp.get('download') === '1';
    const showVotes = sp.get('showVotes') !== '0';

    const db = getFirebaseAdminFirestore();
    const [txSnap, fonts] = await Promise.all([
      db.collection('paymentTransactions').doc(transactionId).get(),
      loadPosterFonts(),
    ]);

    if (!txSnap.exists) {
      return new Response('Transaction not found.', { status: 404 });
    }

    const tx = txSnap.data() as Record<string, unknown>;
    if (tx.status !== 'fulfilled') {
      return new Response('Vote is not verified yet.', { status: 403 });
    }

    const eventId = String(tx.eventId ?? '');
    const contestantId = String(tx.contestantId ?? '');
    if (!eventId || !contestantId) {
      return new Response('Transaction metadata incomplete.', { status: 404 });
    }

    const [cachedEvent, cachedContestants] = await Promise.all([
      getCachedEventById(eventId),
      listEventContestants(eventId),
    ]);
    const cachedContestant = cachedContestants.find((c) => c.id === contestantId) ?? null;

    const langParam = sp.get('lang');
    const locale: 'en' | 'fr' =
      langParam === 'fr' || langParam === 'en'
        ? langParam
        : cachedEvent?.defaultLanguage === 'fr'
          ? 'fr'
          : 'en';

    const eventTitle = String(cachedEvent?.title ?? tx.eventTitle ?? 'VotezNow');
    const contestantName = String(cachedContestant?.name ?? tx.contestantName ?? 'Contestant');
    const contestantNumber = String(cachedContestant?.number ?? '00');
    const category =
      typeof cachedContestant?.category === 'string' ? cachedContestant.category : null;
    const city = typeof cachedContestant?.city === 'string' ? cachedContestant.city : null;
    const votes = Number(tx.votes ?? 0);

    const overrideName = sanitizeVoterDisplayName(sp.get('name'));
    const storedName = sanitizeVoterDisplayName(
      typeof tx.voterName === 'string' ? tx.voterName : null,
    );
    const voterName = overrideName || storedName;

    const transformedPhotoUrl = toPosterPhotoUrl(
      typeof cachedContestant?.photoUrl === 'string' ? cachedContestant.photoUrl : null,
      520,
      580,
    );
    const photoDataUri = await fetchSafePhotoDataUri(transformedPhotoUrl);

    const baseOrigin = resolvePublicAppOrigin({ request });
    const voteUrl = `${baseOrigin}/vote/${encodeURIComponent(contestantId)}`;
    const shortHost = displayPublicHost(baseOrigin);

    const filename = asciiFilename(safeIVotedFilename(contestantNumber, contestantName, locale));
    const responseHeaders: Record<string, string> = {
      'Content-Type': 'image/png',
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    };
    if (shouldDownload) {
      responseHeaders['Content-Disposition'] = `attachment; filename="${filename}"`;
    }

    const renderPng = async (photoUrl: string | null) => {
      const element = renderIVotedCardElement({
        locale,
        eventTitle,
        voterName,
        contestantName,
        contestantNumber,
        category,
        city,
        votes,
        showVotes,
        photoUrl,
        voteUrl,
        shortHost,
      });

      const imageResponse = new ImageResponse(element, {
        width: 1080,
        height: 1920,
        fonts: fonts.length > 0 ? fonts : undefined,
      });
      return await imageResponse.arrayBuffer();
    };

    let pngBytes: ArrayBuffer;
    try {
      pngBytes = await renderPng(photoDataUri);
    } catch (renderError) {
      if (photoDataUri) {
        console.warn('Retrying I Voted card render without inline photo:', renderError);
        pngBytes = await renderPng(null);
      } else {
        throw renderError;
      }
    }

    return new Response(pngBytes, {
      status: 200,
      headers: {
        ...responseHeaders,
        'Content-Length': String(pngBytes.byteLength),
      },
    });
  } catch (error) {
    console.error('Failed to render I Voted card PNG:', error);
    return new Response('Unable to generate card right now.', {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}
