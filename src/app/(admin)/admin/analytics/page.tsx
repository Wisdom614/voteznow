import { getLocale, getTranslations } from 'next-intl/server';
import { APP_TIMEZONE, formatNumber } from '@/lib/i18n/locale';
import {
  computeCompetitionRanks,
  formatContestantNumber,
  formatOrdinalRank,
  sortContestantsByVotes,
} from '@/lib/utils/ranking';
import { getActiveCompetition, listEventContestants } from '@/lib/services/competitions';
import { getPlatformAnalyticsSummary } from '@/lib/services/voting';
import { EMPTY_PLATFORM_ANALYTICS, safeFetch } from '@/lib/utils/safe-fetch';
import styles from '../admin-page.module.css';

export const dynamic = 'force-dynamic';

export default async function AdminAnalyticsPage() {
  const [summary, active, locale, t, tOrg, tCommon] = await Promise.all([
    safeFetch(
      getPlatformAnalyticsSummary(),
      EMPTY_PLATFORM_ANALYTICS,
      'admin.analytics.summary',
    ),
    safeFetch(
      getActiveCompetition(),
      { pointer: null, event: null },
      'admin.analytics.activeCompetition',
    ),
    getLocale(),
    getTranslations('admin'),
    getTranslations('organizer'),
    getTranslations('common'),
  ]);
  const contestants = active.event
    ? sortContestantsByVotes(
        await safeFetch(
          listEventContestants(active.event.id),
          [],
          'admin.analytics.contestants',
        ),
      )
    : [];
  const topContestants = contestants.slice(0, 6);
  const topRanks = computeCompetitionRanks(topContestants);
  const maxContestantVotes = Math.max(1, topContestants[0]?.votes ?? 1);

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">{t('insightsOverline')}</p>
          <h1>
            {t('analyticsLead')} <em>{t('analyticsEm')}</em>
          </h1>
          <p>{t('analyticsDesc')}</p>
        </div>
      </header>

      <section className={styles.stats} style={{ maxWidth: 'none' }}>
        <article>
          <b>{formatNumber(summary.votesLast7Days, locale)}</b>
          <span>{t('votesLast7d')}</span>
        </article>
        <article>
          <b>{formatNumber(summary.totalOrders, locale)}</b>
          <span>{t('paidOrdersConfirmed')}</span>
        </article>
        <article>
          <b>{formatNumber(summary.registeredUsers, locale)}</b>
          <span>{t('registeredAccounts')}</span>
        </article>
      </section>

      <section className={styles.analyticsGrid}>
        <article className={styles.chartCard}>
          <div className={styles.chartHead}>
            <h2>{t('volume7d')}</h2>
            <span className={styles.chartPill}>
              {t('allTimeVotes', { count: formatNumber(summary.totalVotes, locale) })}
            </span>
          </div>
          <div className={styles.chartBars}>
            {summary.dailyBuckets.map((bucket) => {
              const isToday = Boolean(bucket.isToday ?? bucket.label === 'Today');
              const formattedLabel = isToday
                ? locale === 'fr'
                  ? "Auj."
                  : 'Today'
                : bucket.key
                  ? new Date(`${bucket.key}T12:00:00Z`).toLocaleDateString(
                      locale === 'fr' ? 'fr-FR' : 'en-GB',
                      { timeZone: APP_TIMEZONE, weekday: 'short' },
                    )
                  : bucket.label;
              return (
                <div className={styles.chartCol} key={bucket.key ?? bucket.label}>
                  {bucket.votes > 0 && (
                    <span className={styles.chartValue}>
                      {formatNumber(bucket.votes, locale)}
                    </span>
                  )}
                  <i
                    className={`${styles.chartBar} ${isToday ? styles.chartBarToday : ''}`}
                    style={{ height: `${Math.max(4, bucket.heightPct)}%` }}
                  />
                  <span className={styles.chartLabel}>{formattedLabel}</span>
                </div>
              );
            })}
          </div>
        </article>

        <article className={styles.card} style={{ marginTop: 0 }}>
          <div className={styles.cardHeader}>
            <h2>{t('momoBreakdown')}</h2>
            <span className={styles.filter}>
              {t('avgOrder', { amount: formatNumber(summary.avgOrderFcfa, locale) })}
            </span>
          </div>
          <div className={styles.splitWrap}>
            <div className={styles.splitTrack} aria-label={t('momoBreakdown')}>
              <div className={styles.splitMtn} style={{ width: `${summary.mtnShare}%` }} />
              <div className={styles.splitOrange} style={{ width: `${summary.orangeShare}%` }} />
            </div>
            <div className={styles.splitLegend}>
              <div className={styles.splitRow}>
                <div className={styles.splitName}>
                  <i className={styles.dotMtn} />
                  <div>
                    <b>{tCommon('mtnFull')}</b>
                    <small>
                      {formatNumber(summary.mtnVotes, locale)} {tCommon('votes')}
                    </small>
                  </div>
                </div>
                <span className={styles.splitPct}>{summary.mtnShare}%</span>
              </div>
              <div className={styles.splitRow}>
                <div className={styles.splitName}>
                  <i className={styles.dotOrange} />
                  <div>
                    <b>{tCommon('orangeMoney')}</b>
                    <small>
                      {formatNumber(summary.orangeVotes, locale)} {tCommon('votes')}
                    </small>
                  </div>
                </div>
                <span className={styles.splitPct}>{summary.orangeShare}%</span>
              </div>
            </div>
          </div>
        </article>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>
            {active.event
              ? `${tOrg('topContestants')} — ${active.event.title}`
              : tOrg('topContestants')}
          </h2>
          <span className={styles.filter}>
            {summary.totalEvents} {t('totalEvents').toLowerCase()}
          </span>
        </div>
        {!active.event || contestants.length === 0 ? (
          <p style={{ fontSize: 13.5, color: '#64748b', margin: '10px 0' }}>
            {tOrg('noContestantsYet')}
          </p>
        ) : (
          <div>
            {topContestants.map((contestant, index) => {
              const votes = contestant.votes ?? 0;
              const widthPct = Math.max(4, Math.round((votes / maxContestantVotes) * 100));
              return (
                <div className={styles.leaderRow} key={contestant.id}>
                  <span className={styles.leaderRank}>
                    {formatOrdinalRank(topRanks[index], locale)}
                  </span>
                  <div className={styles.leaderMain}>
                    <b>
                      {contestant.name} · {formatContestantNumber(contestant.number, locale)}
                    </b>
                    <small>{contestant.category}</small>
                    <div className={styles.leaderBar}>
                      <div className={styles.leaderFill} style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                  <span className={styles.leaderVotes}>
                    {formatNumber(votes, locale)} {tCommon('votes')}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
