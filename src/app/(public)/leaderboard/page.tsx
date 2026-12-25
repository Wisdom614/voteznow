import type { Metadata } from 'next';
import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { PublicLayout } from '@/components/public/site-shell';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { getEventTemplate } from '@/features/event-templates/registry';
import { getPublicActiveData } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { event } = await getPublicActiveData();
  if (event) {
    return { title: `Leaderboard — ${event.title}`, description: event.description };
  }
  return { title: 'Leaderboard — VotezNow' };
}

export default async function LeaderboardPage() {
  const { event, contestants } = await getPublicActiveData();

  if (!event) {
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent
          compact
          kicker="LEADERBOARD"
          heading="No live"
          emphasis="standings yet."
          message="Live rankings appear here once an event opens for voting."
        />
      </PublicLayout>
    );
  }

  const spec = getEventTemplate(event.template);

  return (
    <EventTakeoverLayout event={event}>
      <main className="section site-wrap leaderboard-page">
        <p className="overline">
          {spec.emblem} {event.title.toUpperCase()}
        </p>
        <h1>The leaderboard.</h1>
        <p className="page-lead">
          {event.resultsVisible
            ? `Every vote moves the story. Here's where the ${spec.contestantTerm.toLowerCase()}s stand right now.`
            : `${event.organizer} has hidden live totals until the official reveal. You can still vote for your favourite ${spec.contestantTerm.toLowerCase()}.`}
        </p>

        {!event.resultsVisible && (
          <div className="hidden-results-banner">
            <strong>Results are currently hidden.</strong> Vote counts and rankings will appear
            here as soon as the organiser switches visibility back to live.
          </div>
        )}

        {contestants.length === 0 ? (
          <div className="empty-state" style={{ marginTop: 28 }}>
            {spec.contestantTerm}s will appear here once added by the organiser.
          </div>
        ) : (
          <div className="leaderboard">
            {contestants.map((x) => (
              <article key={x.id}>
                <span className={`rank ${x.rank ? `rank-${x.rank}` : ''}`}>
                  {event.resultsVisible && x.rank !== null ? (
                    x.rank <= 3 ? (
                      <Trophy size={18} />
                    ) : (
                      x.rank
                    )
                  ) : (
                    `#${x.number}`
                  )}
                </span>
                <div className="mini-avatar" style={{ background: x.color }}>
                  {x.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={x.photoUrl} alt={x.name} className="mini-avatar-img" />
                  ) : (
                    x.name
                      .split(' ')
                      .map((s) => s[0])
                      .join('')
                  )}
                </div>
                <div>
                  <h3>{x.name}</h3>
                  <p>
                    {spec.contestantTerm} {x.number}
                  </p>
                </div>
                <b>
                  {event.resultsVisible && x.votes !== null ? (
                    <>
                      {x.votes.toLocaleString()} <small>votes</small>
                    </>
                  ) : (
                    <>
                      Hidden <small>totals</small>
                    </>
                  )}
                </b>
                <Link href={`/vote/${x.id}`}>Vote</Link>
              </article>
            ))}
          </div>
        )}
      </main>
    </EventTakeoverLayout>
  );
}
