import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { getFapshiPayoutBalance, isFapshiPayoutConfigured } from '@/lib/fapshi/client';

export async function GET() {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  if (!isFapshiPayoutConfigured()) {
    return NextResponse.json({
      configured: false,
      balanceFcfa: null,
    });
  }

  try {
    const { balanceFcfa, service } = await getFapshiPayoutBalance();
    return NextResponse.json({
      configured: true,
      balanceFcfa,
      service,
    });
  } catch (error) {
    console.error('Failed to read Fapshi payout balance', error);
    return NextResponse.json(
      {
        configured: true,
        balanceFcfa: null,
        error: error instanceof Error ? error.message : 'Unable to fetch Fapshi payout balance.',
      },
      { status: 502 },
    );
  }
}
