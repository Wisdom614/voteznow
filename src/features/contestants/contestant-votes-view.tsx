'use client';

import { CreditCard, Smartphone, TrendingUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { formatDateTime, formatNumber } from '@/lib/i18n/locale';
import type { VoteRecordDoc } from '@/lib/services/voting';
import styles from '@/app/(contestant)/contestant/contestant-page.module.css';

type PaymentChannel = 'all' | 'mtn' | 'orange';

export function ContestantVotesView({
  contestantName,
  totalVotes,
  votes,
}: {
  contestantName: string | null;
  totalVotes: number;
  votes: VoteRecordDoc[];
}) {
  const locale = useLocale();
  const t = useTranslations('contestant');
  const tCommon = useTranslations('common');
  const tOrg = useTranslations('organizer');
  const [filter, setFilter] = useState<PaymentChannel>('all');
  const [query, setQuery] = useState('');

  const mtnVotes = votes
    .filter((item) => item.paymentMethod === 'mtn')
    .reduce((sum, item) => sum + item.votes, 0);
  const orangeVotes = votes
    .filter((item) => item.paymentMethod === 'orange')
    .reduce((sum, item) => sum + item.votes, 0);
  const channelTotal = mtnVotes + orangeVotes;
  const mtnPct = channelTotal > 0 ? Math.round((mtnVotes / channelTotal) * 100) : 0;
  const orangePct = channelTotal > 0 ? Math.max(0, 100 - mtnPct) : 0;

  const visibleVotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return votes.filter((item) => {
      if (filter !== 'all' && item.paymentMethod !== filter) return false;
      if (!q) return true;
      return (item.voterName ?? tOrg('supporter')).toLowerCase().includes(q);
    });
  }, [votes, filter, query, tOrg]);

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">{t('supportLogOverline')}</p>
          <h1>
            {t('votesLead')} <em>{t('votesEm')}</em>
          </h1>
          <p>
            {contestantName
              ? t('votesDescLinked', { name: contestantName })
              : t('votesDescUnlinked')}
          </p>
        </div>
      </header>

      <section className={styles.metrics}>
        <article>
          <span className={styles.metricIcon}>
            <TrendingUp />
          </span>
          <p>{tOrg('confirmedVotes')}</p>
          <h3>{formatNumber(totalVotes, locale)}</h3>
          <small>{t('transactionsCount', { count: formatNumber(votes.length, locale) })}</small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <Smartphone />
          </span>
          <p>{t('mtnVotes')}</p>
          <h3>{formatNumber(mtnVotes, locale)}</h3>
          <small>{t('confirmedViaMtn')}</small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <CreditCard />
          </span>
          <p>{t('orangeVotes')}</p>
          <h3>{formatNumber(orangeVotes, locale)}</h3>
          <small>{t('confirmedViaOrange')}</small>
        </article>
      </section>

      <section className={styles.splitCard} aria-label={t('channelSplit')}>
        <div className={styles.splitHead}>
          <span>{t('channelSplit')}</span>
          <span>{formatNumber(channelTotal, locale)} {tCommon('votes')}</span>
        </div>
        <div className={styles.splitTrack}>
          <div className={styles.splitMtn} style={{ width: `${mtnPct}%` }} />
          <div className={styles.splitOrange} style={{ width: `${orangePct}%` }} />
        </div>
        <div className={styles.splitLegend}>
          <span>
            <i className={styles.dotMtn} /> {tCommon('mtnMomo')}: {formatNumber(mtnVotes, locale)} ({mtnPct}%)
          </span>
          <span>
            <i className={styles.dotOrange} /> {tCommon('orangeMoney')}: {formatNumber(orangeVotes, locale)} ({orangePct}%)
          </span>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('recentVoteLog')}</h2>
        </div>

        <div className={styles.toolbar} style={{ marginBottom: 16 }}>
          <input
            type="search"
            className={styles.searchInput}
            placeholder={t('searchSupporters')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t('searchSupporters')}
          />
          <div className={styles.filterGroup}>
            {(
              [
                ['all', tCommon('all')],
                ['mtn', tCommon('mtnMomo')],
                ['orange', tCommon('orangeMoney')],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`${styles.filterBtn} ${filter === key ? styles.filterBtnActive : ''}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {visibleVotes.length === 0 ? (
          <p className={styles.emptyText}>{t('noFilteredVotes')}</p>
        ) : (
          <div className={styles.txList}>
            {visibleVotes.map((entry) => (
              <article className={styles.txRow} key={entry.id}>
                <div className={styles.txMain}>
                  <b>
                    {entry.voterName || tOrg('supporter')} · +{formatNumber(entry.votes, locale)}{' '}
                    {tCommon('votes')}
                  </b>
                  <small>
                    {entry.packageName} · {formatNumber(entry.amountFcfa, locale)} FCFA
                  </small>
                </div>
                <div className={styles.txBottom}>
                  <span className={styles.txTime}>
                    {entry.createdAt ? formatDateTime(entry.createdAt, locale) : tCommon('justNow')}
                  </span>
                  <div className={styles.txBadges}>
                    <span
                      className={`${styles.badge} ${
                        entry.paymentMethod === 'mtn' ? styles.badgeMtn : styles.badgeOrange
                      }`}
                    >
                      {entry.paymentMethod === 'mtn' ? tCommon('mtnMomo') : tCommon('orangeMoney')}
                    </span>
                    <span className={styles.badge}>{t('confirmed')}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
