import { getServerSession } from '@/lib/auth/session';
import { PLATFORM_COMMISSION_RATE } from '@/lib/constants/voting-packages';
import { listUserProfiles } from '@/lib/firebase/firestore';
import { getActiveCompetition, listEvents } from '@/lib/services/competitions';
import { listInquiries } from '@/lib/services/inquiries';
import { getPlatformFinanceSummary, listPayoutRequests } from '@/lib/services/payouts';
import { getPlatformSettings } from '@/lib/services/platform-settings';
import { listRecentAuditLogs } from '@/lib/services/voting';
import { EMPTY_PLATFORM_FINANCE, safeFetch } from '@/lib/utils/safe-fetch';
import { SuperAdminConsole } from '@/features/admin/super-admin-console';

export const dynamic = 'force-dynamic';

const DEFAULT_SETTINGS = {
  commissionRatePercent: Math.round(PLATFORM_COMMISSION_RATE * 100),
  votingPaused: false,
  maintenanceMessage: null,
  updatedAt: null,
  updatedBy: null,
};

export default async function AdminDashboardPage() {
  const [session, active, events, users, finance, payouts, settings, logs, inquiries] =
    await Promise.all([
      getServerSession(),
      safeFetch(
        getActiveCompetition(),
        { pointer: null, event: null },
        'admin.dashboard.activeCompetition',
      ),
      safeFetch(listEvents(), [], 'admin.dashboard.events'),
      safeFetch(listUserProfiles(100), [], 'admin.dashboard.users'),
      safeFetch(
        getPlatformFinanceSummary(),
        EMPTY_PLATFORM_FINANCE,
        'admin.dashboard.finance',
      ),
      safeFetch(listPayoutRequests(), [], 'admin.dashboard.payouts'),
      safeFetch(getPlatformSettings(), DEFAULT_SETTINGS, 'admin.dashboard.settings'),
      safeFetch(listRecentAuditLogs(25), [], 'admin.dashboard.auditLogs'),
      safeFetch(listInquiries(25), [], 'admin.dashboard.inquiries'),
    ]);

  return (
    <SuperAdminConsole
      adminName={session?.displayName || session?.email || 'Super Admin'}
      currentUid={session?.uid ?? ''}
      initialActiveEvent={active.event}
      initialEvents={events}
      initialUsers={users}
      initialFinance={finance}
      initialPayouts={payouts}
      initialSettings={settings}
      initialLogs={logs}
      initialInquiries={inquiries}
    />
  );
}
