'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, CheckCircle2, CircleAlert, Download } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { EventDocument } from '@/types/domain';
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

const STATUS_LABELS: Record<PayoutStatus, string> = {
  pending: 'Pending review',
  approved: 'Approved',
  settled: 'Settled',
  on_hold: 'On hold',
};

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
      setFeedback({ kind: 'err', text: 'Enter an amount of at least 1,000 FCFA.' });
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
        text: `Submitted payout request for ${payload.payout.amountFcfa.toLocaleString()} FCFA.`,
      });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while requesting payout.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">PAYOUTS &amp; COMMERCIAL MODEL</p>
          <h1>
            Billing &amp; <em>payouts.</em>
          </h1>
          <p>
            Track confirmed revenue from the Firestore commission ledger, view your commercial plan,
            and submit Mobile Money payout requests.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a className={styles.secondaryBtn} href="/api/organizer/finance/export">
            <Download size={14} /> Export CSV
          </a>
          <button
            className={styles.primaryBtn}
            type="button"
            onClick={() => setShowForm((v) => !v)}
            disabled={events.length === 0}
          >
            {showForm ? 'Close form' : 'Request payout'} <ArrowUpRight size={15} />
          </button>
        </div>
      </header>

      {payoutReady ? (
        <div className={styles.kycBannerOk}>
          <span>
            <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Default payout account: <b>{defaultAccountName}</b> · {defaultChannel === 'orange' ? 'Orange Money' : 'MTN MoMo'} (+237 {normalizeCameroonLocalPhone(defaultPhone)})
          </span>
          <Link href="/organizer/settings" style={{ fontWeight: 700, color: '#0f5d4d' }}>
            Edit details
          </Link>
        </div>
      ) : (
        <div className={styles.kycBanner}>
          <span>
            <CircleAlert size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            <b>Payout verification missing:</b> add your registered Mobile Money account holder name and phone number in Workspace settings so admins can verify withdrawals faster.
          </span>
          <Link href="/organizer/settings" style={{ fontWeight: 800, color: '#5a4408', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            Update settings <ArrowRight size={13} />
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
            <i /> AVAILABLE BALANCE
          </span>
          <h2>{summary.availableBalanceFcfa.toLocaleString()} FCFA</h2>
          <p>
            Available after platform fees and any pending or settled payout requests.
          </p>
        </div>
        <div className={styles.bannerActions}>
          <button
            className={styles.ghostBtn}
            type="button"
            onClick={() => setShowForm(true)}
            disabled={events.length === 0 || summary.availableBalanceFcfa < 1000}
          >
            Withdraw funds
          </button>
        </div>
        <div className={styles.bannerMeta}>
          <div>
            <span>Gross vote revenue</span>
            <b>{summary.grossRevenueFcfa.toLocaleString()} FCFA</b>
            <small>Confirmed orders</small>
          </div>
          <div>
            <span>Platform fees</span>
            <b>{summary.platformFeesFcfa.toLocaleString()} FCFA</b>
            <small>{isRevenueShare ? `${commissionRatePercent}% platform fee` : 'Fixed plan'}</small>
          </div>
          <div>
            <span>Pending payouts</span>
            <b>{summary.pendingPayoutsFcfa.toLocaleString()} FCFA</b>
            <small>In review queue</small>
          </div>
          <div>
            <span>Settled to date</span>
            <b>{summary.settledPayoutsFcfa.toLocaleString()} FCFA</b>
            <small>Completed transfers</small>
          </div>
        </div>
      </section>

      <div className={styles.feeCalcBar}>
        <span>
          Fee split per vote ({primaryEvent?.title ?? 'default rate'}):
        </span>
        <span>
          Voter pays <b>{sampleRate.toLocaleString()} FCFA</b>
        </span>
        <span>
          Platform ({isRevenueShare ? `${commissionRatePercent}%` : '0% fixed'}){' '}
          <b>−{feePerVote.toLocaleString()} FCFA</b>
        </span>
        <span>
          Your net <b style={{ color: '#0e8a73' }}>{netPerVote.toLocaleString()} FCFA</b>
        </span>
      </div>

      {showForm && (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Submit payout request</h2>
          </div>
          <form className={styles.formGrid} onSubmit={handleSubmit}>
            <label className={styles.field}>
              Event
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
              Amount (FCFA)
              <input
                type="number"
                min={1000}
                max={summary.availableBalanceFcfa || undefined}
                placeholder="e.g. 50000"
                value={amountFcfa}
                onChange={(e) => setAmountFcfa(e.target.value)}
                required
              />
              <small>Available: {summary.availableBalanceFcfa.toLocaleString()} FCFA</small>
            </label>
            <label className={styles.field}>
              Account holder name (for admin verification)
              <input
                type="text"
                placeholder="Exact registered MoMo / OM name"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                required
              />
            </label>
            <label className={styles.field}>
              Mobile Money number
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
                  ? 'MTN Mobile Money detected automatically.'
                  : detectedCarrier === 'orange'
                    ? 'Orange Money detected automatically.'
                    : 'Enter your 9-digit Cameroon number without 237.'}
              </small>
            </label>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className={styles.field}>
                Note (optional)
                <input
                  type="text"
                  maxLength={200}
                  placeholder="Optional reference for the finance team"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <button className={styles.primaryBtn} type="submit" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Send payout request'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <p className="overline" style={{ marginBottom: 6 }}>
              COMMERCIAL PLAN
            </p>
            <h2>
              Organiser <em>model</em>
            </h2>
          </div>
          <span className={styles.badge}>
            Active: {isRevenueShare ? 'Revenue share' : 'Fixed subscription'}
          </span>
        </div>
        <div className={styles.modelGrid}>
          <article className={`${styles.modelCard} ${isRevenueShare ? styles.modelCardActive : ''}`}>
            <div className={styles.modelCardTop}>
              <span className={`${styles.badge} ${isRevenueShare ? '' : styles.badgeMuted}`}>
                {isRevenueShare ? 'Active' : 'Available'}
              </span>
              {isRevenueShare && <CheckCircle2 size={17} color="#0f9d83" />}
            </div>
            <h3>Revenue share</h3>
            <p>
              No upfront subscription fee. VotezNow takes a transparent percentage of confirmed paid
              votes once payments settle.
            </p>
            <strong>15% platform commission</strong>
          </article>
          <article className={`${styles.modelCard} ${!isRevenueShare ? styles.modelCardActive : ''}`}>
            <div className={styles.modelCardTop}>
              <span className={`${styles.badge} ${!isRevenueShare ? '' : styles.badgeMuted}`}>
                {!isRevenueShare ? 'Active' : 'Available'}
              </span>
              {!isRevenueShare && <CheckCircle2 size={17} color="#0f9d83" />}
            </div>
            <h3>Fixed subscription</h3>
            <p>
              Pay a flat competition fee up front and retain 100% of net paid vote revenue after
              payment processing charges.
            </p>
            <strong>0% platform commission</strong>
          </article>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>Payout history</h2>
          <div className={styles.filterGroup}>
            {(['all', 'settled', 'pending', 'on_hold'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={`${styles.filterBtn} ${filter === item ? styles.filterBtnActive : ''}`}
                onClick={() => setFilter(item)}
              >
                {item === 'all' ? 'All' : item === 'on_hold' ? 'On hold' : item[0].toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
        </div>
        {visiblePayouts.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '10px 0' }}>
            No payout requests recorded yet.
          </p>
        ) : (
          visiblePayouts.map((item) => (
            <div className={styles.row} key={item.id}>
              <div>
                <b>{item.eventTitle}</b>
                <small>
                  {item.channel === 'mtn' ? 'MTN MoMo' : 'Orange Money'} · •••• {item.phoneLast4}
                </small>
              </div>
              <span className={styles.rowMeta}>
                {item.createdAt
                  ? new Date(item.createdAt).toLocaleDateString('en-GB', { dateStyle: 'medium' })
                  : 'Just now'}
              </span>
              <div className={styles.rowRight}>
                <b style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                  {item.amountFcfa.toLocaleString()} FCFA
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
                  {STATUS_LABELS[item.status]}
                </span>
              </div>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
