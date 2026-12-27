import { getServerSession } from '@/lib/auth/session';
import { listEventApplications } from '@/lib/services/applications';
import { listEventContestants, listEvents } from '@/lib/services/competitions';
import { getOrganizerSettings } from '@/lib/services/organizer-settings';
import { safeFetch } from '@/lib/utils/safe-fetch';
import { OrganizerEventsStudio } from '@/features/events/organizer-events-studio';
import type { ContestantApplicationDocument, ContestantDocument } from '@/types/domain';

export const dynamic = 'force-dynamic';

export default async function OrganizerEventsPage() {
  const session = await getServerSession();
  const [events, settings] = await Promise.all([
    safeFetch(
      session?.role === 'super_admin'
        ? listEvents()
        : session
          ? listEvents(session.uid)
          : Promise.resolve([]),
      [],
      'organizer.events.list',
    ),
    session
      ? safeFetch(
          getOrganizerSettings(session.uid, {
            organizationName: session.displayName ?? undefined,
            contactEmail: session.email ?? undefined,
          }),
          null,
          'organizer.events.settings',
        )
      : Promise.resolve(null),
  ]);

  const contestantsByEvent: Record<string, ContestantDocument[]> = {};
  const applicationsByEvent: Record<string, ContestantApplicationDocument[]> = {};
  await Promise.all(
    events.slice(0, 5).map(async (event) => {
      const [contestants, applications] = await Promise.all([
        safeFetch(listEventContestants(event.id), [], `organizer.events.contestants.${event.id}`),
        safeFetch(listEventApplications(event.id), [], `organizer.events.applications.${event.id}`),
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
