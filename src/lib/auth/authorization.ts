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

export function sanitizeNextPath(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith('/') || next.startsWith('//')) return null;
  return next;
}
