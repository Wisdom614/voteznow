import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
  listEventApplications,
  submitContestantApplication,
} from '@/lib/services/applications';
import { getCachedEventById, getEventById } from '@/lib/services/competitions';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';
import { formatZodValidationError } from '@/validations/format';
import { createApplicationSchema } from '@/validations/schemas';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  const { eventId } = await context.params;
  try {
    const event = (await getCachedEventById(eventId)) ?? (await getEventById(eventId));
    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (auth.session.role !== 'super_admin' && event.organizerId !== auth.session.uid) {
      return NextResponse.json({ error: 'Insufficient permissions.' }, { status: 403 });
    }
    const applications = await listEventApplications(event.id);
    return NextResponse.json({ applications });
  } catch (error) {
    console.error('Failed to list applications', error);
    return NextResponse.json({ error: 'Unable to load applications.' }, { status: 500 });
  }
}

const SAFE_EVENT_REF_RE = /^[a-zA-Z0-9_-]{2,128}$/;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`apply:${ip}`, 10, 15 * 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many application submissions. Please wait a few minutes and try again.',
    );
  }

  const { eventId } = await context.params;
  if (!SAFE_EVENT_REF_RE.test(eventId)) {
    return NextResponse.json({ error: 'Invalid event reference.' }, { status: 400 });
  }
  const parsed = createApplicationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      formatZodValidationError(parsed.error, 'Please review the highlighted application fields.'),
      { status: 400 },
    );
  }

  try {
    const { application, event, organizerWhatsappPhone } = await submitContestantApplication(
      eventId,
      parsed.data,
    );
    return NextResponse.json(
      {
        application,
        event: { id: event.id, slug: event.slug, title: event.title },
        organizerWhatsappPhone,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && error.message === 'EVENT_NOT_FOUND') {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'APPLICATIONS_CLOSED') {
      return NextResponse.json(
        { error: 'Applications are currently closed for this event.' },
        { status: 403 },
      );
    }
    if (error instanceof Error && error.message === 'APPLICATIONS_QUEUE_FULL') {
      return NextResponse.json(
        {
          error:
            'Applications are temporarily full while the organiser reviews pending entries.',
        },
        { status: 429 },
      );
    }
    if (error instanceof Error && error.message === 'DUPLICATE_PENDING') {
      return NextResponse.json(
        {
          error:
            'You already have a pending application for this event. Please wait for the organiser to review it.',
        },
        { status: 409 },
      );
    }
    console.error('Failed to submit contestant application', error);
    return NextResponse.json(
      { error: 'Unable to submit your application right now.' },
      { status: 500 },
    );
  }
}
