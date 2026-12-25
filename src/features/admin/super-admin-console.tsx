'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  Download,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Trophy,
  UsersRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { EventDocument, UserProfile, UserRole } from '@/types/domain';
import type { InquiryDoc, InquiryStatus } from '@/lib/services/inquiries';
import type { PayoutRequestDoc, PayoutStatus, PlatformFinanceSummary } from '@/lib/services/payouts';
import type { PlatformSettingsDoc } from '@/lib/services/platform-settings';
import type { AuditLogView } from '@/lib/services/voting';
import styles from '@/app/(admin)/admin/dashboard/dashboard.module.css';

type AuditCategory = 'all' | 'votes' | 'competitions' | 'payouts' | 'governance';
type MobileTab = 'all' | 'triage' | 'controls' | 'roles' | 'audit';

const TOPIC_LABELS: Record<string, string> = {
  host_event: 'Host event',
  voter_support: 'Voter support',
  partnership: 'Partnership',
  other: 'Inquiry',
};

const ROLE_OPTIONS: UserRole[] = ['voter', 'contestant', 'organizer', 'super_admin'];
const ROLE_LABELS: Record<UserRole, string> = {
  voter: 'Voter',
  contestant: 'Contestant',
  organizer: 'Organizer',
  super_admin: 'Super admin',
};

function categorizeAudit(action: string): Exclude<AuditCategory, 'all'> {
  if (action.startsWith('vote.')) return 'votes';
  if (action.startsWith('competition.') || action.startsWith('event.') || action.startsWith('contestant.')) {
    return 'competitions';
  }
  if (action.startsWith('payout.')) return 'payouts';
  return 'governance';
}

function badgeColorForAction(action: string): string {
  const cat = categorizeAudit(action);
  if (cat === 'votes') return '#0f9d83';
  if (cat === 'payouts') return '#b68329';
  if (cat === 'competitions') return '#223654';
  return '#5c4b8a';
}

function describeAction(action: string, details?: Record<string, unknown>): string {
  switch (action) {
    case 'vote.fulfilled':
      return `Recorded ${String(details?.votes ?? '')} votes for ${String(details?.contestantName ?? 'a contestant')}`;
    case 'competition.activated':
      return `Activated competition "${String(details?.title ?? 'event')}"`;
    case 'competition.closed':
      return `Closed competition "${String(details?.title ?? 'event')}"`;
    case 'event.draft.created':
      return `Created event draft "${String(details?.title ?? 'event')}"`;
    case 'event.updated':
      return 'Updated competition settings';
    case 'contestant.created':
      return `Added contestant ${String(details?.name ?? '')}`;
    case 'contestant.updated':
      return 'Updated a contestant profile';
    case 'contestant.deleted':
      return `Removed contestant ${String(details?.name ?? '')}`;
    case 'organizer.settings.updated':
      return `Updated organiser profile (${String(details?.organizationName ?? '')})`;
    case 'inquiry.status.updated':
      return `Marked inquiry "${String(details?.nextStatus ?? '')}"`;
    case 'payout.requested':
      return `Payout requested: ${Number(details?.amountFcfa ?? 0).toLocaleString()} FCFA`;
    case 'payout.status.updated':
      return `Payout marked "${String(details?.nextStatus ?? '')}"`;
    case 'platform.settings.updated':
      return `Platform settings updated (voting ${details?.votingPaused ? 'PAUSED' : 'ACTIVE'}, ${String(details?.commissionRatePercent ?? '')}% fee)`;
    case 'user.role.updated':
    case 'user.role.bootstrapped':
      return `Updated user role to ${String(details?.nextRole ?? '')}`;
    default:
      return action;
  }
}

export function SuperAdminConsole({
  adminName,
  currentUid,
  initialActiveEvent,
  initialEvents,
  initialUsers,
  initialFinance,
  initialPayouts,
  initialSettings,
  initialLogs,
  initialInquiries = [],
}: {
  adminName: string;
  currentUid: string;
  initialActiveEvent: EventDocument | null;
  initialEvents: EventDocument[];
  initialUsers: UserProfile[];
  initialFinance: PlatformFinanceSummary;
  initialPayouts: PayoutRequestDoc[];
  initialSettings: PlatformSettingsDoc;
  initialLogs: AuditLogView[];
  initialInquiries?: InquiryDoc[];
}) {
  const router = useRouter();
  const [activeEvent, setActiveEvent] = useState<EventDocument | null>(initialActiveEvent);
  const [events, setEvents] = useState<EventDocument[]>(initialEvents);
  const [users, setUsers] = useState<UserProfile[]>(initialUsers);
  const [finance, setFinance] = useState<PlatformFinanceSummary>(initialFinance);
  const [payouts, setPayouts] = useState<PayoutRequestDoc[]>(initialPayouts);
  const [settings, setSettings] = useState<PlatformSettingsDoc>(initialSettings);
  const [logs, setLogs] = useState<AuditLogView[]>(initialLogs);
  const [inquiries, setInquiries] = useState<InquiryDoc[]>(initialInquiries);
  const [mobileTab, setMobileTab] = useState<MobileTab>('all');

  const [commissionInput, setCommissionInput] = useState(String(initialSettings.commissionRatePercent));
  const [maintenanceInput, setMaintenanceInput] = useState(initialSettings.maintenanceMessage ?? '');
  const [votingPausedInput, setVotingPausedInput] = useState(initialSettings.votingPaused);
  const [draftToActivate, setDraftToActivate] = useState(
    initialEvents.find((e) => e.status === 'draft')?.id ?? '',
  );
  const [userQuery, setUserQuery] = useState('');
  const [auditFilter, setAuditFilter] = useState<AuditCategory>('all');
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const drafts = useMemo(() => events.filter((e) => e.status === 'draft'), [events]);
  const pendingPayouts = useMemo(
    () => payouts.filter((p) => p.status === 'pending' || p.status === 'approved').slice(0, 6),
    [payouts],
  );
  const openInquiries = useMemo(
    () => inquiries.filter((inq) => inq.status !== 'resolved').slice(0, 6),
    [inquiries],
  );
  const triageCount = pendingPayouts.length + openInquiries.length;
  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    const list = q
      ? users.filter(
          (u) =>
            (u.email ?? '').toLowerCase().includes(q) ||
            (u.displayName ?? '').toLowerCase().includes(q) ||
            u.role.toLowerCase().includes(q),
        )
      : users;
    return list.slice(0, 5);
  }, [users, userQuery]);
  const filteredLogs = useMemo(
    () =>
      logs
        .filter((log) => auditFilter === 'all' || categorizeAudit(log.action) === auditFilter)
        .slice(0, 8),
    [logs, auditFilter],
  );

  const refreshOverview = async () => {
    setBusy('refresh');
    setFeedback(null);
    try {
      const response = await fetch('/api/admin/overview');
      const data = (await response.json().catch(() => ({}))) as {
        activeEvent?: EventDocument | null;
        finance?: PlatformFinanceSummary;
        settings?: PlatformSettingsDoc;
        logs?: AuditLogView[];
      };
      if (!response.ok) {
        setFeedback({ kind: 'err', text: 'Could not refresh command telemetry.' });
        return;
      }
      if (data.activeEvent !== undefined) setActiveEvent(data.activeEvent);
      if (data.finance) setFinance(data.finance);
      if (data.settings) {
        setSettings(data.settings);
        setCommissionInput(String(data.settings.commissionRatePercent));
        setVotingPausedInput(data.settings.votingPaused);
        setMaintenanceInput(data.settings.maintenanceMessage ?? '');
      }
      if (data.logs) setLogs(data.logs);
      setFeedback({ kind: 'ok', text: 'Live telemetry refreshed from Firestore.' });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while refreshing telemetry.' });
    } finally {
      setBusy(null);
    }
  };

  const handleToggleVisibility = async () => {
    if (!activeEvent) return;
    setBusy('visibility');
    setFeedback(null);
    const next = activeEvent.resultVisibility === 'live' ? 'hidden' : 'live';
    try {
      const response = await fetch(`/api/events/${activeEvent.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resultVisibility: next }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        event?: EventDocument;
      };
      if (!response.ok || !data.event) {
        setFeedback({ kind: 'err', text: data.error ?? 'Could not update result visibility.' });
        return;
      }
      setActiveEvent(data.event);
      setEvents((prev) => prev.map((e) => (e.id === data.event!.id ? data.event! : e)));
      setFeedback({
        kind: 'ok',
        text: `Public results are now ${next === 'live' ? 'LIVE' : 'HIDDEN'} for ${data.event.title}.`,
      });
      router.refresh();
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while updating visibility.' });
    } finally {
      setBusy(null);
    }
  };

  const handleCloseActive = async () => {
    if (!activeEvent) return;
    setBusy('close');
    setFeedback(null);
    try {
      const response = await fetch(`/api/events/${activeEvent.id}/activate`, { method: 'DELETE' });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        event?: EventDocument;
      };
      if (!response.ok || !data.event) {
        setFeedback({ kind: 'err', text: data.error ?? 'Could not close competition.' });
        return;
      }
      setActiveEvent(null);
      setEvents((prev) => prev.map((e) => (e.id === data.event!.id ? data.event! : e)));
      setFeedback({ kind: 'ok', text: `Closed "${data.event.title}". Active slot is now idle.` });
      router.refresh();
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while closing competition.' });
    } finally {
      setBusy(null);
    }
  };

  const handleActivateDraft = async () => {
    if (!draftToActivate) return;
    setBusy('activate');
    setFeedback(null);
    try {
      const response = await fetch(`/api/events/${draftToActivate}/activate`, { method: 'POST' });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        event?: EventDocument;
      };
      if (!response.ok || !data.event) {
        setFeedback({ kind: 'err', text: data.error ?? 'Could not activate competition.' });
        return;
      }
      setActiveEvent(data.event);
      setEvents((prev) => prev.map((e) => (e.id === data.event!.id ? data.event! : e)));
      setDraftToActivate('');
      setFeedback({ kind: 'ok', text: `Activated "${data.event.title}" as the live event.` });
      router.refresh();
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while activating competition.' });
    } finally {
      setBusy(null);
    }
  };

  const handleSaveSettings = async () => {
    const rate = Number(commissionInput);
    if (!Number.isFinite(rate) || rate < 0 || rate > 50) {
      setFeedback({ kind: 'err', text: 'Commission rate must be between 0% and 50%.' });
      return;
    }
    setBusy('settings');
    setFeedback(null);
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commissionRatePercent: rate,
          votingPaused: votingPausedInput,
          maintenanceMessage: maintenanceInput.trim() || null,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        settings?: PlatformSettingsDoc;
      };
      if (!response.ok || !data.settings) {
        setFeedback({ kind: 'err', text: data.error ?? 'Could not save platform settings.' });
        return;
      }
      setSettings(data.settings);
      setFeedback({
        kind: 'ok',
        text: data.settings.votingPaused
          ? 'Emergency voting freeze ENABLED. New vote checkouts are blocked.'
          : `Governance settings saved (${data.settings.commissionRatePercent}% commission, voting active).`,
      });
      router.refresh();
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while saving settings.' });
    } finally {
      setBusy(null);
    }
  };

  const handlePayoutAction = async (payoutId: string, status: PayoutStatus) => {
    setBusy(`payout-${payoutId}`);
    setFeedback(null);
    try {
      const response = await fetch(`/api/payouts/${payoutId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        payout?: PayoutRequestDoc;
      };
      if (!response.ok || !data.payout) {
        setFeedback({ kind: 'err', text: data.error ?? 'Could not update payout.' });
        return;
      }
      setPayouts((prev) => prev.map((p) => (p.id === payoutId ? data.payout! : p)));
      setFeedback({ kind: 'ok', text: `Payout updated to "${status}".` });
      router.refresh();
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while updating payout.' });
    } finally {
      setBusy(null);
    }
  };

  const handleRoleChange = async (uid: string, nextRole: UserRole) => {
    setBusy(`role-${uid}`);
    setFeedback(null);
    try {
      const response = await fetch('/api/admin/users/role', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, role: nextRole }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        user?: UserProfile;
      };
      if (!response.ok || !data.user) {
        setFeedback({ kind: 'err', text: data.error ?? 'Could not update user role.' });
        return;
      }
      setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, role: data.user!.role } : u)));
      setFeedback({
        kind: 'ok',
        text: `Updated ${data.user.email ?? uid} to ${ROLE_LABELS[nextRole]}.`,
      });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while updating role.' });
    } finally {
      setBusy(null);
    }
  };

  const handleInquiryAction = async (inquiryId: string, status: InquiryStatus) => {
    setBusy(`inq-${inquiryId}`);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/inquiries/${inquiryId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        inquiry?: InquiryDoc;
      };
      if (!response.ok || !data.inquiry) {
        setFeedback({ kind: 'err', text: data.error ?? 'Could not update inquiry.' });
        return;
      }
      setInquiries((prev) => prev.map((i) => (i.id === inquiryId ? data.inquiry! : i)));
      setFeedback({ kind: 'ok', text: `Inquiry marked "${status}".` });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while updating inquiry.' });
    } finally {
      setBusy(null);
    }
  };

  const organizerCount = users.filter((u) => u.role === 'organizer').length;

  return (
    <main className={styles.dashboard}>
      <header className={styles.heading}>
        <div>
          <p className={styles.clearance}>
            <ShieldCheck size={12} /> ROOT CLEARANCE · SUPER ADMIN
          </p>
          <h1>
            Command <em>center.</em>
          </h1>
          <p>Welcome back, {adminName}. Live governance, revenue oversight, and platform controls.</p>
        </div>
        <div className={styles.headingActions}>
          <button
            type="button"
            className={styles.btnOutline}
            onClick={refreshOverview}
            disabled={busy === 'refresh'}
          >
            <RefreshCw size={14} /> {busy === 'refresh' ? 'Refreshing…' : 'Refresh'}
          </button>
          <a className={styles.btnGold} href="/api/admin/finance/export">
            <Download size={14} /> Export ledger CSV
          </a>
        </div>
      </header>

      {feedback && (
        <div
          className={`${styles.feedback} ${
            feedback.kind === 'ok' ? styles.feedbackOk : styles.feedbackErr
          }`}
        >
          {feedback.kind === 'ok' ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {settings.votingPaused && (
        <div className={styles.freezeBanner}>
          <AlertTriangle size={20} />
          <div>
            <strong>Emergency voting freeze is ACTIVE.</strong> New vote transactions are blocked
            across the platform{settings.maintenanceMessage ? `: “${settings.maintenanceMessage}”` : '.'}
          </div>
        </div>
      )}

      <section className={styles.commandBanner}>
        <div>
          <span
            className={`${styles.commandBadge} ${!activeEvent ? styles.commandBadgeIdle : ''}`}
          >
            <i />
            {activeEvent ? 'ACTIVE COMPETITION · SLOT 1 / 1' : 'SLOT 0 / 1 · IDLE'}
          </span>
          <h2>{activeEvent ? activeEvent.title : 'No competition currently live.'}</h2>
          <p>
            {activeEvent
              ? `${activeEvent.organizerName} · ${activeEvent.template} template · Results are currently ${activeEvent.resultVisibility.toUpperCase()}.`
              : 'Activate a prepared draft below or create a new competition in Competition Control.'}
          </p>
        </div>

        <div className={styles.commandControls}>
          {activeEvent ? (
            <>
              <button
                type="button"
                className={styles.ghostLightBtn}
                disabled={busy === 'visibility'}
                onClick={handleToggleVisibility}
              >
                {activeEvent.resultVisibility === 'live' ? <EyeOff size={14} /> : <Eye size={14} />}
                {activeEvent.resultVisibility === 'live' ? 'Hide results' : 'Show results'}
              </button>
              <button
                type="button"
                className={styles.btnDanger}
                disabled={busy === 'close'}
                onClick={handleCloseActive}
              >
                <Lock size={13} /> {busy === 'close' ? 'Closing…' : 'Close event'}
              </button>
              <Link className={styles.btnGold} href={`/events/${activeEvent.slug}`}>
                View live <ArrowRight size={13} />
              </Link>
            </>
          ) : drafts.length > 0 ? (
            <>
              <select
                className={styles.commandSelect}
                value={draftToActivate}
                onChange={(e) => setDraftToActivate(e.target.value)}
                aria-label="Select draft to activate"
              >
                <option value="">Select draft…</option>
                {drafts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={styles.btnGold}
                disabled={!draftToActivate || busy === 'activate'}
                onClick={handleActivateDraft}
              >
                {busy === 'activate' ? 'Activating…' : 'Activate now'}
              </button>
            </>
          ) : (
            <Link className={styles.btnGold} href="/admin/competitions">
              Create competition <ArrowRight size={14} />
            </Link>
          )}
        </div>

        <div className={styles.commandMeta}>
          <div>
            <span>Active votes</span>
            <b>{(activeEvent?.totalVotes ?? 0).toLocaleString()}</b>
          </div>
          <div>
            <span>Gross revenue</span>
            <b>{finance.grossRevenueFcfa.toLocaleString()} FCFA</b>
          </div>
          <div>
            <span>Commission rate</span>
            <b>{settings.commissionRatePercent}%</b>
          </div>
          <div>
            <span>Voting state</span>
            <b>{settings.votingPaused ? 'FROZEN' : 'ACCEPTING'}</b>
          </div>
        </div>
      </section>

      <section className={styles.metrics}>
        <Link href="/admin/finance" className={styles.metricCard}>
          <div className={styles.metricTop}>
            <span>
              <CircleDollarSign size={15} />
            </span>
          </div>
          <p>Platform fees</p>
          <h2>{finance.platformFeesFcfa.toLocaleString()}</h2>
          <small>FCFA · view finance</small>
        </Link>
        <button
          type="button"
          className={styles.metricCard}
          onClick={() => setMobileTab('controls')}
        >
          <div className={styles.metricTop}>
            <span>
              <Trophy size={15} />
            </span>
          </div>
          <p>Active slot</p>
          <h2>{activeEvent ? '1 / 1' : '0 / 1'}</h2>
          <small>{drafts.length} drafts ready</small>
        </button>
        <button
          type="button"
          className={styles.metricCard}
          onClick={() => setMobileTab('roles')}
        >
          <div className={styles.metricTop}>
            <span>
              <UsersRound size={15} />
            </span>
          </div>
          <p>Accounts</p>
          <h2>{users.length}</h2>
          <small>
            <b>{organizerCount}</b> organisers
          </small>
        </button>
        <button
          type="button"
          className={styles.metricCard}
          onClick={() => setMobileTab('triage')}
        >
          <div className={styles.metricTop}>
            <span>
              <ShieldCheck size={15} />
            </span>
          </div>
          <p>Action queue</p>
          <h2>{triageCount}</h2>
          <small>
            {pendingPayouts.length} payouts · {openInquiries.length} msgs
          </small>
        </button>
      </section>

      {/* Mobile-only thumb-friendly segmented panel switcher */}
      <div className={styles.mobileTabBar} role="tablist" aria-label="Dashboard sections">
        {(
          [
            ['all', 'All'],
            ['triage', `Triage${triageCount > 0 ? ` (${triageCount})` : ''}`],
            ['controls', 'Controls'],
            ['roles', 'Roles'],
            ['audit', 'Audit'],
          ] as [MobileTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mobileTab === key}
            className={`${styles.mobileTabBtn} ${
              mobileTab === key ? styles.mobileTabActive : ''
            }`}
            onClick={() => setMobileTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <section className={styles.grid}>
        {/* Governance & Emergency Controls */}
        <article
          className={`${styles.panel} ${
            mobileTab !== 'all' && mobileTab !== 'controls' ? styles.mobileHidden : ''
          }`}
        >
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 4 }}>
                PLATFORM GOVERNANCE
              </p>
              <h2>
                System <em>controls</em>
              </h2>
            </div>
          </div>
          <div className={styles.formStack}>
            <div
              className={`${styles.freezeBox} ${
                votingPausedInput ? styles.freezeBoxActive : ''
              }`}
            >
              <div>
                <b>Emergency voting freeze</b>
                <p>Immediately blocks new vote checkout initialisations platform-wide.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={votingPausedInput}
                aria-label="Toggle emergency voting freeze"
                className={`${styles.switch} ${votingPausedInput ? styles.switchDangerOn : ''}`}
                onClick={() => setVotingPausedInput((v) => !v)}
              >
                <i />
              </button>
            </div>
            <label className={styles.field}>
              Revenue-share commission rate (%)
              <input
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={commissionInput}
                onChange={(e) => setCommissionInput(e.target.value)}
              />
            </label>
            <label className={styles.field}>
              Maintenance notice (optional)
              <input
                type="text"
                maxLength={200}
                placeholder="e.g. Scheduled payment maintenance until 9:00 PM"
                value={maintenanceInput}
                onChange={(e) => setMaintenanceInput(e.target.value)}
              />
            </label>
            <div className={styles.govActions}>
              <button
                type="button"
                className={styles.btnGold}
                disabled={busy === 'settings'}
                onClick={handleSaveSettings}
              >
                {busy === 'settings' ? 'Saving…' : 'Apply governance settings'}
              </button>
              <a className={styles.btnOutline} href="/api/admin/finance/export">
                <Download size={13} /> CSV ledger
              </a>
            </div>
          </div>
        </article>

        {/* Pending Payout Triage */}
        <article
          className={`${styles.panel} ${
            mobileTab !== 'all' && mobileTab !== 'triage' ? styles.mobileHidden : ''
          }`}
        >
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 4 }}>
                MONEY QUEUE
              </p>
              <h2>
                Payout <em>triage</em>
              </h2>
            </div>
            <Link href="/admin/finance">
              Open finance <ArrowRight size={13} />
            </Link>
          </div>
          {pendingPayouts.length === 0 ? (
            <p className={styles.emptyText}>All clear — no payout requests awaiting action.</p>
          ) : (
            pendingPayouts.map((req) => (
              <div className={styles.row} key={req.id}>
                <div>
                  <b>
                    {req.organizerName} · {req.amountFcfa.toLocaleString()} FCFA
                  </b>
                  <small>
                    {req.eventTitle} · {req.channel === 'mtn' ? 'MTN MoMo' : 'Orange Money'} · ••••{' '}
                    {req.phoneLast4}
                    {req.accountName ? ` · Holder: ${req.accountName}` : ''}
                  </small>
                </div>
                <div className={styles.rowActions}>
                  {req.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        className={`${styles.miniBtn} ${styles.miniApprove}`}
                        disabled={busy === `payout-${req.id}`}
                        onClick={() => handlePayoutAction(req.id, 'approved')}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className={`${styles.miniBtn} ${styles.miniHold}`}
                        disabled={busy === `payout-${req.id}`}
                        onClick={() => handlePayoutAction(req.id, 'on_hold')}
                      >
                        Hold
                      </button>
                    </>
                  )}
                  {req.status === 'approved' && (
                    <button
                      type="button"
                      className={`${styles.miniBtn} ${styles.miniGold}`}
                      disabled={busy === `payout-${req.id}`}
                      onClick={() => handlePayoutAction(req.id, 'settled')}
                    >
                      Mark settled
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </article>

        {/* Incoming Contact Inquiries */}
        <article
          className={`${styles.panel} ${styles.fullSpanDesktop} ${
            mobileTab !== 'all' && mobileTab !== 'triage' ? styles.mobileHidden : ''
          }`}
        >
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 4 }}>
                <Mail size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                CONTACT INBOX
              </p>
              <h2>
                Incoming <em>inquiries</em>
              </h2>
            </div>
            <span className={styles.countChip}>{openInquiries.length} open</span>
          </div>
          {openInquiries.length === 0 ? (
            <p className={styles.emptyText}>No open contact or hosting inquiries right now.</p>
          ) : (
            openInquiries.map((inq) => (
              <div className={styles.row} key={inq.id}>
                <div>
                  <div className={styles.inqMetaRow}>
                    <span className={styles.topicTag}>
                      {TOPIC_LABELS[inq.topic] ?? inq.topic}
                    </span>
                    <span
                      className={`${styles.inqStatus} ${
                        inq.status === 'new' ? styles.inqStatusNew : ''
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>
                  <b>
                    {inq.name} · {inq.email}
                  </b>
                  <small>
                    {inq.phone ? `${inq.phone} · ` : ''}
                    {inq.eventDate ? `Target date: ${inq.eventDate} · ` : ''}
                    {inq.createdAt
                      ? new Date(inq.createdAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                        })
                      : 'Just now'}
                  </small>
                  <p className={styles.inqBody}>{inq.message}</p>
                </div>
                <div className={styles.rowActions}>
                  {inq.status === 'new' && (
                    <button
                      type="button"
                      className={`${styles.miniBtn} ${styles.miniGold}`}
                      disabled={busy === `inq-${inq.id}`}
                      onClick={() => handleInquiryAction(inq.id, 'reviewed')}
                    >
                      Mark reviewed
                    </button>
                  )}
                  <button
                    type="button"
                    className={`${styles.miniBtn} ${styles.miniApprove}`}
                    disabled={busy === `inq-${inq.id}`}
                    onClick={() => handleInquiryAction(inq.id, 'resolved')}
                  >
                    Resolve
                  </button>
                </div>
              </div>
            ))
          )}
        </article>

        {/* Quick User Role Control */}
        <article
          className={`${styles.panel} ${
            mobileTab !== 'all' && mobileTab !== 'roles' ? styles.mobileHidden : ''
          }`}
        >
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 4 }}>
                ACCESS CONTROL
              </p>
              <h2>
                Quick role <em>lookup</em>
              </h2>
            </div>
            <Link href="/admin/users">
              All users <ArrowRight size={13} />
            </Link>
          </div>
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Search by email, name, or role…"
            value={userQuery}
            onChange={(e) => setUserQuery(e.target.value)}
          />
          {filteredUsers.length === 0 ? (
            <p className={styles.emptyText}>No matching user accounts.</p>
          ) : (
            filteredUsers.map((user) => (
              <div className={styles.row} key={user.uid}>
                <div>
                  <b>
                    {user.displayName || user.email || 'User'}
                    {user.uid === currentUid ? ' (you)' : ''}
                  </b>
                  <small>{user.email ?? user.uid}</small>
                </div>
                <select
                  className={styles.roleSelect}
                  value={user.role}
                  disabled={busy === `role-${user.uid}`}
                  aria-label={`Change role for ${user.email ?? user.uid}`}
                  onChange={(e) => handleRoleChange(user.uid, e.target.value as UserRole)}
                >
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </select>
              </div>
            ))
          )}
        </article>

        {/* Live Audit Trail */}
        <article
          className={`${styles.panel} ${
            mobileTab !== 'all' && mobileTab !== 'audit' ? styles.mobileHidden : ''
          }`}
        >
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 4 }}>
                IMMUTABLE LOG
              </p>
              <h2>
                Audit <em>trail</em>
              </h2>
            </div>
          </div>
          <div className={styles.filterGroup}>
            {(['all', 'votes', 'competitions', 'payouts', 'governance'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`${styles.filterBtn} ${auditFilter === cat ? styles.filterBtnActive : ''}`}
                onClick={() => setAuditFilter(cat)}
              >
                {cat[0].toUpperCase() + cat.slice(1)}
              </button>
            ))}
          </div>
          {filteredLogs.length === 0 ? (
            <p className={styles.emptyText}>No audit entries for this category yet.</p>
          ) : (
            filteredLogs.map((log) => (
              <div className={styles.activity} key={log.id}>
                <span style={{ background: badgeColorForAction(log.action) }}>
                  {categorizeAudit(log.action).slice(0, 2).toUpperCase()}
                </span>
                <p>
                  {describeAction(log.action, log.details)}
                  <small>
                    {log.createdAt
                      ? new Date(log.createdAt).toLocaleString('en-GB', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })
                      : 'Just now'}
                  </small>
                </p>
              </div>
            ))
          )}
        </article>
      </section>
    </main>
  );
}
