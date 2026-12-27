import { NextRequest, NextResponse } from 'next/server';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';
import { syncVoteTransactionStatus } from '@/lib/services/voting';

export const dynamic = 'force-dynamic';

const SAFE_TX_ID_RE = /^[a-zA-Z0-9_-]{8,128}$/;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ transactionId: string }> },
) {
  const { transactionId } = await context.params;
  if (!SAFE_TX_ID_RE.test(transactionId)) {
    return NextResponse.json({ error: 'Invalid transaction ID.' }, { status: 400 });
  }

  const ip = getClientIp(request.headers);
  const baseLimit = checkRateLimit(`tx-poll:${ip}`, 60, 60_000);
  if (!baseLimit.allowed) {
    return rateLimitResponse(
      baseLimit.retryAfterSeconds,
      'Too many status checks. Please wait a few seconds.',
    );
  }

  const force = request.nextUrl.searchParams.get('force') === '1';
  if (force) {
    const limit = checkRateLimit(`tx-poll-force:${ip}`, 20, 60_000);
    if (!limit.allowed) {
      return rateLimitResponse(
        limit.retryAfterSeconds,
        'Too many status checks. Please wait a few seconds.',
      );
    }
  }

  try {
    const view = await syncVoteTransactionStatus(transactionId, force);
    return NextResponse.json(view, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'TRANSACTION_NOT_FOUND') {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    }
    console.error('Failed to sync vote transaction status', error);
    return NextResponse.json({ error: 'Unable to check payment status.' }, { status: 500 });
  }
}
