import { NextRequest, NextResponse } from 'next/server';
import { isTrustedSameOriginRequest } from '@/lib/security/origin';

const SESSION_COOKIE_NAME = '__session';
const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

/**
 * Edge-safe session gate & CSRF origin check:
 * - Blocks cross-site mutating requests on browser-facing /api/* routes (webhooks exempted).
 * - Redirects unauthenticated visitors from portal pages to /sign-in.
 * Cryptographic session verification and role checks run inside each portal's server layout and API route.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/api/')) {
    if (
      !pathname.startsWith('/api/webhooks/') &&
      MUTATING_METHODS.has(request.method.toUpperCase()) &&
      !isTrustedSameOriginRequest(request)
    ) {
      return NextResponse.json({ error: 'Cross-site request blocked.' }, { status: 403 });
    }
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    const signInUrl = new URL('/sign-in', request.url);
    const nextPath = `${pathname}${request.nextUrl.search}`;
    signInUrl.searchParams.set('next', nextPath);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/organizer/:path*', '/contestant/:path*', '/admin/:path*', '/api/:path*'],
};
