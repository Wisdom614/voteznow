'use client';

import Link from 'next/link';
import { ArrowRight, Clock3, Crown, EyeOff, Lock, PauseCircle, Search, Smartphone, Trophy, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { OfficialWinnersShowcase } from '@/components/public/official-winners-showcase';
import { ThemeHeroArt } from '@/features/event-templates/theme-art';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatDateTime, formatFcfa, formatNumber } from '@/lib/i18n/locale';
import { getEventVotingPhase } from '@/lib/utils/event-lifecycle';
import {
  formatContestantNumber,
  formatOrdinalRank,
  normalizeContestantSearchQuery,
} from '@/lib/utils/ranking';
import type { PublicContestant, PublicEvent } from '@/lib/services/public-data';
import styles from './leaderboard-board.module.css';

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function rankClass(rank: number | null): string {
  if (rank === 1) return styles.rankGold;
  if (rank === 2) return styles.rankSilver;
  if (rank === 3) return styles.rankBronze;
  return styles.rankNeutral;
}

export function LeaderboardBoard({
  event,
  contestants,
}: {
  event: PublicEvent;
  contestants: PublicContestant[];
}) {
  const locale = useLocale();
  const tPub = useTranslations('publicPages');
  const tCommon = useTranslations('common');
  const tTpl = useTranslations(`templates.${event.template}`);

  const term = tTpl('contestantTerm');
  const termPlural = tTpl('contestantPlural');
  const allKey = '__ALL__';

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(allKey);

  const categories = useMemo(
    () => [allKey, ...Array.from(new Set(contestants.map((c) => c.category).filter(Boolean)))],
    [contestants],
  );

  const filtered = useMemo(() => {
    const q = normalizeContestantSearchQuery(query);
    return contestants.filter((c) => {
      const catMatch = category === allKey || c.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.number.toLowerCase().includes(q) ||
        (c.city ?? '').toLowerCase().includes(q)
      );
    });
  }, [contestants, category, query]);

  const totalVotes = useMemo(
    () =>
      event.totalVotes ||
      contestants.reduce((sum, item) => sum + (item.votes ?? 0), 0),
    [event.totalVotes, contestants],
  );
  const leaderVotes = contestants[0]?.votes ?? 0;

  const phase = getEventVotingPhase(event);
  const votingOpen = phase === 'open';
  const isFiltered = query.trim().length > 0 || category !== allKey;
  const showPodium = event.resultsVisible && contestants.length >= 2 && !isFiltered;
  const podium = showPodium ? contestants.slice(0, 3) : [];
  const listContestants = showPodium ? filtered.slice(3) : filtered;
  const totalLabel =
    event.contestants === 1 ? term.toLowerCase() : termPlural.toLowerCase();

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <ThemeHeroArt template={event.template} compact />
        <div className={`site-wrap ${styles.heroInner}`}>
          <div className={styles.heroTop}>
            <p className={styles.heroKicker}>
              {event.title} ·{' '}
              {phase === 'announced'
                ? tPub('officialWinnersOverline')
                : phase === 'closed'
                  ? tPub('votingClosedBadge')
                  : phase === 'paused'
                    ? tPub('votingPausedBadge')
                    : phase === 'upcoming'
                      ? tPub('votingOpensSoonBadge')
                      : event.resultsVisible
                        ? tPub('liveStandingsOverline')
                        : tPub('resultStatusOverline')}
            </p>
            <h1 className={styles.heroTitle}>
              {phase === 'closed' || phase === 'announced'
                ? tPub('finalStandingsTitle')
                : tPub('theLeaderboard')}
            </h1>
            <p className={styles.heroLead}>
              {event.resultsVisible
                ? tPub('leaderboardLiveDesc', { termPlural: termPlural.toLowerCase() })
                : tPub('leaderboardHiddenDesc', {
                    organizer: event.organizer,
                    term: term.toLowerCase(),
                  })}
            </p>
          </div>

          <div className={styles.heroBottom}>
            <div className={styles.statChips}>
              <div className={styles.statChip}>
                <Trophy size={15} />
                <span>
                  <b>
                    {event.resultsVisible
                      ? formatNumber(totalVotes, locale)
                      : tCommon('hidden')}
                  </b>{' '}
                  {event.resultsVisible ? tPub('votesCast') : tPub('untilReveal')}
                </span>
              </div>
              <div className={styles.statChip}>
                <Users size={15} />
                <span>
                  <b>{event.contestants}</b> {totalLabel}
                </span>
              </div>
              <div className={styles.statChip}>
                {phase === 'announced' ? (
                  <Crown size={15} />
                ) : phase === 'closed' ? (
                  <Lock size={15} />
                ) : phase === 'paused' ? (
                  <PauseCircle size={15} />
                ) : phase === 'upcoming' ? (
                  <Clock3 size={15} />
                ) : (
                  <Smartphone size={15} />
                )}
                <span>
                  {phase === 'announced' ? (
                    <b>{tPub('winnersAnnouncedBadge')}</b>
                  ) : phase === 'closed' ? (
                    <b>{tPub('votingClosedBadge')}</b>
                  ) : phase === 'paused' ? (
                    <b>{tPub('votingPausedBadge')}</b>
                  ) : phase === 'upcoming' ? (
                    <b>{tPub('votingOpensSoonBadge')}</b>
                  ) : (
                    <>
                      <b>{formatFcfa(event.pricePerVoteFcfa, locale)}</b> {tPub('perVote')}
                    </>
                  )}
                </span>
              </div>
            </div>

            <Link className={styles.heroAction} href={`/events/${event.slug}/contestants`}>
              {tPub('allFinalists')} <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <main className={`site-wrap ${styles.body}`}>
        {phase === 'announced' && (
          <OfficialWinnersShowcase event={event} contestants={contestants} compact />
        )}

        {phase === 'closed' && (
          <div className={`${styles.sealedBanner} profile-surface-card`}>
            <span className={styles.sealedIcon}>
              <Lock size={20} />
            </span>
            <div>
              <h2>{tPub('votingClosedBannerTitle')}</h2>
              <p>{tPub('votingClosedBannerBody', { organizer: event.organizer })}</p>
            </div>
          </div>
        )}

        {phase === 'upcoming' && (
          <div className={`${styles.sealedBanner} profile-surface-card`}>
            <span className={styles.sealedIcon}>
              <Clock3 size={20} />
            </span>
            <div>
              <h2>{tPub('votingUpcomingBannerTitle')}</h2>
              <p>
                {tPub('votingUpcomingBannerBody', {
                  date: event.votingStartsAt
                    ? formatDateTime(event.votingStartsAt, locale)
                    : tPub('opensSoonShort'),
                })}
              </p>
            </div>
          </div>
        )}

        {phase === 'paused' && (
          <div className={`${styles.sealedBanner} profile-surface-card`}>
            <span className={styles.sealedIcon}>
              <PauseCircle size={20} />
            </span>
            <div>
              <h2>{tPub('votingPausedBannerTitle')}</h2>
              <p>{tPub('votingPausedBannerBody', { organizer: event.organizer })}</p>
            </div>
          </div>
        )}

        {!event.resultsVisible && phase !== 'announced' && (
          <div className={`${styles.sealedBanner} profile-surface-card`}>
            <span className={styles.sealedIcon}>
              <EyeOff size={20} />
            </span>
            <div>
              <h2>{tPub('sealedTitle')}</h2>
              <p>{tPub('resultsHiddenBannerBody')}</p>
            </div>
          </div>
        )}

        {showPodium && (
          <section className={styles.podiumGrid} aria-label={tPub('liveStandings')}>
            {podium.map((item, idx) => {
              const rank = item.rank ?? idx + 1;
              const votes = item.votes ?? 0;
              const sharePct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
              const barPct =
                leaderVotes > 0 ? Math.max(5, Math.round((votes / leaderVotes) * 100)) : 0;
              const orderClass =
                idx === 0
                  ? styles.podiumOrder1
                  : idx === 1
                    ? styles.podiumOrder2
                    : styles.podiumOrder3;
              const firstClass = rank === 1 ? styles.podiumFirst : '';
              const profileHref = `/events/${event.slug}/contestants/${item.slug}`;

              return (
                <article
                  key={item.id}
                  className={`${styles.podiumCard} ${orderClass} ${firstClass} profile-surface-card`}
                >
                  <div className={styles.podiumTop}>
                    <Link
                      href={profileHref}
                      className={styles.podiumAvatarLink}
                      style={{ background: item.color }}
                      aria-label={item.name}
                    >
                      {item.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={optimizeCloudinaryUrl(item.photoUrl, 'card')}
                          alt={item.name}
                          className={styles.podiumAvatarImg}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        initialsOf(item.name)
                      )}
                    </Link>

                    <div className={styles.podiumMeta}>
                      <span className={`${styles.rankPill} ${rankClass(rank)}`}>
                        <Trophy size={11} /> {formatOrdinalRank(rank, locale)}
                        {rank === 1 && votes > 0 ? ` · ${tPub('leadingNow')}` : ''}
                      </span>
                      <Link href={profileHref} className={styles.podiumName}>
                        {item.name}
                      </Link>
                      <p className={styles.podiumSub}>
                        {formatContestantNumber(item.number, locale)}
                        {item.category ? ` · ${item.category}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className={styles.podiumStats}>
                    <div className={styles.podiumVotesRow}>
                      <strong>{formatNumber(votes, locale)}</strong>
                      <span>{tPub('shareOfVotes', { pct: sharePct })}</span>
                    </div>
                    <div className={styles.progressTrack} aria-hidden="true">
                      <div className={styles.progressFill} style={{ width: `${barPct}%` }} />
                    </div>
                  </div>

                  <div className={styles.podiumActions}>
                    <Link
                      className={styles.profileBtn}
                      href={profileHref}
                      style={!votingOpen ? { gridColumn: '1 / -1' } : undefined}
                    >
                      {tPub('viewProfile')}
                    </Link>
                    {votingOpen && (
                      <Link className={styles.voteBtn} href={`/vote/${item.id}`}>
                        {tCommon('vote')} <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {contestants.length > 0 && (
          <div className={styles.toolbar}>
            <label className={styles.searchBox}>
              <Search size={18} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tPub('searchRankPlaceholder')}
                aria-label={tPub('searchRankPlaceholder')}
              />
              {query && (
                <button
                  type="button"
                  className={styles.clearBtn}
                  onClick={() => setQuery('')}
                >
                  {tCommon('close')}
                </button>
              )}
            </label>

            {categories.length > 2 && (
              <div className={styles.filterRow}>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`${styles.filterChip} ${
                      category === cat ? styles.filterChipActive : ''
                    }`}
                    onClick={() => setCategory(cat)}
                  >
                    {cat === allKey ? tPub('allCategories') : cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {contestants.length === 0 ? (
          <div className={`${styles.emptyCard} profile-surface-card`}>
            <p>{tPub('leaderboardEmptyList', { termPlural })}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className={`${styles.emptyCard} profile-surface-card`}>
            <p>{tPub('noMatchingContestants')}</p>
            <button
              type="button"
              className={styles.profileBtn}
              onClick={() => {
                setQuery('');
                setCategory(allKey);
              }}
            >
              {tPub('clearFilter')}
            </button>
          </div>
        ) : listContestants.length > 0 ? (
          <section className={styles.listSection} aria-label={tPub('theLeaderboard')}>
            {showPodium && (
              <div className={styles.listHeader}>
                <span>{tPub('remainingStandings')}</span>
                <small>{listContestants.length}</small>
              </div>
            )}
            <div className={styles.list}>
              {listContestants.map((item) => {
              const votes = item.votes ?? 0;
              const rank = item.rank;
              const isTopThree = event.resultsVisible && rank !== null && rank <= 3;
              const sharePct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
              const barPct =
                leaderVotes > 0 ? Math.max(4, Math.round((votes / leaderVotes) * 100)) : 0;
              const behind = Math.max(0, leaderVotes - votes);
              const profileHref = `/events/${event.slug}/contestants/${item.slug}`;

              return (
                <article key={item.id} className={`${styles.row} profile-surface-card`}>
                  <span className={styles.rowRank}>
                    {event.resultsVisible && rank !== null ? (
                      isTopThree ? (
                        <span className={`${styles.rowRankTop} ${rankClass(rank)}`}>
                          {formatOrdinalRank(rank, locale)}
                        </span>
                      ) : (
                        formatOrdinalRank(rank, locale)
                      )
                    ) : (
                      formatContestantNumber(item.number, locale)
                    )}
                  </span>

                  <Link
                    href={profileHref}
                    className={styles.rowAvatar}
                    style={{ background: item.color }}
                    aria-label={item.name}
                  >
                    {item.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={optimizeCloudinaryUrl(item.photoUrl, 'avatar')}
                        alt={item.name}
                        className={styles.rowAvatarImg}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      initialsOf(item.name)
                    )}
                  </Link>

                  <div className={styles.rowMain}>
                    <Link href={profileHref} className={styles.rowName}>
                      {item.name}
                    </Link>
                    <span className={styles.rowSub}>
                      {term} {formatContestantNumber(item.number, locale)}
                      {item.category ? ` · ${item.category}` : ''}
                    </span>

                    {event.resultsVisible && (
                      <div className={styles.rowBarWrap}>
                        <div className={styles.progressTrack} aria-hidden="true">
                          <div className={styles.progressFill} style={{ width: `${barPct}%` }} />
                        </div>
                        <div className={styles.rowBarMeta}>
                          <span className={styles.rowVotesMobile}>
                            <b>{formatNumber(votes, locale)}</b> {tCommon('votes')}
                          </span>
                          <span>{tPub('shareOfVotes', { pct: sharePct })}</span>
                          {rank !== 1 && behind > 0 && (
                            <span>
                              {tPub('votesBehind', { count: formatNumber(behind, locale) })}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className={styles.rowRight}>
                    <div className={styles.rowVotesDesktop}>
                      {event.resultsVisible ? (
                        <>
                          <b>{formatNumber(votes, locale)}</b>
                          <span>{tCommon('votes')}</span>
                        </>
                      ) : (
                        <>
                          <b>{tPub('hiddenTotals')}</b>
                          <span>{tPub('totalsLabel')}</span>
                        </>
                      )}
                    </div>
                    <Link
                      className={`${styles.profileBtn} ${votingOpen ? styles.rowProfileDesktop : ''}`}
                      href={profileHref}
                    >
                      {tPub('viewProfile')}
                    </Link>
                    {votingOpen && (
                      <Link className={styles.rowVoteBtn} href={`/vote/${item.id}`}>
                        {tCommon('vote')} <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>
                </article>
              );
              })}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
