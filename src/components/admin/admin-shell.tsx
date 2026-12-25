'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  BarChart3,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import type { SessionUser } from '@/lib/auth/session';
import { SignOutButton } from '@/features/auth/sign-out-button';
import styles from './admin-shell.module.css';

const navigation = [
  { href: '/admin/dashboard', label: 'Command center', short: 'Command', icon: LayoutDashboard },
  { href: '/admin/competitions', label: 'Competitions', short: 'Events', icon: Trophy },
  { href: '/admin/finance', label: 'Finance & payouts', short: 'Finance', icon: CreditCard },
  { href: '/admin/users', label: 'Users & roles', short: 'Users', icon: Users },
  { href: '/admin/analytics', label: 'Platform analytics', short: 'Stats', icon: BarChart3 },
];

function userInitials(user: SessionUser): string {
  const source = user.displayName?.trim() || user.email || 'SA';
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || 'SA';
}

function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav>
      <p className={styles.navSectionLabel}>GOVERNANCE</p>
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
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const initials = userInitials(user);
  const displayName = user.displayName || user.email || 'Super admin';

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <Link href="/admin/dashboard" className={styles.brand}>
          <span>
            <ShieldCheck size={16} />
          </span>
          VotezNow <small>ROOT</small>
        </Link>
        <AdminNav />
        <div className={styles.adminUser}>
          <span>{initials}</span>
          <p>
            <b>{displayName}</b>
            <small>Super admin</small>
          </p>
        </div>
        <SignOutButton className={styles.signOutBtn} />
      </aside>

      <section className={styles.stage}>
        <header className={styles.topbar}>
          <button
            className={styles.menu}
            aria-label="Open navigation"
            type="button"
            onClick={() => setOpen(true)}
          >
            <Menu size={21} />
          </button>
          <Link href="/admin/dashboard" className={styles.mobileBrand}>
            <span>
              <ShieldCheck size={15} />
            </span>
            VotezNow <small>ROOT</small>
          </Link>

          <div className={styles.topbarRight}>
            {votingPaused ? (
              <span className={styles.freezePill}>
                <AlertTriangle size={12} /> FROZEN
              </span>
            ) : (
              <span
                className={`${styles.slotBadgeMobile} ${
                  activeEventTitle ? styles.slotPillLive : ''
                }`}
              >
                <i /> {activeEventTitle ? '1/1 LIVE' : '0/1 IDLE'}
              </span>
            )}
            <span className={`${styles.slotPill} ${activeEventTitle ? styles.slotPillLive : ''}`}>
              <i />
              {activeEventTitle ? `1/1 LIVE · ${activeEventTitle}` : '0/1 SLOT IDLE'}
            </span>
            <Link className={styles.publicLink} href="/" target="_blank">
              Public site <ExternalLink size={12} />
            </Link>
            <span className={styles.avatar} title={displayName}>
              {initials}
            </span>
          </div>
        </header>

        {open && (
          <>
            <div
              className={styles.backdrop}
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div className={styles.drawer} role="dialog" aria-label="Admin menu">
              <div className={styles.drawerHeader}>
                <Link href="/admin/dashboard" className={styles.brand} onClick={() => setOpen(false)}>
                  <span>
                    <ShieldCheck size={16} />
                  </span>
                  VotezNow <small>ROOT</small>
                </Link>
                <button aria-label="Close navigation" type="button" onClick={() => setOpen(false)}>
                  <X size={20} />
                </button>
              </div>
              <AdminNav onNavigate={() => setOpen(false)} />
              <div className={styles.adminUser}>
                <span>{initials}</span>
                <p>
                  <b>{displayName}</b>
                  <small>Super admin</small>
                </p>
              </div>
              <SignOutButton className={styles.signOutBtn} onDone={() => setOpen(false)} />
            </div>
          </>
        )}

        {children}

        <nav className={styles.bottomNav} aria-label="Admin mobile navigation">
          {navigation.map(({ href, short, icon: Icon }) => {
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
