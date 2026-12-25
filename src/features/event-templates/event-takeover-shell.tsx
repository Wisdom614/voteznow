'use client';

import Link from 'next/link';
import { ArrowRight, Mail, Menu, Phone, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PublicEvent } from '@/lib/services/public-data';
import type { UserRole } from '@/types/domain';
import { getDefaultRouteForRole } from '@/lib/auth/authorization';
import { SignOutButton } from '@/features/auth/sign-out-button';
import { eventMonogram, getEventTemplate } from './registry';
import { TemplateScope } from './template-shell';

type SessionSummary = {
  uid: string;
  role: UserRole;
};

function EventLogoMark({ event }: { event: PublicEvent }) {
  if (event.logoMode === 'image' && event.logoUrl) {
    return (
      <span className="ev-brand-mark">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={event.logoUrl} alt={event.title} className="ev-brand-mark-img" />
      </span>
    );
  }
  return (
    <span className="ev-brand-mark ev-brand-mark-letter">
      {eventMonogram(event.title, event.logoLetters)}
    </span>
  );
}

export function EventTakeoverLayout({
  event,
  children,
}: {
  event: PublicEvent;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<SessionSummary | null>(null);
  const spec = getEventTemplate(event.template);
  const termPlural = `${spec.contestantTerm}s`;
  const hasRules = event.rules.length > 0;

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: SessionSummary | null } | null) => {
        if (active && data?.user) setUser(data.user);
      })
      .catch(() => {
        // Ignore network errors for public navigation.
      });
    return () => {
      active = false;
    };
  }, []);

  const navLinks: [string, string][] = [
    [termPlural, '/#finalists'],
    ['Leaderboard', '/leaderboard'],
    ...(hasRules ? [['Rules', '/#rules'] as [string, string]] : []),
    ['How to vote', '/#how-to-vote'],
  ];

  const dashboardHref = user ? getDefaultRouteForRole(user.role) : null;

  return (
    <TemplateScope template={event.template} className="ev-shell">
      <header className="ev-header">
        <div className="site-wrap ev-header-inner">
          <Link href="/" className="ev-brand">
            <EventLogoMark event={event} />
            <span className="ev-brand-text">
              <b>{event.title}</b>
              <small>{event.organizer}</small>
            </span>
          </Link>

          <nav className="ev-nav" aria-label="Competition navigation">
            {navLinks.map(([label, href]) => (
              <Link key={label} href={href}>
                {label}
              </Link>
            ))}
          </nav>

          <div className="ev-header-actions">
            {user && dashboardHref && (
              <>
                <Link className="ev-auth-link" href={dashboardHref}>
                  {user.role === 'voter' ? 'Account' : 'Dashboard'}
                </Link>
                <SignOutButton className="ev-auth-link" showIcon={false} />
              </>
            )}
            <Link className="btn btn-primary ev-vote-cta" href="/#finalists">
              <span>
                Vote<span className="ev-cta-extra"> now</span>
              </span>{' '}
              <ArrowRight size={14} />
            </Link>
            <button
              className="ev-menu-btn"
              type="button"
              aria-label="Toggle competition menu"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {open && (
          <nav className="ev-mobile-nav">
            {navLinks.map(([label, href]) => (
              <Link key={label} href={href} onClick={() => setOpen(false)}>
                {label}
              </Link>
            ))}
            {user && dashboardHref && (
              <>
                <Link href={dashboardHref} onClick={() => setOpen(false)}>
                  {user.role === 'voter' ? 'Account' : 'Dashboard'}
                </Link>
                <SignOutButton showIcon={false} onDone={() => setOpen(false)} />
              </>
            )}
            <Link className="btn btn-primary" href="/#finalists" onClick={() => setOpen(false)}>
              Vote now <ArrowRight size={16} />
            </Link>
          </nav>
        )}
      </header>

      {children}

      <footer className="ev-footer">
        <div className="site-wrap">
          <div className="ev-footer-inner">
            <div className="ev-footer-brand">
              <div className="ev-brand">
                <EventLogoMark event={event} />
                <span className="ev-brand-text">
                  <b>{event.title}</b>
                  <small>Official voting portal</small>
                </span>
              </div>
              <p>
                Official voting website for {event.title}, presented by {event.organizer}.
              </p>
            </div>

            <div className="ev-footer-col">
              <b>This vote</b>
              <Link href="/#finalists">{termPlural}</Link>
              <Link href="/leaderboard">Leaderboard</Link>
              {hasRules && <Link href="/#rules">Official rules</Link>}
              <Link href="/#how-to-vote">How to vote</Link>
            </div>

            <div className="ev-footer-col">
              <b>Contact &amp; info</b>
              {event.supportEmail && (
                <a
                  href={`mailto:${event.supportEmail}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Mail size={13} /> {event.supportEmail}
                </a>
              )}
              {event.supportPhone && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Phone size={13} /> {event.supportPhone}
                </span>
              )}
              {!event.supportEmail && !event.supportPhone && (
                <Link href="/contact">Contact organiser</Link>
              )}
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <ShieldCheck size={14} /> Secure Mobile Money
              </span>
            </div>
          </div>

          <div className="ev-footer-bottom">
            <span>
              © {new Date().getFullYear()} {event.organizer}. All rights reserved.
            </span>
            <span className="ev-powered">
              <Link href="/about">Powered by VotezNow</Link>
              <Link href="/sign-in">Organiser sign in</Link>
            </span>
          </div>
        </div>
      </footer>
    </TemplateScope>
  );
}
