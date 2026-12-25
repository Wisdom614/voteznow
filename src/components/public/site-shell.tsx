'use client';

import Link from 'next/link';
import { Menu, X, ShieldCheck, ArrowRight, LogIn, LayoutDashboard } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import type { UserRole } from '@/types/domain';
import { getDefaultRouteForRole } from '@/lib/auth/authorization';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { SignOutButton } from '@/features/auth/sign-out-button';

type NavbarUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
};

export function Logo() {
  return (
    <Link href="/" className="vz-logo">
      <span>V</span>VotezNow
    </Link>
  );
}

export function Navbar({ emptyState = false }: { emptyState?: boolean }) {
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<NavbarUser | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: NavbarUser | null } | null) => {
        if (active && data?.user) setUser(data.user);
      })
      .catch(() => {
        // Ignore network errors and show default signed-out navbar.
      });
    return () => {
      active = false;
    };
  }, []);

  const links: [string, string][] = [
    [tNav('explore'), '/events'],
    [tNav('leaderboard'), '/leaderboard'],
    [tNav('howItWorks'), '/#how-it-works'],
    [tNav('about'), '/about'],
  ];

  const dashboardHref = user ? getDefaultRouteForRole(user.role) : null;

  return (
    <header className="site-header">
      <div className="site-wrap header-inner">
        <Logo />
        <nav className="desktop-nav">
          {links.map(([n, h]) => (
            <Link key={h} href={h}>
              {n}
            </Link>
          ))}
        </nav>
        <div className="header-cta">
          <div className="header-user-actions" style={{ alignItems: 'center', gap: 14 }}>
            <LanguageSwitcher variant="light" />
            {user && dashboardHref ? (
              <>
                <Link className="login-link" href={dashboardHref}>
                  {user.role === 'voter' ? tCommon('myEvents') : tCommon('dashboard')}
                </Link>
                <SignOutButton className="header-signout" showIcon={false} />
              </>
            ) : (
              <Link className="login-link" href="/sign-in">
                {tCommon('signIn')}
              </Link>
            )}
          </div>
          {user && dashboardHref ? (
            <Link
              className="mobile-auth-btn"
              href={dashboardHref}
              aria-label={user.role === 'voter' ? tCommon('account') : tCommon('dashboard')}
              title={user.role === 'voter' ? tCommon('account') : tCommon('dashboard')}
            >
              <LayoutDashboard size={14} />
              <span>{user.role === 'voter' ? tCommon('account') : tCommon('dashboard')}</span>
            </Link>
          ) : (
            <Link
              className="mobile-auth-btn"
              href="/sign-in"
              aria-label={tCommon('signIn')}
              title={tCommon('signIn')}
            >
              <LogIn size={14} />
              <span>{tCommon('signIn')}</span>
            </Link>
          )}
          <Link className="btn btn-primary btn-sm" href={emptyState ? '/contact' : '/events'}>
            {emptyState ? tCommon('hostAnEvent') : tCommon('voteNow')} <ArrowRight size={16} />
          </Link>
          <button
            aria-label={tNav('openMenu')}
            className="menu-button"
            type="button"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="mobile-nav">
          <div style={{ paddingBottom: 10 }}>
            <LanguageSwitcher variant="light" />
          </div>
          {links.map(([n, h]) => (
            <Link key={h} href={h} onClick={() => setOpen(false)}>
              {n}
            </Link>
          ))}
          <div className="mobile-nav-divider" />
          {user && dashboardHref ? (
            <>
              <Link href={dashboardHref} onClick={() => setOpen(false)}>
                {user.role === 'voter' ? tCommon('myEvents') : tCommon('dashboard')}
              </Link>
              <SignOutButton
                className="header-signout"
                showIcon={false}
                onDone={() => setOpen(false)}
              />
            </>
          ) : (
            <Link href="/sign-in" onClick={() => setOpen(false)}>
              {tCommon('signIn')}
            </Link>
          )}
          <Link
            className="btn btn-primary"
            href={emptyState ? '/contact' : '/events'}
            onClick={() => setOpen(false)}
          >
            {emptyState ? tCommon('hostAnEvent') : tNav('exploreCompetitions')}
          </Link>
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  const tNav = useTranslations('nav');
  return (
    <footer className="site-footer">
      <div className="site-wrap footer-grid">
        <div>
          <Logo />
          <p>{tNav('footerTagline')}</p>
        </div>
        <div>
          <b>{tNav('exploreHeading')}</b>
          <Link href="/events">{tNav('activeCompetition')}</Link>
          <Link href="/leaderboard">{tNav('leaderboard')}</Link>
          <Link href="/about">{tNav('howItWorks')}</Link>
        </div>
        <div>
          <b>{tNav('companyHeading')}</b>
          <Link href="/about">{tNav('aboutUs')}</Link>
          <Link href="/contact">{tNav('contact')}</Link>
          <Link href="/terms">{tNav('terms')}</Link>
        </div>
        <div className="secure-note">
          <ShieldCheck />
          <span>
            {tNav('secureNoteLine1')}
            <br />
            {tNav('secureNoteLine2')}
          </span>
        </div>
      </div>
      <div className="site-wrap footer-bottom">
        © 2026 VotezNow.
        <span>
          <Link href="/privacy">{tNav('privacy')}</Link> · <Link href="/terms">{tNav('terms')}</Link>
        </span>
      </div>
    </footer>
  );
}

export function PublicLayout({
  children,
  emptyState = false,
}: {
  children: React.ReactNode;
  emptyState?: boolean;
}) {
  return (
    <>
      <Navbar emptyState={emptyState} />
      {children}
      <Footer />
    </>
  );
}
