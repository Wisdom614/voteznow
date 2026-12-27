import { getServerSession } from '@/lib/auth/session';
import { PLATFORM_COMMISSION_RATE } from '@/lib/constants/voting-packages';
import { listEvents } from '@/lib/services/competitions';
import { getOrganizerSettings } from '@/lib/services/organizer-settings';
import { getOrganizerFinanceSummary, listPayoutRequests } from '@/lib/services/payouts';
import { getPlatformSettings } from '@/lib/services/platform-settings';
import { EMPTY_ORGANIZER_FINANCE, safeFetch } from '@/lib/utils/safe-fetch';
import { OrganizerBillingManager } from '@/features/payments/organizer-billing-manager';

export const dynamic = 'force-dynamic';

const DEFAULT_SETTINGS = {
  commissionRatePercent: Math.round(PLATFORM_COMMISSION_RATE * 100),
  votingPaused: false,
  maintenanceMessage: null,
  updatedAt: null,
  updatedBy: null,
};

export default async function OrganizerBillingPage() {
  const session = await getServerSession();
  const isAdmin = session?.role === 'super_admin';
  const organizerId = isAdmin ? undefined : session?.uid;

  const [events, summary, payouts, settings, platformSettings] = await Promise.all([
    safeFetch(
      isAdmin ? listEvents() : session ? listEvents(session.uid) : Promise.resolve([]),
      [],
      'organizer.billing.events',
    ),
    safeFetch(
      getOrganizerFinanceSummary(organizerId),
      EMPTY_ORGANIZER_FINANCE,
      'organizer.billing.summary',
    ),
    safeFetch(listPayoutRequests(organizerId), [], 'organizer.billing.payouts'),
    session
      ? safeFetch(
          getOrganizerSettings(session.uid, {
            organizationName: session.displayName ?? undefined,
            contactEmail: session.email ?? undefined,
          }),
          null,
          'organizer.billing.settings',
        )
      : Promise.resolve(null),
    safeFetch(getPlatformSettings(), DEFAULT_SETTINGS, 'organizer.billing.platformSettings'),
  ]);

  return (
    <OrganizerBillingManager
      initialSummary={summary}
      initialPayouts={payouts}
      events={events}
      commissionRatePercent={platformSettings.commissionRatePercent}
      userEmail={session?.email ?? ''}
      defaultPhone={settings?.payoutPhone ?? ''}
      defaultAccountName={settings?.payoutAccountName ?? ''}
      defaultChannel={settings?.payoutChannel ?? 'mtn'}
      payoutPhoneChangedAt={settings?.payoutPhoneChangedAt ?? null}
    />
  );
}
