import { getServerSession } from '@/lib/auth/session';
import { getOrganizerSettings } from '@/lib/services/organizer-settings';
import { safeFetch } from '@/lib/utils/safe-fetch';
import { OrganizerSettingsForm } from '@/features/events/organizer-settings-form';

export const dynamic = 'force-dynamic';

export default async function OrganizerSettingsPage() {
  const session = await getServerSession();
  const uid = session?.uid ?? 'anonymous';
  const fallback = {
    uid,
    organizationName: session?.displayName || 'My Organisation',
    organizationType: 'event_agency' as const,
    city: '',
    contactEmail: session?.email || '',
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
  const settings = await safeFetch(
    getOrganizerSettings(uid, {
      organizationName: session?.displayName || 'My Organisation',
      contactEmail: session?.email || '',
    }),
    fallback,
    'organizer.settings.load',
  );

  return <OrganizerSettingsForm initialSettings={settings} />;
}
