import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getFirebaseAdminAuth } from '@/lib/firebase/admin';
import { ensureUserProfile } from '@/lib/firebase/firestore';
import { getDefaultRouteForRole } from '@/lib/auth/authorization';
import { getServerSession, SESSION_COOKIE_NAME } from '@/lib/auth/session';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';

const bodySchema = z.object({ idToken: z.string().min(1) });
const sessionDurationMs = 1000 * 60 * 60 * 24 * 5;

export async function GET() {
  const user = await getServerSession();
  return NextResponse.json({ user });
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`auth-session:${ip}`, 20, 15 * 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many sign-in attempts. Please wait a few minutes and try again.',
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'An authentication token is required.' }, { status: 400 });
  }

  try {
    const auth = getFirebaseAdminAuth();
    const decoded = await auth.verifyIdToken(parsed.data.idToken, true);

    const authTimeSec = Number(decoded.auth_time ?? 0);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(authTimeSec) || nowSec - authTimeSec > 600) {
      return NextResponse.json(
        { error: 'Please sign in again to refresh your session.' },
        { status: 401 },
      );
    }

    if (!decoded.email_verified) {
      return NextResponse.json(
        { error: 'Verify your email address before continuing.' },
        { status: 403 },
      );
    }

    const profile = await ensureUserProfile({
      uid: decoded.uid,
      email: decoded.email ?? null,
      displayName: decoded.name ?? null,
    });

    const cookie = await auth.createSessionCookie(parsed.data.idToken, {
      expiresIn: sessionDurationMs,
    });

    const response = NextResponse.json({
      user: {
        uid: profile.uid,
        email: profile.email,
        displayName: profile.displayName,
        role: profile.role,
        emailVerified: true,
      },
      redirectTo: getDefaultRouteForRole(profile.role),
    });

    response.cookies.set(SESSION_COOKIE_NAME, cookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: sessionDurationMs / 1000,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Unable to create Firebase session', error);
    return NextResponse.json({ error: 'Unable to establish a session.' }, { status: 401 });
  }
}

export async function DELETE(request: NextRequest) {
  const existingCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (existingCookie) {
    try {
      const auth = getFirebaseAdminAuth();
      const decoded = await auth.verifySessionCookie(existingCookie, false);
      await auth.revokeRefreshTokens(decoded.uid);
    } catch {
      // Cookie may already be expired or invalid; still clear it below.
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  });

  return response;
}
