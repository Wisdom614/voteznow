import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { getActiveCompetition } from '@/lib/services/competitions';
import { getPlatformFinanceSummary } from '@/lib/services/payouts';
import { getPlatformSettings } from '@/lib/services/platform-settings';
import { listRecentAuditLogs } from '@/lib/services/voting';

export async function GET() {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  try {
    const [active, finance, settings, logs] = await Promise.all([
      getActiveCompetition(),
      getPlatformFinanceSummary(),
      getPlatformSettings(),
      listRecentAuditLogs(25),
    ]);

    return NextResponse.json({
      activeEvent: active.event,
      finance,
      settings,
      logs,
    });
  } catch (error) {
    console.error('Failed to refresh admin overview', error);
    return NextResponse.json({ error: 'Unable to refresh overview.' }, { status: 500 });
  }
}
