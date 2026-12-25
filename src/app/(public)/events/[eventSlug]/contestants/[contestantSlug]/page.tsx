import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Trophy } from 'lucide-react';
import { PublicLayout } from '@/components/public/site-shell';
import { Breadcrumbs } from '@/components/public/page-parts';
import { ContestantCard } from '@/components/public/contestants';
import { CandidateShareKit, QuickShareTrigger } from '@/components/public/candidate-share-kit';
import styles from '@/components/public/candidate-profile.module.css';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { getEventTemplate } from '@/features/event-templates/registry';
import { getPublicEventBySlug } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ eventSlug: string; contestantSlug: string }>;
}): Promise<Metadata> {
  const { eventSlug, contestantSlug } = await params;
  const { event, contestants } = await getPublicEventBySlug(eventSlug);
  const contestant = contestants.find((x) => x.slug === contestantSlug) ?? null;

  if (!event || !contestant) {
    return { title: 'Profile unavailable — VotezNow' };
  }

  const title = `Vote for ${contestant.name} (#${contestant.number}) — ${event.title}`;
  const description =
    contestant.tagline?.trim() ||
    contestant.bio?.trim().slice(0, 150) ||
    `Support ${contestant.name} in ${event.title}. Vote securely with MTN MoMo or Orange Money.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'profile',
      images: contestant.photoUrl ? [{ url: contestant.photoUrl, alt: contestant.name }] : undefined,
    },
    twitter: {
      card: contestant.photoUrl ? 'summary_large_image' : 'summary',
      title,
      description,
      images: contestant.photoUrl ? [contestant.photoUrl] : undefined,
    },
  };
}

export default async function ContestantPage({
  params,
}: {
  params: Promise<{ eventSlug: string; contestantSlug: string }>;
}) {
  const { eventSlug, contestantSlug } = await params;
  const { event, contestants } = await getPublicEventBySlug(eventSlug);
  const contestant = contestants.find((x) => x.slug === contestantSlug) ?? null;

  if (!event || !contestant) {
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent
          compact
          kicker="FINALIST UNAVAILABLE"
          heading="We couldn't find"
          emphasis="this finalist."
          message="The competition may have closed or this profile link may no longer be active."
        />
      </PublicLayout>
    );
  }

  const spec = getEventTemplate(event.template);
  const term = spec.contestantTerm;
  const termLower = term.toLowerCase();
  const firstName = contestant.name.split(' ')[0] || contestant.name;
  const votePath = `/vote/${contestant.id}`;
  const profilePath = `/events/${event.slug}/contestants/${contestant.slug}`;

  const leaderVotes = contestants[0]?.votes ?? 0;
  const myVotes = contestant.votes ?? 0;
  const votesBehind = Math.max(0, leaderVotes - myVotes);
  const sharePct =
    event.resultsVisible && leaderVotes > 0 ? Math.max(6, Math.round((myVotes / leaderVotes) * 100)) : 0;

  const others = contestants.filter((x) => x.id !== contestant.id).slice(0, 3);
  const initials = contestant.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase();

  return (
    <EventTakeoverLayout event={event}>
      <Breadcrumbs
        items={[
          [event.title, `/events/${event.slug}`],
          [`${term}s`, `/events/${event.slug}/contestants`],
          [contestant.name],
        ]}
      />

      <main className={`${styles.page} site-wrap`}>
        <div className={styles.heroGrid}>
          <div className={styles.portraitSticky}>
            <div
              className={`${styles.portraitWrap} profile-portrait-frame`}
              style={{ background: contestant.color }}
            >
              <div className={styles.portraitBadges}>
                <span className={styles.numberBadge}>#{contestant.number}</span>
                {event.resultsVisible && contestant.rank !== null && (
                  <span className={styles.rankBadge}>
                    <Trophy size={13} /> #{contestant.rank}
                    {contestant.rank === 1 ? ' Leading' : ''}
                  </span>
                )}
              </div>

              {contestant.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={contestant.photoUrl}
                  alt={contestant.name}
                  className={styles.portraitImg}
                />
              ) : (
                <span className={styles.portraitMonogram}>{initials}</span>
              )}
            </div>
          </div>

          <div className={styles.copyCol}>
            <div className={styles.metaRow}>
              <span>
                {term} {contestant.number}
              </span>
              {contestant.category && (
                <>
                  <span className={styles.metaDot} aria-hidden="true">
                    ·
                  </span>
                  <span>{contestant.category}</span>
                </>
              )}
              {contestant.city && (
                <>
                  <span className={styles.metaDot} aria-hidden="true">
                    ·
                  </span>
                  <span>{contestant.city}</span>
                </>
              )}
            </div>

            <h1 className={styles.name}>{contestant.name}</h1>

            {contestant.tagline && <p className={styles.tagline}>“{contestant.tagline}”</p>}

            <div className={`${styles.standingCard} profile-surface-card`}>
              {event.resultsVisible && contestant.rank !== null && contestant.votes !== null ? (
                <>
                  <div className={styles.statsGrid}>
                    <div className={styles.statCell}>
                      <b>#{contestant.rank}</b>
                      <span>Current rank</span>
                    </div>
                    <div className={styles.statCell}>
                      <b>{contestant.votes.toLocaleString()}</b>
                      <span>Votes received</span>
                    </div>
                    <div className={styles.statCell}>
                      <b>{event.pricePerVoteFcfa.toLocaleString()}</b>
                      <span>FCFA / vote</span>
                    </div>
                  </div>
                  {leaderVotes > 0 && (
                    <div className={styles.progressWrap}>
                      <div className={styles.progressTrack} aria-hidden="true">
                        <div className={styles.progressFill} style={{ width: `${sharePct}%` }} />
                      </div>
                      <p className={styles.progressNote}>
                        {contestant.rank === 1 ? (
                          <>
                            <strong>Currently leading</strong> in {event.title}.
                          </>
                        ) : (
                          <>
                            <strong>{votesBehind.toLocaleString()}</strong>{' '}
                            {votesBehind === 1 ? 'vote' : 'votes'} behind #1.
                          </>
                        )}
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className={styles.statsGrid}>
                  <div className={styles.statCell} style={{ gridColumn: 'span 2' }}>
                    <b>Hidden totals</b>
                    <span>Results will be revealed by {event.organizer}</span>
                  </div>
                  <div className={styles.statCell}>
                    <b>{event.pricePerVoteFcfa.toLocaleString()}</b>
                    <span>FCFA / vote</span>
                  </div>
                </div>
              )}
            </div>

            <div className={styles.ctaRow}>
              <Link className={`btn btn-primary ${styles.ctaPrimary}`} href={votePath}>
                Vote for {firstName} <ArrowRight size={17} />
              </Link>
              <QuickShareTrigger
                contestantName={contestant.name}
                contestantNumber={contestant.number}
                eventTitle={event.title}
                votePath={votePath}
                profilePath={profilePath}
                label="Share to get votes"
              />
            </div>

            {contestant.bio && (
              <div className={styles.bioBlock}>
                <h2>About {firstName}</h2>
                <p>{contestant.bio}</p>
              </div>
            )}

            <CandidateShareKit
              contestantName={contestant.name}
              contestantNumber={contestant.number}
              eventTitle={event.title}
              votePath={votePath}
              profilePath={profilePath}
            />
          </div>
        </div>

        {others.length > 0 && (
          <section className={styles.othersSection}>
            <div className={styles.othersHead}>
              <h2>More {termLower}s</h2>
              <Link className="text-action" href={`/events/${event.slug}/contestants`}>
                View all <ArrowRight size={16} />
              </Link>
            </div>
            <div className="contestant-grid">
              {others.map((x) => (
                <ContestantCard
                  contestant={x}
                  eventSlug={event.slug}
                  resultsVisible={event.resultsVisible}
                  key={x.id}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <div className={styles.mobileBar}>
        <Link className={`btn btn-primary ${styles.mobileVoteBtn}`} href={votePath}>
          Vote for {firstName} <ArrowRight size={16} />
        </Link>
        <QuickShareTrigger
          contestantName={contestant.name}
          contestantNumber={contestant.number}
          eventTitle={event.title}
          votePath={votePath}
          profilePath={profilePath}
          variant="icon"
        />
      </div>
    </EventTakeoverLayout>
  );
}
