import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { getFirebaseAdminAuth } from '@/lib/firebase/admin';
import { checkRateLimit, rateLimitResponse } from '@/lib/security/rate-limit';
import {
  PayoutError,
  createPayoutRequest,
  listPayoutRequests,
} from '@/lib/services/payouts';
import { formatZodValidationError } from '@/validations/format';
import { createPayoutRequestSchema } from '@/validations/schemas';

const MAX_REAUTH_AGE_SECONDS = 300; // 5-minute step-up password window

export async function GET() {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  try {
    const isAdmin = auth.session.role === 'super_admin';
    const payouts = isAdmin
      ? await listPayoutRequests(undefined, { includeSensitivePhone: true })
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

  const limit = checkRateLimit(`payout-create:${auth.session.uid}`, 5, 15 * 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many payout requests submitted recently. Please wait a few minutes.',
    );
  }

  const parsed = createPayoutRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      formatZodValidationError(parsed.error, 'Check the payout amount and Mobile Money number.'),
      { status: 400 },
    );
  }

  // Step-up authentication: verify fresh ID token (< 5 min old) belonging to this exact user.
  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(parsed.data.reauthIdToken, true);
    const nowSeconds = Math.floor(Date.now() / 1000);
    const authAge = nowSeconds - Number(decoded.auth_time ?? 0);

    if (decoded.uid !== auth.session.uid) {
      return NextResponse.json(
        { error: 'Password verification did not match your signed-in account.' },
        { status: 401 },
      );
    }
    if (!Number.isFinite(authAge) || authAge > MAX_REAUTH_AGE_SECONDS) {
      return NextResponse.json(
        { error: 'Password confirmation expired. Please enter your password again.' },
        { status: 401 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: 'Please re-enter your password to confirm this withdrawal.' },
      { status: 401 },
    );
  }

  try {
    const payout = await createPayoutRequest(parsed.data, auth.session);
    return NextResponse.json({ payout }, { status: 201 });
  } catch (error) {
    if (error instanceof PayoutError) {
      if (error.code === 'EVENT_NOT_FOUND') {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      if (error.code === 'FORBIDDEN') {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
      if (error.code === 'INSUFFICIENT_BALANCE') {
        return NextResponse.json(
          { error: error.message, availableBalanceFcfa: error.availableBalanceFcfa },
          { status: 409 },
        );
      }
    }
    console.error('Failed to create payout request', error);
    return NextResponse.json({ error: 'Unable to submit payout request.' }, { status: 500 });
  }
}
