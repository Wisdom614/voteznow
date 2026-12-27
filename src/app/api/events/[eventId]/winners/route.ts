import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
  countPendingEventTransactions,
  getEventById,
  manageEventWinnersAndClosing,
} from '@/lib/services/competitions';
import { eventWinnersActionSchema } from '@/validations/schemas';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  const { eventId } = await context.params;
  try {
    const event = await getEventById(eventId);
    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (auth.session.role !== 'super_admin' && event.organizerId !== auth.session.uid) {
      return NextResponse.json({ error: 'You do not own this event.' }, { status: 403 });
    }

    const pendingTransactionCount = await countPendingEventTransactions(eventId);
    const confirmedVoteCount = event.totalVotes || 0;

    return NextResponse.json({
      event,
      pendingTransactionCount,
      confirmedVoteCount,
    });
  } catch (error) {
    console.error('Failed to load event winner status', error);
    return NextResponse.json({ error: 'Unable to load closing status.' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  const { eventId } = await context.params;
  const parsed = eventWinnersActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Invalid winner announcement request.',
        issues: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  try {
    const event = await manageEventWinnersAndClosing(eventId, parsed.data, auth.session);
    return NextResponse.json({ event });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'EVENT_NOT_FOUND') {
        return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
      }
      if (error.message === 'FORBIDDEN') {
        return NextResponse.json({ error: 'You do not own this event.' }, { status: 403 });
      }
      if (error.message === 'INVALID_SCHEDULE') {
        return NextResponse.json(
          { error: 'Voting start date must be earlier than the closing date.' },
          { status: 400 },
        );
      }
      if (error.message === 'VOTING_CLOSED') {
        return NextResponse.json(
          { error: 'Voting is already closed. Reopen voting first.' },
          { status: 409 },
        );
      }
      if (error.message === 'NO_CONTESTANTS') {
        return NextResponse.json(
          { error: 'Add at least one contestant before announcing winners.' },
          { status: 400 },
        );
      }
      if (error.message === 'ALREADY_ANNOUNCED') {
        return NextResponse.json(
          { error: 'Unpublish the winner announcement before reopening voting.' },
          { status: 409 },
        );
      }
      if (error.message === 'EVENT_COMPLETED') {
        return NextResponse.json(
          { error: 'Completed competitions cannot be reopened for voting.' },
          { status: 409 },
        );
      }
      if (error.message === 'STOP_DATE_PASSED') {
        return NextResponse.json(
          { error: 'Extend or clear the closing date in Event Details before reopening voting.' },
          { status: 409 },
        );
      }
      if (error.message === 'NOT_ANNOUNCED') {
        return NextResponse.json(
          { error: 'Winners have not been announced yet.' },
          { status: 409 },
        );
      }
    }
    console.error('Failed to update event winners/closing state', error);
    return NextResponse.json({ error: 'Unable to update closing state.' }, { status: 500 });
  }
}
