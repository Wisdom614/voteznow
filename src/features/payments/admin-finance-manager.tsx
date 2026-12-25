'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { formatDateTime, formatNumber } from '@/lib/i18n/locale';
import type { PayoutRequestDoc, PayoutStatus, PlatformFinanceSummary } from '@/lib/services/payouts';
import styles from '@/app/(admin)/admin/admin-page.module.css';

export function AdminFinanceManager({
  initialSummary,
  initialPayouts,
}: {
  initialSummary: PlatformFinanceSummary;
  initialPayouts: PayoutRequestDoc[];
}) {
  const locale = useLocale();
  const t = useTranslations('admin');
  const tOrg = useTranslations('organizer');
  const tCommon = useTranslations('common');
  const [payouts, setPayouts] = useState<PayoutRequestDoc[]>(initialPayouts);
  const [filter, setFilter] = useState<'all' | PayoutStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const statusLabels: Record<PayoutStatus, string> = {
    pending: tOrg('statusPending'),
    approved: tOrg('statusApproved'),
    settled: tOrg('statusSettled'),
    on_hold: tOrg('statusOnHold'),
  };

  const visiblePayouts = payouts.filter((item) => filter === 'all' || item.status === filter);

  const handleStatusChange = async (payoutId: string, status: PayoutStatus) => {
    setFeedback(null);
    setBusyId(payoutId);
    try {
      const response = await fetch(`/api/payouts/${payoutId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        payout?: PayoutRequestDoc;
      };
      if (!response.ok || !payload.payout) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not update payout status.' });
        return;
      }
      setPayouts((prev) => prev.map((p) => (p.id === payoutId ? payload.payout! : p)));
      setFeedback({
        kind: 'ok',
        text: `${payload.payout.organizerName} → ${statusLabels[status]}`,
      });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while updating payout.' });
    } finally {
      setBusyId(null);
    }
  };

  const settledTotal = payouts
    .filter((p) => p.status === 'settled')
    .reduce((sum, p) => sum + p.amountFcfa, 0);
  const pendingCount = payouts.filter(
    (p) => p.status === 'pending' || p.status === 'approved',
  ).length;
  const availablePool = Math.max(0, initialSummary.organizerNetTotalFcfa - settledTotal);

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">{t('moneyOps')}</p>
          <h1>
            {t('financeLead')} <em>{t('financeEm')}</em>
          </h1>
          <p>{t('financeDesc')}</p>
        </div>
        <a
          href="/api/admin/finance/export"
          style={{
            border: 0,
            background: '#20c9a6',
            color: '#102036',
            borderRadius: 8,
            padding: '11px 13px',
            fontSize: 11,
            fontWeight: 800,
            whiteSpace: 'nowrap',
          }}
        >
          {t('exportLedgerCsv')}
        </a>
      </header>

      {feedback && (
        <div
          className={`${styles.feedback} ${
            feedback.kind === 'ok' ? styles.feedbackOk : styles.feedbackErr
          }`}
        >
          {feedback.text}
        </div>
      )}

      <section className={styles.stats}>
        <article>
          <b>{formatNumber(initialSummary.grossRevenueFcfa, locale)}</b>
          <span>{t('grossRevenueLabel')}</span>
        </article>
        <article>
          <b>{formatNumber(initialSummary.platformFeesFcfa, locale)}</b>
          <span>{t('platformFeesLabel')}</span>
        </article>
        <article>
          <b>{formatNumber(availablePool, locale)}</b>
          <span>{t('orgPoolPending', { count: pendingCount })}</span>
        </article>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('payoutRequests')}</h2>
          <div className={styles.filterGroup}>
            {(['all', 'pending', 'approved', 'settled', 'on_hold'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={`${styles.filter} ${filter === item ? styles.filterActive : ''}`}
                onClick={() => setFilter(item)}
              >
                {item === 'all' ? tCommon('all') : statusLabels[item]}
              </button>
            ))}
          </div>
        </div>

        {visiblePayouts.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '12px 0' }}>
            {t('noFilteredPayouts')}
          </p>
        ) : (
          visiblePayouts.map((req) => (
            <div className={styles.row} key={req.id}>
              <div>
                <b>{req.organizerName}</b>
                <small>
                  {req.eventTitle} · {formatNumber(req.amountFcfa, locale)} FCFA ·{' '}
                  {req.channel === 'mtn' ? tCommon('mtnMomo') : tCommon('orangeMoney')} · ••••{' '}
                  {req.phoneLast4}
                </small>
              </div>
              <small>
                {req.createdAt ? formatDateTime(req.createdAt, locale) : tCommon('justNow')}
              </small>
              <span
                className={
                  req.status === 'on_hold'
                    ? styles.danger
                    : req.status === 'pending' || req.status === 'approved'
                      ? styles.pending
                      : ''
                }
              >
                {statusLabels[req.status]}
              </span>
              <div className={styles.actionGroup}>
                {req.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      className={`${styles.btnSmall} ${styles.btnActivate}`}
                      disabled={busyId === req.id}
                      onClick={() => handleStatusChange(req.id, 'approved')}
                    >
                      {t('approve')}
                    </button>
                    <button
                      type="button"
                      className={`${styles.btnSmall} ${styles.btnClose}`}
                      disabled={busyId === req.id}
                      onClick={() => handleStatusChange(req.id, 'on_hold')}
                    >
                      {t('hold')}
                    </button>
                  </>
                )}
                {(req.status === 'approved' || req.status === 'on_hold') && (
                  <button
                    type="button"
                    className={`${styles.btnSmall} ${styles.btnActivate}`}
                    disabled={busyId === req.id}
                    onClick={() => handleStatusChange(req.id, 'settled')}
                  >
                    {t('markSettled')}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
