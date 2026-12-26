import type { UserRole } from '@/types/domain';

export type ClientSessionUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
};

const CACHE_TTL_MS = 60_000;

let cachedUser: ClientSessionUser | null | undefined = undefined;
let cachedAt = 0;
let inFlight: Promise<ClientSessionUser | null> | null = null;

function isFresh(): boolean {
  return cachedUser !== undefined && Date.now() - cachedAt < CACHE_TTL_MS;
}

export function peekClientSessionUser(): ClientSessionUser | null | undefined {
  return isFresh() ? cachedUser : undefined;
}

export async function getClientSessionUser(): Promise<ClientSessionUser | null> {
  if (isFresh()) {
    return cachedUser ?? null;
  }
  if (inFlight) {
    return inFlight;
  }

  inFlight = fetch('/api/auth/session')
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { user?: ClientSessionUser | null } | null) => {
      const user = data?.user ?? null;
      cachedUser = user;
      cachedAt = Date.now();
      return user;
    })
    .catch(() => null)
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

export function clearClientSessionCache(): void {
  cachedUser = undefined;
  cachedAt = 0;
  inFlight = null;
}
