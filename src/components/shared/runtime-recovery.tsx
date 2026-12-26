'use client';

import { useEffect } from 'react';
import {
  isRecoverableNavigationError,
  tryAutoReloadOnce,
} from '@/lib/utils/client-recovery';

function isNextStaticAssetFailure(event: Event): boolean {
  const target = event.target as (HTMLElement & { src?: string; href?: string }) | null;
  if (!target || typeof target.tagName !== 'string') return false;
  const tag = target.tagName.toUpperCase();
  if (tag !== 'SCRIPT' && tag !== 'LINK') return false;
  const url = tag === 'SCRIPT' ? target.src : target.href;
  return typeof url === 'string' && url.includes('/_next/static/');
}

export function RuntimeRecovery() {
  useEffect(() => {
    const handleWindowError = (event: ErrorEvent) => {
      if (isNextStaticAssetFailure(event)) {
        tryAutoReloadOnce();
        return;
      }
      if (isRecoverableNavigationError(event.error ?? event.message)) {
        tryAutoReloadOnce();
      }
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (isRecoverableNavigationError(event.reason)) {
        tryAutoReloadOnce();
      }
    };

    window.addEventListener('error', handleWindowError, true);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => {
      window.removeEventListener('error', handleWindowError, true);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  return null;
}

export function LocaleLangSync({ locale }: { locale: 'en' | 'fr' }) {
  useEffect(() => {
    if (document.documentElement.lang !== locale) {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  return null;
}
