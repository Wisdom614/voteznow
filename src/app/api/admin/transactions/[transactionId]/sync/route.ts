import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { reconcileTransactionAsAdmin } from '@/lib/services/disputes';

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{4,128}$/;

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ transactionId: string }> },
) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { transactionId } = await context.params;
  if (!SAFE_ID_RE.test(transactionId)) {
    return NextResponse.json({ error: 'Invalid transaction ID.' }, { status: 400 });
  }

  try {
    const result = await reconcileTransactionAsAdmin(transactionId, auth.session);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === 'TRANSACTION_NOT_FOUND') {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    }
    console.error('Failed to reconcile transaction:', error);
    return NextResponse.json(
      { error: 'Unable to re-sync this transaction right now.' },
      { status: 500 },
    );
  }
}
