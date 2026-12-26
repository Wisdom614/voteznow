'use client';

import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { EmptyStageArt } from '@/components/public/empty-art';
import styles from '@/components/public/empty-state.module.css';
import {
  clearAutoReloadGuard,
  detectClientLocale,
  isRecoverableNavigationError,
  tryAutoReloadOnce,
} from '@/lib/utils/client-recovery';

const COPY = {
  en: {
    lead: 'Something',
    em: 'went wrong.',
    msg: 'We ran into a temporary issue loading this page. No duplicate votes were charged — please try again in a moment.',
    tryAgain: 'Try again',
    reloadPage: 'Reload page',
    backToHome: 'Back to home',
  },
  fr: {
    lead: 'Une erreur est',
    em: 'survenue.',
    msg: 'Un problème temporaire empêche le chargement de cette page. Aucun vote en double n’a été facturé — réessayez dans un instant.',
    tryAgain: 'Réessayer',
    reloadPage: 'Recharger la page',
    backToHome: 'Retour à l’accueil',
  },
} as const;

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [locale, setLocale] = useState<'en' | 'fr'>('en');
  const recoverable = isRecoverableNavigationError(error);

  useEffect(() => {
    setLocale(detectClientLocale());
    if (isRecoverableNavigationError(error)) {
      const reloaded = tryAutoReloadOnce();
      if (reloaded) return;
    }
    console.error('Unhandled route error:', error);
  }, [error]);

  const copy = COPY[locale];

  const handlePrimaryAction = () => {
    if (recoverable) {
      clearAutoReloadGuard();
      window.location.reload();
      return;
    }
    reset();
  };

  return (
    <main
      className={styles.emptyCompactWrap}
      style={{ minHeight: '100vh', display: 'grid', alignItems: 'center' }}
    >
      <div className="site-wrap">
        <div className={styles.emptyCompactCard}>
          <div
            style={{
              padding: '18px 24px',
              borderBottom: '1px solid #ece6da',
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <a href="/" className="vz-logo">
              <span>V</span>VotezNow
            </a>
          </div>
          <EmptyStageArt compact />
          <div className={styles.emptyCompactBody}>
            <h1 className={styles.emptyHeading} style={{ fontSize: 'clamp(28px, 4.8vw, 40px)' }}>
              {copy.lead} <em>{copy.em}</em>
            </h1>
            <p className={styles.emptyMsg}>{copy.msg}</p>
            <div className={styles.emptyCompactActions}>
              <button className="btn btn-primary" type="button" onClick={handlePrimaryAction}>
                <RotateCcw size={16} /> {recoverable ? copy.reloadPage : copy.tryAgain}
              </button>
              <a className="btn btn-secondary" href="/">
                {copy.backToHome}
              </a>
            </div>
            {error?.digest && (
              <p
                style={{
                  marginTop: 14,
                  fontSize: 11,
                  color: '#6e7c89',
                  fontFamily: 'monospace',
                }}
              >
                Ref: {error.digest}
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
