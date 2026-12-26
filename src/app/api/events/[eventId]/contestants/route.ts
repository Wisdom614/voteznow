import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { addEventContestant, listEventContestants } from '@/lib/services/competitions';
import { formatZodValidationError } from '@/validations/format';
import { createContestantSchema } from '@/validations/schemas';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await context.params;
  try {
    const contestants = await listEventContestants(eventId);
    return NextResponse.json({ contestants });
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
