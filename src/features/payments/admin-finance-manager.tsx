'use client';

import { useState } from 'react';
import type { PayoutRequestDoc, PayoutStatus, PlatformFinanceSummary } from '@/lib/services/payouts';
import styles from '@/app/(admin)/admin/admin-page.module.css';

const STATUS_LABELS: Record<PayoutStatus, string> = {
  pending: 'Pending review',
  approved: 'Approved',
  settled: 'Settled',
  on_hold: 'On hold',
};

export function AdminFinanceManager({
  initialSummary,
  initialPayouts,
}: {
  initialSummary: PlatformFinanceSummary;
  initialPayouts: PayoutRequestDoc[];
}) {
  const [payouts, setPayouts] = useState<PayoutRequestDoc[]>(initialPayouts);
  const [filter, setFilter] = useState<'all' | PayoutStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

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
        text: `Marked payout for ${payload.payout.organizerName} as ${STATUS_LABELS[status]}.`,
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
  const pendingCount = payouts.filter((p) => p.status === 'pending' || p.status === 'approved').length;
  const availablePool = Math.max(0, initialSummary.organizerNetTotalFcfa - settledTotal);

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">MONEY OPERATIONS</p>
          <h1>
            Finance <em>review.</em>
          </h1>
          <p>
            Monitor live commission ledger revenue and resolve organiser payout requests in
            Firestore.
          </p>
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
          Export ledger CSV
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
          <b>{initialSummary.grossRevenueFcfa.toLocaleString()}</b>
          <span>Gross vote revenue (FCFA)</span>
        </article>
        <article>
          <b>{initialSummary.platformFeesFcfa.toLocaleString()}</b>
          <span>Platform fees earned (FCFA)</span>
        </article>
        <article>
          <b>{availablePool.toLocaleString()}</b>
          <span>Organiser pool · {pendingCount} pending</span>
        </article>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>Payout requests</h2>
          <div className={styles.filterGroup}>
            {(['all', 'pending', 'approved', 'settled', 'on_hold'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={`${styles.filter} ${filter === item ? styles.filterActive : ''}`}
                onClick={() => setFilter(item)}
              >
                {item === 'all' ? 'All' : STATUS_LABELS[item]}
              </button>
            ))}
          </div>
        </div>

        {visiblePayouts.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '12px 0' }}>
            No payout requests match this filter yet.
          </p>
        ) : (
          visiblePayouts.map((req) => (
            <div className={styles.row} key={req.id}>
              <div>
                <b>{req.organizerName}</b>
                <small>
                  {req.eventTitle} · {req.amountFcfa.toLocaleString()} FCFA ·{' '}
                  {req.channel === 'mtn' ? 'MTN MoMo' : 'Orange Money'} · •••• {req.phoneLast4}
                </small>
              </div>
              <small>
                {req.createdAt
                  ? new Date(req.createdAt).toLocaleString('en-GB', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })
                  : 'Just now'}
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
                {STATUS_LABELS[req.status]}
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
                      Approve
                    </button>
                    <button
                      type="button"
                      className={`${styles.btnSmall} ${styles.btnClose}`}
                      disabled={busyId === req.id}
                      onClick={() => handleStatusChange(req.id, 'on_hold')}
                    >
                      Hold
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
                    Mark settled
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
