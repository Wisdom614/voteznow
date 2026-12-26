'use client';

import { useEffect, useState } from 'react';
import {
  clearAutoReloadGuard,
  detectClientLocale,
  isRecoverableNavigationError,
  tryAutoReloadOnce,
} from '@/lib/utils/client-recovery';

const COPY = {
  en: {
    title: 'Something went wrong',
    body: 'A temporary issue interrupted loading VotezNow. No duplicate votes were charged — reload to continue.',
    reload: 'Reload page',
    home: 'Back to home',
  },
  fr: {
    title: 'Une erreur est survenue',
    body: 'Un problème temporaire a interrompu le chargement de VotezNow. Aucun vote en double n’a été facturé — rechargez la page pour continuer.',
    reload: 'Recharger la page',
    home: 'Retour à l’accueil',
  },
} as const;

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [locale, setLocale] = useState<'en' | 'fr'>('en');

  useEffect(() => {
    setLocale(detectClientLocale());
    if (isRecoverableNavigationError(error)) {
      const reloaded = tryAutoReloadOnce();
      if (reloaded) return;
    }
    console.error('Root layout error:', error);
  }, [error]);

  const copy = COPY[locale];

  const handleReload = () => {
    clearAutoReloadGuard();
    window.location.reload();
  };

  return (
    <html lang={locale} translate="no">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 20,
          backgroundColor: '#faf8f4',
          color: '#101827',
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 440,
            backgroundColor: '#ffffff',
            border: '1px solid #e6e0d4',
            borderRadius: 18,
            padding: '28px 24px',
            textAlign: 'center',
            boxShadow: '0 14px 36px rgba(16, 24, 39, 0.08)',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              backgroundColor: '#20c9a6',
              color: '#0e1726',
              fontWeight: 900,
              fontSize: 20,
              display: 'inline-grid',
              placeItems: 'center',
              marginBottom: 16,
            }}
          >
            V
          </div>
          <h1
            style={{
              margin: '0 0 10px',
              fontSize: 22,
              lineHeight: 1.2,
              letterSpacing: '-0.4px',
              color: '#101827',
            }}
          >
            {copy.title}
          </h1>
          <p
            style={{
              margin: '0 0 22px',
              fontSize: 14,
              lineHeight: 1.6,
              color: '#536273',
            }}
          >
            {copy.body}
          </p>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 10,
              justifyContent: 'center',
            }}
          >
            <button
              type="button"
              onClick={handleReload}
              style={{
                appearance: 'none',
                border: 0,
                borderRadius: 10,
                backgroundColor: '#20c9a6',
                color: '#0e1726',
                fontWeight: 800,
                fontSize: 14,
                padding: '12px 18px',
                cursor: 'pointer',
              }}
            >
              {copy.reload}
            </button>
            <a
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 10,
                border: '1px solid #d9d1c2',
                backgroundColor: '#ffffff',
                color: '#101827',
                fontWeight: 700,
                fontSize: 14,
                padding: '11px 18px',
                textDecoration: 'none',
              }}
            >
              {copy.home}
            </a>
          </div>
          {error?.digest && (
            <p
              style={{
                margin: '16px 0 0',
                fontSize: 11,
                color: '#6e7c89',
                fontFamily: 'monospace',
              }}
            >
              Ref: {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
