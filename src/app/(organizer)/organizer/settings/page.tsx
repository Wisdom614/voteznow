import { getServerSession } from '@/lib/auth/session';
import { getOrganizerSettings } from '@/lib/services/organizer-settings';
import { OrganizerSettingsForm } from '@/features/events/organizer-settings-form';

export const dynamic = 'force-dynamic';

export default async function OrganizerSettingsPage() {
  const session = await getServerSession();
  const settings = await getOrganizerSettings(session?.uid ?? 'anonymous', {
    organizationName: session?.displayName || 'My Organisation',
    contactEmail: session?.email || '',
  });

  return <OrganizerSettingsForm initialSettings={settings} />;
}
