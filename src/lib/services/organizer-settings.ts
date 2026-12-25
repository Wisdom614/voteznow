import { FieldValue } from 'firebase-admin/firestore';
import type { z } from 'zod';
import type { ResultVisibility } from '@/types/domain';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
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

export async function getOrganizerSettings(
  uid: string,
  defaults: { organizationName?: string; contactEmail?: string } = {},
): Promise<OrganizerSettingsDoc> {
  const snap = await getFirebaseAdminFirestore().collection('organizerSettings').doc(uid).get();
  if (!snap.exists) {
    return {
      uid,
      organizationName: defaults.organizationName ?? 'My Organisation',
      organizationType: 'event_agency',
      city: '',
      contactEmail: defaults.contactEmail ?? '',
      whatsappPhone: '',
      payoutPhone: '',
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
    organizationName: String(data.organizationName ?? defaults.organizationName ?? ''),
    organizationType: VALID_ORG_TYPES.has(rawType) ? rawType : 'event_agency',
    city: String(data.city ?? ''),
    contactEmail: String(data.contactEmail ?? defaults.contactEmail ?? ''),
    whatsappPhone: String(data.whatsappPhone ?? ''),
    payoutPhone: String(data.payoutPhone ?? ''),
    payoutAccountName: String(data.payoutAccountName ?? ''),
    payoutChannel: data.payoutChannel === 'orange' ? 'orange' : 'mtn',
    defaultResultVisibility: data.defaultResultVisibility === 'hidden' ? 'hidden' : 'live',
    dailyDigest: Boolean(data.dailyDigest ?? true),
    payoutAlerts: Boolean(data.payoutAlerts ?? true),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function saveOrganizerSettings(
  uid: string,
  input: z.infer<typeof organizerSettingsSchema>,
): Promise<OrganizerSettingsDoc> {
  const db = getFirebaseAdminFirestore();
  const ref = db.collection('organizerSettings').doc(uid);
  const auditRef = db.collection('auditLogs').doc();

  await db.runTransaction(async (trx) => {
    trx.set(
      ref,
      {
        uid,
        ...input,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    trx.set(auditRef, {
      action: 'organizer.settings.updated',
      actorUid: uid,
      targetType: 'user',
      targetId: uid,
      details: { organizationName: input.organizationName, payoutChannel: input.payoutChannel },
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  return {
    uid,
    ...input,
    updatedAt: new Date().toISOString(),
  };
}
