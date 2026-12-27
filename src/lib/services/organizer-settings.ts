import { FieldValue } from 'firebase-admin/firestore';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { z } from 'zod';
import type { ResultVisibility } from '@/types/domain';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import {
  USER_PROFILE_TAG,
  revalidateUserProfileCache,
} from '@/lib/services/public-cache';
import type { organizationTypeSchema, organizerSettingsSchema } from '@/validations/schemas';
import type { PaymentMethod } from './voting';

export type OrganizationType = z.infer<typeof organizationTypeSchema>;

const VALID_ORG_TYPES = new Set<OrganizationType>([
  'event_agency',
  'school_campus',
  'media_brand',
  'association',
  'individual',
]);

export interface OrganizerSettingsDoc {
  uid: string;
  organizationName: string;
  organizationType: OrganizationType;
  city: string;
  contactEmail: string;
  whatsappPhone: string;
  payoutPhone: string;
  payoutPhoneChangedAt: string | null;
  payoutAccountName: string;
  payoutChannel: PaymentMethod;
  defaultResultVisibility: ResultVisibility;
  dailyDigest: boolean;
  payoutAlerts: boolean;
  updatedAt: string | null;
}

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return (value.toDate() as Date).toISOString();
  }
  return null;
}

const loadOrganizerSettingsCached = unstable_cache(
  async (
    uid: string,
    defaultOrgName: string,
    defaultEmail: string,
  ): Promise<OrganizerSettingsDoc> => {
    const snap = await getFirebaseAdminFirestore().collection('organizerSettings').doc(uid).get();
    if (!snap.exists) {
      return {
        uid,
        organizationName: defaultOrgName || 'My Organisation',
        organizationType: 'event_agency',
        city: '',
        contactEmail: defaultEmail,
        whatsappPhone: '',
        payoutPhone: '',
        payoutPhoneChangedAt: null,
        payoutAccountName: '',
        payoutChannel: 'mtn',
        defaultResultVisibility: 'live',
        dailyDigest: true,
        payoutAlerts: true,
        updatedAt: null,
      };
    }

    const data = snap.data() as Record<string, unknown>;
    const rawType = String(data.organizationType ?? 'event_agency') as OrganizationType;
    return {
      uid,
      organizationName: String(data.organizationName ?? defaultOrgName ?? ''),
      organizationType: VALID_ORG_TYPES.has(rawType) ? rawType : 'event_agency',
      city: String(data.city ?? ''),
      contactEmail: String(data.contactEmail ?? defaultEmail ?? ''),
      whatsappPhone: String(data.whatsappPhone ?? ''),
      payoutPhone: String(data.payoutPhone ?? ''),
      payoutPhoneChangedAt: toIso(data.payoutPhoneChangedAt),
      payoutAccountName: String(data.payoutAccountName ?? ''),
      payoutChannel: data.payoutChannel === 'orange' ? 'orange' : 'mtn',
      defaultResultVisibility: data.defaultResultVisibility === 'hidden' ? 'hidden' : 'live',
      dailyDigest: Boolean(data.dailyDigest ?? true),
      payoutAlerts: Boolean(data.payoutAlerts ?? true),
      updatedAt: toIso(data.updatedAt),
    };
  },
  ['organizer-settings'],
  { revalidate: 300, tags: [USER_PROFILE_TAG] },
);

export const getOrganizerSettings = cache(
  async (
    uid: string,
    defaults: { organizationName?: string; contactEmail?: string } = {},
  ): Promise<OrganizerSettingsDoc> => {
    return loadOrganizerSettingsCached(
      uid,
      defaults.organizationName ?? 'My Organisation',
      defaults.contactEmail ?? '',
    );
  },
);

function digitsOnly(value: string): string {
  return value.replace(/\D+/g, '').replace(/^237/, '');
}

export async function saveOrganizerSettings(
  uid: string,
  input: z.infer<typeof organizerSettingsSchema>,
): Promise<OrganizerSettingsDoc> {
  const db = getFirebaseAdminFirestore();
  const ref = db.collection('organizerSettings').doc(uid);
  const auditRef = db.collection('auditLogs').doc();
  let phoneChanged = false;
  let existingChangedAt: string | null = null;

  await db.runTransaction(async (trx) => {
    const prevSnap = await trx.get(ref);
    const prevData = prevSnap.exists ? (prevSnap.data() as Record<string, unknown>) : {};
    const prevPhone = digitsOnly(String(prevData.payoutPhone ?? ''));
    const nextPhone = digitsOnly(input.payoutPhone ?? '');
    existingChangedAt = toIso(prevData.payoutPhoneChangedAt);
    phoneChanged = Boolean(prevPhone && nextPhone && prevPhone !== nextPhone);

    const payload: Record<string, unknown> = {
      uid,
      ...input,
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (phoneChanged) {
      payload.payoutPhoneChangedAt = FieldValue.serverTimestamp();
    }

    trx.set(ref, payload, { merge: true });
    trx.set(auditRef, {
      action: phoneChanged ? 'organizer.payout_phone.changed' : 'organizer.settings.updated',
      actorUid: uid,
      targetType: 'user',
      targetId: uid,
      details: {
        organizationName: input.organizationName,
        payoutChannel: input.payoutChannel,
        payoutPhoneChanged: phoneChanged,
        payoutPhoneLast4: nextPhone.slice(-4) || null,
      },
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  revalidateUserProfileCache();

  return {
    uid,
    ...input,
    payoutPhoneChangedAt: phoneChanged ? new Date().toISOString() : existingChangedAt,
    updatedAt: new Date().toISOString(),
  };
}
