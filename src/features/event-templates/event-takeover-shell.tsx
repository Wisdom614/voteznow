'use client';

import Link from 'next/link';
import { ArrowRight, LayoutDashboard, LogIn, Mail, Menu, Phone, ShieldCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import type { PublicEvent } from '@/lib/services/public-data';
import type { UserRole } from '@/types/domain';
import { getDefaultRouteForRole } from '@/lib/auth/authorization';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { SignOutButton } from '@/features/auth/sign-out-button';
import { eventMonogram } from './registry';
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
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tTpl = useTranslations(`templates.${event.template}`);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<SessionSummary | null>(null);
  const termPlural = tTpl('contestantPlural');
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
    [tNav('leaderboard'), '/leaderboard'],
    ...(hasRules ? [[tNav('rules'), '/#rules'] as [string, string]] : []),
    [tNav('howToVote'), '/#how-to-vote'],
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

          <nav className="ev-nav" aria-label={tNav('competitionNavAria')}>
            {navLinks.map(([label, href]) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </nav>

          <div className="ev-header-actions">
            <LanguageSwitcher variant="event" className="ev-auth-link" />
            {user && dashboardHref ? (
              <>
                <Link className="ev-auth-link" href={dashboardHref}>
                  {user.role === 'voter' ? tCommon('account') : tCommon('dashboard')}
                </Link>
                <SignOutButton className="ev-auth-link" showIcon={false} />
                <Link
                  className="ev-mobile-auth-btn"
                  href={dashboardHref}
                  aria-label={user.role === 'voter' ? tCommon('account') : tCommon('dashboard')}
                  title={user.role === 'voter' ? tCommon('account') : tCommon('dashboard')}
                >
                  <LayoutDashboard size={14} />
                  <span>{user.role === 'voter' ? tCommon('account') : tCommon('dashboard')}</span>
                </Link>
              </>
            ) : (
              <>
                <Link className="ev-auth-link" href="/sign-in">
                  {tCommon('signIn')}
                </Link>
                <Link
                  className="ev-mobile-auth-btn"
                  href="/sign-in"
                  aria-label={tCommon('signIn')}
                  title={tCommon('signIn')}
                >
                  <LogIn size={14} />
                  <span>{tCommon('signIn')}</span>
                </Link>
              </>
            )}
            <Link className="btn btn-primary ev-vote-cta" href="/#finalists">
              <span>
                {tNav('voteShort')}
                <span className="ev-cta-extra">{tNav('voteExtra')}</span>
              </span>{' '}
              <ArrowRight size={14} />
            </Link>
            <button
              className="ev-menu-btn"
              type="button"
              aria-label={tNav('toggleCompetitionMenu')}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {open && (
          <nav className="ev-mobile-nav">
            <div style={{ paddingBottom: 8 }}>
              <LanguageSwitcher variant="event" />
            </div>
            {navLinks.map(([label, href]) => (
              <Link key={href} href={href} onClick={() => setOpen(false)}>
                {label}
              </Link>
            ))}
            {user && dashboardHref ? (
              <>
                <Link href={dashboardHref} onClick={() => setOpen(false)}>
                  {user.role === 'voter' ? tCommon('account') : tCommon('dashboard')}
                </Link>
                <SignOutButton showIcon={false} onDone={() => setOpen(false)} />
              </>
            ) : (
              <Link href="/sign-in" onClick={() => setOpen(false)}>
                {tCommon('signIn')}
              </Link>
            )}
            <Link className="btn btn-primary" href="/#finalists" onClick={() => setOpen(false)}>
              {tCommon('voteNow')} <ArrowRight size={16} />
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
                  <small>{tNav('officialVotingPortal')}</small>
                </span>
              </div>
              <p>
                {tNav('officialFooterLine', {
                  title: event.title,
                  organizer: event.organizer,
                })}
              </p>
            </div>

            <div className="ev-footer-col">
              <b>{tNav('thisVote')}</b>
              <Link href="/#finalists">{termPlural}</Link>
              <Link href="/leaderboard">{tNav('leaderboard')}</Link>
              {hasRules && <Link href="/#rules">{tNav('officialRules')}</Link>}
              <Link href="/#how-to-vote">{tNav('howToVote')}</Link>
            </div>

            <div className="ev-footer-col">
              <b>{tNav('contactInfo')}</b>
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
                <Link href="/contact">{tNav('contactOrganiser')}</Link>
              )}
              <Link href="/privacy">{tNav('privacy')}</Link>
              <Link href="/terms">{tNav('terms')}</Link>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <ShieldCheck size={14} /> {tNav('secureMobileMoney')}
              </span>
            </div>
          </div>

          <div className="ev-footer-bottom">
            <span>
              {tNav('allRightsReserved', {
                year: new Date().getFullYear(),
                organizer: event.organizer,
              })}
            </span>
            <span className="ev-powered">
              <LanguageSwitcher variant="event" />
              <Link href="/about">{tNav('poweredBy')}</Link>
              <Link href="/sign-in">{tNav('organiserSignIn')}</Link>
            </span>
          </div>
        </div>
      </footer>
    </TemplateScope>
  );
}
