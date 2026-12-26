'use client';

import Link from 'next/link';
import { ExternalLink, LayoutDashboard, Menu, TrendingUp, UserRound, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { SessionUser } from '@/lib/auth/session';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { SignOutButton } from '@/features/auth/sign-out-button';
import styles from './contestant-shell.module.css';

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
  const t = useTranslations('contestant');
  const tOrg = useTranslations('organizer');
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
  const displayName = user.displayName || user.email || 'Contestant';
  const roleLabel =
    user.role === 'super_admin'
      ? tOrg('superAdminRole')
      : contestantNumber
        ? t('contestantNum', { number: contestantNumber })
        : t('accountRole');

  const navigation = [
    { href: '/contestant/dashboard', label: t('navOverview'), icon: LayoutDashboard },
    { href: '/contestant/profile', label: t('navProfile'), icon: UserRound },
    { href: '/contestant/votes', label: t('navVotes'), icon: TrendingUp },
  ];

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/">
          <span>V</span>VotezNow <small>{t('badge')}</small>
        </Link>
        <nav>
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={isActive(href) ? styles.active : ''}>
              <Icon /> {label}
            </Link>
          ))}
        </nav>
        <div className={styles.sidebarBottom}>
          <div style={{ padding: '4px 10px 10px' }}>
            <LanguageSwitcher variant="dark" mode="segmented" />
          </div>
          {publicProfileHref ? (
            <Link href={publicProfileHref}>
              <ExternalLink size={15} /> {t('publicProfile')}
            </Link>
          ) : (
            <Link href="/">
              <ExternalLink size={15} /> {t('publicSite')}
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
            aria-label={tOrg('openMenu')}
            type="button"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </button>
          <Link className={styles.mobileBrand} href="/contestant/dashboard">
            <span>V</span>VotezNow <small>{t('badge')}</small>
          </Link>
          <span className={styles.mobileAvatar} title={displayName}>
            {initials}
          </span>
          <div className={styles.desktopActions}>
            <span className={styles.eventPill}>
              {activeEventTitle ?? t('noActiveEvent')}
            </span>
            {publicProfileHref ? (
              <Link className={styles.publicBtn} href={publicProfileHref}>
                {t('viewPublicPage')} <ExternalLink size={14} />
              </Link>
            ) : (
              <Link className={styles.publicBtn} href="/">
                {t('publicSite')} <ExternalLink size={14} />
              </Link>
            )}
          </div>
        </header>

        {menuOpen && (
          <>
            <div
              className={styles.backdrop}
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <div className={styles.drawer} role="dialog" aria-modal="true" aria-label={t('portalOverline')}>
              <div className={styles.drawerTop}>
                <Link className={styles.brand} href="/" onClick={() => setMenuOpen(false)}>
                  <span>V</span>VotezNow <small>{t('badge')}</small>
                </Link>
                <button aria-label={tOrg('closeMenu')} type="button" onClick={() => setMenuOpen(false)}>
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
                  {t('viewPublicPage')} <ExternalLink size={14} />
                </Link>
              ) : (
                <Link className={styles.publicBtn} href="/" onClick={() => setMenuOpen(false)}>
                  {t('publicSite')} <ExternalLink size={14} />
                </Link>
              )}
              <SignOutButton className={styles.signOutBtn} onDone={() => setMenuOpen(false)} />
            </div>
          </>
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
