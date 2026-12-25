import { requirePageRole } from '@/lib/auth/session';
import { getActiveCompetition } from '@/lib/services/competitions';
import { getPlatformSettings } from '@/lib/services/platform-settings';
import { AdminShell } from '@/components/admin/admin-shell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [session, active, settings] = await Promise.all([
    requirePageRole(['super_admin'], '/admin/dashboard'),
    getActiveCompetition(),
    getPlatformSettings(),
  ]);

  return (
    <AdminShell
      user={session}
      activeEventTitle={active.event?.title ?? null}
      votingPaused={settings.votingPaused}
    >
      {children}
    </AdminShell>
  );
}
