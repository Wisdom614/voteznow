import { z } from 'zod';
import { isAllowedCloudinaryImageUrl } from '@/lib/cloudinary/url';
import { normalizeAndValidateExternalUrl } from '@/lib/security/external-url';
import {
  detectCameroonCarrier,
  normalizeCameroonLocalPhone,
} from '@/lib/constants/cameroon-carriers';

const externalWebsiteUrlSchema = z.preprocess(
  (val) => {
    if (val == null) return null;
    if (typeof val !== 'string') return val;
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  },
  z
    .string()
    .nullable()
    .optional()
    .superRefine((val, ctx) => {
      if (!val) return;
      const result = normalizeAndValidateExternalUrl(val);
      if (!result.valid) {
        const message =
          result.reason === 'protocol'
            ? 'Please use a secure https:// website link.'
            : result.reason === 'homograph'
              ? 'Internationalised or lookalike domains are not permitted.'
              : result.reason === 'too_long'
                ? 'Website link is too long (max 2,048 characters).'
                : 'Enter a valid public website URL (e.g. https://yourstartup.cm).';
        ctx.addIssue({ code: z.ZodIssueCode.custom, message });
      }
    })
    .transform((val) => {
      if (!val) return null;
      return normalizeAndValidateExternalUrl(val).normalized;
    }),
);

function cloudinaryImageUrlSchema(message: string) {
  return z
    .string()
    .trim()
    .url(message)
    .refine((val) => isAllowedCloudinaryImageUrl(val), {
      message: 'Image must be a valid uploaded VotezNow HTTPS URL.',
    });
}

const safeKeySchema = (message: string) =>
  z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{8,128}$/, message);

export const eventTemplateSchema = z.enum([
  'royal',
  'spotlight',
  'champion',
  'campus',
  'prestige',
  'traditional',
  'church',
  'startup',
]);

export const eventColorPaletteSchema = z.object({
  mode: z.enum(['template', 'custom']),
  primary: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Enter a valid hex color (e.g. #123c8a).'),
  accent: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Enter a valid hex color (e.g. #eab308).'),
});
export const eventHeroVisualModeSchema = z.enum(['stage', 'minimal', 'poster']);
export const eventLogoModeSchema = z.enum(['letter', 'image']);
export const eventDefaultLanguageSchema = z.enum(['auto', 'en', 'fr']);
export const contestantRegistrationModeSchema = z.enum(['manual', 'self_apply']);
export const votingModeSchema = z.enum(['paid']);
export const resultVisibilitySchema = z.enum(['live', 'hidden']);
export const commercialModelSchema = z.enum(['fixed_subscription', 'revenue_share']);
export const userRoleSchema = z.enum(['voter', 'contestant', 'organizer', 'super_admin']);
export const cloudinaryFolderSchema = z.enum(['events', 'contestants', 'profiles', 'applications']);

const baseEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Competition title must be at least 3 characters.')
    .max(120, 'Competition title cannot exceed 120 characters.'),
  slug: z
    .string()
    .trim()
    .min(3, 'URL slug must be at least 3 characters (e.g. best-ce-student).')
    .max(80, 'URL slug cannot exceed 80 characters.')
    .regex(/^[a-z0-9-]+$/, 'URL slug may only contain lowercase letters, numbers, and hyphens.'),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters.')
    .max(1000, 'Description cannot exceed 1,000 characters.'),
  organizerName: z
    .string()
    .trim()
    .min(2, 'Organiser / presenter name must be at least 2 characters.')
    .max(120, 'Organiser name cannot exceed 120 characters.'),
  template: eventTemplateSchema.default('royal'),
  votingMode: votingModeSchema.default('paid'),
  pricePerVoteFcfa: z
    .number()
    .int('Price per vote must be a whole FCFA amount.')
    .min(10, 'Minimum price per vote is 10 FCFA.')
    .max(100000, 'Maximum price per vote is 100,000 FCFA.')
    .default(100),
  resultVisibility: resultVisibilitySchema.default('live'),
  commercialModel: commercialModelSchema.default('revenue_share'),
  votingStartsAt: z
    .string()
    .datetime('Enter a valid start date and time.')
    .optional()
    .nullable(),
  votingPaused: z.boolean().optional(),
  closesAt: z.string().datetime('Enter a valid closing date and time.').optional().nullable(),
  coverImageUrl: cloudinaryImageUrlSchema('Cover poster must be a valid image URL.')
    .optional()
    .nullable(),
  heroVisualMode: eventHeroVisualModeSchema.default('stage'),
  logoMode: eventLogoModeSchema.default('letter'),
  logoUrl: cloudinaryImageUrlSchema('Logo must be a valid image URL.')
    .optional()
    .nullable(),
  logoLetters: z
    .string()
    .trim()
    .max(3, 'Logo letters can be at most 3 characters.')
    .optional()
    .nullable(),
  defaultLanguage: eventDefaultLanguageSchema.default('auto'),
  supportEmail: z.string().trim().email('Enter a valid support email.').optional().nullable(),
  supportPhone: z
    .string()
    .trim()
    .max(30, 'Support phone cannot exceed 30 characters.')
    .optional()
    .nullable(),
  contestantRegistrationMode: contestantRegistrationModeSchema.default('manual'),
  applicationWhatsappPhone: z
    .string()
    .trim()
    .max(30, 'WhatsApp phone cannot exceed 30 characters.')
    .optional()
    .nullable(),
  heroKicker: z
    .string()
    .trim()
    .max(60, 'Hero kicker cannot exceed 60 characters.')
    .optional()
    .nullable(),
  ctaLabel: z
    .string()
    .trim()
    .max(40, 'Vote button label cannot exceed 40 characters.')
    .optional()
    .nullable(),
  colorPalette: eventColorPaletteSchema.optional().nullable(),
  rules: z
    .array(z.string().trim().min(1).max(200, 'Each rule cannot exceed 200 characters.'))
    .max(12, 'You can add up to 12 rules.')
    .default([]),
});

function refineEventSchedule(
  val: { votingStartsAt?: string | null; closesAt?: string | null },
  ctx: z.RefinementCtx,
) {
  if (!val.votingStartsAt || !val.closesAt) return;
  const startMs = Date.parse(val.votingStartsAt);
  const closeMs = Date.parse(val.closesAt);
  if (Number.isFinite(startMs) && Number.isFinite(closeMs) && startMs >= closeMs) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['votingStartsAt'],
      message: 'Voting start date must be earlier than the closing date.',
    });
  }
}

export const createEventSchema = baseEventSchema.superRefine(refineEventSchedule);

export const updateEventSchema = baseEventSchema
  .partial()
  .extend({
    published: z.boolean().optional(),
  })
  .superRefine(refineEventSchedule);

export const createContestantSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100, 'Full name cannot exceed 100 characters.'),
  slug: z
    .string()
    .trim()
    .min(2, 'Contestant URL slug must be at least 2 characters.')
    .max(80, 'Contestant URL slug cannot exceed 80 characters.')
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens.'),
  number: z
    .string()
    .trim()
    .min(1, 'Contestant number is required.')
    .max(10, 'Contestant number cannot exceed 10 characters.'),
  category: z
    .string()
    .trim()
    .min(2, 'Category must be at least 2 characters.')
    .max(80, 'Category cannot exceed 80 characters.'),
  bio: z
    .string()
    .trim()
    .min(10, 'Bio must be at least 10 characters.')
    .max(1000, 'Bio cannot exceed 1,000 characters.'),
  city: z.string().trim().max(80, 'City cannot exceed 80 characters.').optional().nullable(),
  tagline: z
    .string()
    .trim()
    .max(160, 'Tagline cannot exceed 160 characters.')
    .optional()
    .nullable(),
  websiteUrl: externalWebsiteUrlSchema,
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a 6-digit hex code.')
    .default('#b76e59'),
  photoUrl: cloudinaryImageUrlSchema('Photo must be a valid image URL.')
    .optional()
    .nullable(),
  photoPublicId: z.string().trim().max(240).optional().nullable(),
  userId: z.string().trim().max(128).optional().nullable(),
});

export const updateContestantSchema = createContestantSchema.partial();

export const createApplicationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100, 'Full name cannot exceed 100 characters.'),
  category: z
    .string()
    .trim()
    .min(2, 'Category must be at least 2 characters.')
    .max(80, 'Category cannot exceed 80 characters.'),
  city: z.string().trim().max(80, 'City cannot exceed 80 characters.').optional().nullable(),
  tagline: z
    .string()
    .trim()
    .max(160, 'Tagline cannot exceed 160 characters.')
    .optional()
    .nullable(),
  websiteUrl: externalWebsiteUrlSchema,
  bio: z
    .string()
    .trim()
    .min(10, 'Bio must be at least 10 characters.')
    .max(1000, 'Bio cannot exceed 1,000 characters.'),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a 6-digit hex code.')
    .default('#b76e59'),
  photoUrl: cloudinaryImageUrlSchema('Photo must be a valid image URL.')
    .optional()
    .nullable(),
  photoPublicId: z.string().trim().max(240).optional().nullable(),
  applicantPhone: z
    .string()
    .trim()
    .min(8, 'Enter a valid WhatsApp phone number.')
    .max(30, 'WhatsApp phone cannot exceed 30 characters.'),
  applicantEmail: z
    .preprocess(
      (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
      z.string().trim().email('Enter a valid email address.').max(120).nullable().optional(),
    ),
});

export const reviewApplicationSchema = z.object({
  action: z.enum(['approve', 'reject']),
  assignedNumber: z
    .string()
    .trim()
    .min(1, 'Voting number is required.')
    .max(10, 'Voting number cannot exceed 10 characters.')
    .optional(),
  rejectionReason: z
    .string()
    .trim()
    .max(240, 'Rejection reason cannot exceed 240 characters.')
    .optional()
    .nullable(),
});

export const contestantSelfUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  city: z.string().trim().max(80).optional().nullable(),
  tagline: z.string().trim().max(160).optional().nullable(),
  websiteUrl: externalWebsiteUrlSchema,
  bio: z.string().trim().min(10).max(1000).optional(),
  photoUrl: cloudinaryImageUrlSchema('Photo must be a valid image URL.')
    .optional()
    .nullable(),
  photoPublicId: z.string().trim().max(240).optional().nullable(),
});

export const updateUserRoleSchema = z.object({
  uid: z.string().min(1),
  role: userRoleSchema,
});

export const cloudinarySignSchema = z.object({
  folder: cloudinaryFolderSchema,
  publicIdPrefix: z
    .string()
    .trim()
    .max(60)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional(),
});

export const paymentMethodSchema = z.enum(['mtn', 'orange']);

export const initializeVoteSchema = z.object({
  eventId: z.string().min(1),
  contestantId: z.string().min(1),
  voteCount: z
    .number()
    .int('Vote count must be a whole number.')
    .min(1, 'Enter at least 1 vote.')
    .max(10000, 'Maximum 10,000 votes per order.'),
  phoneNumber: z
    .string()
    .transform((val) => normalizeCameroonLocalPhone(val))
    .refine((val) => /^6[0-9]{8}$/.test(val), {
      message: 'Enter a valid 9-digit Cameroon number starting with 6 (without 237).',
    })
    .refine((val) => detectCameroonCarrier(val) !== null, {
      message:
        'Enter an MTN MoMo (67X, 650–654, 680–683) or Orange Money (69X, 655–659, 686–689) number.',
    }),
  voterName: z.string().trim().max(80).optional().nullable(),
  idempotencyKey: safeKeySchema('Invalid request key.'),
});

export const confirmSandboxVoteSchema = z.object({
  transactionId: safeKeySchema('A valid transactionId is required.'),
});

export const payoutStatusSchema = z.enum([
  'pending',
  'approved',
  'processing',
  'settled',
  'failed',
  'rejected',
  'on_hold',
]);

export const createPayoutRequestSchema = z
  .object({
    eventId: z.string().min(1, 'Select an event.'),
    amountFcfa: z
      .number()
      .int('Withdrawal amount must be a whole FCFA figure.')
      .min(1000, 'Minimum payout request is 1,000 FCFA.')
      .max(500000, 'Maximum 500,000 FCFA per withdrawal request.'),
    channel: paymentMethodSchema,
    phoneNumber: z
      .string()
      .transform((val) => normalizeCameroonLocalPhone(val))
      .refine((val) => /^6[0-9]{8}$/.test(val), {
        message: 'Enter a valid 9-digit Cameroon mobile number starting with 6 (without 237).',
      })
      .refine((val) => detectCameroonCarrier(val) !== null, {
        message:
          'Enter an MTN MoMo (67X, 650–654, 680–683) or Orange Money (69X, 655–659, 686–689) number.',
      }),
    accountName: z.string().trim().max(120).optional().nullable(),
    note: z.string().trim().max(200).optional().nullable(),
    idempotencyKey: safeKeySchema('Missing or invalid withdrawal request key.'),
    reauthIdToken: z
      .string()
      .trim()
      .min(20, 'Please confirm your password to authorise this withdrawal.'),
  })
  .superRefine((val, ctx) => {
    const carrier = detectCameroonCarrier(val.phoneNumber);
    if (carrier && carrier !== val.channel) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['phoneNumber'],
        message:
          val.channel === 'mtn'
            ? 'This phone number belongs to Orange Money, not MTN MoMo.'
            : 'This phone number belongs to MTN MoMo, not Orange Money.',
      });
    }
  });

export const adminPayoutActionSchema = z
  .object({
    action: z.enum([
      'approve',
      'hold',
      'reject',
      'settle_manual',
      'disburse_fapshi',
      'sync_fapshi',
    ]),
    settlementRef: z
      .string()
      .trim()
      .min(3, 'Enter the Mobile Money transaction reference.')
      .max(120)
      .optional(),
    note: z.string().trim().max(240).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.action === 'settle_manual' && !val.settlementRef?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['settlementRef'],
        message: 'Enter the Mobile Money / Orange Money transaction reference.',
      });
    }
  });

export const updatePayoutStatusSchema = z.object({
  status: payoutStatusSchema,
  note: z.string().trim().max(240).optional().nullable(),
});

export const organizationTypeSchema = z.enum([
  'event_agency',
  'school_campus',
  'media_brand',
  'association',
  'individual',
]);

export const organizerSettingsSchema = z.object({
  organizationName: z.string().trim().min(2).max(120),
  organizationType: organizationTypeSchema.default('event_agency'),
  city: z.string().trim().max(80).default(''),
  contactEmail: z.string().trim().email('Enter a valid contact email.'),
  whatsappPhone: z.string().trim().max(30).default(''),
  payoutPhone: z.string().trim().max(30),
  payoutAccountName: z.string().trim().max(120).default(''),
  payoutChannel: paymentMethodSchema,
  defaultResultVisibility: resultVisibilitySchema,
  dailyDigest: z.boolean(),
  payoutAlerts: z.boolean(),
});

export const platformSettingsSchema = z.object({
  commissionRatePercent: z
    .number()
    .min(0, 'Commission rate cannot be negative.')
    .max(50, 'Commission rate cannot exceed 50%.'),
  votingPaused: z.boolean(),
  maintenanceMessage: z.string().trim().max(200).optional().nullable(),
});

export const winnerDisplayModeSchema = z.enum(['podium', 'champion']);

export const eventWinnersActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('pause_voting'),
    votingStartsAt: z
      .string()
      .datetime('Enter a valid start date and time.')
      .optional()
      .nullable(),
  }),
  z.object({
    action: z.literal('resume_voting'),
  }),
  z.object({
    action: z.literal('close_voting'),
  }),
  z.object({
    action: z.literal('reopen_voting'),
  }),
  z.object({
    action: z.literal('announce_winners'),
    note: z
      .string()
      .trim()
      .max(400, 'Announcement note cannot exceed 400 characters.')
      .optional()
      .nullable(),
    displayMode: winnerDisplayModeSchema.default('podium'),
  }),
  z.object({
    action: z.literal('update_announcement'),
    note: z
      .string()
      .trim()
      .max(400, 'Announcement note cannot exceed 400 characters.')
      .optional()
      .nullable(),
    displayMode: winnerDisplayModeSchema.default('podium'),
  }),
  z.object({
    action: z.literal('retract_announcement'),
  }),
]);

export const contactTopicSchema = z.enum(['host_event', 'voter_support', 'partnership', 'other']);

export const contactInquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  phone: z.string().trim().max(30).optional().nullable(),
  topic: contactTopicSchema.default('host_event'),
  eventDate: z.string().trim().max(40).optional().nullable(),
  message: z
    .string()
    .trim()
    .min(10, 'Please share a few details (at least 10 characters).')
    .max(2000),
});

export const disputeCategorySchema = z.enum([
  'missing_votes',
  'double_charge',
  'payout_issue',
  'fraud_report',
  'other',
]);

export const disputeStatusSchema = z.enum([
  'open',
  'investigating',
  'resolved',
  'rejected',
]);

export const disputeResolutionSchema = z.enum([
  'votes_credited',
  'already_fulfilled',
  'provider_failed',
  'refund_guided',
  'payout_adjusted',
  'invalid_claim',
  'other',
]);

export const createDisputeSchema = z.object({
  category: disputeCategorySchema,
  subject: z
    .string()
    .trim()
    .min(3, 'Please provide a short subject (at least 3 characters).')
    .max(140, 'Subject cannot exceed 140 characters.'),
  description: z
    .string()
    .trim()
    .min(5, 'Please describe the dispute (at least 5 characters).')
    .max(1500, 'Description cannot exceed 1,500 characters.'),
  eventId: z.string().trim().max(128).optional().nullable(),
  transactionId: z.string().trim().max(128).optional().nullable(),
  payoutId: z.string().trim().max(128).optional().nullable(),
  phoneLast4: z
    .union([
      z.string().trim().regex(/^\d{4}$/, 'Enter exactly 4 digits.'),
      z.literal(''),
      z.null(),
    ])
    .optional(),
  reporterName: z.string().trim().max(100).optional().nullable(),
  reporterContact: z.string().trim().max(160).optional().nullable(),
});

export const updateDisputeSchema = z.object({
  status: disputeStatusSchema.optional(),
  resolution: disputeResolutionSchema.nullable().optional(),
  resolutionNote: z
    .string()
    .trim()
    .max(1000, 'Resolution note cannot exceed 1,000 characters.')
    .nullable()
    .optional(),
});

export const adminUserActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('suspend'),
    reason: z
      .string()
      .trim()
      .max(300, 'Suspension reason cannot exceed 300 characters.')
      .optional()
      .nullable(),
  }),
  z.object({
    action: z.literal('unsuspend'),
  }),
  z.object({
    action: z.literal('revoke_sessions'),
  }),
]);
