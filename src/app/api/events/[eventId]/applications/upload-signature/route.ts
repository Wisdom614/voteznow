import { NextRequest, NextResponse } from 'next/server';
import { createSignedUploadParams } from '@/lib/cloudinary/client';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';
import { getEventById, getEventBySlug } from '@/lib/services/competitions';
import { isEventAcceptingApplications } from '@/lib/utils/event-lifecycle';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`apply-upload:${ip}`, 12, 15 * 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many upload attempts. Please wait a few minutes and try again.',
    );
  }

  const { eventId } = await context.params;
  try {
    const event = (await getEventBySlug(eventId)) ?? (await getEventById(eventId));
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
