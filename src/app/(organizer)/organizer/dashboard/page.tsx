import { getServerSession } from '@/lib/auth/session';
import {
  getActiveCompetition,
  listEventContestants,
  listEvents,
} from '@/lib/services/competitions';
import { getOrganizerSettings } from '@/lib/services/organizer-settings';
import { getOrganizerFinanceSummary } from '@/lib/services/payouts';
import { getPlatformSettings } from '@/lib/services/platform-settings';
import { daysUntilClose } from '@/lib/services/public-data';
import { getEventFinanceSummary, listEventVotes } from '@/lib/services/voting';
import { OrganizerDashboardView } from '@/features/events/organizer-dashboard-view';

export const dynamic = 'force-dynamic';

export default async function OrganizerDashboardPage() {
  const session = await getServerSession();
  const isAdmin = session?.role === 'super_admin';
  const organizerId = isAdmin ? undefined : session?.uid;

  const [events, active, organizerSettings, platformSettings, accountSummary] =
    await Promise.all([
      isAdmin ? listEvents() : session ? listEvents(session.uid) : Promise.resolve([]),
      getActiveCompetition(),
      getOrganizerSettings(session?.uid ?? 'anonymous', {
        organizationName: session?.displayName ?? undefined,
        contactEmail: session?.email ?? undefined,
      }),
      getPlatformSettings(),
      getOrganizerFinanceSummary(organizerId),
    ]);

  const primaryEvent =
    events.find((e) => e.id === active.event?.id) ??
    events.find((e) => e.status === 'active') ??
    events[0] ??
    null;

  const [contestants, eventFinance, recentVotes] = primaryEvent
    ? await Promise.all([
        listEventContestants(primaryEvent.id),
        getEventFinanceSummary(primaryEvent.id),
        listEventVotes(primaryEvent.id, { limit: 6 }),
      ])
    : [[], null, []];

  const greetingName = session?.displayName?.split(' ')[0] || 'Organiser';

  return (
    <OrganizerDashboardView
      greetingName={greetingName}
      primaryEvent={primaryEvent}
      contestants={contestants}
      eventFinance={eventFinance}
      accountSummary={accountSummary}
      recentVotes={recentVotes}
      organizerSettings={organizerSettings}
      platformSettings={platformSettings}
      daysLeft={primaryEvent?.closesAt ? daysUntilClose(primaryEvent.closesAt) : null}
    />
  );
}
