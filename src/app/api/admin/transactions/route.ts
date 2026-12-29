import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { searchPaymentTransactions } from '@/lib/services/disputes';
import type { TransactionStatus } from '@/lib/services/voting';

const VALID_STATUSES = new Set(['all', 'pending', 'fulfilled', 'failed']);

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { searchParams } = request.nextUrl;
  const query = searchParams.get('q') ?? '';
  const eventId = searchParams.get('eventId') ?? '';
  const rawStatus = searchParams.get('status') ?? 'all';
  const status = (VALID_STATUSES.has(rawStatus) ? rawStatus : 'all') as
    | 'all'
    | TransactionStatus;
  const rawLimit = Number(searchParams.get('limit') ?? '50');
  const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.round(rawLimit))) : 50;

  try {
    const transactions = await searchPaymentTransactions({
      query,
      eventId,
      status,
      limit,
    });
    return NextResponse.json({ transactions });
  } catch (error) {
    console.error('Failed to search payment transactions:', error);
    return NextResponse.json(
      { error: 'Unable to load payment transactions right now.' },
      { status: 500 },
    );
  }
}
