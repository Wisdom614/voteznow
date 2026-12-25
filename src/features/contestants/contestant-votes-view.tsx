'use client';

import { CreditCard, Smartphone, TrendingUp } from 'lucide-react';
import { useState } from 'react';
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
  const [filter, setFilter] = useState<PaymentChannel>('all');

  const mtnVotes = votes
    .filter((item) => item.paymentMethod === 'mtn')
    .reduce((sum, item) => sum + item.votes, 0);
  const orangeVotes = votes
    .filter((item) => item.paymentMethod === 'orange')
    .reduce((sum, item) => sum + item.votes, 0);
  const visibleVotes = votes.filter((item) => filter === 'all' || item.paymentMethod === filter);

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">SUPPORT LOG</p>
          <h1>
            Every vote <em>counts.</em>
          </h1>
          <p>
            {contestantName
              ? `Live Mobile Money votes recorded in Firestore for ${contestantName}.`
              : 'Link your account to an active contestant profile to track incoming votes here.'}
          </p>
        </div>
      </header>

      <section className={styles.metrics}>
        <article>
          <span className={styles.metricIcon}>
            <TrendingUp />
          </span>
          <p>Confirmed votes</p>
          <h3>{totalVotes.toLocaleString()}</h3>
          <small>
            <b>{votes.length}</b> transactions
          </small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <Smartphone />
          </span>
          <p>MTN MoMo votes</p>
          <h3>{mtnVotes.toLocaleString()}</h3>
          <small>Confirmed via MTN MoMo</small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <CreditCard />
          </span>
          <p>Orange Money votes</p>
          <h3>{orangeVotes.toLocaleString()}</h3>
          <small>Confirmed via Orange Money</small>
        </article>
      </section>

      <section className={`${styles.card} ${styles.cardStandalone}`}>
        <div className={styles.cardHeader}>
          <h2>Recent vote log</h2>
          <div className={styles.filterGroup}>
            {(
              [
                ['all', 'All'],
                ['mtn', 'MTN MoMo'],
                ['orange', 'Orange Money'],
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
          <p style={{ fontSize: 13, color: '#718091', margin: '12px 0' }}>
            No confirmed votes yet for this filter.
          </p>
        ) : (
          visibleVotes.map((entry) => (
            <div className={styles.row} key={entry.id}>
              <div>
                <b>
                  {entry.voterName || 'Supporter'} · +{entry.votes} votes
                </b>
                <small>
                  {entry.packageName} package · {entry.amountFcfa.toLocaleString()} FCFA
                </small>
              </div>
              <span className={styles.rowMeta}>
                {entry.createdAt
                  ? new Date(entry.createdAt).toLocaleString('en-GB', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })
                  : 'Just now'}
              </span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span
                  className={`${styles.badge} ${
                    entry.paymentMethod === 'orange' ? styles.badgeMuted : ''
                  }`}
                >
                  {entry.paymentMethod === 'mtn' ? 'MTN MoMo' : 'Orange Money'}
                </span>
                <span className={styles.badge}>Confirmed</span>
              </div>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
