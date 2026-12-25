import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { activateCompetition, closeCompetition } from '@/lib/services/competitions';

export async function POST(
  _request: Request,
  context: { params: Promise<{ eventId: string }> },
) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { eventId } = await context.params;
  try {
    const event = await activateCompetition(eventId, auth.session);
    return NextResponse.json({ event });
  } catch (error) {
    if (error instanceof Error && error.message === 'EVENT_NOT_FOUND') {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'ANOTHER_COMPETITION_ACTIVE') {
      return NextResponse.json(
        { error: 'Another competition is currently active. Close it before activating a new one.' },
        { status: 409 },
      );
    }
    console.error('Failed to activate competition', error);
    return NextResponse.json({ error: 'Unable to activate competition.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ eventId: string }> },
) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { eventId } = await context.params;
  try {
    const event = await closeCompetition(eventId, auth.session);
    return NextResponse.json({ event });
  } catch (error) {
    if (error instanceof Error && error.message === 'EVENT_NOT_FOUND') {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    console.error('Failed to close competition', error);
    return NextResponse.json({ error: 'Unable to close competition.' }, { status: 500 });
  }
}
