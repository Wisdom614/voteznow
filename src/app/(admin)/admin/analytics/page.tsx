import { getLocale, getTranslations } from 'next-intl/server';
import { formatNumber } from '@/lib/i18n/locale';
import { getActiveCompetition, listEventContestants } from '@/lib/services/competitions';
import { getPlatformAnalyticsSummary } from '@/lib/services/voting';
import styles from '../admin-page.module.css';

export const dynamic = 'force-dynamic';

export default async function AdminAnalyticsPage() {
  const [summary, active, locale, t, tOrg, tCommon] = await Promise.all([
    getPlatformAnalyticsSummary(),
    getActiveCompetition(),
    getLocale(),
    getTranslations('admin'),
    getTranslations('organizer'),
    getTranslations('common'),
  ]);
  const contestants = active.event ? await listEventContestants(active.event.id) : [];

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

      <section className={styles.stats}>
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

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('volume7d')}</h2>
          <span className={styles.filter}>
            {t('allTimeVotes', { count: formatNumber(summary.totalVotes, locale) })}
          </span>
        </div>
        <div
          style={{
            height: 180,
            marginTop: 14,
            paddingBottom: 20,
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 12,
            alignItems: 'end',
            borderBottom: '1px solid #e5eaee',
          }}
        >
          {summary.dailyBuckets.map((bucket) => (
            <div
              key={bucket.label}
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 6,
                position: 'relative',
              }}
            >
              <i
                style={{
                  display: 'block',
                  width: '100%',
                  maxWidth: 32,
                  height: `${bucket.heightPct}%`,
                  background: bucket.label === 'Today' ? '#1bb99b' : '#93e2d3',
                  borderRadius: '4px 4px 0 0',
                }}
              />
              <small
                style={{
                  position: 'absolute',
                  bottom: -20,
                  fontSize: 9,
                  color: '#85919e',
                }}
              >
                {bucket.label}
              </small>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('momoBreakdown')}</h2>
          <span className={styles.filter}>
            {t('avgOrder', { amount: formatNumber(summary.avgOrderFcfa, locale) })}
          </span>
        </div>
        <div className={styles.row}>
          <div>
            <b>{tCommon('mtnFull')}</b>
            <small>
              {formatNumber(summary.mtnVotes, locale)} {tCommon('votes')}
            </small>
          </div>
          <small>{t('ofVolume', { pct: summary.mtnShare })}</small>
          <span>{summary.mtnShare}%</span>
        </div>
        <div className={styles.row}>
          <div>
            <b>{tCommon('orangeMoney')}</b>
            <small>
              {formatNumber(summary.orangeVotes, locale)} {tCommon('votes')}
            </small>
          </div>
          <small>{t('ofVolume', { pct: summary.orangeShare })}</small>
          <span>{summary.orangeShare}%</span>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>
            {active.event ? `${tOrg('topContestants')} — ${active.event.title}` : tOrg('topContestants')}
          </h2>
          <span className={styles.filter}>
            {summary.totalEvents} {t('totalEvents').toLowerCase()}
          </span>
        </div>
        {!active.event || contestants.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '10px 0' }}>
            {tOrg('noContestantsYet')}
          </p>
        ) : (
          contestants.slice(0, 6).map((contestant, index) => (
            <div className={styles.row} key={contestant.id}>
              <div>
                <b>
                  {contestant.name} · #{contestant.number}
                </b>
                <small>{contestant.category}</small>
              </div>
              <small>
                {formatNumber(contestant.votes ?? 0, locale)} {tCommon('votes')}
              </small>
              <span>{tOrg('rankLabel', { rank: index + 1 })}</span>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
