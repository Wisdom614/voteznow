import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { updateDispute } from '@/lib/services/disputes';
import { formatZodValidationError } from '@/validations/format';
import { updateDisputeSchema } from '@/validations/schemas';

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{4,128}$/;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ disputeId: string }> },
) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { disputeId } = await context.params;
  if (!SAFE_ID_RE.test(disputeId)) {
    return NextResponse.json({ error: 'Invalid dispute ID.' }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateDisputeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      formatZodValidationError(parsed.error, 'Please review the dispute update.'),
      { status: 400 },
    );
  }

  try {
    const dispute = await updateDispute(disputeId, parsed.data, auth.session);
    return NextResponse.json({ dispute });
  } catch (error) {
    if (error instanceof Error && error.message === 'DISPUTE_NOT_FOUND') {
      return NextResponse.json({ error: 'Dispute ticket not found.' }, { status: 404 });
    }
    console.error('Failed to update dispute ticket:', error);
    return NextResponse.json(
      { error: 'Unable to update dispute ticket right now.' },
      { status: 500 },
    );
  }
}
