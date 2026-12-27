'use client';

import Link from 'next/link';
import { ArrowRight, CircleDollarSign, Sparkles, TrendingUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import type { ContestantDocument, EventDocument } from '@/types/domain';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { APP_TIMEZONE, formatNumber } from '@/lib/i18n/locale';
import {
  buildCompetitionRankMap,
  formatContestantNumber,
  formatOrdinalRank,
} from '@/lib/utils/ranking';
import type { EventAnalyticsBundle } from '@/lib/services/voting';
import styles from '@/app/(organizer)/organizer/organizer-page.module.css';

type Period = '7d' | '30d' | 'all';

export function OrganizerAnalyticsView({
  event,
  bundle,
  contestants,
}: {
  event: EventDocument | null;
  bundle: EventAnalyticsBundle | null;
  contestants: ContestantDocument[];
}) {
  const locale = useLocale();
  const t = useTranslations('organizer');
  const tCommon = useTranslations('common');
  const [period, setPeriod] = useState<Period>('7d');

  if (!event || !bundle) {
    return (
      <main className={styles.page}>
        <header className={styles.heading}>
          <div>
            <p className="overline">{t('analyticsOverline')}</p>
            <h1>
              {t('analyticsLead')} <em>{t('analyticsEm')}</em>
            </h1>
            <p>{t('analyticsEmptyDesc')}</p>
          </div>
          <Link className={styles.primaryBtn} href="/organizer/events">
            {t('openEventStudio')} <ArrowRight size={14} />
          </Link>
        </header>
      </main>
    );
  }

  const periodLabels: Record<Period, string> = {
    '7d': t('period7dLong'),
    '30d': t('period30dLong'),
    all: t('periodAllLong'),
  };

  const current = bundle[period];
  const rankById = buildCompetitionRankMap(contestants);
  const topVotes = Math.max(1, ...contestants.map((c) => c.votes ?? 0));

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">{t('analyticsOverline')}</p>
          <h1>
            {t('analyticsLead')} <em>{t('analyticsEm')}</em>
          </h1>
          <p>{t('analyticsLiveDesc', { title: event.title })}</p>
        </div>
        <div className={styles.filterGroup}>
          {(
            [
              ['7d', t('period7d')],
              ['30d', t('period30d')],
              ['all', t('periodAll')],
            ] as [Period, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`${styles.filterBtn} ${period === key ? styles.filterBtnActive : ''}`}
              onClick={() => setPeriod(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <section className={styles.metrics}>
        <article>
          <span className={styles.metricIcon}>
            <TrendingUp />
          </span>
          <p>{t('totalVotesPeriod', { period: periodLabels[period] })}</p>
          <h3>{formatNumber(current.totalVotes, locale)}</h3>
          <small>{t('recordedFirestore')}</small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <Sparkles />
          </span>
          <p>{t('momoOrders')}</p>
          <h3>{formatNumber(current.orderCount, locale)}</h3>
          <small>{t('paidPacksFulfilled')}</small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <CircleDollarSign />
          </span>
          <p>{t('avgPackageValue')}</p>
          <h3>
            {formatNumber(current.avgPackageFcfa, locale)} <small>FCFA</small>
          </h3>
          <small>{t('perConfirmedOrder')}</small>
        </article>
      </section>

      <section className={styles.grid}>
        <article className={styles.card}>
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 6 }}>
                {t('volumeTrend')}
              </p>
              <h2>
                {t('eventPace')} <em>{periodLabels[period]}.</em>
              </h2>
            </div>
          </div>
          <div className={styles.chartLegend}>
            <span>
              <i /> {t('votesReceived7d')}
            </span>
            <b>
              {formatNumber(current.todayVotes, locale)} <small>{t('today')}</small>
            </b>
          </div>
          <div className={styles.bars}>
            {current.dailyBuckets.map((bucket) => {
              const isToday = Boolean(bucket.isToday ?? bucket.label === 'Today');
              const label = isToday
                ? locale === 'fr'
                  ? 'Auj.'
                  : t('today')
                : bucket.key
                  ? new Date(`${bucket.key}T12:00:00Z`).toLocaleDateString(
                      locale === 'fr' ? 'fr-FR' : 'en-GB',
                      { timeZone: APP_TIMEZONE, weekday: 'short' },
                    )
                  : bucket.label;
              return (
                <div key={bucket.key ?? bucket.label}>
                  <i style={{ height: `${bucket.heightPct}%` }} />
                  <small>{label}</small>
                </div>
              );
            })}
          </div>
        </article>

        <article className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <p className="overline" style={{ marginBottom: 6 }}>
                {t('voteChannels')}
              </p>
              <h2>{t('howVotersParticipate')}</h2>
            </div>
          </div>
          <div className={styles.channelList}>
            <div className={styles.channelItem}>
              <div>
                <b>{tCommon('mtnFull')}</b>
                <span>
                  {formatNumber(current.mtnVotes, locale)} {tCommon('votes')} · {current.mtnShare}%
                </span>
              </div>
              <div className={styles.progressTrack}>
                <div className={styles.progressFill} style={{ width: `${current.mtnShare}%` }} />
              </div>
            </div>
            <div className={styles.channelItem}>
              <div>
                <b>{tCommon('orangeMoney')}</b>
                <span>
                  {formatNumber(current.orangeVotes, locale)} {tCommon('votes')} ·{' '}
                  {current.orangeShare}%
                </span>
              </div>
              <div className={styles.progressTrack}>
                <div className={styles.progressFill} style={{ width: `${current.orangeShare}%` }} />
              </div>
            </div>
          </div>
        </article>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('topContestants')}</h2>
          <Link href="/leaderboard">
            {t('openPublicLeaderboard')} <ArrowRight size={13} />
          </Link>
        </div>
        {contestants.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '10px 0' }}>{t('noContestantsYet')}</p>
        ) : (
          contestants.map((contestant, idx) => (
            <div className={styles.row} key={contestant.id}>
              <div className={styles.rowMain}>
                {contestant.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={optimizeCloudinaryUrl(contestant.photoUrl, 'avatar')}
                    alt={contestant.name}
                    className={styles.avatar}
                    style={{ objectFit: 'cover' }}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className={styles.avatar} style={{ background: contestant.color }}>
                    {contestant.name
                      .split(' ')
                      .map((part) => part[0])
                      .join('')}
                  </span>
                )}
                <div>
                  <b>
                    {contestant.name} · {formatContestantNumber(contestant.number, locale)}
                  </b>
                  <small>{contestant.category}</small>
                </div>
              </div>
              <div style={{ display: 'grid', gap: 5 }}>
                <div className={styles.progressTrack}>
                  <div
                    className={styles.progressFill}
                    style={{
                      width: `${Math.round(((contestant.votes ?? 0) / topVotes) * 100)}%`,
                    }}
                  />
                </div>
                <small style={{ margin: 0 }}>
                  {formatNumber(contestant.votes ?? 0, locale)} {tCommon('votes')}
                </small>
              </div>
              <span className={styles.badge}>
                {formatOrdinalRank(rankById[contestant.id] ?? idx + 1, locale)}
              </span>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
