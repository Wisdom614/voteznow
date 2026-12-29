import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Clock3, Crown, ExternalLink, Globe, Lock, PauseCircle, Trophy } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { Breadcrumbs } from '@/components/public/page-parts';
import { ContestantCard } from '@/components/public/contestants';
import { QuickShareTrigger } from '@/components/public/candidate-share-kit';
import styles from '@/components/public/candidate-profile.module.css';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventLocaleProvider } from '@/components/shared/event-locale-provider';
import { JsonLd } from '@/components/shared/json-ld';
import { resolveEventLocale } from '@/i18n/server-locale';
import { resolvePublicAppOrigin } from '@/lib/app-origin';
import { buildContestantJsonLd } from '@/lib/seo/json-ld';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatNumber } from '@/lib/i18n/locale';
import {
  formatExternalUrlDisplay,
  getSafeExternalHref,
} from '@/lib/security/external-url';
import { getEventVotingPhase } from '@/lib/utils/event-lifecycle';
import { formatContestantNumber, formatOrdinalRank } from '@/lib/utils/ranking';
import { getPublicEventBySlug } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ eventSlug: string; contestantSlug: string }>;
}): Promise<Metadata> {
  const { eventSlug, contestantSlug } = await params;
  const [{ event, contestants }, tMeta] = await Promise.all([
    getPublicEventBySlug(eventSlug),
    getTranslations('meta'),
  ]);
  const contestant = contestants.find((x) => x.slug === contestantSlug) ?? null;

  if (!event || !contestant) {
    return { title: tMeta('profileUnavailable') };
  }

  const title = tMeta('voteForTitle', {
    name: contestant.name,
    number: contestant.number,
    event: event.title,
  });
  const description =
    contestant.tagline?.trim() ||
    contestant.bio?.trim().slice(0, 150) ||
    tMeta('voteForDesc', { name: contestant.name, event: event.title });

  return {
    title,
    description,
    alternates: { canonical: `/events/${event.slug}/contestants/${contestant.slug}` },
    openGraph: {
      title,
      description,
      type: 'profile',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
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
    const tCandMissing = await getTranslations('candidate');
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent
          compact
          heading={tCandMissing('unavailableHeading')}
          emphasis={tCandMissing('unavailableEm')}
          message={tCandMissing('unavailableMsg')}
        />
      </PublicLayout>
    );
  }

  const { locale } = await resolveEventLocale(event.defaultLanguage);
  const [tCand, tCommon, tTpl] = await Promise.all([
    getTranslations({ locale, namespace: 'candidate' }),
    getTranslations({ locale, namespace: 'common' }),
    getTranslations({ locale, namespace: `templates.${event.template}` }),
  ]);
  const term = tTpl('contestantTerm');
  const termPlural = tTpl('contestantPlural');
  const phase = getEventVotingPhase(event);
  const votingOpen = phase === 'open';
  const winnerIds = phase === 'announced' ? event.announcedWinnerIds : undefined;
  const isOfficialWinner =
    phase === 'announced' &&
    Boolean(event.announcedWinnerIds.includes(contestant.id) || contestant.rank === 1);
  const firstName = contestant.name.split(' ')[0] || contestant.name;
  const votePath = `/vote/${contestant.id}`;
  const profilePath = `/events/${event.slug}/contestants/${contestant.slug}`;
  const resultsHref =
    phase === 'announced' ? `/events/${event.slug}#winners` : '/leaderboard';

  const leaderVotes = contestants[0]?.votes ?? 0;
  const myVotes = contestant.votes ?? 0;
  const votesBehind = Math.max(0, leaderVotes - myVotes);
  const sharePct =
    event.resultsVisible && leaderVotes > 0
      ? Math.max(6, Math.round((myVotes / leaderVotes) * 100))
      : 0;

  const others = contestants.filter((x) => x.id !== contestant.id).slice(0, 3);
  const safeWebsiteHref = getSafeExternalHref(contestant.websiteUrl);
  const websiteDisplay = formatExternalUrlDisplay(safeWebsiteHref, 46);
  const initials = contestant.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase();

  return (
    <EventLocaleProvider defaultLanguage={event.defaultLanguage}>
      <JsonLd data={buildContestantJsonLd(resolvePublicAppOrigin(), event, contestant)} />
      <EventTakeoverLayout event={event}>
        <Breadcrumbs
          locale={locale}
          items={[
            [event.title, `/events/${event.slug}`],
            [termPlural, `/events/${event.slug}/contestants`],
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
                  <span className={styles.numberBadge}>
                    {formatContestantNumber(contestant.number, locale)}
                  </span>
                  {isOfficialWinner ? (
                    <span className={styles.rankBadge}>
                      <Crown size={13} /> {tCommon('officialWinnerShort')}
                    </span>
                  ) : (
                    event.resultsVisible &&
                    contestant.rank !== null && (
                      <span className={styles.rankBadge}>
                        <Trophy size={13} /> {formatOrdinalRank(contestant.rank, locale)}
                        {contestant.rank === 1 && myVotes > 0 ? ` ${tCand('leading')}` : ''}
                      </span>
                    )
                  )}
                </div>

                {contestant.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={optimizeCloudinaryUrl(contestant.photoUrl, 'profile')}
                    alt={contestant.name}
                    className={styles.portraitImg}
                    fetchPriority="high"
                    decoding="async"
                  />
                ) : (
                  <span className={styles.portraitMonogram}>{initials}</span>
                )}
              </div>
            </div>

            <div className={styles.copyCol}>
              <div className={styles.metaRow}>
                <span>
                  {term} {formatContestantNumber(contestant.number, locale)}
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

              {event.resultsVisible && leaderVotes > 0 && contestant.rank !== null && (
                <div className={styles.urgencyPill}>
                  <Trophy size={13} />
                  <span>
                    {contestant.rank === 1
                      ? tCand('currentlyLeading')
                      : tCand('behindLeader', { count: votesBehind })}
                  </span>
                </div>
              )}

              {contestant.tagline && <p className={styles.tagline}>“{contestant.tagline}”</p>}

              <div className={`${styles.standingCard} profile-surface-card`}>
                {event.resultsVisible && contestant.rank !== null && contestant.votes !== null ? (
                  <>
                    <div className={styles.statsGrid}>
                      <div className={styles.statCell}>
                        <b>{formatOrdinalRank(contestant.rank, locale)}</b>
                        <span>{tCand('currentRank')}</span>
                      </div>
                      <div className={styles.statCell}>
                        <b>{formatNumber(contestant.votes, locale)}</b>
                        <span>{tCand('votesReceived')}</span>
                      </div>
                      <div className={styles.statCell}>
                        <b>{formatNumber(event.pricePerVoteFcfa, locale)}</b>
                        <span>{tCand('fcfaPerVote')}</span>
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
                              <strong>{tCand('currentlyLeading')}</strong>{' '}
                              {tCand('inEvent', { event: event.title })}
                            </>
                          ) : (
                            tCand('behindLeader', { count: votesBehind })
                          )}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className={styles.statsGrid}>
                    <div className={styles.statCell} style={{ gridColumn: 'span 2' }}>
                      <b>{tCand('hiddenTotals')}</b>
                      <span>{tCand('hiddenRevealBy', { organizer: event.organizer })}</span>
                    </div>
                    <div className={styles.statCell}>
                      <b>{formatNumber(event.pricePerVoteFcfa, locale)}</b>
                      <span>{tCand('fcfaPerVote')}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className={styles.ctaRow}>
                {votingOpen ? (
                  <Link className={`btn btn-primary ${styles.ctaPrimary}`} href={votePath}>
                    {tCand('voteFor', { name: firstName })} <ArrowRight size={17} />
                  </Link>
                ) : phase === 'upcoming' ? (
                  <Link className={`btn btn-primary ${styles.ctaPrimary}`} href={votePath}>
                    <Clock3 size={16} /> {tCommon('votingOpensSoonShort')}
                  </Link>
                ) : phase === 'paused' ? (
                  <Link className={`btn btn-primary ${styles.ctaPrimary}`} href={votePath}>
                    <PauseCircle size={16} /> {tCommon('votingPausedShort')}
                  </Link>
                ) : (
                  <Link className={`btn btn-primary ${styles.ctaPrimary}`} href={resultsHref}>
                    {phase === 'announced' ? (
                      <>
                        <Crown size={16} /> {tCommon('viewWinnersShort')}
                      </>
                    ) : (
                      <>
                        <Lock size={16} /> {tCommon('votingClosedShort')}
                      </>
                    )}
                  </Link>
                )}
                <QuickShareTrigger
                  contestantId={contestant.id}
                  contestantName={contestant.name}
                  contestantNumber={contestant.number}
                  eventSlug={event.slug}
                  eventTitle={event.title}
                  pricePerVoteFcfa={event.pricePerVoteFcfa}
                  contestantTerm={term}
                  votePath={votePath}
                  profilePath={profilePath}
                  label={tCand('shareToGetVotes')}
                />
              </div>

              {safeWebsiteHref && websiteDisplay && (
                <a
                  href={safeWebsiteHref}
                  target="_blank"
                  rel="noopener noreferrer nofollow ugc"
                  className={styles.websiteCard}
                >
                  <span className={styles.websiteIcon} aria-hidden="true">
                    <Globe size={18} />
                  </span>
                  <span className={styles.websiteBody}>
                    <small>
                      {tCand('officialWebsite')} · {tCand('externalLinkNote')}
                    </small>
                    <b>{websiteDisplay}</b>
                  </span>
                  <span className={styles.websiteAction} aria-hidden="true">
                    <ExternalLink size={16} />
                  </span>
                </a>
              )}

              {contestant.bio && (
                <div className={styles.bioBlock}>
                  <h2>{tCand('aboutName', { name: firstName })}</h2>
                  <p>{contestant.bio}</p>
                </div>
              )}
            </div>
          </div>

          {others.length > 0 && (
            <section className={styles.othersSection}>
              <div className={styles.othersHead}>
                <h2>{tCand('moreTerm', { termPlural: termPlural.toLowerCase() })}</h2>
                <Link className="text-action" href={`/events/${event.slug}/contestants`}>
                  {tCommon('viewAll')} <ArrowRight size={16} />
                </Link>
              </div>
              <div className="contestant-grid">
                {others.map((x) => (
                  <ContestantCard
                    contestant={x}
                    eventSlug={event.slug}
                    resultsVisible={event.resultsVisible}
                    votingOpen={votingOpen}
                    winnerIds={winnerIds}
                    key={x.id}
                  />
                ))}
              </div>
            </section>
          )}
        </main>

        <div className={styles.mobileBar}>
          {votingOpen ? (
            <Link className={`btn btn-primary ${styles.mobileVoteBtn}`} href={votePath}>
              {tCand('voteFor', { name: firstName })} <ArrowRight size={16} />
            </Link>
          ) : phase === 'upcoming' ? (
            <Link className={`btn btn-primary ${styles.mobileVoteBtn}`} href={votePath}>
              <Clock3 size={16} /> {tCommon('votingOpensSoonShort')}
            </Link>
          ) : phase === 'paused' ? (
            <Link className={`btn btn-primary ${styles.mobileVoteBtn}`} href={votePath}>
              <PauseCircle size={16} /> {tCommon('votingPausedShort')}
            </Link>
          ) : (
            <Link className={`btn btn-primary ${styles.mobileVoteBtn}`} href={resultsHref}>
              {phase === 'announced' ? tCommon('viewWinnersShort') : tCommon('votingClosedShort')}{' '}
              <ArrowRight size={16} />
            </Link>
          )}
        </div>
      </EventTakeoverLayout>
    </EventLocaleProvider>
  );
}
