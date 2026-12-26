import { NextRequest, NextResponse } from 'next/server';
import { createSignedUploadParams } from '@/lib/cloudinary/client';
import { getEventById, getEventBySlug } from '@/lib/services/competitions';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 12;
const buckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = buckets.get(ip);
  if (!entry || entry.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Too many upload attempts. Please wait a few minutes and try again.' },
      { status: 429 },
    );
  }

  const { eventId } = await context.params;
  try {
    const event = (await getEventBySlug(eventId)) ?? (await getEventById(eventId));
    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (
      event.status === 'completed' ||
      (event.contestantRegistrationMode ?? 'manual') !== 'self_apply'
    ) {
      return NextResponse.json(
        { error: 'Applications are closed for this event.' },
        { status: 403 },
      );
    }

    const params = createSignedUploadParams('applications', 'app');
    return NextResponse.json(params);
  } catch (error) {
    console.error('Unable to sign public application upload', error);
    return NextResponse.json({ error: 'Image upload is unavailable right now.' }, { status: 500 });
  }
}
