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
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import type { EventDocument, UserProfile, UserRole } from '@/types/domain';
import { formatDateTime, formatNumber, formatShortDate } from '@/lib/i18n/locale';
import type { InquiryDoc, InquiryStatus } from '@/lib/services/inquiries';
import type { PayoutRequestDoc, PayoutStatus, PlatformFinanceSummary } from '@/lib/services/payouts';
import type { PlatformSettingsDoc } from '@/lib/services/platform-settings';
import type { AuditLogView } from '@/lib/services/voting';
import styles from '@/app/(admin)/admin/dashboard/dashboard.module.css';

type AuditCategory = 'all' | 'votes' | 'competitions' | 'payouts' | 'governance';
type MobileTab = 'all' | 'triage' | 'controls' | 'roles' | 'audit';

const ROLE_OPTIONS: UserRole[] = ['voter', 'contestant', 'organizer', 'super_admin'];

function categorizeAudit(action: string): Exclude<AuditCategory, 'all'> {
  if (action.startsWith('vote.')) return 'votes';
  if (
    action.startsWith('competition.') ||
    action.startsWith('event.') ||
    action.startsWith('contestant.')
  ) {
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

function describeAction(action: string, details?: Record<string, unknown>, locale = 'en'): string {
  const isFr = locale === 'fr';
  switch (action) {
    case 'vote.fulfilled':
      return isFr
        ? `${String(details?.votes ?? '')} votes enregistrés pour ${String(details?.contestantName ?? 'un candidat')}`
        : `Recorded ${String(details?.votes ?? '')} votes for ${String(details?.contestantName ?? 'a contestant')}`;
    case 'competition.activated':
      return isFr
        ? `Compétition activée : « ${String(details?.title ?? '')} »`
        : `Activated competition "${String(details?.title ?? 'event')}"`;
    case 'competition.closed':
      return isFr
        ? `Compétition clôturée : « ${String(details?.title ?? '')} »`
        : `Closed competition "${String(details?.title ?? 'event')}"`;
    case 'event.draft.created':
      return isFr
        ? `Brouillon créé : « ${String(details?.title ?? '')} »`
        : `Created event draft "${String(details?.title ?? 'event')}"`;
    case 'event.updated':
      return isFr ? 'Paramètres de compétition mis à jour' : 'Updated competition settings';
    case 'contestant.created':
      return isFr
        ? `Candidat ajouté : ${String(details?.name ?? '')}`
        : `Added contestant ${String(details?.name ?? '')}`;
    case 'contestant.updated':
      return isFr ? 'Profil candidat mis à jour' : 'Updated a contestant profile';
    case 'contestant.deleted':
      return isFr
        ? `Candidat retiré : ${String(details?.name ?? '')}`
        : `Removed contestant ${String(details?.name ?? '')}`;
    case 'organizer.settings.updated':
      return isFr
        ? `Profil organisateur mis à jour (${String(details?.organizationName ?? '')})`
        : `Updated organiser profile (${String(details?.organizationName ?? '')})`;
    case 'inquiry.status.updated':
      return isFr
        ? `Message marqué « ${String(details?.nextStatus ?? '')} »`
        : `Marked inquiry "${String(details?.nextStatus ?? '')}"`;
    case 'payout.requested':
      return isFr
        ? `Retrait demandé : ${formatNumber(Number(details?.amountFcfa ?? 0), locale)} FCFA`
        : `Payout requested: ${formatNumber(Number(details?.amountFcfa ?? 0), locale)} FCFA`;
    case 'payout.status.updated':
      return isFr
        ? `Retrait marqué « ${String(details?.nextStatus ?? '')} »`
        : `Payout marked "${String(details?.nextStatus ?? '')}"`;
    case 'platform.settings.updated':
      return isFr
        ? `Paramètres mis à jour (${details?.votingPaused ? 'GELÉ' : 'ACTIF'}, ${String(details?.commissionRatePercent ?? '')}%)`
        : `Platform settings updated (voting ${details?.votingPaused ? 'PAUSED' : 'ACTIVE'}, ${String(details?.commissionRatePercent ?? '')}% fee)`;
    case 'user.role.updated':
    case 'user.role.bootstrapped':
      return isFr
        ? `Rôle mis à jour : ${String(details?.nextRole ?? '')}`
        : `Updated user role to ${String(details?.nextRole ?? '')}`;
    case 'admin.transaction.reconciled':
      return isFr
        ? `Transaction resynchronisée (${String(details?.status ?? '')})`
        : `Reconciled transaction (${String(details?.status ?? '')})`;
    case 'dispute.created':
      return isFr
        ? `Litige ouvert : ${String(details?.refCode ?? '')} — ${String(details?.subject ?? '')}`
        : `Opened dispute ${String(details?.refCode ?? '')}: ${String(details?.subject ?? '')}`;
    case 'dispute.updated':
      return isFr
        ? `Litige ${String(details?.refCode ?? '')} marqué « ${String(details?.nextStatus ?? '')} »`
        : `Updated dispute ${String(details?.refCode ?? '')} to "${String(details?.nextStatus ?? '')}"`;
    case 'user.suspended':
      return isFr ? 'Compte utilisateur suspendu' : 'Suspended user account';
    case 'user.unsuspended':
      return isFr ? 'Compte utilisateur réactivé' : 'Restored user account';
    case 'user.sessions.revoked':
      return isFr ? 'Sessions utilisateur révoquées' : 'Revoked active user sessions';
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
  const locale = useLocale();
  const t = useTranslations('admin');
  const tCommon = useTranslations('common');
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

  const [commissionInput, setCommissionInput] = useState(
    String(initialSettings.commissionRatePercent),
  );
  const [maintenanceInput, setMaintenanceInput] = useState(
    initialSettings.maintenanceMessage ?? '',
  );
  const [votingPausedInput, setVotingPausedInput] = useState(initialSettings.votingPaused);
  const [draftToActivate, setDraftToActivate] = useState(
    initialEvents.find((e) => e.status === 'draft')?.id ?? '',
  );
  const [userQuery, setUserQuery] = useState('');
  const [auditFilter, setAuditFilter] = useState<AuditCategory>('all');
  const [confirmCloseActive, setConfirmCloseActive] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const roleLabels: Record<UserRole, string> = {
    voter: t('roleVoter'),
    contestant: t('roleContestant'),
    organizer: t('roleOrganizer'),
    super_admin: t('roleSuperAdmin'),
  };

  const topicLabels: Record<string, string> = {
    host_event: t('topicHost'),
    voter_support: t('topicSupport'),
    partnership: t('topicPartner'),
    other: t('topicOther'),
  };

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
      setFeedback({ kind: 'ok', text: tCommon('saved') });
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
        text: `${data.event.title} → ${next === 'live' ? tCommon('live') : tCommon('hidden')}`,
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
      setFeedback({ kind: 'ok', text: `${data.event.title} — ${tCommon('completed')}` });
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
      setFeedback({ kind: 'ok', text: `${data.event.title} — ${tCommon('live')}` });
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
      setFeedback({ kind: 'ok', text: tCommon('saved') });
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
      setFeedback({ kind: 'ok', text: `${status} ✓` });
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
        text: `${data.user.email ?? uid} → ${roleLabels[nextRole]}`,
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
      setFeedback({ kind: 'ok', text: `${status} ✓` });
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
            <ShieldCheck size={12} /> {t('clearance')}
          </p>
          <h1>
            {t('commandLead')} <em>{t('commandEm')}</em>
          </h1>
          <p>{t('commandSubtitle', { name: adminName })}</p>
        </div>
        <div className={styles.headingActions}>
          <button
            type="button"
            className={styles.btnOutline}
            onClick={refreshOverview}
            disabled={busy === 'refresh'}
          >
            <RefreshCw size={14} /> {busy === 'refresh' ? tCommon('refreshing') : tCommon('refresh')}
          </button>
          <a className={styles.btnGold} href="/api/admin/finance/export">
            <Download size={14} /> {t('exportLedgerCsv')}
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
            <strong>{t('freezeBannerTitle')}</strong> {t('freezeBannerBody')}
            {settings.maintenanceMessage ? `: “${settings.maintenanceMessage}”` : '.'}
          </div>
        </div>
      )}

      <section className={styles.commandBanner}>
        <div>
          <span className={`${styles.commandBadge} ${!activeEvent ? styles.commandBadgeIdle : ''}`}>
            <i />
            {activeEvent ? t('slotLive') : t('slotIdleLong')}
          </span>
          <h2>{activeEvent ? activeEvent.title : t('noCompLive')}</h2>
          <p>
            {activeEvent
              ? `${activeEvent.organizerName} · ${activeEvent.template} · ${activeEvent.resultVisibility.toUpperCase()}`
              : t('noCompLiveSub')}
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
                {activeEvent.resultVisibility === 'live' ? t('hideResults') : t('showResults')}
              </button>
              {confirmCloseActive ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={styles.btnDanger}
                    disabled={busy === 'close'}
                    onClick={() => {
                      setConfirmCloseActive(false);
                      void handleCloseActive();
                    }}
                  >
                    <Lock size={13} /> {busy === 'close' ? t('closing') : t('confirmCloseEvent')}
                  </button>
                  <button
                    type="button"
                    className={styles.ghostLightBtn}
                    onClick={() => setConfirmCloseActive(false)}
                  >
                    {tCommon('cancel')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className={styles.btnDanger}
                  disabled={busy === 'close'}
                  onClick={() => setConfirmCloseActive(true)}
                >
                  <Lock size={13} /> {busy === 'close' ? t('closing') : t('closeEvent')}
                </button>
              )}
              <Link className={styles.btnGold} href={`/events/${activeEvent.slug}`}>
                {t('viewLive')} <ArrowRight size={13} />
              </Link>
            </>
          ) : drafts.length > 0 ? (
            <>
              <select
                className={styles.commandSelect}
                value={draftToActivate}
                onChange={(e) => setDraftToActivate(e.target.value)}
                aria-label={t('selectDraft')}
              >
                <option value="">{t('selectDraft')}</option>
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
                {busy === 'activate' ? t('activating') : t('activateNow')}
              </button>
            </>
          ) : (
            <Link className={styles.btnGold} href="/admin/competitions">
              {t('createCompetition')} <ArrowRight size={14} />
            </Link>
          )}
        </div>

        <div className={styles.commandMeta}>
          <div>
            <span>{t('activeVotes')}</span>
            <b>{formatNumber(activeEvent?.totalVotes ?? 0, locale)}</b>
          </div>
          <div>
            <span>{t('grossRevenue')}</span>
            <b>{formatNumber(finance.grossRevenueFcfa, locale)} FCFA</b>
          </div>
          <div>
            <span>{t('commissionRate')}</span>
            <b>{settings.commissionRatePercent}%</b>
          </div>
          <div>
            <span>{t('votingState')}</span>
            <b>{settings.votingPaused ? t('stateFrozen') : t('stateAccepting')}</b>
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
          <p>{t('platformFees')}</p>
          <h2>{formatNumber(finance.platformFeesFcfa, locale)}</h2>
          <small>{t('viewFinance')}</small>
        </Link>
        <button type="button" className={styles.metricCard} onClick={() => setMobileTab('controls')}>
          <div className={styles.metricTop}>
            <span>
              <Trophy size={15} />
            </span>
          </div>
          <p>{t('activeSlot')}</p>
          <h2>{activeEvent ? '1 / 1' : '0 / 1'}</h2>
          <small>{t('draftsReady', { count: drafts.length })}</small>
        </button>
        <button type="button" className={styles.metricCard} onClick={() => setMobileTab('roles')}>
          <div className={styles.metricTop}>
            <span>
              <UsersRound size={15} />
            </span>
          </div>
          <p>{t('accounts')}</p>
          <h2>{users.length}</h2>
          <small>{t('organisersCount', { count: organizerCount })}</small>
        </button>
        <button type="button" className={styles.metricCard} onClick={() => setMobileTab('triage')}>
          <div className={styles.metricTop}>
            <span>
              <ShieldCheck size={15} />
            </span>
          </div>
          <p>{t('actionQueue')}</p>
          <h2>{triageCount}</h2>
          <small>{t('queueMeta', { payouts: pendingPayouts.length, msgs: openInquiries.length })}</small>
        </button>
      </section>

      <div className={styles.mobileTabBar} role="tablist" aria-label={t('commandLead')}>
        {(
          [
            ['all', t('tabAll')],
            ['triage', `${t('tabTriage')}${triageCount > 0 ? ` (${triageCount})` : ''}`],
            ['controls', t('tabControls')],
            ['roles', t('tabRoles')],
            ['audit', t('tabAudit')],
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
        <article
          className={`${styles.panel} ${
            mobileTab !== 'all' && mobileTab !== 'controls' ? styles.mobileHidden : ''
          }`}
        >
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 4 }}>
                {t('platformGov')}
              </p>
              <h2>
                {t('systemControlsLead')} <em>{t('systemControlsEm')}</em>
              </h2>
            </div>
          </div>
          <div className={styles.formStack}>
            <div className={`${styles.freezeBox} ${votingPausedInput ? styles.freezeBoxActive : ''}`}>
              <div>
                <b>{t('freezeTitle')}</b>
                <p>{t('freezeDesc')}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={votingPausedInput}
                aria-label={t('freezeTitle')}
                className={`${styles.switch} ${votingPausedInput ? styles.switchDangerOn : ''}`}
                onClick={() => setVotingPausedInput((v) => !v)}
              >
                <i />
              </button>
            </div>
            <label className={styles.field}>
              {t('commissionInput')}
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
              {t('maintenanceInput')}
              <input
                type="text"
                maxLength={200}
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
                {busy === 'settings' ? tCommon('saving') : t('applyGov')}
              </button>
              <a className={styles.btnOutline} href="/api/admin/finance/export">
                <Download size={13} /> {t('csvLedger')}
              </a>
            </div>
          </div>
        </article>

        <article
          className={`${styles.panel} ${
            mobileTab !== 'all' && mobileTab !== 'triage' ? styles.mobileHidden : ''
          }`}
        >
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 4 }}>
                {t('moneyQueue')}
              </p>
              <h2>
                {t('payoutTriageLead')} <em>{t('payoutTriageEm')}</em>
              </h2>
            </div>
            <Link href="/admin/finance">
              {t('openFinance')} <ArrowRight size={13} />
            </Link>
          </div>
          {pendingPayouts.length === 0 ? (
            <p className={styles.emptyText}>{t('noPendingPayouts')}</p>
          ) : (
            pendingPayouts.map((req) => (
              <div className={styles.row} key={req.id}>
                <div>
                  <b>
                    {req.organizerName} · {formatNumber(req.amountFcfa, locale)} FCFA
                  </b>
                  <small>
                    {req.eventTitle} ·{' '}
                    {req.channel === 'mtn' ? tCommon('mtnMomo') : tCommon('orangeMoney')} · ••••{' '}
                    {req.phoneLast4}
                    {req.accountName ? ` · ${req.accountName}` : ''}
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
                        {t('approve')}
                      </button>
                      <button
                        type="button"
                        className={`${styles.miniBtn} ${styles.miniHold}`}
                        disabled={busy === `payout-${req.id}`}
                        onClick={() => handlePayoutAction(req.id, 'on_hold')}
                      >
                        {t('hold')}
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
                      {t('markSettled')}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </article>

        <article
          className={`${styles.panel} ${styles.fullSpanDesktop} ${
            mobileTab !== 'all' && mobileTab !== 'triage' ? styles.mobileHidden : ''
          }`}
        >
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 4 }}>
                <Mail size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {t('contactInbox')}
              </p>
              <h2>
                {t('inquiriesLead')} <em>{t('inquiriesEm')}</em>
              </h2>
            </div>
            <span className={styles.countChip}>{t('openCount', { count: openInquiries.length })}</span>
          </div>
          {openInquiries.length === 0 ? (
            <p className={styles.emptyText}>{t('noInquiries')}</p>
          ) : (
            openInquiries.map((inq) => (
              <div className={styles.row} key={inq.id}>
                <div>
                  <div className={styles.inqMetaRow}>
                    <span className={styles.topicTag}>
                      {topicLabels[inq.topic] ?? inq.topic}
                    </span>
                    <span
                      className={`${styles.inqStatus} ${
                        inq.status === 'new' ? styles.inqStatusNew : ''
                      }`}
                    >
                      {inq.status === 'new'
                        ? t('inqStatusNew')
                        : inq.status === 'reviewed'
                          ? t('inqStatusReviewed')
                          : t('inqStatusResolved')}
                    </span>
                  </div>
                  <b>
                    {inq.name} · {inq.email}
                  </b>
                  <small>
                    {inq.phone ? `${inq.phone} · ` : ''}
                    {inq.eventDate ? `${inq.eventDate} · ` : ''}
                    {inq.createdAt ? formatShortDate(inq.createdAt, locale) : tCommon('justNow')}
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
                      {t('markReviewed')}
                    </button>
                  )}
                  <button
                    type="button"
                    className={`${styles.miniBtn} ${styles.miniApprove}`}
                    disabled={busy === `inq-${inq.id}`}
                    onClick={() => handleInquiryAction(inq.id, 'resolved')}
                  >
                    {t('resolve')}
                  </button>
                </div>
              </div>
            ))
          )}
        </article>

        <article
          className={`${styles.panel} ${
            mobileTab !== 'all' && mobileTab !== 'roles' ? styles.mobileHidden : ''
          }`}
        >
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 4 }}>
                {t('accessControl')}
              </p>
              <h2>
                {t('quickRoleLead')} <em>{t('quickRoleEm')}</em>
              </h2>
            </div>
            <Link href="/admin/users">
              {t('allUsers')} <ArrowRight size={13} />
            </Link>
          </div>
          <input
            type="search"
            className={styles.searchInput}
            placeholder={t('searchUsersPlaceholder')}
            value={userQuery}
            onChange={(e) => setUserQuery(e.target.value)}
          />
          {filteredUsers.length === 0 ? (
            <p className={styles.emptyText}>{t('noMatchingUsers')}</p>
          ) : (
            filteredUsers.map((user) => (
              <div className={styles.row} key={user.uid}>
                <div>
                  <b>
                    {user.displayName || user.email || 'User'}
                    {user.uid === currentUid ? tCommon('youSuffix') : ''}
                  </b>
                  <small>{user.email ?? user.uid}</small>
                </div>
                <select
                  className={styles.roleSelect}
                  value={user.role}
                  disabled={busy === `role-${user.uid}`}
                  aria-label={user.email ?? user.uid}
                  onChange={(e) => handleRoleChange(user.uid, e.target.value as UserRole)}
                >
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>
                      {roleLabels[role]}
                    </option>
                  ))}
                </select>
              </div>
            ))
          )}
        </article>

        <article
          className={`${styles.panel} ${
            mobileTab !== 'all' && mobileTab !== 'audit' ? styles.mobileHidden : ''
          }`}
        >
          <div className={styles.sectionTitle}>
            <div>
              <p className="overline" style={{ marginBottom: 4 }}>
                {t('immutableLog')}
              </p>
              <h2>
                {t('auditTrailLead')} <em>{t('auditTrailEm')}</em>
              </h2>
            </div>
          </div>
          <div className={styles.filterGroup}>
            {(
              [
                ['all', t('auditAll')],
                ['votes', t('auditVotes')],
                ['competitions', t('auditCompetitions')],
                ['payouts', t('auditPayouts')],
                ['governance', t('auditGovernance')],
              ] as [AuditCategory, string][]
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                className={`${styles.filterBtn} ${auditFilter === cat ? styles.filterBtnActive : ''}`}
                onClick={() => setAuditFilter(cat)}
              >
                {label}
              </button>
            ))}
          </div>
          {filteredLogs.length === 0 ? (
            <p className={styles.emptyText}>{t('noAuditEntries')}</p>
          ) : (
            filteredLogs.map((log) => (
              <div className={styles.activity} key={log.id}>
                <span style={{ background: badgeColorForAction(log.action) }}>
                  {categorizeAudit(log.action).slice(0, 2).toUpperCase()}
                </span>
                <p>
                  {describeAction(log.action, log.details, locale)}
                  <small>
                    {log.createdAt ? formatDateTime(log.createdAt, locale) : tCommon('justNow')}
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
