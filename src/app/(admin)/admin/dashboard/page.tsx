import { getServerSession } from '@/lib/auth/session';
import { listUserProfiles } from '@/lib/firebase/firestore';
import { getActiveCompetition, listEvents } from '@/lib/services/competitions';
import { listInquiries } from '@/lib/services/inquiries';
import { getPlatformFinanceSummary, listPayoutRequests } from '@/lib/services/payouts';
import { getPlatformSettings } from '@/lib/services/platform-settings';
import { listRecentAuditLogs } from '@/lib/services/voting';
import { SuperAdminConsole } from '@/features/admin/super-admin-console';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const [session, active, events, users, finance, payouts, settings, logs, inquiries] =
    await Promise.all([
      getServerSession(),
      getActiveCompetition(),
      listEvents(),
      listUserProfiles(100),
      getPlatformFinanceSummary(),
      listPayoutRequests(),
      getPlatformSettings(),
      listRecentAuditLogs(25),
      listInquiries(25),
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
