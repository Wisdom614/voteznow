export const SUPPORTED_LOCALES = ['en', 'fr'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export type EventDefaultLanguage = 'auto' | AppLocale;

export const DEFAULT_LOCALE: AppLocale = 'en';
export const LOCALE_COOKIE_NAME = 'vz_locale';

export function isAppLocale(value: unknown): value is AppLocale {
  return value === 'en' || value === 'fr';
}

export function isEventDefaultLanguage(value: unknown): value is EventDefaultLanguage {
  return value === 'auto' || value === 'en' || value === 'fr';
}

export function parseAcceptLanguage(header: string | null): AppLocale {
  if (!header) return DEFAULT_LOCALE;
  const entries = header
    .split(',')
    .map((part) => {
      const [tagPart, ...params] = part.trim().split(';');
      const tag = (tagPart ?? '').toLowerCase().trim();
      const qParam = params.find((p) => p.trim().startsWith('q='));
      const q = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;
      return { tag, q: Number.isFinite(q) ? q : 0 };
    })
    .filter((entry) => entry.tag.length > 0 && entry.q > 0)
    .sort((a, b) => b.q - a.q);

  for (const entry of entries) {
    if (entry.tag === 'fr' || entry.tag.startsWith('fr-')) return 'fr';
    if (entry.tag === 'en' || entry.tag.startsWith('en-')) return 'en';
  }
  return DEFAULT_LOCALE;
}

export function toIntlLocale(locale: string): string {
  return locale === 'fr' ? 'fr-FR' : 'en-GB';
}

export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(toIntlLocale(locale)).format(value);
}

export function formatFcfa(amount: number, locale: string): string {
  return `${formatNumber(amount, locale)} FCFA`;
}

export function formatShortDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return locale === 'fr' ? 'Ouvert' : 'Open now';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return locale === 'fr' ? 'Ouvert' : 'Open now';
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(iso: string | null | undefined, locale: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
