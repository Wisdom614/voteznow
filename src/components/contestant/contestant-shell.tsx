'use client';

import Link from 'next/link';
import { ExternalLink, LayoutDashboard, Menu, TrendingUp, UserRound, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import type { SessionUser } from '@/lib/auth/session';
import { SignOutButton } from '@/features/auth/sign-out-button';
import styles from './contestant-shell.module.css';

const navigation = [
  { href: '/contestant/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/contestant/profile', label: 'My profile', icon: UserRound },
  { href: '/contestant/votes', label: 'Vote activity', icon: TrendingUp },
];

function userInitials(user: SessionUser): string {
  const source = user.displayName?.trim() || user.email || 'CN';
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || 'CN';
}

export function ContestantShell({
  children,
  user,
  activeEventTitle = null,
  contestantNumber = null,
  publicProfileHref = null,
}: {
  children: React.ReactNode;
  user: SessionUser;
  activeEventTitle?: string | null;
  contestantNumber?: string | null;
  publicProfileHref?: string | null;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const initials = userInitials(user);
  const displayName = user.displayName || user.email || 'Contestant';
  const roleLabel =
    user.role === 'super_admin'
      ? 'Super admin'
      : contestantNumber
        ? `Contestant #${contestantNumber}`
        : 'Contestant account';

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/">
          <span>V</span>VotezNow <small>CONTESTANT</small>
        </Link>
        <nav>
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={isActive(href) ? styles.active : ''}>
              <Icon /> {label}
            </Link>
          ))}
        </nav>
        <div className={styles.sidebarBottom}>
          {publicProfileHref ? (
            <Link href={publicProfileHref}>
              <ExternalLink size={15} /> Public profile
            </Link>
          ) : (
            <Link href="/">
              <ExternalLink size={15} /> Public site
            </Link>
          )}
          <div className={styles.userBlock}>
            <span>{initials}</span>
            <p>
              <b>{displayName}</b>
              <small>{roleLabel}</small>
            </p>
          </div>
          <SignOutButton className={styles.signOutBtn} />
        </div>
      </aside>

      <section className={styles.stage}>
        <header className={styles.topbar}>
          <button
            className={styles.menu}
            aria-label="Open menu"
            type="button"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </button>
          <Link className={styles.mobileBrand} href="/contestant/dashboard">
            <span>V</span>VotezNow <small>CONTESTANT</small>
          </Link>
          <span className={styles.mobileAvatar} title={displayName}>
            {initials}
          </span>
          <div className={styles.desktopActions}>
            <span className={styles.eventPill}>
              {activeEventTitle && <i />} {activeEventTitle ?? 'No active event'}
            </span>
            {publicProfileHref ? (
              <Link className={styles.publicBtn} href={publicProfileHref}>
                View public page <ExternalLink size={14} />
              </Link>
            ) : (
              <Link className={styles.publicBtn} href="/">
                Public site <ExternalLink size={14} />
              </Link>
            )}
          </div>
        </header>

        {menuOpen && (
          <div className={styles.drawer}>
            <div className={styles.drawerTop}>
              <Link className={styles.brand} href="/" onClick={() => setMenuOpen(false)}>
                <span>V</span>VotezNow <small>CONTESTANT</small>
              </Link>
              <button aria-label="Close menu" type="button" onClick={() => setMenuOpen(false)}>
                <X />
              </button>
            </div>
            <nav>
              {navigation.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={isActive(href) ? styles.active : ''}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon /> {label}
                </Link>
              ))}
            </nav>
            {publicProfileHref ? (
              <Link
                className={styles.publicBtn}
                href={publicProfileHref}
                onClick={() => setMenuOpen(false)}
              >
                View public page <ExternalLink size={14} />
              </Link>
            ) : (
              <Link
                className={styles.publicBtn}
                href="/"
                onClick={() => setMenuOpen(false)}
              >
                Public site <ExternalLink size={14} />
              </Link>
            )}
            <SignOutButton className={styles.signOutBtn} onDone={() => setMenuOpen(false)} />
          </div>
        )}

        {children}

        <nav className={styles.mobileNav}>
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={isActive(href) ? styles.active : ''}>
              <Icon />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </section>
    </div>
  );
}
