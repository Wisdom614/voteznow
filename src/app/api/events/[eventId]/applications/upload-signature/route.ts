import { NextRequest, NextResponse } from 'next/server';
import { createSignedUploadParams } from '@/lib/cloudinary/client';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';
import { getCachedEventById, getCachedEventBySlug } from '@/lib/services/competitions';
import { isEventAcceptingApplications } from '@/lib/utils/event-lifecycle';

const SAFE_EVENT_REF_RE = /^[a-zA-Z0-9_-]{2,128}$/;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const fetchSite = request.headers.get('sec-fetch-site')?.toLowerCase().trim();
  const hasOrigin = Boolean(request.headers.get('origin'));
  if (fetchSite !== 'same-origin' && !hasOrigin) {
    return NextResponse.json({ error: 'Browser origin verification required.' }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`apply-upload:${ip}`, 6, 15 * 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many upload attempts. Please wait a few minutes and try again.',
    );
  }

  const { eventId } = await context.params;
  if (!SAFE_EVENT_REF_RE.test(eventId)) {
    return NextResponse.json({ error: 'Invalid event reference.' }, { status: 400 });
  }

  try {
    const event = (await getCachedEventBySlug(eventId)) ?? (await getCachedEventById(eventId));
    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (!isEventAcceptingApplications(event)) {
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
