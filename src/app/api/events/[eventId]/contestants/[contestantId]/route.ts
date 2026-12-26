import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { deleteContestant, updateContestantDetails } from '@/lib/services/competitions';
import { formatZodValidationError } from '@/validations/format';
import { updateContestantSchema } from '@/validations/schemas';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ eventId: string; contestantId: string }> },
) {
  const auth = await requireApiRole(['organizer', 'contestant', 'super_admin']);
  if (auth.error) return auth.error;

  const { eventId, contestantId } = await context.params;
  const parsed = updateContestantSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      formatZodValidationError(parsed.error, 'Please review the highlighted contestant details.'),
      { status: 400 },
    );
  }

  try {
    const contestant = await updateContestantDetails(
      eventId,
      contestantId,
      parsed.data,
      auth.session,
    );
    return NextResponse.json({ contestant });
  } catch (error) {
    if (error instanceof Error && error.message === 'EVENT_NOT_FOUND') {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'CONTESTANT_NOT_FOUND') {
      return NextResponse.json({ error: 'Contestant not found.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Insufficient permissions.' }, { status: 403 });
    }
    console.error('Failed to update contestant', error);
    return NextResponse.json({ error: 'Unable to update contestant.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ eventId: string; contestantId: string }> },
) {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  const { eventId, contestantId } = await context.params;

  try {
    const result = await deleteContestant(eventId, contestantId, auth.session);
    return NextResponse.json({ ok: true, deletedId: result.deletedId });
  } catch (error) {
    if (error instanceof Error && error.message === 'EVENT_NOT_FOUND') {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'CONTESTANT_NOT_FOUND') {
      return NextResponse.json({ error: 'Contestant not found.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Insufficient permissions.' }, { status: 403 });
    }
    if (error instanceof Error && error.message === 'CONTESTANT_HAS_VOTES') {
      return NextResponse.json(
        {
          error:
            'Contestants with confirmed paid votes cannot be deleted so financial records stay accurate.',
        },
        { status: 409 },
      );
    }
    console.error('Failed to delete contestant', error);
    return NextResponse.json({ error: 'Unable to delete contestant.' }, { status: 500 });
  }
}
