import { getActiveCompetition, listEvents } from '@/lib/services/competitions';
import { AdminCompetitionsManager } from '@/features/events/admin-competitions-manager';

export const dynamic = 'force-dynamic';

export default async function AdminCompetitionsPage() {
  const [events, active] = await Promise.all([listEvents(), getActiveCompetition()]);
  return (
    <AdminCompetitionsManager
      initialEvents={events}
      initialActiveEventId={active.event?.id ?? null}
    />
  );
}
