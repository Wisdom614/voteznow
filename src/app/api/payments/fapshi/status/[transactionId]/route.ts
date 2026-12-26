import { NextRequest, NextResponse } from 'next/server';
import { syncVoteTransactionStatus } from '@/lib/services/voting';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ transactionId: string }> },
) {
  const { transactionId } = await context.params;
  if (!transactionId || transactionId.length > 128) {
    return NextResponse.json({ error: 'Invalid transaction ID.' }, { status: 400 });
  }

  const force = request.nextUrl.searchParams.get('force') === '1';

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
