import { getActiveCompetition, listEventContestants } from '@/lib/services/competitions';
import { getPlatformAnalyticsSummary } from '@/lib/services/voting';
import styles from '../admin-page.module.css';

export const dynamic = 'force-dynamic';

export default async function AdminAnalyticsPage() {
  const [summary, active] = await Promise.all([
    getPlatformAnalyticsSummary(),
    getActiveCompetition(),
  ]);
  const contestants = active.event ? await listEventContestants(active.event.id) : [];

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">PLATFORM INSIGHTS</p>
          <h1>
            Growth at a <em>glance.</em>
          </h1>
          <p>Live voting volume, Mobile Money channel splits, and account counts from Firestore.</p>
        </div>
      </header>

      <section className={styles.stats}>
        <article>
          <b>{summary.votesLast7Days.toLocaleString()}</b>
          <span>Votes in last 7 days</span>
        </article>
        <article>
          <b>{summary.totalOrders.toLocaleString()}</b>
          <span>Paid orders confirmed</span>
        </article>
        <article>
          <b>{summary.registeredUsers.toLocaleString()}</b>
          <span>Registered accounts</span>
        </article>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>7-day vote volume</h2>
          <span className={styles.filter}>All time: {summary.totalVotes.toLocaleString()} votes</span>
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
          <h2>Mobile Money breakdown</h2>
          <span className={styles.filter}>
            Avg. order: {summary.avgOrderFcfa.toLocaleString()} FCFA
          </span>
        </div>
        <div className={styles.row}>
          <div>
            <b>MTN Mobile Money</b>
            <small>{summary.mtnVotes.toLocaleString()} votes confirmed</small>
          </div>
          <small>{summary.mtnShare}% of volume</small>
          <span>{summary.mtnShare}%</span>
        </div>
        <div className={styles.row}>
          <div>
            <b>Orange Money</b>
            <small>{summary.orangeVotes.toLocaleString()} votes confirmed</small>
          </div>
          <small>{summary.orangeShare}% of volume</small>
          <span>{summary.orangeShare}%</span>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{active.event ? `Top contestants — ${active.event.title}` : 'Top contestants'}</h2>
          <span className={styles.filter}>{summary.totalEvents} total events</span>
        </div>
        {!active.event || contestants.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '10px 0' }}>
            No active competition finalists with votes yet.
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
              <small>{(contestant.votes ?? 0).toLocaleString()} votes</small>
              <span>Rank #{index + 1}</span>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
