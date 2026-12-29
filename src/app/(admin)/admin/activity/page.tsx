import { queryActivityLogs } from '@/lib/services/activity';
import { safeFetch } from '@/lib/utils/safe-fetch';
import { AdminActivityExplorer } from '@/features/admin/admin-activity-explorer';

export const dynamic = 'force-dynamic';

export default async function AdminActivityPage() {
  const result = await safeFetch(
    queryActivityLogs({ limit: 80 }),
    {
      logs: [],
      counts: { total: 0, critical: 0, warn: 0, security: 0 },
    },
    'admin.activity.list',
  );

  return (
    <AdminActivityExplorer
      initialLogs={result.logs}
      initialCounts={result.counts}
    />
  );
}
