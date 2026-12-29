'use client';

import { X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import type { UserProfile, UserRole } from '@/types/domain';
import { formatDateTime, formatNumber } from '@/lib/i18n/locale';
import type { UserBehaviorProfile } from '@/lib/services/risk-radar';
import styles from '@/app/(admin)/admin/admin-page.module.css';
import drawerStyles from '@/app/(admin)/admin/users/users-drawer.module.css';

const ROLE_OPTIONS: UserRole[] = ['voter', 'contestant', 'organizer', 'super_admin'];

export function AdminUsersManager({
  initialUsers,
  currentUid,
}: {
  initialUsers: UserProfile[];
  currentUid: string;
}) {
  const locale = useLocale();
  const t = useTranslations('admin');
  const tCommon = useTranslations('common');
  const tDrawer = useTranslations('admin.userDrawer');

  const [users, setUsers] = useState<UserProfile[]>(initialUsers);
  const [filter, setFilter] = useState<'all' | UserRole>('all');
  const [search, setSearch] = useState('');
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // User Behavior Drawer state
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [drawerProfile, setDrawerProfile] = useState<UserBehaviorProfile | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [drawerMsg, setDrawerMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [drawerBusy, setDrawerBusy] = useState<string | null>(null);
  const [suspendReason, setSuspendReason] = useState('');

  const roleLabels: Record<UserRole, string> = {
    voter: t('roleVoter'),
    contestant: t('roleContestant'),
    organizer: t('roleOrganizer'),
    super_admin: t('roleSuperAdmin'),
  };

  const organizersCount = users.filter((u) => u.role === 'organizer').length;
  const contestantsCount = users.filter((u) => u.role === 'contestant').length;
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filter !== 'all' && u.role !== filter) return false;
      if (!needle) return true;
      return [u.displayName ?? '', u.email ?? '', u.uid].some((field) =>
        field.toLowerCase().includes(needle),
      );
    });
  }, [users, filter, search]);

  useEffect(() => {
    if (!selectedUid) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedUid(null);
    };
    window.addEventListener('keydown', onKey);

    const controller = new AbortController();
    setDrawerLoading(true);
    setDrawerError(null);
    setDrawerMsg(null);
    setDrawerProfile(null);
    setSuspendReason('');

    void fetch(`/api/admin/users/${encodeURIComponent(selectedUid)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const payload = (await res.json().catch(() => ({}))) as {
          profile?: UserBehaviorProfile;
          error?: string;
        };
        if (!res.ok || !payload.profile) {
          throw new Error(payload.error ?? tDrawer('loadErr'));
        }
        if (!controller.signal.aborted) {
          setDrawerProfile(payload.profile);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setDrawerError(err instanceof Error ? err.message : tDrawer('loadErr'));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setDrawerLoading(false);
        }
      });

    return () => {
      controller.abort();
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedUid, tDrawer]);

  const handleRoleChange = async (uid: string, nextRole: UserRole) => {
    setFeedback(null);
    setSavingUid(uid);
    try {
      const response = await fetch('/api/admin/users/role', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, role: nextRole }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        user?: UserProfile;
      };

      if (!response.ok || !payload.user) {
        setFeedback({ kind: 'err', text: payload.error ?? 'Could not update role.' });
        return;
      }

      setUsers((prev) =>
        prev.map((item) => (item.uid === uid ? { ...item, role: payload.user!.role } : item)),
      );
      setFeedback({
        kind: 'ok',
        text: `${payload.user.email ?? uid} → ${roleLabels[nextRole]}`,
      });
    } catch {
      setFeedback({ kind: 'err', text: 'Network error while updating user role.' });
    } finally {
      setSavingUid(null);
    }
  };

  const handleUserAction = async (
    uid: string,
    action: 'revoke_sessions' | 'suspend' | 'unsuspend',
  ) => {
    setDrawerBusy(action);
    setDrawerMsg(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(uid)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          action === 'suspend'
            ? { action: 'suspend', reason: suspendReason.trim() || null }
            : { action },
        ),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        user?: UserProfile;
      };
      if (!res.ok) {
        setDrawerMsg({ kind: 'err', text: payload.error ?? tDrawer('actionErr') });
        return;
      }

      if (action === 'revoke_sessions') {
        setDrawerMsg({ kind: 'ok', text: tDrawer('revokedOk') });
        return;
      }

      const nextSuspended = action === 'suspend';
      setUsers((prev) =>
        prev.map((item) =>
          item.uid === uid
            ? {
                ...item,
                suspended: nextSuspended,
                suspendedReason: payload.user?.suspendedReason ?? null,
              }
            : item,
        ),
      );
      setDrawerProfile((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                suspended: nextSuspended,
                suspendedReason: payload.user?.suspendedReason ?? null,
              },
            }
          : prev,
      );
      setSuspendReason('');
      setDrawerMsg({
        kind: 'ok',
        text: nextSuspended ? tDrawer('suspendedOk') : tDrawer('restoredOk'),
      });
    } catch {
      setDrawerMsg({ kind: 'err', text: tDrawer('actionErr') });
    } finally {
      setDrawerBusy(null);
    }
  };

  const activeUserRow = selectedUid ? users.find((u) => u.uid === selectedUid) ?? null : null;

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className="overline">{t('identityOverline')}</p>
          <h1>
            {t('usersLead')} <em>{t('usersEm')}</em>
          </h1>
          <p>{t('usersDesc')}</p>
        </div>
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
          <b>{users.length}</b>
          <span>{t('registeredUsers')}</span>
        </article>
        <article>
          <b>{organizersCount}</b>
          <span>{t('organisers')}</span>
        </article>
        <article>
          <b>{contestantsCount}</b>
          <span>{t('contestants')}</span>
        </article>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>{t('allAccounts')}</h2>
          <div className={styles.filterGroup}>
            {(['all', ...ROLE_OPTIONS] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={`${styles.filter} ${filter === item ? styles.filterActive : ''}`}
                onClick={() => setFilter(item)}
              >
                {item === 'all' ? t('allRoles') : roleLabels[item]}
              </button>
            ))}
          </div>
        </div>

        <input
          type="search"
          className={drawerStyles.searchBar}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tDrawer('searchPlaceholder')}
        />

        {filtered.length === 0 ? (
          <p style={{ fontSize: 13, color: '#718091', margin: '12px 0' }}>
            {t('noFilteredUsers')}
          </p>
        ) : (
          filtered.map((user) => (
            <div className={styles.row} key={user.uid}>
              <div>
                <b>
                  {user.displayName || user.email || 'User'}
                  {user.uid === currentUid ? tCommon('youSuffix') : ''}
                  {user.suspended && (
                    <span className={drawerStyles.suspendedTag}>
                      {tDrawer('suspendedBadge')}
                    </span>
                  )}
                </b>
                <small>{user.email ?? user.uid}</small>
              </div>
              <small>UID: {user.uid.slice(0, 10)}…</small>
              <select
                className={styles.select}
                value={user.role}
                disabled={savingUid === user.uid}
                aria-label={user.email ?? user.uid}
                onChange={(e) => handleRoleChange(user.uid, e.target.value as UserRole)}
              >
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role}>
                    {roleLabels[role]}
                  </option>
                ))}
              </select>
              <div className={drawerStyles.rowActions}>
                <span className={user.role === 'super_admin' ? styles.pending : ''}>
                  {savingUid === user.uid ? tCommon('saving') : roleLabels[user.role]}
                </span>
                <button
                  type="button"
                  className={drawerStyles.inspectBtn}
                  onClick={() => setSelectedUid(user.uid)}
                >
                  {tDrawer('inspect')}
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {selectedUid && (
        <>
          <div
            className={drawerStyles.backdrop}
            onClick={() => setSelectedUid(null)}
            aria-hidden="true"
          />
          <aside
            className={drawerStyles.drawer}
            role="dialog"
            aria-modal="true"
            aria-label={activeUserRow?.displayName || activeUserRow?.email || selectedUid}
          >
            <div className={drawerStyles.drawerHead}>
              <div>
                <h2>
                  {drawerProfile?.user.displayName ||
                    activeUserRow?.displayName ||
                    activeUserRow?.email ||
                    'User'}
                </h2>
                <p>
                  {drawerProfile?.user.email || activeUserRow?.email || '—'} · UID: {selectedUid}
                </p>
              </div>
              <button
                type="button"
                className={drawerStyles.closeBtn}
                aria-label={tDrawer('close')}
                onClick={() => setSelectedUid(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className={drawerStyles.drawerBody}>
              {drawerLoading && <p className={drawerStyles.muted}>{tDrawer('loading')}</p>}
              {drawerError && <div className={drawerStyles.bannerErr}>{drawerError}</div>}
              {drawerMsg && (
                <div
                  className={
                    drawerMsg.kind === 'ok'
                      ? drawerStyles.bannerOk
                      : drawerStyles.bannerErr
                  }
                >
                  {drawerMsg.text}
                </div>
              )}

              {drawerProfile && (
                <>
                  <div className={drawerStyles.statGrid}>
                    <div className={drawerStyles.statTile}>
                      <span>{tDrawer('statEvents')}</span>
                      <b>{formatNumber(drawerProfile.stats.ownedEventsCount, locale)}</b>
                    </div>
                    <div className={drawerStyles.statTile}>
                      <span>{tDrawer('statOrders')}</span>
                      <b>{formatNumber(drawerProfile.stats.voteOrdersCount, locale)}</b>
                      <small>
                        {tDrawer('ordersBreakdown', {
                          fulfilled: drawerProfile.stats.fulfilledOrdersCount,
                          failed: drawerProfile.stats.failedOrdersCount,
                        })}
                      </small>
                    </div>
                    <div className={drawerStyles.statTile}>
                      <span>{tDrawer('statSpent')}</span>
                      <b>{formatNumber(drawerProfile.stats.totalSpentFcfa, locale)}</b>
                      <small>FCFA</small>
                    </div>
                    <div className={drawerStyles.statTile}>
                      <span>{tDrawer('statPayouts')}</span>
                      <b>{formatNumber(drawerProfile.stats.payoutsCount, locale)}</b>
                    </div>
                  </div>

                  <section className={drawerStyles.panel}>
                    <h3>{tDrawer('controlsTitle')}</h3>
                    {drawerProfile.user.uid === currentUid ? (
                      <p className={drawerStyles.muted}>{tDrawer('selfNote')}</p>
                    ) : (
                      <>
                        {!drawerProfile.user.suspended && (
                          <input
                            className={drawerStyles.input}
                            value={suspendReason}
                            onChange={(e) => setSuspendReason(e.target.value)}
                            placeholder={tDrawer('suspendReasonPlaceholder')}
                            maxLength={300}
                          />
                        )}
                        {drawerProfile.user.suspended && drawerProfile.user.suspendedReason && (
                          <p className={drawerStyles.muted}>
                            {drawerProfile.user.suspendedReason}
                          </p>
                        )}
                        <div className={drawerStyles.btnRow}>
                          <button
                            type="button"
                            className={drawerStyles.warnBtn}
                            disabled={drawerBusy !== null}
                            onClick={() =>
                              void handleUserAction(drawerProfile.user.uid, 'revoke_sessions')
                            }
                          >
                            {drawerBusy === 'revoke_sessions'
                              ? tDrawer('revoking')
                              : tDrawer('forceSignOut')}
                          </button>
                          {drawerProfile.user.suspended ? (
                            <button
                              type="button"
                              className={drawerStyles.okBtn}
                              disabled={drawerBusy !== null}
                              onClick={() =>
                                void handleUserAction(drawerProfile.user.uid, 'unsuspend')
                              }
                            >
                              {drawerBusy === 'unsuspend'
                                ? tDrawer('restoring')
                                : tDrawer('restoreBtn')}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={drawerStyles.dangerBtn}
                              disabled={drawerBusy !== null}
                              onClick={() =>
                                void handleUserAction(drawerProfile.user.uid, 'suspend')
                              }
                            >
                              {drawerBusy === 'suspend'
                                ? tDrawer('suspending')
                                : tDrawer('suspendBtn')}
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </section>

                  <section className={drawerStyles.panel}>
                    <h3>{tDrawer('recentTxTitle')}</h3>
                    {drawerProfile.recentTransactions.length === 0 ? (
                      <p className={drawerStyles.muted}>{tDrawer('noTx')}</p>
                    ) : (
                      <div className={drawerStyles.miniList}>
                        {drawerProfile.recentTransactions.map((tx) => (
                          <div className={drawerStyles.miniItem} key={tx.id}>
                            <strong>
                              {tx.contestantName} · {tx.votes} votes ·{' '}
                              {formatNumber(tx.amountFcfa, locale)} FCFA ({tx.status})
                            </strong>
                            <small>
                              {tx.eventTitle} · {tx.paymentMethod.toUpperCase()} ••••{' '}
                              {tx.phoneLast4}
                              {tx.createdAt ? ` · ${formatDateTime(tx.createdAt, locale)}` : ''}
                            </small>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className={drawerStyles.panel}>
                    <h3>{tDrawer('recentAuditTitle')}</h3>
                    {drawerProfile.recentAudit.length === 0 ? (
                      <p className={drawerStyles.muted}>{tDrawer('noAudit')}</p>
                    ) : (
                      <div className={drawerStyles.miniList}>
                        {drawerProfile.recentAudit.map((entry) => (
                          <div className={drawerStyles.miniItem} key={entry.id}>
                            <strong>{entry.action}</strong>
                            <small>
                              {entry.targetType}:{entry.targetId}
                              {entry.createdAt
                                ? ` · ${formatDateTime(entry.createdAt, locale)}`
                                : ''}
                            </small>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>
          </aside>
        </>
      )}
    </main>
  );
}
