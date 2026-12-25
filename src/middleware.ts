import { NextRequest, NextResponse } from 'next/server';

const SESSION_COOKIE_NAME = '__session';

/**
 * Edge-safe session gate: redirects unauthenticated visitors to /sign-in.
 * Cryptographic session verification and role checks run inside each portal's server layout.
 */
export function middleware(request: NextRequest) {
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    const signInUrl = new URL('/sign-in', request.url);
    const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    signInUrl.searchParams.set('next', nextPath);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/organizer/:path*', '/contestant/:path*', '/admin/:path*'],
};
