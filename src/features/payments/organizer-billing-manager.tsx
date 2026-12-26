'use client';

import Link from 'next/link';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Download,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { EventDocument } from '@/types/domain';
import {
  detectCameroonCarrierFromPrefix,
  normalizeCameroonLocalPhone,
} from '@/lib/constants/cameroon-carriers';
import { DEFAULT_PRICE_PER_VOTE_FCFA } from '@/lib/constants/voting-packages';
import { getFirebaseClientAuth } from '@/lib/firebase/client';
import { formatNumber, formatShortDate } from '@/lib/i18n/locale';
import {
  maskCameroonPhone,
  type OrganizerFinanceSummary,
  type PayoutRequestDoc,
  type PayoutStatus,
} from '@/lib/services/payout-helpers-client';
import type { PaymentMethod } from '@/lib/services/voting';
import styles from '@/app/(organizer)/organizer/organizer-page.module.css';

const MIN_PAYOUT_FCFA = 1000;
const MAX_PAYOUT_FCFA = 500_000;
const COOLING_OFF_MS = 24 * 60 * 60 * 1000;

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pay-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function stepIndexForStatus(status: PayoutStatus): number {
  if (status === 'settled') return 4;
  if (status === 'processing') return 3;
  if (status === 'approved') return 2;
  if (status === 'pending' || status === 'on_hold') return 1;
  return 0;
}

export function OrganizerBillingManager({
  initialSummary,
  initialPayouts,
  events,
  commissionRatePercent,
  userEmail,
  defaultPhone,
  defaultAccountName,
  defaultChannel,
  payoutPhoneChangedAt,
}: {
  initialSummary: OrganizerFinanceSummary;
  initialPayouts: PayoutRequestDoc[];
  events: EventDocument[];
  commissionRatePercent: number;
  userEmail: string;
  defaultPhone: string;
  defaultAccountName: string;
  defaultChannel: PaymentMethod;
  payoutPhoneChangedAt: string | null;
}) {
  const locale = useLocale();
  const t = useTranslations('organizer');
  const tCommon = useTranslations('common');
  const tCheckout = useTranslations('checkout');
  const [summary, setSummary] = useState(initialSummary);
  const [payouts, setPayouts] = useState<PayoutRequestDoc[]>(initialPayouts);
  const [filter, setFilter] = useState<'all' | 'active' | 'settled' | 'closed'>('all');
  const [showForm, setShowForm] = useState(false);
  const [eventId, setEventId] = useState(events[0]?.id ?? '');
  const [amountFcfa, setAmountFcfa] = useState('');
  const [channel, setChannel] = useState<PaymentMethod>(defaultChannel);
  const [phoneNumber, setPhoneNumber] = useState(normalizeCameroonLocalPhone(defaultPhone));
  const [accountName, setAccountName] = useState(defaultAccountName);
  const [note, setNote] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sheetFeedback, setSheetFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const idemKeyRef = useRef<string>(makeIdempotencyKey());
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  const statusLabels: Record<PayoutStatus, string> = {
    pending: t('statusPending'),
    approved: t('statusApproved'),
    processing: t('statusProcessing'),
    settled: t('statusSettled'),
    failed: t('statusFailed'),
    rejected: t('statusRejected'),
    on_hold: t('statusOnHold'),
  };

  const primaryEvent = events.find((e) => e.status === 'active') ?? events[0] ?? null;
  const isRevenueShare = (primaryEvent?.commercialModel ?? 'revenue_share') === 'revenue_share';
  const sampleRate = primaryEvent?.pricePerVoteFcfa ?? DEFAULT_PRICE_PER_VOTE_FCFA;
  const feePerVote = isRevenueShare ? Math.round((sampleRate * commissionRatePercent) / 100) : 0;
  const netPerVote = Math.max(0, sampleRate - feePerVote);
  const payoutReady = Boolean(defaultPhone.trim() && defaultAccountName.trim());
  const detectedCarrier = detectCameroonCarrierFromPrefix(phoneNumber);
  const resolvedCarrier = detectedCarrier ?? channel;
  const belowMinBalance = summary.availableBalanceFcfa < MIN_PAYOUT_FCFA;
  const maxRequestable = Math.min(summary.availableBalanceFcfa, MAX_PAYOUT_FCFA);
  const inCoolingOff = Boolean(
    payoutPhoneChangedAt && Date.now() - Date.parse(payoutPhoneChangedAt) < COOLING_OFF_MS,
  );

  const openPayoutSheet = () => {
    setSheetFeedback(null);
    setFeedback(null);
    setShowForm(true);
  };

  const closePayoutSheet = () => {
    if (submitting) return;
    setShowForm(false);
    setSheetFeedback(null);
  };

  useEffect(() => {
    if (!showForm) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        setShowForm(false);
        setSheetFeedback(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const focusTimer = window.setTimeout(() => {
      if (!belowMinBalance) {
        amountInputRef.current?.focus();
      }
    }, 60);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [showForm, submitting, belowMinBalance]);

  const parsedAmount = Math.round(Number(amountFcfa) || 0);

  const visiblePayouts = payouts.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'settled') return item.status === 'settled';
    if (filter === 'closed') return item.status === 'rejected' || item.status === 'failed';
    return (
      item.status === 'pending' ||
      item.status === 'approved' ||
      item.status === 'processing' ||
      item.status === 'on_hold'
    );
  });

  const applyQuickAmount = (ratio: number) => {
    if (maxRequestable < MIN_PAYOUT_FCFA) return;
    const raw = Math.floor((maxRequestable * ratio) / 100) * 100;
    const clamped = Math.max(MIN_PAYOUT_FCFA, Math.min(maxRequestable, raw || maxRequestable));
    setAmountFcfa(String(clamped));
  };

  const obtainFreshIdToken = async (pwd: string): Promise<string> => {
    const auth = getFirebaseClientAuth();
    const currentUser = auth.currentUser;
    if (currentUser?.email) {
      const credential = EmailAuthProvider.credential(currentUser.email, pwd);
      const reauth = await reauthenticateWithCredential(currentUser, credential);
      return reauth.user.getIdToken(true);
    }
    if (!userEmail) {
      throw new Error('NO_EMAIL');
    }
    const signIn = await signInWithEmailAndPassword(auth, userEmail, pwd);
    return signIn.user.getIdToken(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSheetFeedback(null);

    if (belowMinBalance) {
      setSheetFeedback({
        kind: 'err',
        text: t('payoutBelowMinBanner', {
          balance: formatNumber(summary.availableBalanceFcfa, locale),
        }),
      });
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount < MIN_PAYOUT_FCFA) {
      setSheetFeedback({
        kind: 'err',
        text: t('payoutErrMin'),
      });
      return;
    }
    if (parsedAmount > MAX_PAYOUT_FCFA) {
      setSheetFeedback({
        kind: 'err',
        text: t('payoutErrMax'),
      });
      return;
    }
    if (parsedAmount > summary.availableBalanceFcfa) {
      setSheetFeedback({
        kind: 'err',
        text: t('payoutErrExceeds'),
      });
      return;
    }
    if (!password) {
      setSheetFeedback({
        kind: 'err',
        text: t('payoutErrPasswordRequired'),
      });
      return;
    }

    setSubmitting(true);
    try {
      let reauthIdToken: string;
      try {
        reauthIdToken = await obtainFreshIdToken(password);
      } catch {
        setSheetFeedback({
          kind: 'err',
          text: t('payoutErrPasswordWrong'),
        });
        return;
      }

      const response = await fetch('/api/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          amountFcfa: parsedAmount,
          channel: resolvedCarrier,
          phoneNumber,
          accountName: accountName.trim() || null,
          note: note.trim() || null,
          idempotencyKey: idemKeyRef.current,
          reauthIdToken,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        payout?: PayoutRequestDoc;
      };
      if (!response.ok || !payload.payout) {
        setSheetFeedback({
          kind: 'err',
          text: payload.error ?? 'Could not submit payout request.',
        });
        return;
      }

      setPayouts((prev) => [payload.payout!, ...prev.filter((p) => p.id !== payload.payout!.id)]);
      setSummary((prev) => ({
        ...prev,
        pendingPayoutsFcfa: prev.pendingPayoutsFcfa + payload.payout!.amountFcfa,
        availableBalanceFcfa: Math.max(0, prev.availableBalanceFcfa - payload.payout!.amountFcfa),
      }));
      setAmountFcfa('');
      setNote('');
      setPassword('');
      idemKeyRef.current = makeIdempotencyKey();
      setSheetFeedback(null);
      setShowForm(false);
      setFeedback({
        kind: 'ok',
        text: `${t('submitPayoutTitle')}: ${formatNumber(payload.payout.amountFcfa, locale)} FCFA`,
      });
    } catch {
      setSheetFeedback({ kind: 'err', text: tCheckout('errInitNetwork') });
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
        <div className={styles.headingActions}>
          <a className={styles.secondaryBtn} href="/api/organizer/finance/export">
            <Download size={14} /> {t('exportCsv')}
          </a>
          <button
            className={styles.primaryBtn}
            type="button"
            onClick={openPayoutSheet}
            disabled={events.length === 0}
          >
            {t('requestPayout')} <ArrowUpRight size={15} />
          </button>
        </div>
      </header>

      {payoutReady ? (
        <div className={styles.kycBannerOk}>
          <span>
            <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {t('defaultPayoutAccount')} <b>{defaultAccountName}</b> ·{' '}
            {defaultChannel === 'orange' ? tCommon('orangeMoney') : tCommon('mtnMomo')} (+237{' '}
            {maskCameroonPhone(defaultPhone)})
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

      {inCoolingOff && (
        <div className={styles.kycBanner} style={{ marginTop: 10 }}>
          <span>
            <ShieldCheck size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            <b>{t('coolingOffTitle')}</b> {t('coolingOffBody')}
          </span>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.kind === 'err' ? 'alert' : 'status'}
          className={feedback.kind === 'ok' ? styles.savedNote : styles.errorNote}
        >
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
            onClick={openPayoutSheet}
            disabled={events.length === 0}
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
        <div
          className={styles.sheetBackdrop}
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closePayoutSheet();
          }}
        >
          <div
            className={styles.sheetPanel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="payout-sheet-title"
          >
            <div className={styles.sheetHandle} aria-hidden="true" />
            <div className={styles.sheetHeader}>
              <div className={styles.sheetTitleGroup}>
                <h2 id="payout-sheet-title">{t('requestPayout')}</h2>
                <span className={styles.badge}>
                  <Lock size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  {t('stepUpProtected')}
                </span>
              </div>
              <button
                type="button"
                className={styles.sheetCloseBtn}
                onClick={closePayoutSheet}
                disabled={submitting}
                aria-label={t('closeForm')}
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.sheetBody}>
              {belowMinBalance && (
                <div className={styles.sheetNotice} role="status">
                  <CircleAlert size={16} />
                  <span>
                    {t('payoutBelowMinBanner', {
                      balance: formatNumber(summary.availableBalanceFcfa, locale),
                    })}
                  </span>
                </div>
              )}

              {sheetFeedback && (
                <div
                  role={sheetFeedback.kind === 'err' ? 'alert' : 'status'}
                  className={sheetFeedback.kind === 'ok' ? styles.savedNote : styles.errorNote}
                  style={{ marginTop: 0 }}
                >
                  {sheetFeedback.kind === 'ok' ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <CircleAlert size={16} />
                  )}
                  <span>{sheetFeedback.text}</span>
                </div>
              )}

              <form className={styles.formGrid} onSubmit={handleSubmit}>
                <label className={styles.field}>
                  {t('eventField')}
                  <select value={eventId} onChange={(e) => setEventId(e.target.value)} required>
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
                    ref={amountInputRef}
                    type="number"
                    min={MIN_PAYOUT_FCFA}
                    max={MAX_PAYOUT_FCFA}
                    step={100}
                    value={amountFcfa}
                    onChange={(e) => setAmountFcfa(e.target.value)}
                    placeholder="25000"
                    disabled={belowMinBalance}
                    required
                  />
                  <div className={styles.quickAmountRow}>
                    {[
                      { label: '25%', ratio: 0.25 },
                      { label: '50%', ratio: 0.5 },
                      { label: t('quickMax'), ratio: 1 },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        className={styles.quickAmountChip}
                        disabled={maxRequestable < MIN_PAYOUT_FCFA}
                        onClick={() => applyQuickAmount(opt.ratio)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <small>
                    {t('payoutLimitHint', {
                      available: formatNumber(summary.availableBalanceFcfa, locale),
                      max: formatNumber(MAX_PAYOUT_FCFA, locale),
                    })}
                  </small>
                </label>

                <label className={styles.field}>
                  {t('accountHolderName')}
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder={t('accountHolderPlaceholder')}
                    disabled={belowMinBalance}
                  />
                </label>

                <label className={styles.field}>
                  {t('defaultPayoutPhone')}
                  <div className={styles.phonePrefixWrap}>
                    <span className={styles.phonePrefix}>+237</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={phoneNumber}
                      onChange={(e) => {
                        const local = normalizeCameroonLocalPhone(e.target.value);
                        setPhoneNumber(local);
                        const c = detectCameroonCarrierFromPrefix(local);
                        if (c) setChannel(c);
                      }}
                      placeholder="670 123 456"
                      disabled={belowMinBalance}
                      required
                    />
                  </div>
                  <small>
                    {resolvedCarrier === 'orange' ? tCommon('orangeMoney') : tCommon('mtnMomo')}
                    {defaultPhone &&
                      normalizeCameroonLocalPhone(defaultPhone) !==
                        normalizeCameroonLocalPhone(phoneNumber) && (
                        <> · {t('diffDestFlagHint')}</>
                      )}
                  </small>
                </label>

                <label className={styles.field}>
                  {t('noteOptional')}
                  <input
                    type="text"
                    maxLength={200}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t('notePlaceholder')}
                    disabled={belowMinBalance}
                  />
                </label>

                <label className={styles.field}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Lock size={13} /> {t('confirmPasswordLabel')} *
                  </span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('confirmPasswordPlaceholder')}
                    disabled={belowMinBalance}
                    required
                  />
                  <small>{t('confirmPasswordHint')}</small>
                </label>

                {parsedAmount >= MIN_PAYOUT_FCFA && !belowMinBalance && (
                  <div className={styles.payoutConfirmBox} style={{ gridColumn: '1 / -1' }}>
                    <div>
                      <span>{t('payoutSummaryDest')}</span>
                      <b>
                        {resolvedCarrier === 'orange'
                          ? tCommon('orangeMoney')
                          : tCommon('mtnMomo')}{' '}
                        · {maskCameroonPhone(phoneNumber)}
                      </b>
                    </div>
                    <div>
                      <span>{t('payoutSummaryAmount')}</span>
                      <b>{formatNumber(parsedAmount, locale)} FCFA</b>
                    </div>
                  </div>
                )}

                <div className={styles.sheetSubmitRow}>
                  <button
                    className={styles.primaryBtn}
                    type="submit"
                    disabled={submitting || belowMinBalance}
                    style={{ width: '100%' }}
                  >
                    {submitting ? t('submitting') : t('sendPayoutRequest')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('commercialPlan')}</h2>
          <span className={styles.badge}>
            {isRevenueShare ? t('revenueShare') : t('fixedSub')}
          </span>
        </div>
        <div className={styles.modelGrid}>
          <article className={`${styles.modelCard} ${isRevenueShare ? styles.modelCardActive : ''}`}>
            <div className={styles.modelCardTop}>
              <span className="overline" style={{ margin: 0 }}>
                {t('revenueShare').toUpperCase()}
              </span>
              {isRevenueShare && <span className={styles.badge}>{tCommon('active')}</span>}
            </div>
            <h3>{t('revenueShare')}</h3>
            <p>{t('revenueShareDesc')}</p>
            <strong>{t('revenueShareRate', { pct: commissionRatePercent })}</strong>
          </article>
          <article className={`${styles.modelCard} ${!isRevenueShare ? styles.modelCardActive : ''}`}>
            <div className={styles.modelCardTop}>
              <span className="overline" style={{ margin: 0 }}>
                {t('fixedSub').toUpperCase()}
              </span>
              {!isRevenueShare && <span className={styles.badge}>{tCommon('active')}</span>}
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
            {(
              [
                ['all', tCommon('all')],
                ['active', t('filterActivePayouts')],
                ['settled', t('statusSettled')],
                ['closed', t('filterClosedPayouts')],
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

        {visiblePayouts.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '12px 0' }}>{t('noPayoutsYet')}</p>
        ) : (
          <div className={styles.payoutHistoryList}>
            {visiblePayouts.map((item) => {
              const stepIdx = stepIndexForStatus(item.status);
              const isReturned = item.status === 'rejected' || item.status === 'failed';
              return (
                <article className={styles.payoutHistoryCard} key={item.id}>
                  <div className={styles.payoutHistoryTop}>
                    <div>
                      <b>{formatNumber(item.amountFcfa, locale)} FCFA</b>
                      <small>
                        {item.eventTitle} ·{' '}
                        {item.channel === 'orange' ? tCommon('orangeMoney') : tCommon('mtnMomo')} (
                        {item.phoneMasked})
                      </small>
                      {item.createdAt && (
                        <small>{formatShortDate(item.createdAt, locale)}</small>
                      )}
                    </div>
                    <span
                      className={`${styles.badge} ${
                        item.status === 'settled'
                          ? ''
                          : isReturned
                            ? styles.badgeDanger
                            : item.status === 'on_hold'
                              ? styles.badgePending
                              : styles.badgeMuted
                      }`}
                    >
                      {statusLabels[item.status]}
                    </span>
                  </div>

                  {!isReturned ? (
                    <div className={styles.payoutTracker} aria-label={statusLabels[item.status]}>
                      {[
                        t('trackerRequested'),
                        t('trackerApproved'),
                        t('trackerSending'),
                        t('trackerSettled'),
                      ].map((label, idx) => {
                        const done = stepIdx >= idx + 1;
                        return (
                          <div
                            key={label}
                            className={`${styles.trackerStep} ${done ? styles.trackerStepDone : ''}`}
                          >
                            <i />
                            <span>{label}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className={styles.payoutReturnedNote}>
                      {t('payoutFundsReturned')}
                      {item.failureReason ? ` — ${item.failureReason}` : ''}
                    </p>
                  )}

                  {item.settlementRef && (
                    <small className={styles.payoutRefLine}>
                      {t('settlementRefLabel')}: <b>{item.settlementRef}</b>
                    </small>
                  )}
                  {item.note && !isReturned && (
                    <small style={{ color: '#64748b' }}>{item.note}</small>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
