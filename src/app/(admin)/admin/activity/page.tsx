import { queryActivityLogs } from '@/lib/services/activity';
import { getRiskRadarReport } from '@/lib/services/risk-radar';
import { safeFetch } from '@/lib/utils/safe-fetch';
import { AdminActivityExplorer } from '@/features/admin/admin-activity-explorer';

export const dynamic = 'force-dynamic';

const EMPTY_RISK_REPORT = {
  alerts: [],
  summary: {
    total: 0,
    critical: 0,
    warn: 0,
    stuckPending: 0,
    probingFlags: 0,
    velocitySpikes: 0,
    payoutRisks: 0,
    securityEvents24h: 0,
  },
  generatedAt: new Date(0).toISOString(),
};

export default async function AdminActivityPage() {
  const [activity, riskReport] = await Promise.all([
    safeFetch(
      queryActivityLogs({ limit: 80 }),
      {
        logs: [],
        counts: { total: 0, critical: 0, warn: 0, security: 0 },
      },
      'admin.activity.list',
    ),
    safeFetch(getRiskRadarReport(), EMPTY_RISK_REPORT, 'admin.activity.riskRadar'),
  ]);

  return (
    <AdminActivityExplorer
      initialLogs={activity.logs}
      initialCounts={activity.counts}
      initialRiskReport={riskReport}
    />
  );
}
