import { FieldValue } from 'firebase-admin/firestore';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { UserProfile, UserRole } from '@/types/domain';
import {
  ADMIN_OVERVIEW_TAG,
  USER_PROFILE_TAG,
  revalidateAdminOverviewCache,
  revalidateUserProfileCache,
} from '@/lib/services/public-cache';
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from './admin';

export type { UserProfile };

function serializeTimestamp(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return (value.toDate() as Date).toISOString();
  }
  return null;
}

function serializeUserProfile(uid: string, data: Record<string, unknown>): UserProfile {
  return {
    ...(data as Omit<UserProfile, 'uid'>),
    uid,
    suspended: Boolean(data.suspended),
    suspendedReason: typeof data.suspendedReason === 'string' ? data.suspendedReason : null,
    suspendedAt: serializeTimestamp(data.suspendedAt),
    suspendedBy: typeof data.suspendedBy === 'string' ? data.suspendedBy : null,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

const loadUserProfileCached = unstable_cache(
  async (uid: string): Promise<UserProfile | null> => {
    const snapshot = await getFirebaseAdminFirestore().collection('users').doc(uid).get();
    return snapshot.exists ? serializeUserProfile(snapshot.id, snapshot.data() ?? {}) : null;
  },
  ['user-profile-by-uid'],
  { revalidate: 300, tags: [USER_PROFILE_TAG] },
);

export const getUserProfile = cache(async (uid: string): Promise<UserProfile | null> => {
  return loadUserProfileCached(uid);
});

/**
 * Ensures a user profile exists without overwriting an existing user's role or createdAt.
 * New accounts always default to least-privileged role: 'voter'.
 */
export async function ensureUserProfile(
  input: Pick<UserProfile, 'uid' | 'email' | 'displayName'>,
): Promise<UserProfile> {
  const db = getFirebaseAdminFirestore();
  const userRef = db.collection('users').doc(input.uid);

  const result = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(userRef);

    if (!snapshot.exists) {
      const profile: UserProfile = {
        uid: input.uid,
        email: input.email,
        displayName: input.displayName,
        role: 'voter',
      };
      transaction.set(userRef, {
        ...profile,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return profile;
    }

    const existing = snapshot.data() as UserProfile;
    const nextDisplayName = input.displayName ?? existing.displayName ?? null;
    const nextEmail = input.email ?? existing.email ?? null;

    transaction.update(userRef, {
      email: nextEmail,
      displayName: nextDisplayName,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return {
      ...existing,
      uid: input.uid,
      email: nextEmail,
      displayName: nextDisplayName,
    };
  });

  revalidateUserProfileCache();
  revalidateAdminOverviewCache();
  return result;
}

/** Updates a user's role in both Firebase Auth custom claims and Firestore, with an audit log. */
export async function setUserRole(
  uid: string,
  role: UserRole,
  actorUid = 'system',
): Promise<UserProfile> {
  const auth = getFirebaseAdminAuth();
  const db = getFirebaseAdminFirestore();

  const authUser = await auth.getUser(uid);
  const existingClaims = authUser.customClaims ?? {};
  await auth.setCustomUserClaims(uid, { ...existingClaims, role });

  const userRef = db.collection('users').doc(uid);
  const profile = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(userRef);
    const existing = snapshot.exists ? (snapshot.data() as UserProfile) : null;

    const updated: UserProfile = {
      uid,
      email: existing?.email ?? authUser.email ?? null,
      displayName: existing?.displayName ?? authUser.displayName ?? null,
      role,
    };

    if (!snapshot.exists) {
      transaction.set(userRef, {
        ...updated,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else {
      transaction.update(userRef, {
        role,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    const auditRef = db.collection('auditLogs').doc();
    transaction.set(auditRef, {
      action: 'user.role.updated',
      actorUid,
      targetType: 'user',
      targetId: uid,
      details: {
        previousRole: existing?.role ?? null,
        nextRole: role,
      },
      createdAt: FieldValue.serverTimestamp(),
    });

    return updated;
  });

  // Immediately invalidate existing session cookies and ID tokens with the old role claim.
  await auth.revokeRefreshTokens(uid);
  revalidateUserProfileCache();
  revalidateAdminOverviewCache();

  return profile;
}

const loadUserProfilesCached = unstable_cache(
  async (limitCount: number): Promise<UserProfile[]> => {
    const snapshot = await getFirebaseAdminFirestore()
      .collection('users')
      .orderBy('createdAt', 'desc')
      .limit(limitCount)
      .get();

    return snapshot.docs.map((doc) => serializeUserProfile(doc.id, doc.data()));
  },
  ['admin-user-profiles'],
  { revalidate: 60, tags: [ADMIN_OVERVIEW_TAG] },
);

export const listUserProfiles = cache(async (limitCount = 50): Promise<UserProfile[]> => {
  return loadUserProfilesCached(limitCount);
});

/** Suspends or restores a user account, immediately revoking active sessions when suspending. */
export async function setUserSuspension(
  uid: string,
  suspended: boolean,
  reason: string | null,
  actorUid: string,
): Promise<UserProfile> {
  if (uid === actorUid) {
    throw new Error('CANNOT_SUSPEND_SELF');
  }

  const auth = getFirebaseAdminAuth();
  const db = getFirebaseAdminFirestore();
  const normalizedReason = reason?.trim() || null;

  await auth.updateUser(uid, { disabled: suspended });
  if (suspended) {
    await auth.revokeRefreshTokens(uid);
  }

  const userRef = db.collection('users').doc(uid);
  const auditRef = db.collection('auditLogs').doc();
  const nowIso = new Date().toISOString();

  const updated = await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(userRef);
    const existing = snap.exists ? (snap.data() as Record<string, unknown>) : {};

    const patch: Record<string, unknown> = {
      suspended,
      suspendedReason: suspended ? normalizedReason : null,
      suspendedAt: suspended ? FieldValue.serverTimestamp() : null,
      suspendedBy: suspended ? actorUid : null,
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (snap.exists) {
      transaction.update(userRef, patch);
    } else {
      transaction.set(userRef, {
        uid,
        role: 'voter',
        ...patch,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    transaction.set(auditRef, {
      action: suspended ? 'user.suspended' : 'user.unsuspended',
      actorUid,
      targetType: 'user',
      targetId: uid,
      severity: 'warn',
      details: { reason: normalizedReason },
      createdAt: FieldValue.serverTimestamp(),
    });

    return serializeUserProfile(uid, {
      ...existing,
      ...patch,
      suspendedAt: suspended ? nowIso : null,
      updatedAt: nowIso,
    });
  });

  revalidateUserProfileCache();
  revalidateAdminOverviewCache();
  return updated;
}

/** Revokes all active sessions and refresh tokens for a user account with an audit entry. */
export async function revokeUserSessions(uid: string, actorUid: string): Promise<void> {
  const auth = getFirebaseAdminAuth();
  const db = getFirebaseAdminFirestore();

  await auth.revokeRefreshTokens(uid);
  await db.collection('auditLogs').add({
    action: 'user.sessions.revoked',
    actorUid,
    targetType: 'user',
    targetId: uid,
    severity: 'warn',
    details: {},
    createdAt: FieldValue.serverTimestamp(),
  });

  revalidateAdminOverviewCache();
}
