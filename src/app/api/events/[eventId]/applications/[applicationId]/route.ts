import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { reviewContestantApplication } from '@/lib/services/applications';
import { formatZodValidationError } from '@/validations/format';
import { reviewApplicationSchema } from '@/validations/schemas';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ eventId: string; applicationId: string }> },
) {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  const { eventId, applicationId } = await context.params;
  const parsed = reviewApplicationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      formatZodValidationError(parsed.error, 'Please review the approval details.'),
      { status: 400 },
    );
  }

  try {
    const result = await reviewContestantApplication(
      eventId,
      applicationId,
      parsed.data,
      auth.session,
    );
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === 'EVENT_NOT_FOUND') {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'APPLICATION_NOT_FOUND') {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'You do not own this event.' }, { status: 403 });
    }
    if (error instanceof Error && error.message === 'ALREADY_REVIEWED') {
      return NextResponse.json(
        { error: 'This application has already been reviewed.' },
        { status: 409 },
      );
    }
    console.error('Failed to review application', error);
    return NextResponse.json({ error: 'Unable to update application.' }, { status: 500 });
  }
}
