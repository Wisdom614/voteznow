import { getServerSession } from '@/lib/auth/session';
import { listEvents } from '@/lib/services/competitions';
import { getOrganizerSettings } from '@/lib/services/organizer-settings';
import { getOrganizerFinanceSummary, listPayoutRequests } from '@/lib/services/payouts';
import { getPlatformSettings } from '@/lib/services/platform-settings';
import { OrganizerBillingManager } from '@/features/payments/organizer-billing-manager';

export const dynamic = 'force-dynamic';

export default async function OrganizerBillingPage() {
  const session = await getServerSession();
  const isAdmin = session?.role === 'super_admin';
  const organizerId = isAdmin ? undefined : session?.uid;

  const [events, summary, payouts, settings, platformSettings] = await Promise.all([
    isAdmin ? listEvents() : session ? listEvents(session.uid) : Promise.resolve([]),
    getOrganizerFinanceSummary(organizerId),
    listPayoutRequests(organizerId),
    session
      ? getOrganizerSettings(session.uid, {
          organizationName: session.displayName ?? undefined,
          contactEmail: session.email ?? undefined,
        })
      : Promise.resolve(null),
    getPlatformSettings(),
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
