'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, CheckCircle2, CircleAlert, Download } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import type { EventDocument } from '@/types/domain';
import { formatNumber, formatShortDate } from '@/lib/i18n/locale';
import {
  detectCameroonCarrierFromPrefix,
  normalizeCameroonLocalPhone,
} from '@/lib/constants/cameroon-carriers';
import { DEFAULT_PRICE_PER_VOTE_FCFA } from '@/lib/constants/voting-packages';
import type {
  OrganizerFinanceSummary,
  PayoutRequestDoc,
  PayoutStatus,
} from '@/lib/services/payouts';
import type { PaymentMethod } from '@/lib/services/voting';
import styles from '@/app/(organizer)/organizer/organizer-page.module.css';

export function OrganizerBillingManager({
  initialSummary,
  initialPayouts,
  events,
  commissionRatePercent,
  defaultPhone,
  defaultAccountName,
  defaultChannel,
}: {
  initialSummary: OrganizerFinanceSummary;
  initialPayouts: PayoutRequestDoc[];
  events: EventDocument[];
  commissionRatePercent: number;
  defaultPhone: string;
  defaultAccountName: string;
  defaultChannel: PaymentMethod;
}) {
  const locale = useLocale();
  const t = useTranslations('organizer');
  const tCommon = useTranslations('common');
  const tCheckout = useTranslations('checkout');
  const [summary, setSummary] = useState(initialSummary);
  const [payouts, setPayouts] = useState<PayoutRequestDoc[]>(initialPayouts);
  const [filter, setFilter] = useState<'all' | 'settled' | 'pending' | 'on_hold'>('all');
  const [showForm, setShowForm] = useState(false);
  const [eventId, setEventId] = useState(events[0]?.id ?? '');
  const [amountFcfa, setAmountFcfa] = useState('');
  const [channel, setChannel] = useState<PaymentMethod>(defaultChannel);
  const [phoneNumber, setPhoneNumber] = useState(normalizeCameroonLocalPhone(defaultPhone));
  const [accountName, setAccountName] = useState(defaultAccountName);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const statusLabels: Record<PayoutStatus, string> = {
    pending: t('statusPending'),
    approved: t('statusApproved'),
    settled: t('statusSettled'),
    on_hold: t('statusOnHold'),
  };

  const primaryEvent = events.find((e) => e.status === 'active') ?? events[0] ?? null;
  const isRevenueShare = (primaryEvent?.commercialModel ?? 'revenue_share') === 'revenue_share';
  const sampleRate = primaryEvent?.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA;
  const feePerVote = isRevenueShare ? Math.round((sampleRate * commissionRatePercent) / 100) : 0;
  const netPerVote = Math.max(0, sampleRate - feePerVote);
  const payoutReady = Boolean(defaultPhone.trim() && defaultAccountName.trim());
  const detectedCarrier = detectCameroonCarrierFromPrefix(phoneNumber);

  const visiblePayouts = payouts.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'settled') return item.status === 'settled';
    if (filter === 'on_hold') return item.status === 'on_hold';
    return item.status === 'pending' || item.status === 'approved';
  });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);
    const parsedAmount = Number(amountFcfa);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 1000) {
      setFeedback({
        kind: 'err',
        text: locale === 'fr' ? 'Entrez un montant minimum de 1 000 FCFA.' : 'Enter an amount of at least 1,000 FCFA.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          amountFcfa: Math.round(parsedAmount),
          channel: detectedCarrier ?? channel,
          phoneNumber,
          accountName: accountName.trim() || null,
          note: note.trim() || null,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        payout?: PayoutRequestDoc;
      };
      if (!response.ok || !payload.payout) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not submit payout request.' });
        return;
      }

      setPayouts((prev) => [payload.payout!, ...prev]);
      setSummary((prev) => ({
        ...prev,
        pendingPayoutsFcfa: prev.pendingPayoutsFcfa + payload.payout!.amountFcfa,
        availableBalanceFcfa: Math.max(0, prev.availableBalanceFcfa - payload.payout!.amountFcfa),
      }));
      setAmountFcfa('');
      setNote('');
      setShowForm(false);
      setFeedback({
        kind: 'ok',
        text: `${t('submitPayoutTitle')}: ${formatNumber(payload.payout.amountFcfa, locale)} FCFA`,
      });
    } catch {
      setFeedback({ kind: 'err', text: tCheckout('errInitNetwork') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">{t('billingOverline')}</p>
          <h1>
            {t('billingLead')} <em>{t('billingEm')}</em>
          </h1>
          <p>{t('billingDesc')}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a className={styles.secondaryBtn} href="/api/organizer/finance/export">
            <Download size={14} /> {t('exportCsv')}
          </a>
          <button
            className={styles.primaryBtn}
            type="button"
            onClick={() => setShowForm((v) => !v)}
            disabled={events.length === 0}
          >
            {showForm ? t('closeForm') : t('requestPayout')} <ArrowUpRight size={15} />
          </button>
        </div>
      </header>

      {payoutReady ? (
        <div className={styles.kycBannerOk}>
          <span>
            <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {t('defaultPayoutAccount')} <b>{defaultAccountName}</b> ·{' '}
            {defaultChannel === 'orange' ? tCommon('orangeMoney') : tCommon('mtnMomo')} (+237{' '}
            {normalizeCameroonLocalPhone(defaultPhone)})
          </span>
          <Link href="/organizer/settings" style={{ fontWeight: 700, color: '#0f5d4d' }}>
            {t('editDetails')}
          </Link>
        </div>
      ) : (
        <div className={styles.kycBanner}>
          <span>
            <CircleAlert size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            <b>{t('payoutVerifyMissing')}</b> {t('payoutVerifyBody')}
          </span>
          <Link
            href="/organizer/settings"
            style={{
              fontWeight: 800,
              color: '#5a4408',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {t('updateSettings')} <ArrowRight size={13} />
          </Link>
        </div>
      )}

      {feedback && (
        <div className={feedback.kind === 'ok' ? styles.savedNote : styles.previewNote}>
          {feedback.kind === 'ok' ? <CheckCircle2 size={16} /> : <CircleAlert size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <section className={styles.banner}>
        <div>
          <span className={styles.bannerBadge}>
            <i /> {t('availableBalance')}
          </span>
          <h2>{formatNumber(summary.availableBalanceFcfa, locale)} FCFA</h2>
          <p>{t('availableDesc')}</p>
        </div>
        <div className={styles.bannerActions}>
          <button
            className={styles.ghostBtn}
            type="button"
            onClick={() => setShowForm(true)}
            disabled={events.length === 0 || summary.availableBalanceFcfa < 1000}
          >
            {t('withdrawFunds')}
          </button>
        </div>
        <div className={styles.bannerMeta}>
          <div>
            <span>{t('grossRevenue')}</span>
            <b>{formatNumber(summary.grossRevenueFcfa, locale)} FCFA</b>
            <small>{t('confirmedOrders')}</small>
          </div>
          <div>
            <span>{t('platformFees')}</span>
            <b>{formatNumber(summary.platformFeesFcfa, locale)} FCFA</b>
            <small>{isRevenueShare ? `${commissionRatePercent}%` : t('fixedPlan')}</small>
          </div>
          <div>
            <span>{t('pendingPayouts')}</span>
            <b>{formatNumber(summary.pendingPayoutsFcfa, locale)} FCFA</b>
            <small>{t('inReviewQueue')}</small>
          </div>
          <div>
            <span>{t('settledToDate')}</span>
            <b>{formatNumber(summary.settledPayoutsFcfa, locale)} FCFA</b>
            <small>{t('completedTransfers')}</small>
          </div>
        </div>
      </section>

      <div className={styles.feeCalcBar}>
        <span>{t('feeSplitLabel', { title: primaryEvent?.title ?? 'VotezNow' })}</span>
        <span>
          {t('voterPays')} <b>{formatNumber(sampleRate, locale)} FCFA</b>
        </span>
        <span>
          ({isRevenueShare ? `${commissionRatePercent}%` : '0%'}){' '}
          <b>−{formatNumber(feePerVote, locale)} FCFA</b>
        </span>
        <span>
          {t('yourNet')}{' '}
          <b style={{ color: '#0e8a73' }}>{formatNumber(netPerVote, locale)} FCFA</b>
        </span>
      </div>

      {showForm && (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>{t('submitPayoutTitle')}</h2>
          </div>
          <form className={styles.formGrid} onSubmit={handleSubmit}>
            <label className={styles.field}>
              {t('eventField')}
              <select
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                style={{
                  border: '1px solid #d8e0e7',
                  borderRadius: 8,
                  padding: '11px 12px',
                  fontSize: 13,
                  background: '#fff',
                }}
                required
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              {t('amountFcfa')}
              <input
                type="number"
                min={1000}
                max={summary.availableBalanceFcfa || undefined}
                placeholder="50000"
                value={amountFcfa}
                onChange={(e) => setAmountFcfa(e.target.value)}
                required
              />
              <small>
                {t('availableHint', { amount: formatNumber(summary.availableBalanceFcfa, locale) })}
              </small>
            </label>
            <label className={styles.field}>
              {t('accountHolderName')}
              <input
                type="text"
                placeholder={t('accountHolderPlaceholder')}
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                required
              />
            </label>
            <label className={styles.field}>
              {tCheckout('phoneLabel')}
              <div className={styles.phonePrefixWrap}>
                <span>237</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  placeholder="6XX XXX XXX"
                  value={phoneNumber}
                  onChange={(e) => {
                    const normalized = normalizeCameroonLocalPhone(e.target.value);
                    setPhoneNumber(normalized);
                    const detected = detectCameroonCarrierFromPrefix(normalized);
                    if (detected) setChannel(detected);
                  }}
                  required
                />
              </div>
              <small>
                {detectedCarrier === 'mtn'
                  ? tCheckout('carrierDetected', { carrier: tCommon('mtnFull') })
                  : detectedCarrier === 'orange'
                    ? tCheckout('carrierDetected', { carrier: tCommon('orangeMoney') })
                    : tCheckout('autoDetectHint')}
              </small>
            </label>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className={styles.field}>
                {t('noteOptional')}
                <input
                  type="text"
                  maxLength={200}
                  placeholder={t('notePlaceholder')}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <button className={styles.primaryBtn} type="submit" disabled={submitting}>
                {submitting ? t('submitting') : t('sendPayoutRequest')}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <p className="overline" style={{ marginBottom: 6 }}>
              {t('commercialPlan')}
            </p>
            <h2>
              {t('organiserModelLead')} <em>{t('organiserModelEm')}</em>
            </h2>
          </div>
          <span className={styles.badge}>
            {isRevenueShare ? t('revenueShare') : t('fixedSub')}
          </span>
        </div>
        <div className={styles.modelGrid}>
          <article className={`${styles.modelCard} ${isRevenueShare ? styles.modelCardActive : ''}`}>
            <div className={styles.modelCardTop}>
              <span className={`${styles.badge} ${isRevenueShare ? '' : styles.badgeMuted}`}>
                {isRevenueShare ? tCommon('active') : tCommon('open')}
              </span>
              {isRevenueShare && <CheckCircle2 size={17} color="#0f9d83" />}
            </div>
            <h3>{t('revenueShare')}</h3>
            <p>{t('revenueShareDesc')}</p>
            <strong>{t('revenueShareRate', { rate: commissionRatePercent })}</strong>
          </article>
          <article className={`${styles.modelCard} ${!isRevenueShare ? styles.modelCardActive : ''}`}>
            <div className={styles.modelCardTop}>
              <span className={`${styles.badge} ${!isRevenueShare ? '' : styles.badgeMuted}`}>
                {!isRevenueShare ? tCommon('active') : tCommon('open')}
              </span>
              {!isRevenueShare && <CheckCircle2 size={17} color="#0f9d83" />}
            </div>
            <h3>{t('fixedSub')}</h3>
            <p>{t('fixedSubDesc')}</p>
            <strong>{t('fixedSubRate')}</strong>
          </article>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('payoutHistory')}</h2>
          <div className={styles.filterGroup}>
            {(['all', 'settled', 'pending', 'on_hold'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={`${styles.filterBtn} ${filter === item ? styles.filterBtnActive : ''}`}
                onClick={() => setFilter(item)}
              >
                {item === 'all' ? tCommon('all') : statusLabels[item]}
              </button>
            ))}
          </div>
        </div>
        {visiblePayouts.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '10px 0' }}>{t('noPayoutsYet')}</p>
        ) : (
          visiblePayouts.map((item) => (
            <div className={styles.row} key={item.id}>
              <div>
                <b>{item.eventTitle}</b>
                <small>
                  {item.channel === 'mtn' ? tCommon('mtnMomo') : tCommon('orangeMoney')} · ••••{' '}
                  {item.phoneLast4}
                </small>
              </div>
              <span className={styles.rowMeta}>
                {item.createdAt ? formatShortDate(item.createdAt, locale) : tCommon('justNow')}
              </span>
              <div className={styles.rowRight}>
                <b style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                  {formatNumber(item.amountFcfa, locale)} FCFA
                </b>
                <span
                  className={`${styles.badge} ${
                    item.status === 'on_hold'
                      ? styles.badgeDanger
                      : item.status === 'pending' || item.status === 'approved'
                        ? styles.badgePending
                        : ''
                  }`}
                >
                  {statusLabels[item.status]}
                </span>
              </div>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
