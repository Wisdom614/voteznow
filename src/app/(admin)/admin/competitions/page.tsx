import { getActiveCompetition, listEvents } from '@/lib/services/competitions';
import { safeFetch } from '@/lib/utils/safe-fetch';
import { AdminCompetitionsManager } from '@/features/events/admin-competitions-manager';

export const dynamic = 'force-dynamic';

export default async function AdminCompetitionsPage() {
  const [events, active] = await Promise.all([
    safeFetch(listEvents(), [], 'admin.competitions.events'),
    safeFetch(
      getActiveCompetition(),
      { pointer: null, event: null },
      'admin.competitions.activeCompetition',
    ),
  ]);
  return (
    <AdminCompetitionsManager
      initialEvents={events}
      initialActiveEventId={active.event?.id ?? null}
    />
  );
}
