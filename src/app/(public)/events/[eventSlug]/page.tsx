import Link from 'next/link';
import { PublicLayout } from '@/components/public/site-shell';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { Breadcrumbs, EventHero, EventStats } from '@/components/public/page-parts';
import { getEventTemplate } from '@/features/event-templates/registry';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { getPublicEventBySlug } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export default async function EventPage({
  params,
}: {
  params: Promise<{ eventSlug: string }>;
}) {
  const { eventSlug } = await params;
  const { event } = await getPublicEventBySlug(eventSlug);

  if (!event) {
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent
          compact
          kicker="EVENT UNAVAILABLE"
          heading="This competition isn't"
          emphasis="live right now."
          message="The event you're looking for may have ended or hasn't been published yet."
        />
      </PublicLayout>
    );
  }

  const templateMeta = getEventTemplate(event.template);

  return (
    <EventTakeoverLayout event={event}>
      <Breadcrumbs items={[[event.title]]} />
      <EventHero event={event} />
      <EventStats event={event} />
      <main className="section site-wrap" id="details">
        <div className="event-details">
          <div>
            <p className="overline">ABOUT {event.title.toUpperCase()}</p>
            <h1>Every vote counts.</h1>
            <p>{event.description}</p>
            <h3>Voting methods</h3>
            <p>
              Support your favourite {templateMeta.contestantTerm.toLowerCase()} with paid vote
              packages via MTN Mobile Money and Orange Money.
            </p>
          </div>
          <aside>
            <b>Presented by</b>
            <h3>{event.organizer}</h3>
            <p>Official voting powered by VotezNow.</p>
            <Link className="btn btn-primary" href={`/events/${event.slug}/contestants`}>
              {event.ctaLabel?.trim() || templateMeta.defaultCta}
            </Link>
          </aside>
        </div>
      </main>
    </EventTakeoverLayout>
  );
}
