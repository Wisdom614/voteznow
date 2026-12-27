import { FieldValue } from 'firebase-admin/firestore';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { z } from 'zod';
import type { SessionUser } from '@/lib/auth/session';
import { PLATFORM_COMMISSION_RATE } from '@/lib/constants/voting-packages';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import {
  PLATFORM_SETTINGS_TAG,
  revalidatePlatformSettingsCache,
} from '@/lib/services/public-cache';
import type { platformSettingsSchema } from '@/validations/schemas';

export interface PlatformSettingsDoc {
  commissionRatePercent: number;
  votingPaused: boolean;
  maintenanceMessage: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

export const PLATFORM_SETTINGS_PATH = 'platform/settings';

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return (value.toDate() as Date).toISOString();
  }
  return null;
}

const loadPlatformSettingsCached = unstable_cache(
  async (): Promise<PlatformSettingsDoc> => {
    const snap = await getFirebaseAdminFirestore().doc(PLATFORM_SETTINGS_PATH).get();
    if (!snap.exists) {
      return {
        commissionRatePercent: Math.round(PLATFORM_COMMISSION_RATE * 100),
        votingPaused: false,
        maintenanceMessage: null,
        updatedAt: null,
        updatedBy: null,
      };
    }

    const data = snap.data() as Record<string, unknown>;
    const rawRate = Number(data.commissionRatePercent);
    const commissionRatePercent = Number.isFinite(rawRate)
      ? Math.min(50, Math.max(0, rawRate))
      : Math.round(PLATFORM_COMMISSION_RATE * 100);

    return {
      commissionRatePercent,
      votingPaused: Boolean(data.votingPaused),
      maintenanceMessage: (data.maintenanceMessage as string | null) ?? null,
      updatedAt: toIso(data.updatedAt),
      updatedBy: (data.updatedBy as string | null) ?? null,
    };
  },
  ['platform-settings'],
  { revalidate: 600, tags: [PLATFORM_SETTINGS_TAG] },
);

export const getPlatformSettings = cache(async (): Promise<PlatformSettingsDoc> => {
  try {
    return await loadPlatformSettingsCached();
  } catch (error) {
    console.error('Unable to load platform settings from Firestore:', error);
    return {
      commissionRatePercent: Math.round(PLATFORM_COMMISSION_RATE * 100),
      votingPaused: false,
      maintenanceMessage: null,
      updatedAt: null,
      updatedBy: null,
    };
  }
});

export async function updatePlatformSettings(
  input: z.infer<typeof platformSettingsSchema>,
  actor: SessionUser,
): Promise<PlatformSettingsDoc> {
  const db = getFirebaseAdminFirestore();
  const settingsRef = db.doc(PLATFORM_SETTINGS_PATH);
  const auditRef = db.collection('auditLogs').doc();

  await db.runTransaction(async (trx) => {
    const prevSnap = await trx.get(settingsRef);
    const prev = prevSnap.exists ? (prevSnap.data() as Record<string, unknown>) : {};

    trx.set(
      settingsRef,
      {
        commissionRatePercent: input.commissionRatePercent,
        votingPaused: input.votingPaused,
        maintenanceMessage: input.maintenanceMessage?.trim() || null,
        updatedBy: actor.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    trx.set(auditRef, {
      action: 'platform.settings.updated',
      actorUid: actor.uid,
      actorRole: actor.role,
      targetType: 'competition',
      targetId: 'platform-settings',
      details: {
        previousVotingPaused: Boolean(prev.votingPaused),
        votingPaused: input.votingPaused,
        commissionRatePercent: input.commissionRatePercent,
      },
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  revalidatePlatformSettingsCache();

  return {
    commissionRatePercent: input.commissionRatePercent,
    votingPaused: input.votingPaused,
    maintenanceMessage: input.maintenanceMessage?.trim() || null,
    updatedAt: new Date().toISOString(),
    updatedBy: actor.uid,
  };
}
