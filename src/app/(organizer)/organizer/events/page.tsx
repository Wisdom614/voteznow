import { getServerSession } from '@/lib/auth/session';
import { listEventApplications } from '@/lib/services/applications';
import { listEventContestants, listEvents } from '@/lib/services/competitions';
import { getOrganizerSettings } from '@/lib/services/organizer-settings';
import { OrganizerEventsStudio } from '@/features/events/organizer-events-studio';
import type { ContestantApplicationDocument, ContestantDocument } from '@/types/domain';

export const dynamic = 'force-dynamic';

export default async function OrganizerEventsPage() {
  const session = await getServerSession();
  const [events, settings] = await Promise.all([
    session?.role === 'super_admin'
      ? listEvents()
      : session
        ? listEvents(session.uid)
        : Promise.resolve([]),
    session
      ? getOrganizerSettings(session.uid, {
          organizationName: session.displayName ?? undefined,
          contactEmail: session.email ?? undefined,
        }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const contestantsByEvent: Record<string, ContestantDocument[]> = {};
  const applicationsByEvent: Record<string, ContestantApplicationDocument[]> = {};
  await Promise.all(
    events.slice(0, 10).map(async (event) => {
      const [contestants, applications] = await Promise.all([
        listEventContestants(event.id),
        listEventApplications(event.id).catch(() => []),
      ]);
      contestantsByEvent[event.id] = contestants;
      applicationsByEvent[event.id] = applications;
    }),
  );

  return (
    <OrganizerEventsStudio
      initialEvents={events}
      initialContestantsByEvent={contestantsByEvent}
      initialApplicationsByEvent={applicationsByEvent}
      defaultOrganizerName={session?.displayName || session?.email || 'Organiser'}
      defaultWhatsappPhone={settings?.whatsappPhone || ''}
    />
  );
}
