'use client';

import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileWarning,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState, type FormEvent } from 'react';
import type { EventDocument } from '@/types/domain';
import { formatDateTime, formatNumber } from '@/lib/i18n/locale';
import type {
  AdminTransactionView,
  DisputeCategory,
  DisputeDoc,
  DisputeResolution,
  DisputeStatus,
  EventIntegrityReport,
} from '@/lib/services/disputes';
import type { TransactionStatus } from '@/lib/services/voting';
import adminStyles from '@/app/(admin)/admin/admin-page.module.css';
import styles from '@/app/(admin)/admin/disputes/disputes.module.css';

type TabKey = 'transactions' | 'tickets' | 'integrity';
type TxStatusFilter = 'all' | TransactionStatus;
type TicketStatusFilter = 'all' | DisputeStatus;

const DISPUTE_CATEGORIES: DisputeCategory[] = [
  'missing_votes',
  'double_charge',
  'payout_issue',
  'fraud_report',
  'other',
];

const DISPUTE_STATUSES: DisputeStatus[] = [
  'open',
  'investigating',
  'resolved',
  'rejected',
];

const DISPUTE_RESOLUTIONS: DisputeResolution[] = [
  'votes_credited',
  'already_fulfilled',
  'provider_failed',
  'refund_guided',
  'payout_adjusted',
  'invalid_claim',
  'other',
];

function txBadgeClass(status: TransactionStatus): string {
  if (status === 'fulfilled') return `${styles.badge} ${styles.badgeGreen}`;
  if (status === 'failed') return `${styles.badge} ${styles.badgeRed}`;
  return `${styles.badge} ${styles.badgeAmber}`;
}

function ticketBadgeClass(status: DisputeStatus): string {
  if (status === 'resolved') return `${styles.badge} ${styles.badgeGreen}`;
  if (status === 'rejected') return `${styles.badge} ${styles.badgeRed}`;
  if (status === 'investigating') return `${styles.badge} ${styles.badgeBlue}`;
  return `${styles.badge} ${styles.badgeAmber}`;
}

export function AdminDisputesCenter({
  events,
  initialTransactions,
  initialDisputes,
}: {
  events: EventDocument[];
  initialTransactions: AdminTransactionView[];
  initialDisputes: DisputeDoc[];
}) {
  const locale = useLocale();
  const t = useTranslations('admin.disputes');

  const [activeTab, setActiveTab] = useState<TabKey>('transactions');
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Transactions state
  const [transactions, setTransactions] = useState<AdminTransactionView[]>(initialTransactions);
  const [txQuery, setTxQuery] = useState('');
  const [txEventId, setTxEventId] = useState('');
  const [txStatus, setTxStatus] = useState<TxStatusFilter>('all');
  const [txLoading, setTxLoading] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Disputes state
  const [disputes, setDisputes] = useState<DisputeDoc[]>(initialDisputes);
  const [ticketFilter, setTicketFilter] = useState<TicketStatusFilter>('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [savingTicketId, setSavingTicketId] = useState<string | null>(null);
  const [ticketDrafts, setTicketDrafts] = useState<
    Record<string, { status: DisputeStatus; resolution: string; resolutionNote: string }>
  >({});

  // Create dispute form fields
  const [dCategory, setDCategory] = useState<DisputeCategory>('missing_votes');
  const [dSubject, setDSubject] = useState('');
  const [dDescription, setDDescription] = useState('');
  const [dEventId, setDEventId] = useState('');
  const [dTransactionId, setDTransactionId] = useState('');
  const [dPayoutId, setDPayoutId] = useState('');
  const [dPhoneLast4, setDPhoneLast4] = useState('');
  const [dReporterName, setDReporterName] = useState('');
  const [dReporterContact, setDReporterContact] = useState('');

  // Integrity state
  const [integrityEventId, setIntegrityEventId] = useState(
    events.find((e) => e.status === 'active')?.id ?? events[0]?.id ?? '',
  );
  const [integrityReport, setIntegrityReport] = useState<EventIntegrityReport | null>(null);
  const [integrityLoading, setIntegrityLoading] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const openTicketCount = useMemo(
    () => disputes.filter((d) => d.status === 'open' || d.status === 'investigating').length,
    [disputes],
  );

  const visibleDisputes = useMemo(
    () =>
      ticketFilter === 'all'
        ? disputes
        : disputes.filter((d) => d.status === ticketFilter),
    [disputes, ticketFilter],
  );

  const categoryLabel = (cat: DisputeCategory): string => {
    switch (cat) {
      case 'missing_votes':
        return t('catMissingVotes');
      case 'double_charge':
        return t('catDoubleCharge');
      case 'payout_issue':
        return t('catPayoutIssue');
      case 'fraud_report':
        return t('catFraudReport');
      default:
        return t('catOther');
    }
  };

  const ticketStatusLabel = (st: DisputeStatus): string => {
    switch (st) {
      case 'open':
        return t('ticketStatusOpen');
      case 'investigating':
        return t('ticketStatusInvestigating');
      case 'resolved':
        return t('ticketStatusResolved');
      case 'rejected':
        return t('ticketStatusRejected');
    }
  };

  const resolutionLabel = (res: DisputeResolution): string => {
    switch (res) {
      case 'votes_credited':
        return t('resVotesCredited');
      case 'already_fulfilled':
        return t('resAlreadyFulfilled');
      case 'provider_failed':
        return t('resProviderFailed');
      case 'refund_guided':
        return t('resRefundGuided');
      case 'payout_adjusted':
        return t('resPayoutAdjusted');
      case 'invalid_claim':
        return t('resInvalidClaim');
      default:
        return t('resOther');
    }
  };

  const txStatusLabel = (st: TransactionStatus): string => {
    if (st === 'fulfilled') return t('statusFulfilled');
    if (st === 'failed') return t('statusFailed');
    return t('statusPending');
  };

  async function runTransactionSearch(nextStatus?: TxStatusFilter, nextEventId?: string) {
    const resolvedStatus = nextStatus ?? txStatus;
    const resolvedEventId = nextEventId ?? txEventId;
    setTxLoading(true);
    setBanner(null);
    try {
      const qs = new URLSearchParams();
      if (txQuery.trim()) qs.set('q', txQuery.trim());
      if (resolvedEventId) qs.set('eventId', resolvedEventId);
      if (resolvedStatus !== 'all') qs.set('status', resolvedStatus);
      qs.set('limit', '60');

      const res = await fetch(`/api/admin/transactions?${qs.toString()}`);
      const payload = (await res.json()) as {
        transactions?: AdminTransactionView[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(payload.transactions)) {
        setBanner({ kind: 'err', text: payload.error ?? t('genericErr') });
        return;
      }
      setTransactions(payload.transactions);
    } catch {
      setBanner({ kind: 'err', text: t('genericErr') });
    } finally {
      setTxLoading(false);
    }
  }

  async function handleReSync(tx: AdminTransactionView) {
    setSyncingId(tx.id);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/transactions/${encodeURIComponent(tx.id)}/sync`, {
        method: 'POST',
      });
      const payload = (await res.json()) as {
        statusView?: { status: TransactionStatus; failureReason: string | null };
        error?: string;
      };
      if (!res.ok || !payload.statusView) {
        setBanner({ kind: 'err', text: payload.error ?? t('syncErr') });
        return;
      }
      const { status, failureReason } = payload.statusView;
      setTransactions((prev) =>
        prev.map((item) =>
          item.id === tx.id ? { ...item, status, failureReason } : item,
        ),
      );
      setBanner({
        kind: 'ok',
        text: t('syncOk', { id: tx.id.slice(0, 12), status: txStatusLabel(status) }),
      });
    } catch {
      setBanner({ kind: 'err', text: t('syncErr') });
    } finally {
      setSyncingId(null);
    }
  }

  function prefillDisputeFromTx(tx: AdminTransactionView) {
    setDCategory('missing_votes');
    setDEventId(tx.eventId);
    setDTransactionId(tx.id);
    setDPhoneLast4(tx.phoneLast4);
    setDReporterName(tx.voterName ?? '');
    setDSubject(
      `${tx.votes} votes (${formatNumber(tx.amountFcfa, locale)} FCFA) — ${tx.contestantName}`,
    );
    setDDescription(
      `Payment ${tx.id} (${tx.paymentMethod.toUpperCase()} •••• ${tx.phoneLast4}, status: ${tx.status}).`,
    );
    setShowCreateForm(true);
    setActiveTab('tickets');
    setBanner(null);
  }

  async function handleCreateDispute(event: FormEvent) {
    event.preventDefault();
    setCreating(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/disputes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: dCategory,
          subject: dSubject,
          description: dDescription,
          eventId: dEventId || null,
          transactionId: dTransactionId || null,
          payoutId: dPayoutId || null,
          phoneLast4: dPhoneLast4 || null,
          reporterName: dReporterName || null,
          reporterContact: dReporterContact || null,
        }),
      });
      const payload = (await res.json()) as { dispute?: DisputeDoc; error?: string };
      if (!res.ok || !payload.dispute) {
        setBanner({ kind: 'err', text: payload.error ?? t('genericErr') });
        return;
      }
      setDisputes((prev) => [payload.dispute!, ...prev]);
      setShowCreateForm(false);
      setDSubject('');
      setDDescription('');
      setDTransactionId('');
      setDPayoutId('');
      setDPhoneLast4('');
      setDReporterName('');
      setDReporterContact('');
      setBanner({ kind: 'ok', text: t('ticketCreated', { ref: payload.dispute.refCode }) });
    } catch {
      setBanner({ kind: 'err', text: t('genericErr') });
    } finally {
      setCreating(false);
    }
  }

  function getDraftFor(ticket: DisputeDoc) {
    return (
      ticketDrafts[ticket.id] ?? {
        status: ticket.status,
        resolution: ticket.resolution ?? '',
        resolutionNote: ticket.resolutionNote ?? '',
      }
    );
  }

  async function handleUpdateDispute(ticket: DisputeDoc) {
    const draft = getDraftFor(ticket);
    setSavingTicketId(ticket.id);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/disputes/${encodeURIComponent(ticket.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: draft.status,
          resolution: draft.resolution ? (draft.resolution as DisputeResolution) : null,
          resolutionNote: draft.resolutionNote.trim() || null,
        }),
      });
      const payload = (await res.json()) as { dispute?: DisputeDoc; error?: string };
      if (!res.ok || !payload.dispute) {
        setBanner({ kind: 'err', text: payload.error ?? t('genericErr') });
        return;
      }
      setDisputes((prev) =>
        prev.map((item) => (item.id === ticket.id ? payload.dispute! : item)),
      );
      setBanner({ kind: 'ok', text: t('ticketUpdated', { ref: payload.dispute.refCode }) });
    } catch {
      setBanner({ kind: 'err', text: t('genericErr') });
    } finally {
      setSavingTicketId(null);
    }
  }

  async function handleRunIntegrity() {
    if (!integrityEventId) return;
    setIntegrityLoading(true);
    setBanner(null);
    setCopiedSummary(false);
    try {
      const res = await fetch(
        `/api/admin/events/${encodeURIComponent(integrityEventId)}/integrity`,
      );
      const payload = (await res.json()) as {
        report?: EventIntegrityReport;
        error?: string;
      };
      if (!res.ok || !payload.report) {
        setBanner({ kind: 'err', text: payload.error ?? t('integrityErr') });
        return;
      }
      setIntegrityReport(payload.report);
    } catch {
      setBanner({ kind: 'err', text: t('integrityErr') });
    } finally {
      setIntegrityLoading(false);
    }
  }

  async function handleCopyAuditSummary() {
    if (!integrityReport) return;
    const lines = [
      `VotezNow Event Integrity Audit`,
      `Event: ${integrityReport.eventTitle} (${integrityReport.eventId})`,
      `Checked: ${formatDateTime(integrityReport.checkedAt, locale)}`,
      `Status: ${integrityReport.isVerified ? 'VERIFIED (0 discrepancies)' : 'DISCREPANCY DETECTED'}`,
      `Event counter votes: ${integrityReport.eventTotalVotes}`,
      `Contestants sum votes: ${integrityReport.contestantsVotesSum}`,
      `Vote records sum votes: ${integrityReport.voteRecordsSum}`,
      `Fulfilled transactions sum votes: ${integrityReport.fulfilledTxVotesSum}`,
      `Vote records revenue: ${integrityReport.voteRecordsRevenueFcfa} FCFA`,
      `Ledger gross revenue: ${integrityReport.ledgerGrossRevenueFcfa} FCFA`,
      `Transactions: ${integrityReport.fulfilledTxCount} fulfilled, ${integrityReport.pendingTxCount} pending, ${integrityReport.failedTxCount} failed`,
      ...(integrityReport.discrepancies.length > 0
        ? ['Discrepancies:', ...integrityReport.discrepancies.map((d) => `- ${d}`)]
        : []),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      setBanner({ kind: 'err', text: t('genericErr') });
    }
  }

  return (
    <main className={adminStyles.page}>
      <header className={adminStyles.heading}>
        <div>
          <p className="overline">{t('overline')}</p>
          <h1>
            {t('titleLead')} <em>{t('titleEm')}</em>
          </h1>
          <p>{t('subtitle')}</p>
        </div>
      </header>

      <div className={styles.tabs} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'transactions'}
          className={`${styles.tab} ${activeTab === 'transactions' ? styles.tabActive : ''}`}
          onClick={() => {
            setActiveTab('transactions');
            setBanner(null);
          }}
        >
          <RefreshCw size={15} />
          {t('tabTransactions')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tickets'}
          className={`${styles.tab} ${activeTab === 'tickets' ? styles.tabActive : ''}`}
          onClick={() => {
            setActiveTab('tickets');
            setBanner(null);
          }}
        >
          <Scale size={15} />
          {t('tabTickets')}
          {openTicketCount > 0 && <span className={styles.tabBadge}>{openTicketCount}</span>}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'integrity'}
          className={`${styles.tab} ${activeTab === 'integrity' ? styles.tabActive : ''}`}
          onClick={() => {
            setActiveTab('integrity');
            setBanner(null);
          }}
        >
          <ShieldCheck size={15} />
          {t('tabIntegrity')}
        </button>
      </div>

      {banner && (
        <div
          className={`${styles.banner} ${banner.kind === 'ok' ? styles.bannerOk : styles.bannerErr}`}
          role="status"
        >
          {banner.kind === 'ok' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span>{banner.text}</span>
        </div>
      )}

      {activeTab === 'transactions' && (
        <section className={adminStyles.card}>
          <form
            className={styles.toolbar}
            onSubmit={(e) => {
              e.preventDefault();
              void runTransactionSearch();
            }}
          >
            <div className={styles.searchWrap}>
              <Search size={16} className={styles.searchIcon} />
              <input
                type="search"
                className={`${styles.input} ${styles.searchInput}`}
                value={txQuery}
                onChange={(e) => setTxQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
              />
            </div>
            <select
              className={styles.select}
              value={txEventId}
              onChange={(e) => {
                const next = e.target.value;
                setTxEventId(next);
                void runTransactionSearch(txStatus, next);
              }}
            >
              <option value="">{t('allEvents')}</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
            <button type="submit" className={styles.primaryBtn} disabled={txLoading}>
              {txLoading ? t('searching') : t('searchBtn')}
            </button>
          </form>

          <div className={adminStyles.filterGroup} style={{ marginBottom: 14 }}>
            {(['all', 'pending', 'fulfilled', 'failed'] as TxStatusFilter[]).map((st) => (
              <button
                key={st}
                type="button"
                className={`${adminStyles.filter} ${txStatus === st ? adminStyles.filterActive : ''}`}
                onClick={() => {
                  setTxStatus(st);
                  void runTransactionSearch(st, txEventId);
                }}
              >
                {st === 'all' ? t('statusAll') : txStatusLabel(st)}
              </button>
            ))}
          </div>

          {transactions.length === 0 ? (
            <p className={styles.empty}>{t('noTransactions')}</p>
          ) : (
            <div className={styles.list}>
              {transactions.map((tx) => (
                <article key={tx.id} className={styles.itemCard}>
                  <div className={styles.itemTop}>
                    <div>
                      <h3 className={styles.itemTitle}>
                        {tx.contestantName} · {t('votesCount', { count: formatNumber(tx.votes, locale) })} ·{' '}
                        {formatNumber(tx.amountFcfa, locale)} FCFA
                      </h3>
                      <div className={styles.itemMeta}>
                        <span>{tx.eventTitle}</span>
                        <span>
                          {tx.paymentMethod.toUpperCase()} · {t('phoneLast4Label')} •••• {tx.phoneLast4}
                        </span>
                        {tx.voterName && <span>{tx.voterName}</span>}
                        {tx.createdAt && <span>{formatDateTime(tx.createdAt, locale)}</span>}
                      </div>
                    </div>
                    <span className={txBadgeClass(tx.status)}>{txStatusLabel(tx.status)}</span>
                  </div>

                  <div className={styles.itemMeta}>
                    <span className={styles.mono}>ID: {tx.id}</span>
                    {tx.providerRef && (
                      <span className={styles.mono}>
                        {t('providerRefLabel')}: {tx.providerRef}
                      </span>
                    )}
                  </div>

                  {tx.failureReason && <p className={styles.errorNote}>{tx.failureReason}</p>}

                  <div className={styles.actions}>
                    {tx.status !== 'fulfilled' && (
                      <button
                        type="button"
                        className={styles.darkBtn}
                        disabled={syncingId === tx.id}
                        onClick={() => void handleReSync(tx)}
                      >
                        <RefreshCw size={14} />
                        {syncingId === tx.id ? t('resyncing') : t('resync')}
                      </button>
                    )}
                    <button
                      type="button"
                      className={styles.ghostBtn}
                      onClick={() => prefillDisputeFromTx(tx)}
                    >
                      <FileWarning size={14} />
                      {t('openDispute')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'tickets' && (
        <section className={adminStyles.card}>
          <div className={adminStyles.cardHeader}>
            <div className={adminStyles.filterGroup}>
              {(['all', ...DISPUTE_STATUSES] as TicketStatusFilter[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`${adminStyles.filter} ${ticketFilter === st ? adminStyles.filterActive : ''}`}
                  onClick={() => setTicketFilter(st)}
                >
                  {st === 'all' ? t('statusAll') : ticketStatusLabel(st)}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => setShowCreateForm((v) => !v)}
            >
              {showCreateForm ? t('hideTicketForm') : t('newTicketBtn')}
            </button>
          </div>

          {showCreateForm && (
            <form className={styles.formGrid} onSubmit={(e) => void handleCreateDispute(e)}>
              <h3 className={`${styles.formTitle} ${styles.formSpan2}`}>{t('ticketFormTitle')}</h3>

              <div className={styles.field}>
                <label htmlFor="d-category">{t('catLabel')}</label>
                <select
                  id="d-category"
                  className={styles.select}
                  value={dCategory}
                  onChange={(e) => setDCategory(e.target.value as DisputeCategory)}
                >
                  {DISPUTE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {categoryLabel(cat)}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor="d-event">{t('eventLabel')}</label>
                <select
                  id="d-event"
                  className={styles.select}
                  value={dEventId}
                  onChange={(e) => setDEventId(e.target.value)}
                >
                  <option value="">{t('allEvents')}</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className={`${styles.field} ${styles.formSpan2}`}>
                <label htmlFor="d-subject">{t('subjectLabel')}</label>
                <input
                  id="d-subject"
                  className={styles.input}
                  required
                  minLength={3}
                  maxLength={140}
                  value={dSubject}
                  onChange={(e) => setDSubject(e.target.value)}
                  placeholder={t('subjectPlaceholder')}
                />
              </div>

              <div className={`${styles.field} ${styles.formSpan2}`}>
                <label htmlFor="d-desc">{t('descLabel')}</label>
                <textarea
                  id="d-desc"
                  className={styles.textarea}
                  required
                  minLength={5}
                  maxLength={1500}
                  value={dDescription}
                  onChange={(e) => setDDescription(e.target.value)}
                  placeholder={t('descPlaceholder')}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="d-tx">{t('txIdLabel')}</label>
                <input
                  id="d-tx"
                  className={styles.input}
                  value={dTransactionId}
                  onChange={(e) => setDTransactionId(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="d-payout">{t('payoutIdLabel')}</label>
                <input
                  id="d-payout"
                  className={styles.input}
                  value={dPayoutId}
                  onChange={(e) => setDPayoutId(e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="d-last4">{t('last4InputLabel')}</label>
                <input
                  id="d-last4"
                  className={styles.input}
                  maxLength={4}
                  pattern="\d{4}"
                  value={dPhoneLast4}
                  onChange={(e) => setDPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="d-reporter">{t('reporterNameLabel')}</label>
                <input
                  id="d-reporter"
                  className={styles.input}
                  maxLength={100}
                  value={dReporterName}
                  onChange={(e) => setDReporterName(e.target.value)}
                />
              </div>

              <div className={`${styles.field} ${styles.formSpan2}`}>
                <label htmlFor="d-contact">{t('reporterContactLabel')}</label>
                <input
                  id="d-contact"
                  className={styles.input}
                  maxLength={160}
                  value={dReporterContact}
                  onChange={(e) => setDReporterContact(e.target.value)}
                />
              </div>

              <div className={styles.formSpan2}>
                <button type="submit" className={styles.primaryBtn} disabled={creating}>
                  {creating ? t('creating') : t('createTicketBtn')}
                </button>
              </div>
            </form>
          )}

          {visibleDisputes.length === 0 ? (
            <p className={styles.empty}>{t('noTickets')}</p>
          ) : (
            <div className={styles.list}>
              {visibleDisputes.map((ticket) => {
                const draft = getDraftFor(ticket);
                return (
                  <article key={ticket.id} className={styles.itemCard}>
                    <div className={styles.itemTop}>
                      <div>
                        <h3 className={styles.itemTitle}>
                          <span className={styles.mono}>{ticket.refCode}</span> · {ticket.subject}
                        </h3>
                        <div className={styles.itemMeta}>
                          <span>{categoryLabel(ticket.category)}</span>
                          {ticket.eventTitle && <span>{ticket.eventTitle}</span>}
                          {ticket.transactionId && (
                            <span className={styles.mono}>TX: {ticket.transactionId}</span>
                          )}
                          {ticket.phoneLast4 && <span>•••• {ticket.phoneLast4}</span>}
                          {ticket.reporterName && <span>{ticket.reporterName}</span>}
                          {ticket.createdAt && (
                            <span>{formatDateTime(ticket.createdAt, locale)}</span>
                          )}
                        </div>
                      </div>
                      <span className={ticketBadgeClass(ticket.status)}>
                        {ticketStatusLabel(ticket.status)}
                      </span>
                    </div>

                    <p className={styles.descText}>{ticket.description}</p>

                    <div className={styles.ticketControls}>
                      <select
                        className={styles.select}
                        aria-label="Status"
                        value={draft.status}
                        onChange={(e) =>
                          setTicketDrafts((prev) => ({
                            ...prev,
                            [ticket.id]: {
                              ...draft,
                              status: e.target.value as DisputeStatus,
                            },
                          }))
                        }
                      >
                        {DISPUTE_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {ticketStatusLabel(st)}
                          </option>
                        ))}
                      </select>

                      <select
                        className={styles.select}
                        aria-label="Resolution"
                        value={draft.resolution}
                        onChange={(e) =>
                          setTicketDrafts((prev) => ({
                            ...prev,
                            [ticket.id]: {
                              ...draft,
                              resolution: e.target.value,
                            },
                          }))
                        }
                      >
                        <option value="">{t('resNone')}</option>
                        {DISPUTE_RESOLUTIONS.map((res) => (
                          <option key={res} value={res}>
                            {resolutionLabel(res)}
                          </option>
                        ))}
                      </select>

                      <input
                        className={styles.input}
                        value={draft.resolutionNote}
                        placeholder={t('resNotePlaceholder')}
                        onChange={(e) =>
                          setTicketDrafts((prev) => ({
                            ...prev,
                            [ticket.id]: {
                              ...draft,
                              resolutionNote: e.target.value,
                            },
                          }))
                        }
                      />

                      <button
                        type="button"
                        className={styles.darkBtn}
                        disabled={savingTicketId === ticket.id}
                        onClick={() => void handleUpdateDispute(ticket)}
                      >
                        {savingTicketId === ticket.id ? t('saving') : t('saveUpdate')}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'integrity' && (
        <section className={adminStyles.card}>
          <div className={styles.toolbar}>
            <select
              className={styles.select}
              aria-label={t('selectEvent')}
              value={integrityEventId}
              onChange={(e) => setIntegrityEventId(e.target.value)}
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={styles.primaryBtn}
              disabled={!integrityEventId || integrityLoading}
              onClick={() => void handleRunIntegrity()}
            >
              <ShieldCheck size={16} />
              {integrityLoading ? t('checking') : t('runCheck')}
            </button>
            {integrityReport && (
              <button
                type="button"
                className={styles.ghostBtn}
                onClick={() => void handleCopyAuditSummary()}
              >
                {copiedSummary ? <Check size={14} /> : <Copy size={14} />}
                {copiedSummary ? t('copied') : t('copySummary')}
              </button>
            )}
          </div>

          {!integrityReport ? (
            <p className={styles.empty}>{t('integrityEmpty')}</p>
          ) : (
            <>
              <div
                className={`${styles.integrityBanner} ${
                  integrityReport.isVerified ? styles.bannerOk : styles.bannerErr
                }`}
              >
                <h3>
                  {integrityReport.isVerified ? (
                    <CheckCircle2 size={19} />
                  ) : (
                    <AlertTriangle size={19} />
                  )}
                  {integrityReport.isVerified ? t('verifiedTitle') : t('mismatchTitle')}
                </h3>
                <p>
                  {integrityReport.isVerified ? t('verifiedDesc') : t('mismatchDesc')}
                </p>
                <p className={styles.itemMeta}>
                  <span>
                    {t('txBreakdown', {
                      fulfilled: formatNumber(integrityReport.fulfilledTxCount, locale),
                      pending: formatNumber(integrityReport.pendingTxCount, locale),
                      failed: formatNumber(integrityReport.failedTxCount, locale),
                    })}
                  </span>
                  <span>
                    {t('checkedAt', {
                      time: formatDateTime(integrityReport.checkedAt, locale),
                    })}
                  </span>
                </p>
                {integrityReport.discrepancies.length > 0 && (
                  <ul className={styles.discrepancyList}>
                    {integrityReport.discrepancies.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className={styles.metricGrid}>
                <div className={styles.metricCard}>
                  <span>{t('metricEventTotal')}</span>
                  <b>{formatNumber(integrityReport.eventTotalVotes, locale)}</b>
                </div>
                <div className={styles.metricCard}>
                  <span>{t('metricContestantsSum')}</span>
                  <b>{formatNumber(integrityReport.contestantsVotesSum, locale)}</b>
                </div>
                <div className={styles.metricCard}>
                  <span>{t('metricVoteRecords')}</span>
                  <b>{formatNumber(integrityReport.voteRecordsSum, locale)}</b>
                </div>
                <div className={styles.metricCard}>
                  <span>{t('metricFulfilledTx')}</span>
                  <b>{formatNumber(integrityReport.fulfilledTxVotesSum, locale)}</b>
                </div>
                <div className={styles.metricCard}>
                  <span>{t('metricVoteRevenue')}</span>
                  <b>{formatNumber(integrityReport.voteRecordsRevenueFcfa, locale)} FCFA</b>
                </div>
                <div className={styles.metricCard}>
                  <span>{t('metricLedgerGross')}</span>
                  <b>{formatNumber(integrityReport.ledgerGrossRevenueFcfa, locale)} FCFA</b>
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </main>
  );
}
