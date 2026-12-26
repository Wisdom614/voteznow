'use client';

import Link from 'next/link';
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  CreditCard,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { SessionUser } from '@/lib/auth/session';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { SignOutButton } from '@/features/auth/sign-out-button';
import styles from './organizer-shell.module.css';

function userInitials(user: SessionUser): string {
  const source = user.displayName?.trim() || user.email || 'OR';
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || 'OR';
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
  const t = useTranslations('organizer');
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const initials = userInitials(user);
  const displayName = user.displayName || user.email || 'Organiser';
  const roleLabel = user.role === 'super_admin' ? t('superAdminRole') : t('accountRole');

  const navigation = [
    { href: '/organizer/dashboard', label: t('navOverview'), icon: LayoutDashboard },
    { href: '/organizer/events', label: t('navEvents'), icon: CalendarDays },
    { href: '/organizer/analytics', label: t('navAnalytics'), icon: BarChart3 },
    { href: '/organizer/billing', label: t('navPayouts'), icon: CreditCard },
  ];

  return (
    <div className={styles.shell}>
      <aside className="organizer-sidebar">
        <Link className="organizer-logo" href="/">
          <span>V</span>VotezNow <small>{t('studio')}</small>
        </Link>
        <nav>
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={isActive(href) ? 'active' : ''}>
              <Icon /> {label}
            </Link>
          ))}
        </nav>
        <div className="organizer-sidebar-bottom">
          <div style={{ padding: '4px 12px 10px' }}>
            <LanguageSwitcher variant="dark" mode="segmented" />
          </div>
          <Link href="/contact">
            <CircleHelp /> {t('helpCentre')}
          </Link>
          <Link
            href="/organizer/settings"
            className={isActive('/organizer/settings') ? 'active' : ''}
          >
            <Settings /> {t('workspaceSettings')}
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
            aria-label={t('openMenu')}
            type="button"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </button>
          <Link className="organizer-mobile-logo" href="/">
            <span>V</span>VotezNow
          </Link>
          <Link
            href="/organizer/settings"
            className="organizer-avatar"
            aria-label={t('workspaceSettings')}
            title={displayName}
          >
            {initials}
          </Link>
          <div className="organizer-desktop-actions">
            <Link className="event-selector" href="/organizer/events">
              {currentEventTitle ?? t('noEventsYet')}
            </Link>
            <Link className="organizer-create" href="/organizer/events">
              <Plus size={17} /> {t('createEvent')}
            </Link>
          </div>
        </header>
        {menuOpen && (
          <>
            <div
              className="organizer-backdrop"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="organizer-drawer" role="dialog" aria-modal="true" aria-label={t('studio')}>
              <div className="drawer-top">
                <Link className="organizer-logo" href="/" onClick={() => setMenuOpen(false)}>
                  <span>V</span>VotezNow <small>{t('studio')}</small>
                </Link>
                <button aria-label={t('closeMenu')} type="button" onClick={() => setMenuOpen(false)}>
                  <X />
                </button>
              </div>
              <div style={{ padding: '14px 0 6px' }}>
                <LanguageSwitcher variant="dark" mode="segmented" />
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
                  <Settings /> {t('workspaceSettings')}
                </Link>
                <Link href="/contact" onClick={() => setMenuOpen(false)}>
                  <CircleHelp /> {t('helpCentre')}
                </Link>
              </nav>
              <Link
                className="drawer-create"
                href="/organizer/events"
                onClick={() => setMenuOpen(false)}
              >
                <Plus size={17} /> {t('createEvent')}
              </Link>
              <SignOutButton className="portal-signout" onDone={() => setMenuOpen(false)} />
            </div>
          </>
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
