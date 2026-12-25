import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { updatePayoutStatus } from '@/lib/services/payouts';
import { updatePayoutStatusSchema } from '@/validations/schemas';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ payoutId: string }> },
) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { payoutId } = await context.params;
  const parsed = updatePayoutStatusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid payout status update.', issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const payout = await updatePayoutStatus(payoutId, parsed.data, auth.session);
    return NextResponse.json({ payout });
  } catch (error) {
    if (error instanceof Error && error.message === 'PAYOUT_NOT_FOUND') {
      return NextResponse.json({ error: 'Payout request not found.' }, { status: 404 });
    }
    console.error('Failed to update payout status', error);
    return NextResponse.json({ error: 'Unable to update payout status.' }, { status: 500 });
  }
}
