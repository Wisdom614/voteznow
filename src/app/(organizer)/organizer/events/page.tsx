import { getServerSession } from '@/lib/auth/session';
import { listEventContestants, listEvents } from '@/lib/services/competitions';
import { OrganizerEventsStudio } from '@/features/events/organizer-events-studio';
import type { ContestantDocument } from '@/types/domain';

export const dynamic = 'force-dynamic';

export default async function OrganizerEventsPage() {
  const session = await getServerSession();
  const events =
    session?.role === 'super_admin'
      ? await listEvents()
      : session
        ? await listEvents(session.uid)
        : [];

  const contestantsByEvent: Record<string, ContestantDocument[]> = {};
  await Promise.all(
    events.slice(0, 10).map(async (event) => {
      contestantsByEvent[event.id] = await listEventContestants(event.id);
    }),
  );

  return (
    <OrganizerEventsStudio
      initialEvents={events}
      initialContestantsByEvent={contestantsByEvent}
      defaultOrganizerName={session?.displayName || session?.email || 'Organiser'}
    />
  );
}
