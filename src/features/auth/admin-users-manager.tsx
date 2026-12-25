'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { UserProfile, UserRole } from '@/types/domain';
import styles from '@/app/(admin)/admin/admin-page.module.css';

const ROLE_OPTIONS: UserRole[] = ['voter', 'contestant', 'organizer', 'super_admin'];

export function AdminUsersManager({
  initialUsers,
  currentUid,
}: {
  initialUsers: UserProfile[];
  currentUid: string;
}) {
  const t = useTranslations('admin');
  const tCommon = useTranslations('common');
  const [users, setUsers] = useState<UserProfile[]>(initialUsers);
  const [filter, setFilter] = useState<'all' | UserRole>('all');
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const roleLabels: Record<UserRole, string> = {
    voter: t('roleVoter'),
    contestant: t('roleContestant'),
    organizer: t('roleOrganizer'),
    super_admin: t('roleSuperAdmin'),
  };

  const organizersCount = users.filter((u) => u.role === 'organizer').length;
  const contestantsCount = users.filter((u) => u.role === 'contestant').length;
  const filtered = users.filter((u) => filter === 'all' || u.role === filter);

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
              <span className={user.role === 'super_admin' ? styles.pending : ''}>
                {savingUid === user.uid ? tCommon('saving') : roleLabels[user.role]}
              </span>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
