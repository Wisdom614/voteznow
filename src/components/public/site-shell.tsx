'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { UserRole } from '@/types/domain';
import { getDefaultRouteForRole } from '@/lib/auth/authorization';
import { getClientSessionUser, peekClientSessionUser } from '@/lib/auth/client-session';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { SignOutButton } from '@/features/auth/sign-out-button';

type NavbarUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
};

function userInitials(user: NavbarUser): string {
  const source = user.displayName?.trim() || user.email || 'VZ';
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'VZ'
  );
}

export function Logo() {
  return (
    <Link href="/" className="vz-logo">
      <span>V</span>VotezNow
    </Link>
  );
}

function isNavHrefActive(pathname: string | null, href: string): boolean {
  if (!pathname || href.includes('#')) return false;
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar({ emptyState = false }: { emptyState?: boolean }) {
  const pathname = usePathname();
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [user, setUser] = useState<NavbarUser | null>(() => peekClientSessionUser() ?? null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    getClientSessionUser().then((sessionUser) => {
      if (active) setUser(sessionUser);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!accountOpen) return;
    function handlePointerDown(event: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setAccountOpen(false);
    }
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const links: [string, string][] = [
    [tNav('explore'), '/events'],
    [tNav('leaderboard'), '/leaderboard'],
    [tNav('howItWorks'), '/#how-it-works'],
    [tNav('about'), '/about'],
  ];

  const dashboardHref = user ? getDefaultRouteForRole(user.role) : null;
  const accountLabel = user?.role === 'voter' ? tCommon('myEvents') : tCommon('dashboard');
  const mobileAccountLabel = user?.role === 'voter' ? tCommon('account') : tCommon('dashboard');

  return (
    <header className={`site-header${scrolled ? ' site-header-scrolled' : ''}`}>
      <div className="site-wrap header-inner">
        <Logo />

        <nav className="desktop-nav" aria-label={tNav('exploreHeading')}>
          {links.map(([label, href]) => {
            const active = isNavHrefActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className={active ? 'active' : undefined}
                aria-current={active ? 'page' : undefined}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="header-cta">
          <div className="header-desktop-utils">
            <LanguageSwitcher variant="light" mode="dropdown" align="right" />
            <span className="header-divider" aria-hidden="true" />
            {user && dashboardHref ? (
              <div className="header-account" ref={accountRef}>
                <button
                  type="button"
                  className="header-account-trigger"
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  aria-label={tNav('accountMenu')}
                  onClick={() => setAccountOpen((value) => !value)}
                >
                  <span className="header-account-avatar">{userInitials(user)}</span>
                  <span className="header-account-label">{accountLabel}</span>
                  <ChevronDown
                    size={13}
                    className={`header-account-chevron${accountOpen ? ' open' : ''}`}
                  />
                </button>
                {accountOpen && (
                  <div className="header-account-menu" role="menu">
                    <Link
                      href={dashboardHref}
                      role="menuitem"
                      className="header-account-item"
                      onClick={() => setAccountOpen(false)}
                    >
                      <LayoutDashboard size={15} />
                      <span>{accountLabel}</span>
                    </Link>
                    <SignOutButton
                      className="header-account-item header-account-signout"
                      showIcon
                      onDone={() => setAccountOpen(false)}
                    />
                  </div>
                )}
              </div>
            ) : (
              <Link className="login-link" href="/sign-in">
                {tCommon('signIn')}
              </Link>
            )}
          </div>

          {user && dashboardHref ? (
            <Link
              className="mobile-auth-icon mobile-auth-initials"
              href={dashboardHref}
              aria-label={mobileAccountLabel}
              title={mobileAccountLabel}
            >
              {userInitials(user)}
            </Link>
          ) : (
            <Link
              className="mobile-auth-icon"
              href="/sign-in"
              aria-label={tCommon('signIn')}
              title={tCommon('signIn')}
            >
              <UserRound size={17} />
            </Link>
          )}

          <Link className="btn btn-primary btn-sm" href={emptyState ? '/contact' : '/events'}>
            <span>{emptyState ? tCommon('hostAnEvent') : tCommon('voteNow')}</span>
            <ArrowRight size={15} />
          </Link>

          <button
            aria-label={open ? tNav('closeMenu') : tNav('openMenu')}
            aria-expanded={open}
            className="menu-button"
            type="button"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <>
          <div
            className="mobile-nav-backdrop"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
          <nav className="mobile-nav" aria-label={tNav('exploreHeading')}>
            <div className="mobile-nav-group">
              {links.map(([label, href]) => {
                const active = isNavHrefActive(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={active ? 'active' : undefined}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>

            <div className="mobile-nav-divider" />

            <div className="mobile-nav-group">
              {user && dashboardHref ? (
                <>
                  <Link href={dashboardHref} onClick={() => setOpen(false)}>
                    {accountLabel}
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
            </div>

            <div className="mobile-nav-divider" />

            <div className="mobile-nav-lang">
              <span>{tNav('language')}</span>
              <LanguageSwitcher variant="light" mode="segmented" />
            </div>

            <Link
              className="btn btn-primary mobile-nav-cta"
              href={emptyState ? '/contact' : '/events'}
              onClick={() => setOpen(false)}
            >
              {emptyState ? tCommon('hostAnEvent') : tNav('exploreCompetitions')}
              <ArrowRight size={16} />
            </Link>
          </nav>
        </>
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
        <div className="footer-cols">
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
      <div className="site-wrap footer-trust-bar" aria-label={tNav('secureMobileMoney')}>
        <span className="footer-trust-badge">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>{tNav('secureMobileMoney')}</span>
        </span>
        <span className="footer-trust-rails">
          <span>{tNav('mtnMomoShort')}</span>
          <i aria-hidden="true">·</i>
          <span>{tNav('orangeMoneyShort')}</span>
          <i aria-hidden="true">·</i>
          <span>{tNav('serverVerifiedVotes')}</span>
        </span>
      </div>
      <div className="site-wrap footer-bottom">
        <span className="footer-brand-credit">
          <span>© {new Date().getUTCFullYear()} VotezNow.</span>
          <i aria-hidden="true">·</i>
          <a
            href="https://krenux.com"
            target="_blank"
            rel="noopener noreferrer"
            className="krenux-credit"
            aria-label={tNav('poweredByKrenuxAria')}
          >
            <span>{tNav('poweredByKrenuxPrefix')}</span>
            <strong>KRENUX</strong>
          </a>
        </span>
        <div className="footer-bottom-right">
          <LanguageSwitcher variant="dark" mode="dropdown" align="right" direction="up" />
          <span>
            <Link href="/privacy">{tNav('privacy')}</Link> ·{' '}
            <Link href="/terms">{tNav('terms')}</Link>
          </span>
          <button
            type="button"
            className="footer-back-top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label={tNav('backToTop')}
          >
            <ArrowUp size={13} aria-hidden="true" />
            <span>{tNav('backToTop')}</span>
          </button>
        </div>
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
