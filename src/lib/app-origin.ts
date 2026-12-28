export const DEFAULT_PUBLIC_APP_ORIGIN = 'https://vote.krenux.com';
export const DEFAULT_PUBLIC_APP_HOST = 'vote.krenux.com';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);

function normalizeOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function isLocalOrigin(origin: string): boolean {
  try {
    const hostname = new URL(origin).hostname.toLowerCase().replace(/^\[|\]$/g, '');
    return LOCAL_HOSTNAMES.has(hostname) || hostname.endsWith('.localhost');
  } catch {
    return false;
  }
}

export interface RequestOriginLike {
  nextUrl?: { origin?: string };
  url?: string;
  headers?: Headers;
}

export function resolveRequestOrigin(request: RequestOriginLike): string | null {
  const forwardedHost = request.headers?.get('x-forwarded-host')?.split(',')[0]?.trim();
  if (forwardedHost) {
    const rawProto = request.headers?.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
    const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
    const origin = normalizeOrigin(`${proto}://${forwardedHost}`);
    if (origin) return origin;
  }

  const host = request.headers?.get('host')?.trim();
  if (host) {
    const rawProto = request.headers?.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
    const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
    const origin = normalizeOrigin(`${proto}://${host}`);
    if (origin) return origin;
  }

  return normalizeOrigin(request.nextUrl?.origin) || normalizeOrigin(request.url);
}

export interface ResolvePublicAppOriginOptions {
  request?: RequestOriginLike;
  requestOrigin?: string | null;
  envUrl?: string | null;
  isProduction?: boolean;
}

export function resolvePublicAppOrigin(options?: ResolvePublicAppOriginOptions): string {
  const isProduction =
    options?.isProduction ?? (process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL));

  const rawEnv = options?.envUrl !== undefined ? options.envUrl : process.env.NEXT_PUBLIC_APP_URL;
  let envOrigin = normalizeOrigin(rawEnv);
  let reqOrigin =
    (options?.request ? resolveRequestOrigin(options.request) : null) ||
    normalizeOrigin(options?.requestOrigin);

  if (isProduction) {
    if (envOrigin && isLocalOrigin(envOrigin)) {
      envOrigin = null;
    }
    if (reqOrigin && isLocalOrigin(reqOrigin)) {
      reqOrigin = null;
    }
  }

  return reqOrigin || envOrigin || DEFAULT_PUBLIC_APP_ORIGIN;
}

export function displayPublicHost(origin: string): string {
  try {
    return new URL(origin).host;
  } catch {
    return DEFAULT_PUBLIC_APP_HOST;
  }
}
