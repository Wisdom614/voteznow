import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { PayoutError, reviewOrDisbursePayout } from '@/lib/services/payouts';
import { formatZodValidationError } from '@/validations/format';
import { adminPayoutActionSchema } from '@/validations/schemas';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ payoutId: string }> },
) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { payoutId } = await context.params;
  const parsed = adminPayoutActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      formatZodValidationError(parsed.error, 'Invalid payout action.'),
      { status: 400 },
    );
  }

  try {
    const result = await reviewOrDisbursePayout(payoutId, parsed.data, auth.session);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof PayoutError) {
      if (error.code === 'PAYOUT_NOT_FOUND') {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      if (
        error.code === 'INVALID_TRANSITION' ||
        error.code === 'ALREADY_SUBMITTED' ||
        error.code === 'INSUFFICIENT_FAPSHI_BALANCE'
      ) {
        return NextResponse.json({ error: error.message }, { status: 409 });
      }
      if (
        error.code === 'FAPSHI_PAYOUT_NOT_CONFIGURED' ||
        error.code === 'MISSING_PHONE' ||
        error.code === 'NO_PROVIDER_REF'
      ) {
        return NextResponse.json({ error: error.message }, { status: 422 });
      }
    }
    console.error('Failed to process payout action', error);
    return NextResponse.json({ error: 'Unable to process payout action.' }, { status: 500 });
  }
}
