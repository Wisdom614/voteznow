import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { sanitizeVoterDisplayName } from '@/lib/promo/captions';
import { renderIVotedCardElement } from '@/lib/promo/i-voted-template';
import { parseIVotedStyle } from '@/lib/promo/i-voted-themes';
import { loadPosterFonts } from '@/lib/promo/poster-fonts';
import { safeIVotedFilename, toPosterPhotoUrl } from '@/lib/promo/poster-themes';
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ transactionId: string }> },
) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`promo-ivoted:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many card requests. Please wait a moment.',
    );
  }

  const { transactionId } = await context.params;
  if (!transactionId || transactionId.length > 128) {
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

  const [eventSnap, contestantSnap] = await Promise.all([
    db.collection('events').doc(eventId).get(),
    db.collection('events').doc(eventId).collection('contestants').doc(contestantId).get(),
  ]);

  const eventData = eventSnap.exists ? (eventSnap.data() as Record<string, unknown>) : {};
  const contestantData = contestantSnap.exists
    ? (contestantSnap.data() as Record<string, unknown>)
    : {};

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
  const styleKey = parseIVotedStyle(sp.get('style'), template);

  const eventTitle = String(eventData.title ?? tx.eventTitle ?? 'VotezNow');
  const contestantName = String(contestantData.name ?? tx.contestantName ?? 'Contestant');
  const contestantNumber = String(contestantData.number ?? '00');
  const category =
    typeof contestantData.category === 'string' ? contestantData.category : null;
  const city = typeof contestantData.city === 'string' ? contestantData.city : null;
  const votes = Number(tx.votes ?? 0);

  const overrideName = sanitizeVoterDisplayName(sp.get('name'));
  const storedName = sanitizeVoterDisplayName(
    typeof tx.voterName === 'string' ? tx.voterName : null,
  );
  const voterName = overrideName || storedName;

  const photoUrl = toPosterPhotoUrl(
    typeof contestantData.photoUrl === 'string' ? contestantData.photoUrl : null,
    520,
    600,
  );

  const baseOrigin = (
    process.env.NEXT_PUBLIC_APP_URL ||
    request.nextUrl.origin ||
    'https://voteznow.vercel.app'
  ).replace(/\/+$/, '');
  const voteUrl = `${baseOrigin}/vote/${encodeURIComponent(contestantId)}`;
  const shortHost = displayHost(baseOrigin);

  const filename = safeIVotedFilename(contestantNumber, contestantName, locale);
  const headers: Record<string, string> = {
    'Cache-Control': 'private, max-age=300',
    'X-Content-Type-Options': 'nosniff',
  };
  if (shouldDownload) {
    headers['Content-Disposition'] = `attachment; filename="${filename}"`;
  }

  try {
    const element = renderIVotedCardElement({
      template,
      styleKey,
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

    return new ImageResponse(element, {
      width: 1080,
      height: 1920,
      headers,
      fonts: fonts.length > 0 ? fonts : undefined,
    });
  } catch (error) {
    console.error('Failed to render I Voted card PNG:', error);
    return new Response('Unable to generate card right now.', { status: 500 });
  }
}
