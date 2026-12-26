'use client';

import {
  AlertTriangle,
  Check,
  Copy,
  RefreshCw,
  Send,
  Wallet,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { copyTextReliable } from '@/components/public/candidate-share-kit';
import { formatDateTime, formatNumber } from '@/lib/i18n/locale';
import type {
  PayoutRequestDoc,
  PayoutRiskFlag,
  PayoutStatus,
  PlatformFinanceSummary,
} from '@/lib/services/payout-helpers-client';
import styles from '@/app/(admin)/admin/admin-page.module.css';

type QueueFilter = 'action' | 'processing' | 'settled' | 'on_hold' | 'closed' | 'all';

export function AdminFinanceManager({
  initialSummary,
  initialPayouts,
  fapshiConfigured,
  initialFapshiBalanceFcfa,
  initialFapshiError,
}: {
  initialSummary: PlatformFinanceSummary;
  initialPayouts: PayoutRequestDoc[];
  fapshiConfigured: boolean;
  initialFapshiBalanceFcfa: number | null;
  initialFapshiError: string | null;
}) {
  const locale = useLocale();
  const t = useTranslations('admin');
  const tOrg = useTranslations('organizer');
  const tCommon = useTranslations('common');

  const [payouts, setPayouts] = useState<PayoutRequestDoc[]>(initialPayouts);
  const [filter, setFilter] = useState<QueueFilter>('action');
  const [fapshiBalance, setFapshiBalance] = useState<number | null>(initialFapshiBalanceFcfa);
  const [fapshiError, setFapshiError] = useState<string | null>(initialFapshiError);
  const [refreshingBalance, setRefreshingBalance] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [manualOpenId, setManualOpenId] = useState<string | null>(null);
  const [manualRef, setManualRef] = useState('');
  const [rejectOpenId, setRejectOpenId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const statusLabels: Record<PayoutStatus, string> = {
    pending: tOrg('statusPending'),
    approved: tOrg('statusApproved'),
    processing: tOrg('statusProcessing'),
    settled: tOrg('statusSettled'),
    failed: tOrg('statusFailed'),
    rejected: tOrg('statusRejected'),
    on_hold: tOrg('statusOnHold'),
  };

  const riskLabels: Record<PayoutRiskFlag, string> = {
    phone_changed_recently: t('riskPhoneChanged'),
    different_destination_phone: t('riskDiffPhone'),
    high_amount: t('riskHighAmount'),
  };

  const rejectChips = [
    t('rejectChipVerify'),
    t('rejectChipNameMismatch'),
    t('rejectChipDuplicate'),
  ];

  const visiblePayouts = payouts.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'action') return item.status === 'pending' || item.status === 'approved';
    if (filter === 'processing') return item.status === 'processing';
    if (filter === 'settled') return item.status === 'settled';
    if (filter === 'on_hold') return item.status === 'on_hold';
    return item.status === 'rejected' || item.status === 'failed';
  });

  const handleRefreshBalance = async () => {
    if (!fapshiConfigured) return;
    setRefreshingBalance(true);
    setFapshiError(null);
    try {
      const response = await fetch('/api/admin/fapshi-balance');
      const payload = (await response.json().catch(() => ({}))) as {
        balanceFcfa?: number | null;
        error?: string;
      };
      if (!response.ok) {
        setFapshiError(payload.error ?? t('walletLoadError'));
        return;
      }
      setFapshiBalance(payload.balanceFcfa ?? null);
    } catch {
      setFapshiError(t('walletLoadError'));
    } finally {
      setRefreshingBalance(false);
    }
  };

  const runAction = async (
    payoutId: string,
    body: {
      action: 'approve' | 'hold' | 'reject' | 'settle_manual' | 'disburse_fapshi' | 'sync_fapshi';
      settlementRef?: string;
      note?: string | null;
    },
    successText: string,
  ) => {
    setFeedback(null);
    setBusyId(payoutId);
    try {
      const response = await fetch(`/api/payouts/${payoutId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        payout?: PayoutRequestDoc;
        fapshiBalanceFcfa?: number | null;
      };
      if (!response.ok || !payload.payout) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not update payout.' });
        return;
      }
      setPayouts((prev) => prev.map((p) => (p.id === payoutId ? payload.payout! : p)));
      if (typeof payload.fapshiBalanceFcfa === 'number') {
        setFapshiBalance(payload.fapshiBalanceFcfa);
      }
      setManualOpenId(null);
      setManualRef('');
      setRejectOpenId(null);
      setRejectNote('');
      setFeedback({ kind: 'ok', text: successText });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while updating payout.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyPhone = async (payoutId: string, phone: string) => {
    const ok = await copyTextReliable(phone);
    if (ok) {
      setCopiedId(payoutId);
      window.setTimeout(() => setCopiedId((prev) => (prev === payoutId ? null : prev)), 2000);
    }
  };

  const settledTotal = payouts
    .filter((p) => p.status === 'settled')
    .reduce((sum, p) => sum + p.amountFcfa, 0);
  const actionCount = payouts.filter(
    (p) => p.status === 'pending' || p.status === 'approved' || p.status === 'processing',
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
            fontSize: 12,
            fontWeight: 800,
            whiteSpace: 'nowrap',
            textDecoration: 'none',
          }}
        >
          {t('exportLedgerCsv')}
        </a>
      </header>

      {/* Fapshi Payout Wallet Bar */}
      <section className={styles.walletBar}>
        <div className={styles.walletMain}>
          <span className={styles.walletIcon}>
            <Wallet size={18} />
          </span>
          <div>
            <b>
              {fapshiConfigured
                ? fapshiBalance !== null
                  ? `${formatNumber(fapshiBalance, locale)} FCFA`
                  : '—'
                : t('walletManualMode')}
            </b>
            <small>
              {fapshiConfigured
                ? fapshiError ?? t('walletReadyDesc')
                : t('walletManualDesc')}
            </small>
          </div>
        </div>
        {fapshiConfigured && (
          <button
            type="button"
            className={styles.btnSmall}
            disabled={refreshingBalance}
            onClick={handleRefreshBalance}
          >
            <RefreshCw size={13} /> {refreshingBalance ? tCommon('saving') : t('refreshBalance')}
          </button>
        )}
      </section>

      {feedback && (
        <div
          role={feedback.kind === 'err' ? 'alert' : 'status'}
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
          <span>{t('orgPoolPending', { count: actionCount })}</span>
        </article>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('payoutQueueTitle')}</h2>
          <div className={styles.filterGroup}>
            {(
              [
                ['action', t('filterActionNeeded')],
                ['processing', tOrg('statusProcessing')],
                ['on_hold', tOrg('statusOnHold')],
                ['settled', tOrg('statusSettled')],
                ['closed', tOrg('filterClosedPayouts')],
                ['all', tCommon('all')],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`${styles.filter} ${filter === key ? styles.filterActive : ''}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {visiblePayouts.length === 0 ? (
          <p style={{ fontSize: 13.5, color: '#64748b', margin: '12px 0' }}>
            {t('noPayoutsFilter')}
          </p>
        ) : (
          <div className={styles.payoutQueueGrid}>
            {visiblePayouts.map((item) => {
              const isBusy = busyId === item.id;
              const canAct =
                item.status === 'pending' ||
                item.status === 'approved' ||
                item.status === 'on_hold';
              const fapshiLowBalance =
                fapshiConfigured &&
                typeof fapshiBalance === 'number' &&
                fapshiBalance < item.amountFcfa;
              const isManualOpen = manualOpenId === item.id;
              const isRejectOpen = rejectOpenId === item.id;
              const destPhone = item.phoneNumber ?? item.phoneMasked;

              return (
                <article key={item.id} className={styles.payoutQueueCard}>
                  <div className={styles.payoutQueueHead}>
                    <div>
                      <b>{formatNumber(item.amountFcfa, locale)} FCFA</b>
                      <small>
                        {item.organizerName} · {item.eventTitle}
                      </small>
                    </div>
                    <span
                      className={`${styles.badge} ${
                        item.status === 'settled'
                          ? ''
                          : item.status === 'rejected' || item.status === 'failed'
                            ? styles.badgeDanger
                            : item.status === 'on_hold' || item.status === 'processing'
                              ? styles.badgePending
                              : ''
                      }`}
                    >
                      {statusLabels[item.status]}
                    </span>
                  </div>

                  {item.riskFlags.length > 0 && (
                    <div className={styles.riskRow}>
                      {item.riskFlags.map((flag) => (
                        <span key={flag} className={styles.riskPill}>
                          <AlertTriangle size={11} /> {riskLabels[flag]}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className={styles.destBox}>
                    <div>
                      <span>
                        {item.channel === 'orange' ? tCommon('orangeMoney') : tCommon('mtnMomo')}
                        {item.accountName ? ` · ${item.accountName}` : ''}
                      </span>
                      <b>{item.phoneNumber ? `+237 ${item.phoneNumber}` : item.phoneMasked}</b>
                    </div>
                    {item.phoneNumber && (
                      <button
                        type="button"
                        className={styles.btnSmall}
                        onClick={() => handleCopyPhone(item.id, destPhone)}
                      >
                        {copiedId === item.id ? <Check size={13} /> : <Copy size={13} />}
                        {copiedId === item.id ? tCommon('copied') : t('copyPhone')}
                      </button>
                    )}
                  </div>

                  {item.createdAt && (
                    <small style={{ color: '#64748b' }}>
                      {formatDateTime(item.createdAt, locale)}
                      {item.disbursementMethod ? ` · ${item.disbursementMethod.toUpperCase()}` : ''}
                    </small>
                  )}

                  {item.settlementRef && (
                    <small style={{ color: '#0e8a73', fontWeight: 700 }}>
                      {tOrg('settlementRefLabel')}: {item.settlementRef}
                    </small>
                  )}
                  {item.failureReason && (
                    <small style={{ color: '#b91c1c' }}>{item.failureReason}</small>
                  )}
                  {item.note && (
                    <small style={{ color: '#475569' }}>{item.note}</small>
                  )}

                  {/* Active Disbursement Controls */}
                  {canAct && !isManualOpen && !isRejectOpen && (
                    <div className={styles.payoutBtnStack}>
                      {fapshiConfigured && (
                        <button
                          type="button"
                          className={styles.disburseBtn}
                          disabled={isBusy || fapshiLowBalance}
                          onClick={() =>
                            runAction(
                              item.id,
                              { action: 'disburse_fapshi' },
                              t('disburseStartedMsg', { name: item.organizerName }),
                            )
                          }
                        >
                          <Send size={13} />
                          {fapshiLowBalance
                            ? t('fapshiBalanceLow')
                            : isBusy
                              ? tCommon('saving')
                              : t('disburseFapshiBtn')}
                        </button>
                      )}
                      <div className={styles.payoutBtnRow}>
                        <button
                          type="button"
                          className={styles.btnSmall}
                          disabled={isBusy}
                          onClick={() => {
                            setManualOpenId(item.id);
                            setManualRef('');
                            setRejectOpenId(null);
                          }}
                        >
                          {t('settleManualBtn')}
                        </button>
                        {item.status !== 'on_hold' && (
                          <button
                            type="button"
                            className={styles.btnSmall}
                            disabled={isBusy}
                            onClick={() =>
                              runAction(
                                item.id,
                                { action: 'hold' },
                                `${item.organizerName} → ${statusLabels.on_hold}`,
                              )
                            }
                          >
                            {tOrg('statusOnHold')}
                          </button>
                        )}
                        <button
                          type="button"
                          className={`${styles.btnSmall} ${styles.btnDangerOutline}`}
                          disabled={isBusy}
                          onClick={() => {
                            setRejectOpenId(item.id);
                            setRejectNote('');
                            setManualOpenId(null);
                          }}
                        >
                          {t('rejectRefundBtn')}
                        </button>
                      </div>
                    </div>
                  )}

                  {isManualOpen && (
                    <div className={styles.inlineActionBox}>
                      <label>
                        {t('manualRefLabel')}
                        <input
                          type="text"
                          value={manualRef}
                          onChange={(e) => setManualRef(e.target.value)}
                          placeholder="e.g. MP261226.1234.A56789"
                        />
                      </label>
                      <div className={styles.payoutBtnRow}>
                        <button
                          type="button"
                          className={styles.btnSmall}
                          disabled={isBusy}
                          onClick={() => setManualOpenId(null)}
                        >
                          {tCommon('cancel')}
                        </button>
                        <button
                          type="button"
                          className={styles.disburseBtn}
                          disabled={isBusy || manualRef.trim().length < 3}
                          onClick={() =>
                            runAction(
                              item.id,
                              { action: 'settle_manual', settlementRef: manualRef.trim() },
                              `${item.organizerName} → ${statusLabels.settled}`,
                            )
                          }
                        >
                          {isBusy ? tCommon('saving') : t('confirmSettledBtn')}
                        </button>
                      </div>
                    </div>
                  )}

                  {isRejectOpen && (
                    <div className={styles.inlineRejectBox}>
                      <div className={styles.riskRow}>
                        {rejectChips.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            className={styles.chipBtn}
                            onClick={() => setRejectNote(chip)}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={rejectNote}
                        onChange={(e) => setRejectNote(e.target.value)}
                        placeholder={t('rejectNotePlaceholder')}
                      />
                      <div className={styles.payoutBtnRow}>
                        <button
                          type="button"
                          className={styles.btnSmall}
                          disabled={isBusy}
                          onClick={() => setRejectOpenId(null)}
                        >
                          {tCommon('cancel')}
                        </button>
                        <button
                          type="button"
                          className={`${styles.btnSmall} ${styles.btnDangerSolid}`}
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              item.id,
                              { action: 'reject', note: rejectNote.trim() || null },
                              `${item.organizerName} → ${statusLabels.rejected}`,
                            )
                          }
                        >
                          {isBusy ? tCommon('saving') : t('confirmRejectRefundBtn')}
                        </button>
                      </div>
                    </div>
                  )}

                  {item.status === 'processing' && item.providerTransId && (
                    <button
                      type="button"
                      className={styles.btnSmall}
                      disabled={isBusy}
                      onClick={() =>
                        runAction(
                          item.id,
                          { action: 'sync_fapshi' },
                          t('syncDoneMsg', { name: item.organizerName }),
                        )
                      }
                    >
                      <RefreshCw size={13} /> {isBusy ? tCommon('saving') : t('syncFapshiBtn')}
                    </button>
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
