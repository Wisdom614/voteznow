import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import type { UserRole } from '@/types/domain';
import { getFirebaseAdminAuth } from '@/lib/firebase/admin';
import { getUserProfile } from '@/lib/firebase/firestore';
import { recordSecurityEvent } from '@/lib/services/activity';
import { getDefaultRouteForRole, hasRole, isUserRole, roleFromToken } from './authorization';

export const SESSION_COOKIE_NAME = '__session';

export interface SessionUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
  emailVerified: boolean;
}

export const getServerSession = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) return null;

  try {
    const decoded = await getFirebaseAdminAuth().verifySessionCookie(sessionCookie, true);
    const profile = await getUserProfile(decoded.uid).catch(() => null);
    if (profile?.suspended) {
      return null;
    }
    const role = isUserRole(profile?.role) ? profile.role : roleFromToken(decoded);

    return {
      uid: decoded.uid,
      email: profile?.email ?? decoded.email ?? null,
      displayName: profile?.displayName ?? decoded.name ?? null,
      role,
      emailVerified: Boolean(decoded.email_verified),
    };
  } catch {
    return null;
  }
});

export async function requirePageRole(
  allowedRoles: UserRole[],
  currentPath: string,
): Promise<SessionUser> {
  const session = await getServerSession();
  if (!session) {
    redirect(`/sign-in?next=${encodeURIComponent(currentPath)}`);
  }

  if (!hasRole(allowedRoles, session.role)) {
    redirect(getDefaultRouteForRole(session.role));
  }

  return session;
}

export async function requireApiRole(
  allowedRoles?: UserRole[],
): Promise<{ session: SessionUser; error?: never } | { session?: never; error: NextResponse }> {
  const session = await getServerSession();
  if (!session) {
    return {
      error: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }),
    };
  }

  if (allowedRoles && !hasRole(allowedRoles, session.role)) {
    recordSecurityEvent({
      action: 'security.unauthorized_access',
      actorUid: session.uid,
      targetType: 'role_guard',
      targetId: allowedRoles.join(','),
      severity: 'warn',
      details: { userRole: session.role, requiredRoles: allowedRoles },
      dedupeKey: `unauth:${session.uid}:${allowedRoles.join(',')}`,
    });
    return {
      error: NextResponse.json({ error: 'Insufficient permissions.' }, { status: 403 }),
    };
  }

  return { session };
}
