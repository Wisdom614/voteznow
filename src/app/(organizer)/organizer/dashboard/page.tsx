import { getServerSession } from '@/lib/auth/session';
import { PLATFORM_COMMISSION_RATE } from '@/lib/constants/voting-packages';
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
import { EMPTY_ORGANIZER_FINANCE, safeFetch } from '@/lib/utils/safe-fetch';
import { OrganizerDashboardView } from '@/features/events/organizer-dashboard-view';

export const dynamic = 'force-dynamic';

const DEFAULT_PLATFORM_SETTINGS = {
  commissionRatePercent: Math.round(PLATFORM_COMMISSION_RATE * 100),
  votingPaused: false,
  maintenanceMessage: null,
  updatedAt: null,
  updatedBy: null,
};

export default async function OrganizerDashboardPage() {
  const session = await getServerSession();
  const isAdmin = session?.role === 'super_admin';
  const organizerId = isAdmin ? undefined : session?.uid;
  const uid = session?.uid ?? 'anonymous';

  const fallbackOrgSettings = {
    uid,
    organizationName: session?.displayName ?? 'My Organisation',
    organizationType: 'event_agency' as const,
    city: '',
    contactEmail: session?.email ?? '',
    whatsappPhone: '',
    payoutPhone: '',
    payoutPhoneChangedAt: null,
    payoutAccountName: '',
    payoutChannel: 'mtn' as const,
    defaultResultVisibility: 'live' as const,
    dailyDigest: true,
    payoutAlerts: true,
    updatedAt: null,
  };

  const [events, active, organizerSettings, platformSettings, accountSummary] =
    await Promise.all([
      safeFetch(
        isAdmin ? listEvents() : session ? listEvents(session.uid) : Promise.resolve([]),
        [],
        'organizer.dashboard.events',
      ),
      safeFetch(
        getActiveCompetition(),
        { pointer: null, event: null },
        'organizer.dashboard.activeCompetition',
      ),
      safeFetch(
        getOrganizerSettings(uid, {
          organizationName: session?.displayName ?? undefined,
          contactEmail: session?.email ?? undefined,
        }),
        fallbackOrgSettings,
        'organizer.dashboard.organizerSettings',
      ),
      safeFetch(
        getPlatformSettings(),
        DEFAULT_PLATFORM_SETTINGS,
        'organizer.dashboard.platformSettings',
      ),
      safeFetch(
        getOrganizerFinanceSummary(organizerId),
        EMPTY_ORGANIZER_FINANCE,
        'organizer.dashboard.finance',
      ),
    ]);

  const primaryEvent =
    events.find((e) => e.id === active.event?.id) ??
    events.find((e) => e.status === 'active') ??
    events[0] ??
    null;

  const [contestants, eventFinance, recentVotes] = primaryEvent
    ? await Promise.all([
        safeFetch(listEventContestants(primaryEvent.id), [], 'organizer.dashboard.contestants'),
        safeFetch(getEventFinanceSummary(primaryEvent.id), null, 'organizer.dashboard.eventFinance'),
        safeFetch(
          listEventVotes(primaryEvent.id, { limit: 6 }),
          [],
          'organizer.dashboard.recentVotes',
        ),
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
