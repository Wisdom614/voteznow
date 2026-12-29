import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { getRiskRadarReport } from '@/lib/services/risk-radar';

export async function GET() {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  try {
    const report = await getRiskRadarReport();
    return NextResponse.json({ report });
  } catch (error) {
    console.error('Failed to generate risk radar report:', error);
    return NextResponse.json(
      { error: 'Unable to generate risk radar right now.' },
      { status: 500 },
    );
  }
}
