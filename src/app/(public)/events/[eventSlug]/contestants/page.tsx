import { PublicLayout } from '@/components/public/site-shell';
import { Breadcrumbs } from '@/components/public/page-parts';
import { ContestantDirectory } from '@/components/public/contestants';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { getEventTemplate } from '@/features/event-templates/registry';
import { getPublicEventBySlug } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export default async function ContestantsPage({
  params,
}: {
  params: Promise<{ eventSlug: string }>;
}) {
  const { eventSlug } = await params;
  const { event, contestants } = await getPublicEventBySlug(eventSlug);

  if (!event) {
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent
          compact
          kicker="EVENT UNAVAILABLE"
          heading="No finalists to"
          emphasis="show yet."
          message="There is no active competition matching that link right now."
        />
      </PublicLayout>
    );
  }

  const spec = getEventTemplate(event.template);

  return (
    <EventTakeoverLayout event={event}>
      <Breadcrumbs items={[[event.title, `/events/${event.slug}`], [`${spec.contestantTerm}s`]]} />
      <main className="section site-wrap directory-page">
        <p className="overline">{event.title.toUpperCase()}</p>
        <h1>Meet the {spec.contestantTerm.toLowerCase()}s.</h1>
        <p className="page-lead">{event.description}</p>
        {contestants.length === 0 ? (
          <div className="empty-state">{spec.contestantTerm}s will be published here shortly.</div>
        ) : (
          <ContestantDirectory
            contestants={contestants}
            eventSlug={event.slug}
            resultsVisible={event.resultsVisible}
          />
        )}
      </main>
    </EventTakeoverLayout>
  );
}
