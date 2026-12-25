import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { createPayoutRequest, listPayoutRequests } from '@/lib/services/payouts';
import { createPayoutRequestSchema } from '@/validations/schemas';

export async function GET() {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  try {
    const payouts =
      auth.session.role === 'super_admin'
        ? await listPayoutRequests()
        : await listPayoutRequests(auth.session.uid);
    return NextResponse.json({ payouts });
  } catch (error) {
    console.error('Failed to list payouts', error);
    return NextResponse.json({ error: 'Unable to load payouts.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  const parsed = createPayoutRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Check the payout amount and Mobile Money number.', issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const payout = await createPayoutRequest(parsed.data, auth.session);
    return NextResponse.json({ payout }, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'EVENT_NOT_FOUND') {
        return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
      }
      if (error.message === 'FORBIDDEN') {
        return NextResponse.json({ error: 'You do not own this event.' }, { status: 403 });
      }
      if (error.message === 'INSUFFICIENT_BALANCE') {
        return NextResponse.json(
          { error: 'Requested amount exceeds your available balance.' },
          { status: 409 },
        );
      }
    }
    console.error('Failed to create payout request', error);
    return NextResponse.json({ error: 'Unable to submit payout request.' }, { status: 500 });
  }
}
