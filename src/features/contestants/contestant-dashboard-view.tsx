'use client';

import Link from 'next/link';
import { ArrowRight, Clock3, ExternalLink, TrendingUp, Trophy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { ContestantDocument, EventDocument } from '@/types/domain';
import { CandidateShareKit } from '@/components/public/candidate-share-kit';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatDateTime, formatNumber } from '@/lib/i18n/locale';
import { formatOrdinalRank } from '@/lib/utils/ranking';
import type { VoteRecordDoc } from '@/lib/services/voting';
import styles from '@/app/(contestant)/contestant/contestant-page.module.css';

function initialsOf(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'CN'
  );
}

export function ContestantDashboardView({
  event,
  contestant,
  rank,
  leaderVotes,
  totalEventVotes,
  rivalName,
  rivalDelta,
  orderCount,
  votesToday,
  daysLeft,
  recentVotes,
  fallbackName,
}: {
  event: EventDocument | null;
  contestant: ContestantDocument | null;
  rank: number | null;
  leaderVotes: number;
  totalEventVotes: number;
  rivalName: string | null;
  rivalDelta: number;
  orderCount: number;
  votesToday: number;
  daysLeft: string;
  recentVotes: VoteRecordDoc[];
  fallbackName: string;
}) {
  const locale = useLocale();
  const t = useTranslations('contestant');
  const tCommon = useTranslations('common');
  const tOrg = useTranslations('organizer');

  if (!event || !contestant) {
    return (
      <main className={styles.page}>
        <header className={styles.heading}>
          <div>
            <p className="overline">{t('portalOverline')}</p>
            <h1>
              {t('goodMorning')} <em>{fallbackName}.</em>
            </h1>
            <p>{t('noEventDesc')}</p>
          </div>
          <Link className={styles.primaryBtn} href="/contestant/profile">
            {t('previewProfile')} <ArrowRight size={15} />
          </Link>
        </header>
      </main>
    );
  }

  const firstName = contestant.name.split(' ')[0];
  const publicProfileHref = `/events/${event.slug}/contestants/${contestant.slug}`;
  const votePath = `/vote/${contestant.id}`;
  const myVotes = contestant.votes ?? 0;
  const sharePct = totalEventVotes > 0 ? Math.round((myVotes / totalEventVotes) * 100) : 0;
  const progressPct =
    leaderVotes > 0 ? Math.min(100, Math.max(4, Math.round((myVotes / leaderVotes) * 100))) : 0;

  let standingSummary = t('competingIn', { event: event.title });
  if (rank === 1 && rivalName) {
    standingSummary = t('leadingBy', { name: rivalName, count: rivalDelta });
  } else if (rank && rank > 1 && rivalName) {
    standingSummary = t('behindLeader', { name: rivalName, count: rivalDelta });
  }

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">
            {event.title.toUpperCase()} · {t('contestantNum', { number: contestant.number }).toUpperCase()}
          </p>
          <h1>
            {t('goodMorning')} <em>{firstName}.</em>
          </h1>
          <p>{t('dashboardDesc')}</p>
        </div>
      </header>

      <section className={styles.banner}>
        <div className={styles.bannerTop}>
          <div className={styles.heroIdentity}>
            <div className={styles.heroAvatar} style={{ background: contestant.color }}>
              {contestant.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={optimizeCloudinaryUrl(contestant.photoUrl, 'thumb')}
                  alt={contestant.name}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                initialsOf(contestant.name)
              )}
            </div>
            <div className={styles.heroCopy}>
              <span className={styles.bannerBadge}>{t('liveStanding')}</span>
              <h2>
                {rank ? t('rankOverall', { rank: formatOrdinalRank(rank, locale) }) : t('unranked')}
              </h2>
              <p>{standingSummary}</p>
            </div>
          </div>

          <div className={styles.bannerActions}>
            <Link className={styles.primaryBtn} href="/contestant/profile">
              {t('editProfile')} <ArrowRight size={15} />
            </Link>
            <Link className={styles.ghostBtn} href={publicProfileHref}>
              {t('publicPage')} <ExternalLink size={14} />
            </Link>
          </div>
        </div>

        <div className={styles.progress}>
          <div className={styles.progressHead}>
            <span>
              <b>{formatNumber(myVotes, locale)}</b> {t('confirmedVotes')}
            </span>
            <span>{t('shareOfEvent', { pct: sharePct })}</span>
          </div>
          <div className={styles.progressTrack} aria-hidden="true">
            <div className={styles.progressFill} style={{ width: `${progressPct}%` }} />
          </div>
          <div className={styles.progressFoot}>
            <strong>{t('votesTodayDelta', { count: formatNumber(votesToday, locale) })}</strong>
            <span>{t('progressToFirst', { pct: progressPct })}</span>
          </div>
        </div>
      </section>

      <section className={styles.metrics}>
        <article>
          <span className={styles.metricIcon}>
            <Trophy />
          </span>
          <p>{t('totalVotes')}</p>
          <h3>{formatNumber(myVotes, locale)}</h3>
          <small>{t('ordersCount', { count: formatNumber(orderCount, locale) })}</small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <TrendingUp />
          </span>
          <p>{t('votesToday')}</p>
          <h3>{formatNumber(votesToday, locale)}</h3>
          <small>{t('liveFirestoreCount')}</small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <Clock3 />
          </span>
          <p>{t('daysLeft')}</p>
          <h3>{daysLeft}</h3>
          <small>
            {event.resultVisibility === 'live' ? tOrg('liveLeaderboard') : tCommon('resultsHidden')}
          </small>
        </article>
      </section>

      <section className={styles.grid}>
        <article className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <p className="overline" style={{ marginBottom: 6 }}>
                {t('justIn')}
              </p>
              <h2>{t('recentSupporters')}</h2>
            </div>
            <Link href="/contestant/votes">
              {tCommon('viewAll')} <ArrowRight size={14} />
            </Link>
          </div>
          {recentVotes.length === 0 ? (
            <p className={styles.emptyText}>{t('noVotesYet')}</p>
          ) : (
            recentVotes.map((item) => (
              <div className={styles.activityRow} key={item.id}>
                <span
                  style={{
                    background: item.paymentMethod === 'mtn' ? '#fef08a' : '#fed7aa',
                  }}
                >
                  {item.paymentMethod === 'mtn' ? 'MTN' : 'OM'}
                </span>
                <p>
                  <b>{item.voterName || tOrg('supporter')}</b>{' '}
                  {t('sentVotes', { count: item.votes, pack: item.packageName })}
                  <small>
                    {formatNumber(item.amountFcfa, locale)} FCFA ·{' '}
                    {item.createdAt ? formatDateTime(item.createdAt, locale) : tCommon('justNow')}
                  </small>
                </p>
              </div>
            ))
          )}
        </article>

        <div className={styles.shareWrap}>
          <CandidateShareKit
            contestantId={contestant.id}
            contestantName={contestant.name}
            contestantNumber={contestant.number}
            eventSlug={event.slug}
            eventTitle={event.title}
            pricePerVoteFcfa={event.pricePerVoteFcfa ?? null}
            votePath={votePath}
            profilePath={publicProfileHref}
          />
        </div>
      </section>
    </main>
  );
}
