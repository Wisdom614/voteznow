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
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import type { ContestantDocument, EventDocument } from '@/types/domain';
import { formatNumber } from '@/lib/i18n/locale';
import {
  computeCompetitionRanks,
  formatContestantNumber,
  formatOrdinalRank,
  sortContestantsByVotes,
} from '@/lib/utils/ranking';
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
  const locale = useLocale();
  const t = useTranslations('organizer');
  const tCommon = useTranslations('common');
  const tPub = useTranslations('publicPages');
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
        t('shareEventWhatsapp', { title: primaryEvent.title, url: eventUrl }),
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
  const topFive = sortContestantsByVotes(contestants).slice(0, 5);
  const topFiveRanks = computeCompetitionRanks(topFive);
  const maxVotes = Math.max(1, topFive[0]?.votes ?? 1);
  const withPhotos = contestants.filter((c) => Boolean(c.photoUrl)).length;

  const checklist = primaryEvent
    ? [
        {
          done: Boolean(primaryEvent.description && (primaryEvent.pricePerVoteFcfa ?? 0) >= 10),
          title: t('check1Title'),
          desc: `${primaryEvent.template} · ${formatNumber(primaryEvent.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA, locale)} FCFA / vote`,
          href: '/organizer/events',
          cta: t('editEvent'),
        },
        {
          done: contestants.length >= 2 && withPhotos >= Math.min(2, contestants.length),
          title: t('check2Title'),
          desc: t('check2Desc', { count: contestants.length, withPhotos }),
          href: '/organizer/events',
          cta: t('manageRoster'),
        },
        {
          done: payoutReady,
          title: t('check3Title'),
          desc: payoutReady
            ? `${organizerSettings.payoutAccountName} · ${organizerSettings.payoutChannel.toUpperCase()}`
            : t('check3Missing'),
          href: '/organizer/settings',
          cta: payoutReady ? t('update') : t('completeSetup'),
        },
        {
          done: primaryEvent.status === 'active',
          title: t('check4Title'),
          desc: primaryEvent.status === 'active' ? t('check4Live') : t('check4Ready'),
          href: '/contact',
          cta: primaryEvent.status === 'active' ? tCommon('live') : t('requestLaunch'),
        },
      ]
    : [];
  const completedSteps = checklist.filter((c) => c.done).length;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>
            {t('welcome')} <em>{greetingName}.</em>
          </h1>
          <p>
            {primaryEvent
              ? t('liveOverviewFor', { title: primaryEvent.title })
              : t('createFirstPrompt')}
          </p>
        </div>
        <div className={styles.headerActions}>
          <Link className={styles.secondaryBtn} href="/organizer/billing">
            {t('payoutsCsv')}
          </Link>
          <Link className={styles.primaryBtn} href="/organizer/events">
            <Plus size={15} /> {primaryEvent ? t('manageEvents') : t('createEvent')}
          </Link>
        </div>
      </header>

      {platformSettings.votingPaused && (
        <div className={styles.freezeBanner} role="alert">
          <AlertTriangle size={18} />
          <div>
            <b>{t('platformPausedTitle')}</b>{' '}
            {platformSettings.maintenanceMessage || t('platformPausedDefault')}
          </div>
        </div>
      )}

      {!payoutReady && (
        <div className={styles.kycBanner}>
          <div className={styles.kycText}>
            <AlertTriangle size={18} style={{ flex: 'none', marginTop: 1 }} />
            <div>
              <b>{t('payoutMissingTitle')}</b>
              {t('payoutMissingBody')}
            </div>
          </div>
          <Link className={styles.kycLink} href="/organizer/settings">
            {t('completeSettings')} <ArrowRight size={13} />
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
                  <i /> {primaryEvent.status === 'active' ? t('liveCompetition') : primaryEvent.status}
                </span>
                <h2>{primaryEvent.title}</h2>
                <p className={styles.commandMeta}>
                  {primaryEvent.contestantCount} {t('contestantsLabel').toLowerCase()} ·{' '}
                  {formatNumber(primaryEvent.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA, locale)}{' '}
                  FCFA / vote ·{' '}
                  {t('resultsLabel', {
                    state: primaryEvent.resultVisibility === 'live' ? t('visible') : t('hidden'),
                  })}
                  {daysLeft ? ` · ${daysLeft} ${tPub('daysLeft')}` : ''}
                </p>
              </div>
              <div className={styles.commandActions}>
                {primaryEvent.published && (
                  <Link
                    className={styles.ghostBtn}
                    href={`/events/${primaryEvent.slug}`}
                    target="_blank"
                  >
                    {t('openSite')} <ExternalLink size={13} />
                  </Link>
                )}
                <button className={styles.ghostBtn} type="button" onClick={handleCopyEvent}>
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? tCommon('linkCopied') : t('copyLink')}
                </button>
                <Link className={styles.primaryBtn} href="/organizer/events">
                  {t('manageEvent')} <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            <div className={styles.splitWrap}>
              <div className={styles.splitHead}>
                <span>
                  {t('confirmedAcross', {
                    votes: formatNumber(eventFinance?.totalVotes ?? 0, locale),
                    orders: formatNumber(eventFinance?.transactionCount ?? 0, locale),
                  })}
                </span>
                <span>{t('platformFeePct', { rate: platformSettings.commissionRatePercent })}</span>
              </div>
              <div className={styles.splitTrack}>
                <div className={styles.splitMtn} style={{ width: `${mtnPct}%` }} />
                <div className={styles.splitOrange} style={{ width: `${orangePct}%` }} />
              </div>
              <div className={styles.splitLegend}>
                <span>
                  <i className={styles.dotMtn} /> {tCommon('mtnMomo')}:{' '}
                  {formatNumber(eventFinance?.mtnVotes ?? 0, locale)} ({mtnPct}%)
                </span>
                <span>
                  <i className={styles.dotOrange} /> {tCommon('orangeMoney')}:{' '}
                  {formatNumber(eventFinance?.orangeVotes ?? 0, locale)} ({orangePct}%)
                </span>
              </div>
            </div>
          </section>

          <p className={styles.tierLabel}>{t('financialOverview')}</p>
          <section className={styles.kpiGrid}>
            <article className={styles.kpiCard}>
              <p>{t('grossRevenue')}</p>
              <h3>
                {formatNumber(eventFinance?.grossRevenueFcfa ?? 0, locale)} <small>FCFA</small>
              </h3>
              <span>{t('grossRevenueHint')}</span>
            </article>
            <article className={styles.kpiCard}>
              <p>{t('netEarned')}</p>
              <h3>
                {formatNumber(eventFinance?.organizerNetFcfa ?? 0, locale)} <small>FCFA</small>
              </h3>
              <span>{t('afterFee', { rate: platformSettings.commissionRatePercent })}</span>
            </article>
            <article className={styles.kpiCard}>
              <p>{t('availableWithdraw')}</p>
              <h3>
                {formatNumber(accountSummary.availableBalanceFcfa, locale)} <small>FCFA</small>
              </h3>
              <span>{t('availableWithdrawHint')}</span>
            </article>
          </section>

          <p className={styles.tierLabel}>{t('eventActivity')}</p>
          <section className={styles.kpiGrid} style={{ marginTop: 0 }}>
            <article className={styles.kpiCard}>
              <p>{t('confirmedVotes')}</p>
              <h3>{formatNumber(eventFinance?.totalVotes ?? 0, locale)}</h3>
              <span>{t('recordedFirestore')}</span>
            </article>
            <article className={styles.kpiCard}>
              <p>{t('paidOrders')}</p>
              <h3>{formatNumber(eventFinance?.transactionCount ?? 0, locale)}</h3>
              <span>{t('verifiedTx')}</span>
            </article>
            <article className={styles.kpiCard}>
              <p>{t('avgOrderValue')}</p>
              <h3>
                {formatNumber(avgOrderFcfa, locale)} <small>FCFA</small>
              </h3>
              <span>{t('avgOrderHint')}</span>
            </article>
          </section>

          {(primaryEvent.status !== 'active' || completedSteps < checklist.length) && (
            <section className={styles.checklistCard}>
              <div className={styles.checklistHead}>
                <h2>{t('checklistTitle')}</h2>
                <span className={styles.checklistScore}>
                  {t('checklistScore', { done: completedSteps, total: checklist.length })}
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

          <section className={styles.mainGrid}>
            <div style={{ display: 'grid', gap: 16 }}>
              <article className={styles.card}>
                <div className={styles.cardHead}>
                  <h2>{t('recentVotes')}</h2>
                  <Link href="/organizer/analytics">
                    {t('navAnalytics')} <ArrowRight size={13} />
                  </Link>
                </div>
                {recentVotes.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#647182', margin: 0 }}>{t('noVotesYet')}</p>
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
                        <b>{vote.voterName || t('supporter')}</b> {t('sentVotes', { count: vote.votes })}{' '}
                        <b>{vote.contestantName}</b>
                        <small>
                          {t('fcfaConfirmed', { amount: formatNumber(vote.amountFcfa, locale) })}
                        </small>
                      </p>
                    </div>
                  ))
                )}
              </article>

              <article className={styles.card}>
                <div className={styles.cardHead}>
                  <h2>{t('standingsSnapshot')}</h2>
                  <Link href="/organizer/events">
                    {t('manageRoster')} <ArrowRight size={13} />
                  </Link>
                </div>
                {topFive.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#647182', margin: 0 }}>{t('emptyStandings')}</p>
                ) : (
                  topFive.map((c, idx) => (
                    <div className={styles.standingRow} key={c.id}>
                      <span className={styles.standingRank}>
                        {formatOrdinalRank(topFiveRanks[idx], locale)}
                      </span>
                      <div className={styles.standingInfo}>
                        <b>
                          {c.name}{' '}
                          <span style={{ fontWeight: 500, color: '#647182' }}>
                            {formatContestantNumber(c.number, locale)}
                          </span>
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
                        {formatNumber(c.votes ?? 0, locale)}
                      </span>
                    </div>
                  ))
                )}
              </article>
            </div>

            <aside className={styles.shareCard}>
              <h2>{t('shareEventTitle')}</h2>
              <p>{t('shareEventDesc')}</p>
              <div className={styles.shareUrlBox}>
                <span>{eventUrl}</span>
                <button type="button" onClick={handleCopyEvent}>
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? tCommon('copied') : tCommon('copy')}
                </button>
              </div>
              <div className={styles.shareActions}>
                <a
                  href={whatsappShare}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.whatsappBtn}
                >
                  <MessageCircle size={15} /> {t('shareWhatsapp')}
                </a>
                <Link className={styles.secondaryBtn} href="/organizer/billing">
                  {t('requestPayout')}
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
                <i /> {t('readyToStart')}
              </span>
              <h2>{t('firstDraftTitle')}</h2>
              <p className={styles.commandMeta}>{t('firstDraftDesc')}</p>
            </div>
            <Link className={styles.primaryBtn} href="/organizer/events">
              {t('createEventDraft')} <ArrowRight size={15} />
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
