import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, requireApiRole } from '@/lib/auth/session';
import { sanitizePublicEvent } from '@/lib/security/public-projection';
import {
  createDraftEvent,
  getActiveCompetition,
  getEventBySlug,
  listEvents,
} from '@/lib/services/competitions';
import { formatZodValidationError } from '@/validations/format';
import { createEventSchema } from '@/validations/schemas';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    const scope = request.nextUrl.searchParams.get('scope');
    if (scope === 'active') {
      const active = await getActiveCompetition();
      const isPrivileged = Boolean(
        active.event &&
          session &&
          (session.role === 'super_admin' || active.event.organizerId === session.uid),
      );
      return NextResponse.json({
        ...active,
        event:
          active.event && !isPrivileged ? sanitizePublicEvent(active.event) : active.event,
      });
    }

    if (!session) {
      const active = await getActiveCompetition();
      return NextResponse.json({
        events: active.event ? [sanitizePublicEvent(active.event)] : [],
      });
    }

    if (session.role === 'super_admin') {
      const events = await listEvents();
      return NextResponse.json({ events });
    }

    if (session.role === 'organizer') {
      const events = await listEvents(session.uid);
      return NextResponse.json({ events });
    }

    const active = await getActiveCompetition();
    return NextResponse.json({
      events: active.event ? [sanitizePublicEvent(active.event)] : [],
    });
  } catch (error) {
    console.error('Failed to list events', error);
    return NextResponse.json({ error: 'Unable to load events.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  const parsed = createEventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      formatZodValidationError(parsed.error, 'Please review the highlighted event details.'),
      { status: 400 },
    );
  }

  try {
    const existing = await getEventBySlug(parsed.data.slug);
    if (existing) {
      const slugMessage = 'This URL slug is already in use. Please choose another slug.';
      return NextResponse.json(
        {
          error: `URL slug: ${slugMessage}`,
          fieldErrors: { slug: slugMessage },
          issues: { formErrors: [], fieldErrors: { slug: [slugMessage] } },
        },
        { status: 409 },
      );
    }

    const event = await createDraftEvent(parsed.data, auth.session);
    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    console.error('Failed to create draft event', error);
    return NextResponse.json({ error: 'Unable to create event draft.' }, { status: 500 });
  }
}
