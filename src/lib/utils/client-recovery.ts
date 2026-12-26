const AUTO_RELOAD_KEY = 'vz_auto_reload_ts';
const RELOAD_COOLDOWN_MS = 15_000;

const RECOVERABLE_PATTERNS = [
  'chunkloaderror',
  'loading chunk',
  'loading css chunk',
  'failed to fetch dynamically imported module',
  'importing a module script failed',
  'error loading dynamically imported module',
  'cannot find module',
  'removechild',
  'insertbefore',
];

function extractErrorText(err: unknown): string {
  if (!err) return '';
  if (typeof err === 'string') return err;
  if (err instanceof Error) {
    return `${err.name} ${err.message}`;
  }
  if (typeof err === 'object') {
    const maybe = err as { name?: unknown; message?: unknown; reason?: unknown };
    return [
      typeof maybe.name === 'string' ? maybe.name : '',
      typeof maybe.message === 'string' ? maybe.message : '',
      typeof maybe.reason === 'string' ? maybe.reason : '',
    ].join(' ');
  }
  return String(err);
}

export function isRecoverableNavigationError(err: unknown): boolean {
  const text = extractErrorText(err).toLowerCase();
  if (!text) return false;
  return RECOVERABLE_PATTERNS.some((pattern) => text.includes(pattern));
}

export function tryAutoReloadOnce(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const now = Date.now();
    const rawLast = window.sessionStorage.getItem(AUTO_RELOAD_KEY);
    const last = rawLast ? Number.parseInt(rawLast, 10) : 0;
    if (Number.isFinite(last) && last > 0 && now - last < RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(AUTO_RELOAD_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

export function clearAutoReloadGuard(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(AUTO_RELOAD_KEY);
  } catch {
    // Ignore storage access errors in restricted webviews.
  }
}

export function detectClientLocale(): 'en' | 'fr' {
  if (typeof document !== 'undefined') {
    try {
      const match = document.cookie.match(/(?:^|;\s*)vz_locale=(en|fr)(?:;|$)/);
      if (match?.[1] === 'fr' || match?.[1] === 'en') {
        return match[1];
      }
      const htmlLang = document.documentElement.lang?.toLowerCase();
      if (htmlLang?.startsWith('fr')) return 'fr';
      if (htmlLang?.startsWith('en')) return 'en';
    } catch {
      // Fall through to navigator language.
    }
  }
  if (typeof navigator !== 'undefined') {
    try {
      const navLang = navigator.language?.toLowerCase();
      if (navLang?.startsWith('fr')) return 'fr';
    } catch {
      // Ignore navigator access errors.
    }
  }
  return 'en';
}
