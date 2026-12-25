import { requirePageRole } from '@/lib/auth/session';
import { getActiveCompetition, listEvents } from '@/lib/services/competitions';
import { OrganizerShell } from '@/components/organizer/organizer-shell';

export const dynamic = 'force-dynamic';

export default async function OrganizerLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePageRole(['organizer', 'super_admin'], '/organizer/dashboard');

  let currentEventTitle: string | null = null;
  let currentEventLive = false;

  try {
    const [events, active] = await Promise.all([
      listEvents(session.role === 'super_admin' ? undefined : session.uid),
      getActiveCompetition(),
    ]);
    const primaryEvent =
      events.find((e) => e.id === active.event?.id) ??
      events.find((e) => e.status === 'active') ??
      events[0] ??
      null;
    if (primaryEvent) {
      currentEventTitle = primaryEvent.title;
      currentEventLive = primaryEvent.status === 'active';
    }
  } catch (error) {
    console.error('Unable to load organizer shell context:', error);
  }

  return (
    <OrganizerShell
      user={session}
      currentEventTitle={currentEventTitle}
      currentEventLive={currentEventLive}
    >
      {children}
    </OrganizerShell>
  );
}
