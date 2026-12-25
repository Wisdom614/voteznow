'use client';

import Link from 'next/link';
import { BarChart3, CalendarDays, ChevronDown, CircleHelp, CreditCard, LayoutDashboard, Menu, Plus, Settings, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import type { SessionUser } from '@/lib/auth/session';
import { SignOutButton } from '@/features/auth/sign-out-button';
import styles from './organizer-shell.module.css';

const navigation = [
  { href: '/organizer/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/organizer/events', label: 'My events', icon: CalendarDays },
  { href: '/organizer/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/organizer/billing', label: 'Payouts', icon: CreditCard },
];

function userInitials(user: SessionUser): string {
  const source = user.displayName?.trim() || user.email || 'OR';
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return (parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || 'OR');
}

export function OrganizerShell({
  children,
  user,
  currentEventTitle = null,
  currentEventLive = false,
}: {
  children: React.ReactNode;
  user: SessionUser;
  currentEventTitle?: string | null;
  currentEventLive?: boolean;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const initials = userInitials(user);
  const displayName = user.displayName || user.email || 'Organiser';
  const roleLabel = user.role === 'super_admin' ? 'Super admin' : 'Organiser account';

  return (
    <div className={styles.shell}>
      <aside className="organizer-sidebar">
        <Link className="organizer-logo" href="/">
          <span>V</span>VotezNow <small>STUDIO</small>
        </Link>
        <nav>
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={isActive(href) ? 'active' : ''}>
              <Icon /> {label}
            </Link>
          ))}
        </nav>
        <div className="organizer-sidebar-bottom">
          <Link href="/contact">
            <CircleHelp /> Help centre
          </Link>
          <Link
            href="/organizer/settings"
            className={isActive('/organizer/settings') ? 'active' : ''}
          >
            <Settings /> Workspace settings
          </Link>
          <div className="organizer-user">
            <span>{initials}</span>
            <p>
              <b>{displayName}</b>
              <small>{roleLabel}</small>
            </p>
            <ChevronDown size={15} />
          </div>
          <SignOutButton className="portal-signout" />
        </div>
      </aside>
      <section className="organizer-stage">
        <header className="organizer-topbar">
          <button
            className="organizer-menu"
            aria-label="Open menu"
            type="button"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </button>
          <Link className="organizer-mobile-logo" href="/">
            <span>V</span>VotezNow
          </Link>
          <button className="organizer-avatar" aria-label="Open account" type="button" title={displayName}>
            {initials}
          </button>
          <div className="organizer-desktop-actions">
            <Link className="event-selector" href="/organizer/events">
              {currentEventLive && <i />} {currentEventTitle ?? 'No events yet'}
            </Link>
            <Link className="organizer-create" href="/organizer/events">
              <Plus size={17} /> Create event
            </Link>
          </div>
        </header>
        {menuOpen && (
          <div className="organizer-drawer">
            <div className="drawer-top">
              <Link className="organizer-logo" href="/">
                <span>V</span>VotezNow <small>STUDIO</small>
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
                  className={isActive(href) ? 'active' : ''}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon /> {label}
                </Link>
              ))}
              <Link
                href="/organizer/settings"
                className={isActive('/organizer/settings') ? 'active' : ''}
                onClick={() => setMenuOpen(false)}
              >
                <Settings /> Workspace settings
              </Link>
              <Link href="/contact" onClick={() => setMenuOpen(false)}>
                <CircleHelp /> Help centre
              </Link>
            </nav>
            <Link
              className="drawer-create"
              href="/organizer/events"
              onClick={() => setMenuOpen(false)}
            >
              <Plus size={17} /> Create event
            </Link>
            <SignOutButton className="portal-signout" onDone={() => setMenuOpen(false)} />
          </div>
        )}
        {children}
        <nav className="organizer-mobile-nav">
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={isActive(href) ? 'active' : ''}>
              <Icon />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </section>
    </div>
  );
}
