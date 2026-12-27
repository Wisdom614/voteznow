import { getServerSession } from '@/lib/auth/session';
import { getActiveCompetition, listEventContestants, listEvents } from '@/lib/services/competitions';
import { getEventAnalyticsBundle } from '@/lib/services/voting';
import { safeFetch } from '@/lib/utils/safe-fetch';
import { OrganizerAnalyticsView } from '@/features/analytics/organizer-analytics-view';

export const dynamic = 'force-dynamic';

export default async function OrganizerAnalyticsPage() {
  const session = await getServerSession();
  const [events, active] = await Promise.all([
    safeFetch(
      session?.role === 'super_admin'
        ? listEvents()
        : session
          ? listEvents(session.uid)
          : Promise.resolve([]),
      [],
      'organizer.analytics.events',
    ),
    safeFetch(
      getActiveCompetition(),
      { pointer: null, event: null },
      'organizer.analytics.activeCompetition',
    ),
  ]);

  const primaryEvent =
    events.find((e) => e.id === active.event?.id) ??
    events.find((e) => e.status === 'active') ??
    events[0] ??
    null;

  const [bundle, contestants] = primaryEvent
    ? await Promise.all([
        safeFetch(getEventAnalyticsBundle(primaryEvent.id), null, 'organizer.analytics.bundle'),
        safeFetch(listEventContestants(primaryEvent.id), [], 'organizer.analytics.contestants'),
      ])
    : [null, []];

  return (
    <OrganizerAnalyticsView event={primaryEvent} bundle={bundle} contestants={contestants} />
  );
}
