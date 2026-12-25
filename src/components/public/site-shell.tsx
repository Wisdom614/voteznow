'use client';

import Link from 'next/link';
import { Menu, X, ShieldCheck, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { UserRole } from '@/types/domain';
import { getDefaultRouteForRole } from '@/lib/auth/authorization';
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

  const links = [
    ['Explore', '/events'],
    ['Leaderboard', '/leaderboard'],
    ['How it works', '/#how-it-works'],
    ['About', '/about'],
  ];

  const dashboardHref = user ? getDefaultRouteForRole(user.role) : null;

  return (
    <header className="site-header">
      <div className="site-wrap header-inner">
        <Logo />
        <nav className="desktop-nav">
          {links.map(([n, h]) => (
            <Link key={n} href={h}>
              {n}
            </Link>
          ))}
        </nav>
        <div className="header-cta">
          {user && dashboardHref ? (
            <div className="header-user-actions">
              <Link className="login-link" href={dashboardHref}>
                {user.role === 'voter' ? 'My events' : 'Dashboard'}
              </Link>
              <SignOutButton className="header-signout" showIcon={false} />
            </div>
          ) : (
            <Link className="login-link" href="/sign-in">
              Sign in
            </Link>
          )}
          <Link className="btn btn-primary btn-sm" href={emptyState ? '/contact' : '/events'}>
            {emptyState ? 'Host an event' : 'Vote now'} <ArrowRight size={16} />
          </Link>
          <button
            aria-label="Open navigation menu"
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
          {links.map(([n, h]) => (
            <Link key={n} href={h} onClick={() => setOpen(false)}>
              {n}
            </Link>
          ))}
          <div className="mobile-nav-divider" />
          {user && dashboardHref ? (
            <>
              <Link href={dashboardHref} onClick={() => setOpen(false)}>
                {user.role === 'voter' ? 'My events' : 'Dashboard'}
              </Link>
              <SignOutButton
                className="header-signout"
                showIcon={false}
                onDone={() => setOpen(false)}
              />
            </>
          ) : (
            <Link href="/sign-in" onClick={() => setOpen(false)}>
              Sign in
            </Link>
          )}
          <Link
            className="btn btn-primary"
            href={emptyState ? '/contact' : '/events'}
            onClick={() => setOpen(false)}
          >
            {emptyState ? 'Host an event' : 'Explore competitions'}
          </Link>
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-wrap footer-grid">
        <div>
          <Logo />
          <p>
            Online competition voting for Cameroon, powered by MTN Mobile Money and Orange Money.
          </p>
        </div>
        <div>
          <b>Explore</b>
          <Link href="/events">Active competition</Link>
          <Link href="/leaderboard">Leaderboard</Link>
          <Link href="/about">How it works</Link>
        </div>
        <div>
          <b>Company</b>
          <Link href="/about">About us</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/terms">Terms</Link>
        </div>
        <div className="secure-note">
          <ShieldCheck />
          <span>
            Built for secure voting
            <br />
            across Cameroon.
          </span>
        </div>
      </div>
      <div className="site-wrap footer-bottom">
        © 2026 VotezNow.
        <span>
          <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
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
