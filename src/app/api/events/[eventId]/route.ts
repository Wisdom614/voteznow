import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, requireApiRole } from '@/lib/auth/session';
import {
  getEventById,
  getEventBySlug,
  listEventContestants,
  updateEventDetails,
} from '@/lib/services/competitions';
import { formatZodValidationError } from '@/validations/format';
import { updateEventSchema } from '@/validations/schemas';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await context.params;
  try {
    const event = await getEventById(eventId);
    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }

    if (!event.published) {
      const session = await getServerSession();
      if (!session || (session.role !== 'super_admin' && event.organizerId !== session.uid)) {
        return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
      }
    }

    const contestants = await listEventContestants(eventId);
    return NextResponse.json({ event, contestants });
  } catch (error) {
    console.error('Failed to load event', error);
    return NextResponse.json({ error: 'Unable to load event.' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  const { eventId } = await context.params;
  const parsed = updateEventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      formatZodValidationError(parsed.error, 'Please review the highlighted event details.'),
      { status: 400 },
    );
  }

  try {
    if (parsed.data.slug) {
      const existing = await getEventBySlug(parsed.data.slug);
      if (existing && existing.id !== eventId) {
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
    }

    const event = await updateEventDetails(eventId, parsed.data, auth.session);
    return NextResponse.json({ event });
  } catch (error) {
    if (error instanceof Error && error.message === 'EVENT_NOT_FOUND') {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'You do not own this event.' }, { status: 403 });
    }
    console.error('Failed to update event', error);
    return NextResponse.json({ error: 'Unable to update event.' }, { status: 500 });
  }
}
