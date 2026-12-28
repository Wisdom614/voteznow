'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  LayoutDashboard,
  Mail,
  Menu,
  Phone,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { PublicEvent } from '@/lib/services/public-data';
import { getEventVotingPhase, isEventAcceptingApplications } from '@/lib/utils/event-lifecycle';
import type { UserRole } from '@/types/domain';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { getDefaultRouteForRole } from '@/lib/auth/authorization';
import { getClientSessionUser, peekClientSessionUser } from '@/lib/auth/client-session';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { SignOutButton } from '@/features/auth/sign-out-button';
import { eventMonogram } from './registry';
import { TemplateScope } from './template-shell';

type SessionSummary = {
  uid: string;
  email?: string | null;
  displayName?: string | null;
  role: UserRole;
};

function userInitials(user: SessionSummary): string {
  const source = user.displayName?.trim() || user.email || 'VZ';
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'VZ'
  );
}

function EventLogoMark({ event }: { event: PublicEvent }) {
  if (event.logoMode === 'image' && event.logoUrl) {
    return (
      <span className="ev-brand-mark">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={optimizeCloudinaryUrl(event.logoUrl, 'logo')}
          alt={event.title}
          className="ev-brand-mark-img"
          decoding="async"
        />
      </span>
    );
  }
  return (
    <span className="ev-brand-mark ev-brand-mark-letter">
      {eventMonogram(event.title, event.logoLetters)}
    </span>
  );
}

function isNavHrefActive(pathname: string | null, href: string): boolean {
  if (!pathname || href.includes('#')) return false;
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function EventTakeoverLayout({
  event,
  children,
}: {
  event: PublicEvent;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tTpl = useTranslations(`templates.${event.template}`);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [user, setUser] = useState<SessionSummary | null>(() => peekClientSessionUser() ?? null);
  const accountRef = useRef<HTMLDivElement>(null);
  const termPlural = tTpl('contestantPlural');
  const hasRules = event.rules.length > 0;
  const isLightHeader = event.template === 'church';
  const phase = getEventVotingPhase(event);
  const acceptingApplications = isEventAcceptingApplications(event);
  const isWaiting = phase === 'upcoming' || phase === 'paused';
  const ctaHref =
    phase === 'announced'
      ? '/#winners'
      : phase === 'closed'
        ? '/leaderboard'
        : isWaiting && acceptingApplications
          ? `/events/${event.slug}/apply`
          : '/#finalists';
  const ctaLabel =
    phase === 'announced'
      ? tNav('winnersShort')
      : phase === 'closed'
        ? tNav('standingsShort')
        : isWaiting
          ? acceptingApplications
            ? tNav('applyShort')
            : tNav('lineupShort')
          : tNav('voteShort');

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

  const navLinks: [string, string][] = [
    [termPlural, '/#finalists'],
    [tNav('leaderboard'), '/leaderboard'],
    ...(hasRules ? [[tNav('rules'), '/#rules'] as [string, string]] : []),
    [tNav('howToVote'), '/#how-to-vote'],
  ];

  const dashboardHref = user ? getDefaultRouteForRole(user.role) : null;
  const accountLabel = user?.role === 'voter' ? tCommon('account') : tCommon('dashboard');

  return (
    <TemplateScope template={event.template} className="ev-shell">
      <header className={`ev-header${scrolled ? ' ev-header-scrolled' : ''}`}>
        <div className="site-wrap ev-header-inner">
          <Link href="/" className="ev-brand">
            <EventLogoMark event={event} />
            <span className="ev-brand-text">
              <b>{event.title}</b>
              <small>{event.organizer}</small>
            </span>
          </Link>

          <nav className="ev-nav" aria-label={tNav('competitionNavAria')}>
            {navLinks.map(([label, href]) => {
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

          <div className="ev-header-actions">
            <div className="ev-desktop-utils">
              <LanguageSwitcher
                variant={isLightHeader ? 'light' : 'event'}
                mode="dropdown"
                align="right"
                direction="down"
              />
              <span className="ev-header-divider" aria-hidden="true" />
              {user && dashboardHref ? (
                <div className="ev-account" ref={accountRef}>
                  <button
                    type="button"
                    className="ev-account-trigger"
                    aria-haspopup="menu"
                    aria-expanded={accountOpen}
                    aria-label={tNav('accountMenu')}
                    onClick={() => setAccountOpen((value) => !value)}
                  >
                    <span className="ev-account-avatar">{userInitials(user)}</span>
                    <span className="ev-account-label">{accountLabel}</span>
                    <ChevronDown
                      size={13}
                      className={`ev-account-chevron${accountOpen ? ' open' : ''}`}
                    />
                  </button>
                  {accountOpen && (
                    <div className="ev-account-menu" role="menu">
                      <Link
                        href={dashboardHref}
                        role="menuitem"
                        className="ev-account-item"
                        onClick={() => setAccountOpen(false)}
                      >
                        <LayoutDashboard size={15} />
                        <span>{accountLabel}</span>
                      </Link>
                      <SignOutButton
                        className="ev-account-item ev-account-signout"
                        showIcon
                        onDone={() => setAccountOpen(false)}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <Link className="ev-auth-link" href="/sign-in">
                  {tCommon('signIn')}
                </Link>
              )}
            </div>

            {user && dashboardHref ? (
              <Link
                className="ev-mobile-auth-icon ev-mobile-auth-initials"
                href={dashboardHref}
                aria-label={accountLabel}
                title={accountLabel}
              >
                {userInitials(user)}
              </Link>
            ) : (
              <Link
                className="ev-mobile-auth-icon"
                href="/sign-in"
                aria-label={tCommon('signIn')}
                title={tCommon('signIn')}
              >
                <UserRound size={16} />
              </Link>
            )}

            <Link className="btn btn-primary ev-vote-cta" href={ctaHref}>
              <span>{ctaLabel}</span>
              <ArrowRight size={14} />
            </Link>

            <button
              className="ev-menu-btn"
              type="button"
              aria-label={tNav('toggleCompetitionMenu')}
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {open && (
          <>
            <div
              className="ev-mobile-backdrop"
              aria-hidden="true"
              onClick={() => setOpen(false)}
            />
            <nav className="ev-mobile-nav" role="dialog" aria-modal="true" aria-label={tNav('competitionNavAria')}>
              <div className="ev-mobile-nav-group">
                {navLinks.map(([label, href]) => {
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

              <div className="ev-mobile-divider" />

              <div className="ev-mobile-nav-group">
                {user && dashboardHref ? (
                  <>
                    <Link href={dashboardHref} onClick={() => setOpen(false)}>
                      {accountLabel}
                    </Link>
                    <SignOutButton
                      className="ev-mobile-signout"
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

              <div className="ev-mobile-divider" />

              <div className="ev-mobile-lang">
                <span>{tNav('language')}</span>
                <LanguageSwitcher
                  variant={isLightHeader ? 'light' : 'event'}
                  mode="segmented"
                />
              </div>

              <Link
                className="btn btn-primary ev-mobile-cta"
                href={ctaHref}
                onClick={() => setOpen(false)}
              >
                {ctaLabel} <ArrowRight size={16} />
              </Link>
            </nav>
          </>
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

            <div className="ev-footer-cols">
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
                  <span className="ev-footer-phone">
                    <Phone size={13} /> {event.supportPhone}
                  </span>
                )}
                {!event.supportEmail && !event.supportPhone && (
                  <Link href="/contact">{tNav('contactOrganiser')}</Link>
                )}
                <Link href="/privacy">{tNav('privacy')}</Link>
                <Link href="/terms">{tNav('terms')}</Link>
              </div>
            </div>
          </div>

          <div className="ev-footer-trust" aria-label={tNav('secureMobileMoney')}>
            <span className="ev-footer-trust-badge">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>{tNav('secureMobileMoney')}</span>
            </span>
            <span className="ev-footer-trust-rails">
              <span>{tNav('mtnMomoShort')}</span>
              <i aria-hidden="true">·</i>
              <span>{tNav('orangeMoneyShort')}</span>
              <i aria-hidden="true">·</i>
              <span>{tNav('serverVerifiedVotes')}</span>
            </span>
          </div>

          <div className="ev-footer-bottom">
            <span>
              {tNav('allRightsReserved', {
                year: new Date().getUTCFullYear(),
                organizer: event.organizer,
              })}
            </span>
            <span className="ev-powered">
              <LanguageSwitcher variant="event" mode="dropdown" align="right" direction="up" />
              <a
                href="https://krenux.com"
                target="_blank"
                rel="noopener noreferrer"
                className="ev-krenux-credit"
                aria-label={tNav('poweredByKrenuxAria')}
              >
                <span>{tNav('poweredByKrenuxPrefix')}</span>
                <strong>KRENUX</strong>
              </a>
              <Link href="/sign-in">{tNav('organiserSignIn')}</Link>
              <button
                type="button"
                className="ev-back-top"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                aria-label={tNav('backToTop')}
              >
                <ArrowUp size={13} aria-hidden="true" />
                <span>{tNav('backToTop')}</span>
              </button>
            </span>
          </div>
        </div>
      </footer>
    </TemplateScope>
  );
}
