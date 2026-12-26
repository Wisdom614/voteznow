'use client';

import { Check, ChevronDown, Globe } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { LOCALE_COOKIE_NAME, type AppLocale } from '@/lib/i18n/locale';
import styles from './language-switcher.module.css';

const OPTIONS: { code: AppLocale; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
];

export function LanguageSwitcher({
  variant = 'light',
  mode = 'dropdown',
  align = 'right',
  direction = 'down',
  className = '',
  onChange,
}: {
  variant?: 'light' | 'event' | 'dark';
  mode?: 'dropdown' | 'segmented';
  align?: 'left' | 'right';
  direction?: 'down' | 'up';
  className?: string;
  onChange?: (next: AppLocale) => void;
}) {
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const current: AppLocale = locale === 'fr' ? 'fr' : 'en';

  useEffect(() => {
    if (mode !== 'dropdown' || !open) return;

    function handlePointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mode, open]);

  function selectLocale(next: AppLocale) {
    setOpen(false);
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

  const ariaLabel = current === 'fr' ? 'Changer de langue' : 'Switch language';

  if (mode === 'segmented') {
    return (
      <div
        className={`${styles.segmented} ${styles[variant]} ${className}`.trim()}
        role="group"
        aria-label={ariaLabel}
      >
        {OPTIONS.map((option) => (
          <button
            key={option.code}
            type="button"
            disabled={isPending}
            aria-pressed={current === option.code}
            className={`${styles.segBtn} ${current === option.code ? styles.segActive : ''}`}
            onClick={() => selectLocale(option.code)}
          >
            {option.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`${styles.dropdown} ${styles[variant]} ${className}`.trim()}
    >
      <button
        type="button"
        disabled={isPending}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={styles.trigger}
        onClick={() => setOpen((value) => !value)}
      >
        <Globe size={15} className={styles.globe} />
        <span className={styles.code}>{current.toUpperCase()}</span>
        <ChevronDown
          size={13}
          className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={ariaLabel}
          className={`${styles.menu} ${
            align === 'left' ? styles.menuLeft : styles.menuRight
          } ${direction === 'up' ? styles.menuUp : ''}`}
        >
          {OPTIONS.map((option) => {
            const active = current === option.code;
            return (
              <button
                key={option.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                className={`${styles.option} ${active ? styles.optionActive : ''}`}
                onClick={() => selectLocale(option.code)}
              >
                <span>{option.label}</span>
                {active && <Check size={14} className={styles.check} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
