'use client';

import Link from 'next/link';
import { ArrowRight, CircleDollarSign, Sparkles, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import type { ContestantDocument, EventDocument } from '@/types/domain';
import type { EventAnalyticsBundle } from '@/lib/services/voting';
import styles from '@/app/(organizer)/organizer/organizer-page.module.css';

type Period = '7d' | '30d' | 'all';

const PERIOD_LABELS: Record<Period, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  all: 'All time',
};

export function OrganizerAnalyticsView({
  event,
  bundle,
  contestants,
}: {
  event: EventDocument | null;
  bundle: EventAnalyticsBundle | null;
  contestants: ContestantDocument[];
}) {
  const [period, setPeriod] = useState<Period>('7d');

  if (!event || !bundle) {
    return (
      <main className={styles.page}>
        <header className={styles.heading}>
          <div>
            <p className="overline">PERFORMANCE INSIGHTS</p>
            <h1>
              Voting <em>momentum.</em>
            </h1>
            <p>Create your first competition in Event Studio to start tracking live voting data.</p>
          </div>
          <Link className={styles.primaryBtn} href="/organizer/events">
            Open Event Studio <ArrowRight size={14} />
          </Link>
        </header>
      </main>
    );
  }

  const current = bundle[period];
  const topVotes = Math.max(1, contestants[0]?.votes ?? 1);

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">PERFORMANCE INSIGHTS</p>
          <h1>
            Voting <em>momentum.</em>
          </h1>
          <p>Live Firestore analytics for {event.title}.</p>
        </div>
        <div className={styles.filterGroup}>
          {(
            [
              ['7d', '7 days'],
              ['30d', '30 days'],
              ['all', 'All time'],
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
          <p>Total votes ({PERIOD_LABELS[period].toLowerCase()})</p>
          <h3>{current.totalVotes.toLocaleString()}</h3>
          <small>Confirmed in Firestore</small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <Sparkles />
          </span>
          <p>Mobile Money orders</p>
          <h3>{current.orderCount.toLocaleString()}</h3>
          <small>Paid packages fulfilled</small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <CircleDollarSign />
          </span>
          <p>Avg. package value</p>
          <h3>
            {current.avgPackageFcfa.toLocaleString()} <small>FCFA</small>
          </h3>
          <small>Per confirmed order</small>
        </article>
      </section>

      <section className={styles.grid}>
        <article className={styles.card}>
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 6 }}>
                VOLUME TREND
              </p>
              <h2>
                Event pace — <em>{PERIOD_LABELS[period].toLowerCase()}.</em>
              </h2>
            </div>
          </div>
          <div className={styles.chartLegend}>
            <span>
              <i /> Votes received (7-day window)
            </span>
            <b>
              {current.todayVotes.toLocaleString()} <small>today</small>
            </b>
          </div>
          <div className={styles.bars}>
            {current.dailyBuckets.map((bucket) => (
              <div key={bucket.label}>
                <i style={{ height: `${bucket.heightPct}%` }} />
                <small>{bucket.label}</small>
              </div>
            ))}
          </div>
        </article>

        <article className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <p className="overline" style={{ marginBottom: 6 }}>
                VOTE CHANNELS
              </p>
              <h2>How voters participate</h2>
            </div>
          </div>
          <div className={styles.channelList}>
            <div className={styles.channelItem}>
              <div>
                <b>MTN Mobile Money</b>
                <span>
                  {current.mtnVotes.toLocaleString()} votes · {current.mtnShare}%
                </span>
              </div>
              <div className={styles.progressTrack}>
                <div className={styles.progressFill} style={{ width: `${current.mtnShare}%` }} />
              </div>
            </div>
            <div className={styles.channelItem}>
              <div>
                <b>Orange Money</b>
                <span>
                  {current.orangeVotes.toLocaleString()} votes · {current.orangeShare}%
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
          <h2>Top contestants</h2>
          <Link href="/leaderboard">
            Open public leaderboard <ArrowRight size={13} />
          </Link>
        </div>
        {contestants.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '10px 0' }}>
            No contestants added to this competition yet.
          </p>
        ) : (
          contestants.map((contestant, idx) => (
            <div className={styles.row} key={contestant.id}>
              <div className={styles.rowMain}>
                {contestant.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={contestant.photoUrl}
                    alt={contestant.name}
                    className={styles.avatar}
                    style={{ objectFit: 'cover' }}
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
                    {contestant.name} · #{contestant.number}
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
                  {(contestant.votes ?? 0).toLocaleString()} votes
                </small>
              </div>
              <span className={styles.badge}>#{idx + 1}</span>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
