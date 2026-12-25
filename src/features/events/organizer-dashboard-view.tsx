'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  MessageCircle,
  Plus,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ContestantDocument, EventDocument } from '@/types/domain';
import type { OrganizerSettingsDoc } from '@/lib/services/organizer-settings';
import type { OrganizerFinanceSummary } from '@/lib/services/payouts';
import type { PlatformSettingsDoc } from '@/lib/services/platform-settings';
import type { EventFinanceSummary, VoteRecordDoc } from '@/lib/services/voting';
import { DEFAULT_PRICE_PER_VOTE_FCFA } from '@/lib/constants/voting-packages';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import styles from './organizer-dashboard.module.css';

export function OrganizerDashboardView({
  greetingName,
  primaryEvent,
  contestants,
  eventFinance,
  accountSummary,
  recentVotes,
  organizerSettings,
  platformSettings,
  daysLeft = null,
}: {
  greetingName: string;
  primaryEvent: EventDocument | null;
  contestants: ContestantDocument[];
  eventFinance: EventFinanceSummary | null;
  accountSummary: OrganizerFinanceSummary;
  recentVotes: VoteRecordDoc[];
  organizerSettings: OrganizerSettingsDoc;
  platformSettings: PlatformSettingsDoc;
  daysLeft?: string | null;
}) {
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const payoutReady = Boolean(
    organizerSettings.payoutPhone.trim() && organizerSettings.payoutAccountName.trim(),
  );

  const eventUrl = primaryEvent
    ? origin
      ? `${origin}/events/${primaryEvent.slug}`
      : `/events/${primaryEvent.slug}`
    : '';
  const whatsappShare = primaryEvent
    ? `https://wa.me/?text=${encodeURIComponent(
        `Vote in ${primaryEvent.title} on VotezNow! Support your favourite contestant here: ${eventUrl}`,
      )}`
    : '#';

  const handleCopyEvent = async () => {
    if (!eventUrl) return;
    const ok = await copyTextReliable(eventUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const totalChannelVotes = (eventFinance?.mtnVotes ?? 0) + (eventFinance?.orangeVotes ?? 0);
  const mtnPct =
    totalChannelVotes > 0 ? Math.round(((eventFinance?.mtnVotes ?? 0) / totalChannelVotes) * 100) : 0;
  const orangePct = totalChannelVotes > 0 ? Math.max(0, 100 - mtnPct) : 0;
  const avgOrderFcfa =
    eventFinance && eventFinance.transactionCount > 0
      ? Math.round(eventFinance.grossRevenueFcfa / eventFinance.transactionCount)
      : 0;
  const topFive = [...contestants].sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0)).slice(0, 5);
  const maxVotes = Math.max(1, topFive[0]?.votes ?? 1);
  const withPhotos = contestants.filter((c) => Boolean(c.photoUrl)).length;

  const checklist = primaryEvent
    ? [
        {
          done: Boolean(primaryEvent.description && (primaryEvent.pricePerVoteFcfa ?? 0) >= 10),
          title: 'Branding, theme & FCFA vote price',
          desc: `${primaryEvent.template} template · ${(primaryEvent.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA).toLocaleString()} FCFA / vote`,
          href: '/organizer/events',
          cta: 'Edit event',
        },
        {
          done: contestants.length >= 2 && withPhotos >= Math.min(2, contestants.length),
          title: 'Add contestants with portrait photos',
          desc: `${contestants.length} added (${withPhotos} with photos). At least 2 recommended.`,
          href: '/organizer/events',
          cta: 'Manage roster',
        },
        {
          done: payoutReady,
          title: 'Verify payout Mobile Money details',
          desc: payoutReady
            ? `${organizerSettings.payoutAccountName} · ${organizerSettings.payoutChannel.toUpperCase()}`
            : 'Add your Mobile Money number and exact account holder name for settlements.',
          href: '/organizer/settings',
          cta: payoutReady ? 'Update' : 'Complete setup',
        },
        {
          done: primaryEvent.status === 'active',
          title: 'Competition slot activation',
          desc:
            primaryEvent.status === 'active'
              ? 'Your competition currently owns the public VotezNow homepage.'
              : 'Ready for a Super Admin to activate your public slot.',
          href: '/contact',
          cta: primaryEvent.status === 'active' ? 'Live' : 'Request launch',
        },
      ]
    : [];
  const completedSteps = checklist.filter((c) => c.done).length;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>
            Welcome, <em>{greetingName}.</em>
          </h1>
          <p>
            {primaryEvent
              ? `Live overview for ${primaryEvent.title}.`
              : 'Create your first competition draft to launch on VotezNow.'}
          </p>
        </div>
        <div className={styles.headerActions}>
          <Link className={styles.secondaryBtn} href="/organizer/billing">
            Payouts &amp; CSV
          </Link>
          <Link className={styles.primaryBtn} href="/organizer/events">
            <Plus size={15} /> {primaryEvent ? 'Manage events' : 'Create event'}
          </Link>
        </div>
      </header>

      {platformSettings.votingPaused && (
        <div className={styles.freezeBanner} role="alert">
          <AlertTriangle size={18} />
          <div>
            <b>Platform voting is currently paused by Super Admin.</b>{' '}
            {platformSettings.maintenanceMessage ||
              'New voter checkouts are temporarily disabled until voting resumes.'}
          </div>
        </div>
      )}

      {!payoutReady && (
        <div className={styles.kycBanner}>
          <div className={styles.kycText}>
            <AlertTriangle size={18} style={{ flex: 'none', marginTop: 1 }} />
            <div>
              <b>Action needed: complete your payout details</b>
              Add your Mobile Money number and exact account holder name so Super Admin can verify
              and settle your withdrawals without delays.
            </div>
          </div>
          <Link className={styles.kycLink} href="/organizer/settings">
            Complete settings <ArrowRight size={13} />
          </Link>
        </div>
      )}

      {primaryEvent ? (
        <>
          <section className={styles.commandCard}>
            <div className={styles.commandTop}>
              <div>
                <span
                  className={`${styles.statusTag} ${
                    primaryEvent.status === 'active' ? '' : styles.statusDraft
                  }`}
                >
                  <i /> {primaryEvent.status === 'active' ? 'Live competition' : primaryEvent.status}
                </span>
                <h2>{primaryEvent.title}</h2>
                <p className={styles.commandMeta}>
                  {primaryEvent.contestantCount} contestants ·{' '}
                  {(primaryEvent.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA).toLocaleString()}{' '}
                  FCFA / vote · Results{' '}
                  {primaryEvent.resultVisibility === 'live' ? 'visible' : 'hidden'}
                  {daysLeft ? ` · ${daysLeft} days left` : ''}
                </p>
              </div>
              <div className={styles.commandActions}>
                {primaryEvent.published && (
                  <Link
                    className={styles.ghostBtn}
                    href={`/events/${primaryEvent.slug}`}
                    target="_blank"
                  >
                    Open site <ExternalLink size={13} />
                  </Link>
                )}
                <button className={styles.ghostBtn} type="button" onClick={handleCopyEvent}>
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? 'Link copied' : 'Copy link'}
                </button>
                <Link className={styles.primaryBtn} href="/organizer/events">
                  Manage event <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            <div className={styles.splitWrap}>
              <div className={styles.splitHead}>
                <span>
                  <b>{(eventFinance?.totalVotes ?? 0).toLocaleString()}</b> confirmed votes across{' '}
                  <b>{eventFinance?.transactionCount ?? 0}</b> orders
                </span>
                <span>Platform fee: {platformSettings.commissionRatePercent}%</span>
              </div>
              <div className={styles.splitTrack} aria-label="Payment channel distribution">
                <div className={styles.splitMtn} style={{ width: `${mtnPct}%` }} />
                <div className={styles.splitOrange} style={{ width: `${orangePct}%` }} />
              </div>
              <div className={styles.splitLegend}>
                <span>
                  <i className={styles.dotMtn} /> MTN MoMo:{' '}
                  {(eventFinance?.mtnVotes ?? 0).toLocaleString()} ({mtnPct}%)
                </span>
                <span>
                  <i className={styles.dotOrange} /> Orange Money:{' '}
                  {(eventFinance?.orangeVotes ?? 0).toLocaleString()} ({orangePct}%)
                </span>
              </div>
            </div>
          </section>

          {/* Tier 1: Financial Health (Stripe Connect pattern) */}
          <p className={styles.tierLabel}>Financial overview</p>
          <section className={styles.kpiGrid}>
            <article className={styles.kpiCard}>
              <p>Gross vote revenue</p>
              <h3>
                {(eventFinance?.grossRevenueFcfa ?? 0).toLocaleString()} <small>FCFA</small>
              </h3>
              <span>Confirmed Mobile Money volume for this event</span>
            </article>
            <article className={styles.kpiCard}>
              <p>Net earned</p>
              <h3>
                {(eventFinance?.organizerNetFcfa ?? 0).toLocaleString()} <small>FCFA</small>
              </h3>
              <span>After {platformSettings.commissionRatePercent}% platform fee</span>
            </article>
            <article className={styles.kpiCard}>
              <p>Available to withdraw</p>
              <h3>
                {accountSummary.availableBalanceFcfa.toLocaleString()} <small>FCFA</small>
              </h3>
              <span>Across all your completed &amp; live events</span>
            </article>
          </section>

          {/* Tier 2: Operational Velocity (Luma pattern) */}
          <p className={styles.tierLabel}>Event activity</p>
          <section className={styles.kpiGrid} style={{ marginTop: 0 }}>
            <article className={styles.kpiCard}>
              <p>Confirmed votes</p>
              <h3>{(eventFinance?.totalVotes ?? 0).toLocaleString()}</h3>
              <span>Recorded in Firestore</span>
            </article>
            <article className={styles.kpiCard}>
              <p>Paid orders</p>
              <h3>{(eventFinance?.transactionCount ?? 0).toLocaleString()}</h3>
              <span>Verified checkout transactions</span>
            </article>
            <article className={styles.kpiCard}>
              <p>Avg. order value</p>
              <h3>
                {avgOrderFcfa.toLocaleString()} <small>FCFA</small>
              </h3>
              <span>Average spend per voter transaction</span>
            </article>
          </section>

          {/* Launch Readiness Checklist (always shown for drafts or incomplete setup) */}
          {(primaryEvent.status !== 'active' || completedSteps < checklist.length) && (
            <section className={styles.checklistCard}>
              <div className={styles.checklistHead}>
                <h2>Launch readiness checklist</h2>
                <span className={styles.checklistScore}>
                  {completedSteps}/{checklist.length} ready
                </span>
              </div>
              <div className={styles.checklistList}>
                {checklist.map((item) => (
                  <div className={styles.checklistRow} key={item.title}>
                    <div className={styles.checkLeft}>
                      {item.done ? (
                        <CheckCircle2 size={18} className={styles.checkDone} />
                      ) : (
                        <Circle size={18} className={styles.checkTodo} />
                      )}
                      <div>
                        <b>{item.title}</b>
                        <small>{item.desc}</small>
                      </div>
                    </div>
                    <Link className={styles.checkAction} href={item.href}>
                      {item.cta}
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Operational Grid */}
          <section className={styles.mainGrid}>
            <div style={{ display: 'grid', gap: 16 }}>
              <article className={styles.card}>
                <div className={styles.cardHead}>
                  <h2>Recent confirmed votes</h2>
                  <Link href="/organizer/analytics">
                    Analytics <ArrowRight size={13} />
                  </Link>
                </div>
                {recentVotes.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#647182', margin: 0 }}>
                    No confirmed votes yet. Share your event link or contestant links to get the
                    first votes rolling in.
                  </p>
                ) : (
                  recentVotes.map((vote) => (
                    <div className={styles.activityRow} key={vote.id}>
                      <span
                        className={styles.activityBadge}
                        style={{
                          background: vote.paymentMethod === 'mtn' ? '#fef08a' : '#fed7aa',
                        }}
                      >
                        {vote.paymentMethod === 'mtn' ? 'MTN' : 'OM'}
                      </span>
                      <p>
                        <b>{vote.voterName || 'Supporter'}</b> sent{' '}
                        <b>{vote.votes.toLocaleString()}</b>{' '}
                        {vote.votes === 1 ? 'vote' : 'votes'} to <b>{vote.contestantName}</b>
                        <small>{vote.amountFcfa.toLocaleString()} FCFA confirmed</small>
                      </p>
                    </div>
                  ))
                )}
              </article>

              <article className={styles.card}>
                <div className={styles.cardHead}>
                  <h2>Standings snapshot</h2>
                  <Link href="/organizer/events">
                    Manage roster <ArrowRight size={13} />
                  </Link>
                </div>
                {topFive.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#647182', margin: 0 }}>
                    Add contestants in Event Studio to populate your standings.
                  </p>
                ) : (
                  topFive.map((c, idx) => (
                    <div className={styles.standingRow} key={c.id}>
                      <span className={styles.standingRank}>#{idx + 1}</span>
                      <div className={styles.standingInfo}>
                        <b>
                          {c.name} <span style={{ fontWeight: 500, color: '#647182' }}>#{c.number}</span>
                        </b>
                        <div className={styles.standingBar}>
                          <i
                            style={{
                              width: `${Math.max(3, Math.round(((c.votes ?? 0) / maxVotes) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                      <span className={styles.standingVotes}>
                        {(c.votes ?? 0).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </article>
            </div>

            <aside className={styles.shareCard}>
              <h2>Share your event</h2>
              <p>
                Send voters directly to your competition homepage or copy individual contestant vote
                links inside Event Studio.
              </p>
              <div className={styles.shareUrlBox}>
                <span>{eventUrl}</span>
                <button type="button" onClick={handleCopyEvent}>
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className={styles.shareActions}>
                <a
                  href={whatsappShare}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.whatsappBtn}
                >
                  <MessageCircle size={15} /> Share on WhatsApp
                </a>
                <Link className={styles.secondaryBtn} href="/organizer/billing">
                  Request payout
                </Link>
              </div>
            </aside>
          </section>
        </>
      ) : (
        <section className={styles.commandCard}>
          <div className={styles.commandTop}>
            <div>
              <span className={`${styles.statusTag} ${styles.statusDraft}`}>
                <i /> Ready to start
              </span>
              <h2>Create your first competition draft</h2>
              <p className={styles.commandMeta}>
                Upload your event logo, choose one of five themes, set your FCFA price per vote, and
                add your contestants.
              </p>
            </div>
            <Link className={styles.primaryBtn} href="/organizer/events">
              Create event draft <ArrowRight size={15} />
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
