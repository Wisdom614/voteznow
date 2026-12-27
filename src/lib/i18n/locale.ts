export const SUPPORTED_LOCALES = ['en', 'fr'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export type EventDefaultLanguage = 'auto' | AppLocale;

export const DEFAULT_LOCALE: AppLocale = 'en';
export const LOCALE_COOKIE_NAME = 'vz_locale';
export const APP_TIMEZONE = 'Africa/Douala';
export const APP_TIMEZONE_LABEL = 'WAT';

const WAT_LOCAL_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/;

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
    timeZone: APP_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(iso: string | null | undefined, locale: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const formatted = new Intl.DateTimeFormat(toIntlLocale(locale), {
    timeZone: APP_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  return `${formatted} ${APP_TIMEZONE_LABEL}`;
}

/**
 * Converts an ISO timestamp to `YYYY-MM-DDTHH:mm` in Cameroon WAT (`Africa/Douala`),
 * independent of the browser or server runtime timezone.
 */
export function isoToWatDatetimeLocal(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${pick('year')}-${pick('month')}-${pick('day')}T${pick('hour')}:${pick('minute')}`;
}

/**
 * Interprets a `datetime-local` value as Cameroon WAT (fixed UTC+01:00, no DST)
 * and converts it to a canonical UTC ISO string for storage in Firestore.
 */
export function watDatetimeLocalToIso(localValue: string): string | null {
  const trimmed = localValue.trim();
  if (!trimmed) return null;
  const candidate = WAT_LOCAL_DATETIME_RE.test(trimmed) ? `${trimmed}+01:00` : trimmed;
  const date = new Date(candidate);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}
