export type ExternalUrlErrorReason =
  | 'protocol'
  | 'format'
  | 'unsafe_host'
  | 'homograph'
  | 'too_long';

export interface ExternalUrlValidationResult {
  valid: boolean;
  normalized: string | null;
  displayHost: string | null;
  reason?: ExternalUrlErrorReason;
}

const MAX_EXTERNAL_URL_LENGTH = 2048;
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;
const EXPLICIT_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const BARE_DOMAIN_RE =
  /^[a-zA-Z0-9][a-zA-Z0-9.-]*\.[a-zA-Z]{2,24}(?:[/?#].*)?$/;
const IPV4_RE = /^\d{1,3}(\.\d{1,3}){3}$/;
const DNS_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const TLD_RE = /^[a-z]{2,24}$/;
const NON_ASCII_RE = /[^\x00-\x7F]/;

const BLOCKED_HOST_SUFFIXES = ['.localhost', '.local', '.internal', '.lan', '.home.arpa'];

function isUnsafeHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (!lower || lower === 'localhost') return true;
  if (lower.startsWith('[') || lower.endsWith(']')) return true;
  if (IPV4_RE.test(lower)) return true;
  if (BLOCKED_HOST_SUFFIXES.some((suffix) => lower.endsWith(suffix))) return true;
  return false;
}

/**
 * Validates and normalizes a user-submitted startup/contestant website link
 * using strict OWASP anti-XSS, anti-phishing, and SSRF-hygiene rules.
 */
export function normalizeAndValidateExternalUrl(
  raw: string | null | undefined,
): ExternalUrlValidationResult {
  if (raw == null) {
    return { valid: true, normalized: null, displayHost: null };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: null, displayHost: null };
  }

  if (trimmed.length > MAX_EXTERNAL_URL_LENGTH) {
    return { valid: false, normalized: null, displayHost: null, reason: 'too_long' };
  }

  if (CONTROL_CHAR_RE.test(trimmed) || /\s/.test(trimmed) || trimmed.includes('\\')) {
    return { valid: false, normalized: null, displayHost: null, reason: 'format' };
  }

  let candidate = trimmed;
  if (EXPLICIT_SCHEME_RE.test(trimmed)) {
    if (!/^https:\/\//i.test(trimmed)) {
      return { valid: false, normalized: null, displayHost: null, reason: 'protocol' };
    }
  } else if (BARE_DOMAIN_RE.test(trimmed)) {
    candidate = `https://${trimmed}`;
  } else {
    return { valid: false, normalized: null, displayHost: null, reason: 'format' };
  }

  // Detect raw non-ASCII characters in the authority portion before URL punycodes them.
  const authorityPart = candidate.slice('https://'.length).split(/[/?#]/)[0] ?? '';
  if (NON_ASCII_RE.test(authorityPart)) {
    return { valid: false, normalized: null, displayHost: null, reason: 'homograph' };
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { valid: false, normalized: null, displayHost: null, reason: 'format' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, normalized: null, displayHost: null, reason: 'protocol' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, normalized: null, displayHost: null, reason: 'format' };
  }

  if (parsed.port && parsed.port !== '443') {
    return { valid: false, normalized: null, displayHost: null, reason: 'unsafe_host' };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (isUnsafeHostname(hostname)) {
    return { valid: false, normalized: null, displayHost: null, reason: 'unsafe_host' };
  }

  const labels = hostname.split('.');
  if (labels.length < 2) {
    return { valid: false, normalized: null, displayHost: null, reason: 'format' };
  }

  // Block Punycode IDN homograph domains (e.g. xn--pple-43d.com).
  if (labels.some((label) => label.startsWith('xn--'))) {
    return { valid: false, normalized: null, displayHost: null, reason: 'homograph' };
  }

  if (!labels.every((label) => DNS_LABEL_RE.test(label))) {
    return { valid: false, normalized: null, displayHost: null, reason: 'format' };
  }

  const tld = labels[labels.length - 1] ?? '';
  if (!TLD_RE.test(tld)) {
    return { valid: false, normalized: null, displayHost: null, reason: 'format' };
  }

  const isBareRoot =
    parsed.pathname === '/' && !parsed.search && !parsed.hash;
  const normalized = isBareRoot
    ? `https://${hostname}`
    : parsed.toString();
  const displayHost = hostname.replace(/^www\./, '');

  return { valid: true, normalized, displayHost };
}

/**
 * Defense-in-depth render-time sanitizer. Always wrap user-submitted external hrefs with this.
 */
export function getSafeExternalHref(url: string | null | undefined): string | null {
  const result = normalizeAndValidateExternalUrl(url);
  return result.valid ? result.normalized : null;
}

/**
 * Formats an external URL into a clean, inspectable destination string
 * (e.g. "bueapay.cm" or "github.com/cot-team/app") so users always see where a link goes.
 */
export function formatExternalUrlDisplay(
  url: string | null | undefined,
  maxLength = 42,
): string | null {
  const safe = getSafeExternalHref(url);
  if (!safe) return null;

  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const path = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '');
    const combined = `${host}${path}`;
    if (combined.length <= maxLength) return combined;
    return `${combined.slice(0, Math.max(12, maxLength - 1))}…`;
  } catch {
    return null;
  }
}
