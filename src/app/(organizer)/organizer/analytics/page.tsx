import { getServerSession } from '@/lib/auth/session';
import { getActiveCompetition, listEventContestants, listEvents } from '@/lib/services/competitions';
import { getEventAnalyticsBundle } from '@/lib/services/voting';
import { OrganizerAnalyticsView } from '@/features/analytics/organizer-analytics-view';

export const dynamic = 'force-dynamic';

export default async function OrganizerAnalyticsPage() {
  const session = await getServerSession();
  const [events, active] = await Promise.all([
    session?.role === 'super_admin'
      ? listEvents()
      : session
        ? listEvents(session.uid)
        : Promise.resolve([]),
    getActiveCompetition(),
  ]);

  const primaryEvent =
    events.find((e) => e.id === active.event?.id) ??
    events.find((e) => e.status === 'active') ??
    events[0] ??
    null;

  const [bundle, contestants] = primaryEvent
    ? await Promise.all([
        getEventAnalyticsBundle(primaryEvent.id),
        listEventContestants(primaryEvent.id),
      ])
    : [null, []];

  return (
    <OrganizerAnalyticsView event={primaryEvent} bundle={bundle} contestants={contestants} />
  );
}
