'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  BarChart3,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  Menu,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { SessionUser } from '@/lib/auth/session';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { SignOutButton } from '@/features/auth/sign-out-button';
import styles from './admin-shell.module.css';

function userInitials(user: SessionUser): string {
  const source = user.displayName?.trim() || user.email || 'SA';
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || 'SA';
}

function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations('admin');
  const pathname = usePathname();
  const navigation = [
    { href: '/admin/dashboard', label: t('navCommand'), icon: LayoutDashboard },
    { href: '/admin/competitions', label: t('navCompetitions'), icon: Trophy },
    { href: '/admin/finance', label: t('navFinance'), icon: CreditCard },
    { href: '/admin/users', label: t('navUsers'), icon: Users },
    { href: '/admin/analytics', label: t('navAnalytics'), icon: BarChart3 },
    { href: '/admin/disputes', label: t('navDisputes'), icon: Scale },
    { href: '/admin/activity', label: t('navActivity'), icon: ShieldAlert },
  ];

  return (
    <nav>
      <p className={styles.navSectionLabel}>{t('governance')}</p>
      {navigation.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          className={pathname === href || pathname.startsWith(`${href}/`) ? styles.active : ''}
        >
          <Icon size={17} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function AdminShell({
  children,
  user,
  activeEventTitle = null,
  votingPaused = false,
}: {
  children: React.ReactNode;
  user: SessionUser;
  activeEventTitle?: string | null;
  votingPaused?: boolean;
}) {
  const t = useTranslations('admin');
  const tOrg = useTranslations('organizer');
  const tCont = useTranslations('contestant');
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const initials = userInitials(user);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
  const displayName = user.displayName || user.email || 'Super admin';

  const bottomNav = [
    { href: '/admin/dashboard', short: t('navCommandShort'), icon: LayoutDashboard },
    { href: '/admin/competitions', short: t('navCompetitionsShort'), icon: Trophy },
    { href: '/admin/finance', short: t('navFinanceShort'), icon: CreditCard },
    { href: '/admin/users', short: t('navUsersShort'), icon: Users },
    { href: '/admin/analytics', short: t('navAnalyticsShort'), icon: BarChart3 },
  ];

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <Link href="/admin/dashboard" className={styles.brand}>
          <span>
            <ShieldCheck size={16} />
          </span>
          VotezNow <small>{t('root')}</small>
        </Link>
        <AdminNav />
        <div style={{ padding: '4px 12px 10px' }}>
          <LanguageSwitcher variant="dark" mode="segmented" />
        </div>
        <div className={styles.adminUser}>
          <span>{initials}</span>
          <p>
            <b>{displayName}</b>
            <small>{t('roleSuperAdmin')}</small>
          </p>
        </div>
        <SignOutButton className={styles.signOutBtn} />
      </aside>

      <section className={styles.stage}>
        <header className={styles.topbar}>
          <button
            className={styles.menu}
            aria-label={tOrg('openMenu')}
            type="button"
            onClick={() => setOpen(true)}
          >
            <Menu size={21} />
          </button>
          <Link href="/admin/dashboard" className={styles.mobileBrand}>
            <span>
              <ShieldCheck size={15} />
            </span>
            VotezNow <small>{t('root')}</small>
          </Link>

          <div className={styles.topbarRight}>
            {votingPaused ? (
              <span className={styles.freezePill}>
                <AlertTriangle size={12} /> {t('frozen')}
              </span>
            ) : (
              <span
                className={`${styles.slotBadgeMobile} ${
                  activeEventTitle ? styles.slotPillLive : ''
                }`}
              >
                {activeEventTitle ? t('slotLive') : t('slotIdle')}
              </span>
            )}
            <span className={`${styles.slotPill} ${activeEventTitle ? styles.slotPillLive : ''}`}>
              {activeEventTitle ? `${t('slotLive')} · ${activeEventTitle}` : t('slotIdleLong')}
            </span>
            <Link className={styles.publicLink} href="/" target="_blank">
              {tCont('publicSite')} <ExternalLink size={12} />
            </Link>
            <span className={styles.avatar} title={displayName}>
              {initials}
            </span>
          </div>
        </header>

        {open && (
          <>
            <div className={styles.backdrop} onClick={() => setOpen(false)} aria-hidden="true" />
            <div className={styles.drawer} role="dialog" aria-modal="true" aria-label={t('navCommand')}>
              <div className={styles.drawerHeader}>
                <Link
                  href="/admin/dashboard"
                  className={styles.brand}
                  onClick={() => setOpen(false)}
                >
                  <span>
                    <ShieldCheck size={16} />
                  </span>
                  VotezNow <small>{t('root')}</small>
                </Link>
                <button
                  aria-label={tOrg('closeMenu')}
                  type="button"
                  onClick={() => setOpen(false)}
                >
                  <X size={20} />
                </button>
              </div>
              <div style={{ padding: '4px 0 12px' }}>
                <LanguageSwitcher variant="dark" mode="segmented" />
              </div>
              <AdminNav onNavigate={() => setOpen(false)} />
              <div className={styles.adminUser}>
                <span>{initials}</span>
                <p>
                  <b>{displayName}</b>
                  <small>{t('roleSuperAdmin')}</small>
                </p>
              </div>
              <SignOutButton className={styles.signOutBtn} onDone={() => setOpen(false)} />
            </div>
          </>
        )}

        {children}

        <nav className={styles.bottomNav} aria-label={t('navCommand')}>
          {bottomNav.map(({ href, short, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`${styles.bottomTab} ${active ? styles.bottomTabActive : ''}`}
              >
                <Icon size={18} />
                <span>{short}</span>
              </Link>
            );
          })}
        </nav>
      </section>
    </div>
  );
}
