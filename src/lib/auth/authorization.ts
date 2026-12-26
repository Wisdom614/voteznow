import type { UserRole } from '@/types/domain';
import type { DecodedIdToken } from 'firebase-admin/auth';

const roles: UserRole[] = ['voter', 'contestant', 'organizer', 'super_admin'];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && roles.includes(value as UserRole);
}

export function roleFromToken(token: DecodedIdToken): UserRole {
  return isUserRole(token.role) ? token.role : 'voter';
}

export function hasRole(allowedRoles: UserRole[], currentRole: UserRole): boolean {
  return allowedRoles.includes(currentRole);
}

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'super_admin':
      return '/admin/dashboard';
    case 'organizer':
      return '/organizer/dashboard';
    case 'contestant':
      return '/contestant/dashboard';
    default:
      return '/events';
  }
}

const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;

export function sanitizeNextPath(next: string | null | undefined): string | null {
  if (!next) return null;
  const trimmed = next.trim();
  if (!trimmed) return null;
  if (CONTROL_CHAR_RE.test(trimmed) || trimmed.includes('\\')) return null;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;

  try {
    const parsed = new URL(trimmed, 'https://voteznow.local');
    if (parsed.origin !== 'https://voteznow.local' || !parsed.pathname.startsWith('/')) {
      return null;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}
