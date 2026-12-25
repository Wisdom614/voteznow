import type { Metadata } from 'next';
import { PublicLayout } from '@/components/public/site-shell';
import { ContestantDirectory } from '@/components/public/contestants';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventHero, EventStats, TrustStrip } from '@/components/public/page-parts';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { getPublicActiveData } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { event } = await getPublicActiveData();
  if (event) {
    return { title: `${event.title} — Official Voting`, description: event.description };
  }
  return { title: 'Events — VotezNow' };
}

export default async function EventsPage() {
  const { event, contestants } = await getPublicActiveData();

  if (!event) {
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent />
        <TrustStrip />
      </PublicLayout>
    );
  }

  return (
    <EventTakeoverLayout event={event}>
      <EventHero event={event} />
      <EventStats event={event} />
      <main className="section site-wrap" id="details">
        <p className="overline">THE CURRENT COMPETITION</p>
        <div className="event-details">
          <div>
            <h1>Meet the finalists.</h1>
            <p>{event.description}</p>
          </div>
          <aside>
            {event.rules.length > 0 ? (
              <>
                <b>Voting rules</b>
                {event.rules.map((x) => (
                  <p key={x}>✓ {x}</p>
                ))}
              </>
            ) : (
              <>
                <b>Presented by</b>
                <h3>{event.organizer}</h3>
                <p>{event.pricePerVoteFcfa.toLocaleString()} FCFA per vote via MTN MoMo or Orange Money.</p>
              </>
            )}
          </aside>
        </div>
        <h2 className="directory-title">Choose a contestant</h2>
        {contestants.length === 0 ? (
          <div className="empty-state">Finalists will be published here shortly.</div>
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
