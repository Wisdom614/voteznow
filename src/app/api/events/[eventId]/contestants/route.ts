import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, requireApiRole } from '@/lib/auth/session';
import { sanitizePublicContestants } from '@/lib/security/public-projection';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';
import {
  addEventContestant,
  getCachedEventById,
  getEventById,
  listEventContestants,
} from '@/lib/services/competitions';
import { formatZodValidationError } from '@/validations/format';
import { createContestantSchema } from '@/validations/schemas';

const SAFE_EVENT_ID_RE = /^[a-zA-Z0-9_-]{4,128}$/;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await context.params;
  if (!SAFE_EVENT_ID_RE.test(eventId)) {
    return NextResponse.json({ error: 'Invalid event ID.' }, { status: 400 });
  }

  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`public-contestants-get:${ip}`, 60, 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSeconds);
  }

  try {
    const session = await getServerSession();
    let event = await getCachedEventById(eventId);
    if (
      !event &&
      session &&
      (session.role === 'super_admin' || session.role === 'organizer')
    ) {
      event = await getEventById(eventId);
    }
    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }

    const isPrivileged = Boolean(
      session && (session.role === 'super_admin' || event.organizerId === session.uid),
    );
    if (!event.published && !isPrivileged) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }

    const contestants = await listEventContestants(eventId);
    if (isPrivileged) {
      return NextResponse.json({ contestants });
    }
    return NextResponse.json({
      contestants: sanitizePublicContestants(event, contestants),
    });
  } catch (error) {
    console.error('Failed to load contestants', error);
    return NextResponse.json({ error: 'Unable to load contestants.' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  const { eventId } = await context.params;
  const parsed = createContestantSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      formatZodValidationError(parsed.error, 'Please review the highlighted contestant details.'),
      { status: 400 },
    );
  }

  try {
    const contestant = await addEventContestant(eventId, parsed.data, auth.session);
    return NextResponse.json({ contestant }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'EVENT_NOT_FOUND') {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'You do not own this event.' }, { status: 403 });
    }
    console.error('Failed to add contestant', error);
    return NextResponse.json({ error: 'Unable to add contestant.' }, { status: 500 });
  }
}
