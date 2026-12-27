const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function tryParseOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function collectAllowedOrigins(request: { url: string; headers: Headers }): Set<string> {
  const allowed = new Set<string>();

  const requestOrigin = tryParseOrigin(request.url);
  if (requestOrigin) allowed.add(requestOrigin);

  const envOrigin = tryParseOrigin(process.env.NEXT_PUBLIC_APP_URL);
  if (envOrigin) allowed.add(envOrigin);

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || request.headers.get('host')?.trim();
  if (host) {
    const protoHeader = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
    if (protoHeader === 'http' || protoHeader === 'https') {
      const origin = tryParseOrigin(`${protoHeader}://${host}`);
      if (origin) allowed.add(origin);
    } else {
      const httpsOrigin = tryParseOrigin(`https://${host}`);
      const httpOrigin = tryParseOrigin(`http://${host}`);
      if (httpsOrigin) allowed.add(httpsOrigin);
      if (httpOrigin) allowed.add(httpOrigin);
    }
  }

  return allowed;
}

/**
 * Validates that mutating browser requests originate from the same site/origin
 * as the application (defense-in-depth CSRF protection alongside SameSite cookies).
 */
export function isTrustedSameOriginRequest(request: {
  method: string;
  url: string;
  headers: Headers;
}): boolean {
  if (SAFE_METHODS.has(request.method.toUpperCase())) {
    return true;
  }

  const fetchSite = request.headers.get('sec-fetch-site')?.toLowerCase().trim();
  if (fetchSite === 'cross-site') {
    return false;
  }

  const allowedOrigins = collectAllowedOrigins(request);
  const originHeader = request.headers.get('origin');
  if (originHeader) {
    const parsedOrigin = tryParseOrigin(originHeader);
    if (!parsedOrigin) return false;
    return allowedOrigins.has(parsedOrigin);
  }

  const refererHeader = request.headers.get('referer');
  if (refererHeader) {
    const parsedRefererOrigin = tryParseOrigin(refererHeader);
    if (!parsedRefererOrigin) return false;
    return allowedOrigins.has(parsedRefererOrigin);
  }

  // Block authenticated mutating requests that strip both Origin and Referer
  // unless the browser explicitly attests same-origin via Sec-Fetch-Site.
  const cookieHeader = request.headers.get('cookie') ?? '';
  if (/(?:^|;\s*)__session=/.test(cookieHeader) && fetchSite !== 'same-origin') {
    return false;
  }

  // Unauthenticated / webhook API clients (curl, server-to-server) omit Origin/Referer.
  return true;
}
