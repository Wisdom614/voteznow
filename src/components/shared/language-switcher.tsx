'use client';

import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { LOCALE_COOKIE_NAME, type AppLocale } from '@/lib/i18n/locale';
import styles from './language-switcher.module.css';

export function LanguageSwitcher({
  variant = 'light',
  className = '',
  onChange,
}: {
  variant?: 'light' | 'event' | 'dark';
  className?: string;
  onChange?: (next: AppLocale) => void;
}) {
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const current: AppLocale = locale === 'fr' ? 'fr' : 'en';

  function selectLocale(next: AppLocale) {
    if (next === current || isPending) return;

    document.cookie = `${LOCALE_COOKIE_NAME}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    onChange?.(next);

    fetch('/api/locale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale: next }),
    }).finally(() => {
      startTransition(() => {
        router.refresh();
      });
    });
  }

  return (
    <div
      className={`${styles.switcher} ${styles[variant]} ${className}`.trim()}
      role="group"
      aria-label={current === 'fr' ? 'Changer de langue' : 'Switch language'}
    >
      <button
        type="button"
        disabled={isPending}
        aria-pressed={current === 'en'}
        aria-label="English"
        className={`${styles.btn} ${current === 'en' ? styles.active : ''}`}
        onClick={() => selectLocale('en')}
      >
        EN
      </button>
      <button
        type="button"
        disabled={isPending}
        aria-pressed={current === 'fr'}
        aria-label="Français"
        className={`${styles.btn} ${current === 'fr' ? styles.active : ''}`}
        onClick={() => selectLocale('fr')}
      >
        FR
      </button>
    </div>
  );
}
