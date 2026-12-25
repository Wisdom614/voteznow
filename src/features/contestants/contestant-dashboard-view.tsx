'use client';

import Link from 'next/link';
import { ArrowRight, Check, Clock3, Copy, ExternalLink, TrendingUp, Trophy } from 'lucide-react';
import { useState } from 'react';
import type { ContestantDocument, EventDocument } from '@/types/domain';
import type { VoteRecordDoc } from '@/lib/services/voting';
import styles from '@/app/(contestant)/contestant/contestant-page.module.css';

export function ContestantDashboardView({
  event,
  contestant,
  rank,
  leadLabel,
  votesToday,
  daysLeft,
  recentVotes,
  fallbackName,
}: {
  event: EventDocument | null;
  contestant: ContestantDocument | null;
  rank: number | null;
  leadLabel: string;
  votesToday: number;
  daysLeft: string;
  recentVotes: VoteRecordDoc[];
  fallbackName: string;
}) {
  const [copied, setCopied] = useState(false);

  if (!event || !contestant) {
    return (
      <main className={styles.page}>
        <header className={styles.heading}>
          <div>
            <p className="overline">CONTESTANT PORTAL</p>
            <h1>
              Good morning, <em>{fallbackName}.</em>
            </h1>
            <p>
              There is no active competition linked to your account right now. Once an organiser
              adds you to a live competition, your standings and voting link will appear here.
            </p>
          </div>
          <Link className={styles.primaryBtn} href="/contestant/profile">
            Preview profile <ArrowRight size={14} />
          </Link>
        </header>
      </main>
    );
  }

  const firstName = contestant.name.split(' ')[0];
  const publicProfileHref = `/events/${event.slug}/contestants/${contestant.slug}`;
  const sharePath = `/vote/${contestant.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${sharePath}`);
    } catch {
      // Clipboard may be blocked in insecure contexts.
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">
            {event.title.toUpperCase()} · CONTESTANT #{contestant.number}
          </p>
          <h1>
            Good morning, <em>{firstName}.</em>
          </h1>
          <p>
            Track your live campaign standing, share your personal voting link, and review
            confirmed Mobile Money support.
          </p>
        </div>
      </header>

      <section className={styles.banner}>
        <div>
          <span className={styles.bannerBadge}>
            <i /> LIVE STANDING
          </span>
          <h2>{rank ? `Rank #${rank} overall` : 'Unranked'}</h2>
          <p>{leadLabel}</p>
        </div>
        <div className={styles.bannerActions}>
          <Link className={styles.primaryBtn} href="/contestant/profile">
            Edit profile <ArrowRight size={14} />
          </Link>
          <Link className={styles.ghostBtn} href={publicProfileHref}>
            Public page <ExternalLink size={14} />
          </Link>
        </div>
        <div className={styles.progress}>
          <span>
            <b>{(contestant.votes ?? 0).toLocaleString()}</b> confirmed votes
          </span>
          <div>
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <small>+{votesToday.toLocaleString()} votes confirmed today</small>
        </div>
      </section>

      <section className={styles.metrics}>
        <article>
          <span className={styles.metricIcon}>
            <Trophy />
          </span>
          <p>Total votes</p>
          <h3>{(contestant.votes ?? 0).toLocaleString()}</h3>
          <small>
            <b>{rank ? `Rank #${rank}` : 'Active'}</b> in {contestant.category}
          </small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <TrendingUp />
          </span>
          <p>Votes today</p>
          <h3>{votesToday.toLocaleString()}</h3>
          <small>Live Firestore count</small>
        </article>
        <article>
          <span className={styles.metricIcon}>
            <Clock3 />
          </span>
          <p>Days left</p>
          <h3>{daysLeft}</h3>
          <small>{event.resultVisibility === 'live' ? 'Live leaderboard' : 'Results hidden'}</small>
        </article>
      </section>

      <section className={styles.grid}>
        <article className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <p className="overline" style={{ marginBottom: 6 }}>
                JUST IN
              </p>
              <h2>Recent supporters</h2>
            </div>
            <Link href="/contestant/votes">
              View all <ArrowRight size={13} />
            </Link>
          </div>
          {recentVotes.length === 0 ? (
            <p style={{ fontSize: 12, color: '#718091', marginTop: 12 }}>
              No votes recorded yet. Share your voting link to rally your supporters!
            </p>
          ) : (
            recentVotes.map((item) => (
              <div className={styles.activityRow} key={item.id}>
                <span style={{ background: item.paymentMethod === 'mtn' ? '#c28b2b' : '#b76e59' }}>
                  {(item.voterName || 'SP').slice(0, 2).toUpperCase()}
                </span>
                <p>
                  <b>{item.voterName || 'Supporter'}</b> sent {item.votes} votes (
                  {item.packageName} pack)
                  <small>
                    {item.paymentMethod === 'mtn' ? 'MTN MoMo' : 'Orange Money'} ·{' '}
                    {item.amountFcfa.toLocaleString()} FCFA
                  </small>
                </p>
              </div>
            ))
          )}
        </article>

        <article className={`${styles.card} ${styles.shareCard}`}>
          <span className={styles.shareIcon}>
            <Copy size={18} />
          </span>
          <p className="overline" style={{ marginBottom: 6 }}>
            GROW YOUR SUPPORT
          </p>
          <h2>Share your voting link</h2>
          <p>
            Post your direct link on WhatsApp, Instagram, and TikTok to make backing you
            effortless.
          </p>
          <div className={styles.shareLink}>
            <span>{sharePath}</span>
            <button type="button" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <Link href={sharePath}>
            Preview voting page <ArrowRight size={14} />
          </Link>
        </article>
      </section>
    </main>
  );
}
