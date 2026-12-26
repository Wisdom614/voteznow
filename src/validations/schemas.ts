import { z } from 'zod';
import {
  detectCameroonCarrier,
  normalizeCameroonLocalPhone,
} from '@/lib/constants/cameroon-carriers';

export const eventTemplateSchema = z.enum([
  'royal',
  'spotlight',
  'champion',
  'campus',
  'prestige',
  'traditional',
  'church',
]);
export const eventHeroVisualModeSchema = z.enum(['stage', 'minimal', 'poster']);
export const eventLogoModeSchema = z.enum(['letter', 'image']);
export const eventDefaultLanguageSchema = z.enum(['auto', 'en', 'fr']);
export const votingModeSchema = z.enum(['paid']);
export const resultVisibilitySchema = z.enum(['live', 'hidden']);
export const commercialModelSchema = z.enum(['fixed_subscription', 'revenue_share']);
export const userRoleSchema = z.enum(['voter', 'contestant', 'organizer', 'super_admin']);
export const cloudinaryFolderSchema = z.enum(['events', 'contestants', 'profiles']);

export const createEventSchema = z.object({
  title: z.string().trim().min(3).max(120),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens.'),
  description: z.string().trim().min(10).max(1000),
  organizerName: z.string().trim().min(2).max(120),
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
  closesAt: z.string().datetime().optional().nullable(),
  coverImageUrl: z.string().url().optional().nullable(),
  heroVisualMode: eventHeroVisualModeSchema.default('stage'),
  logoMode: eventLogoModeSchema.default('letter'),
  logoUrl: z.string().url().optional().nullable(),
  logoLetters: z.string().trim().max(3).optional().nullable(),
  defaultLanguage: eventDefaultLanguageSchema.default('auto'),
  supportEmail: z.string().trim().email('Enter a valid support email.').optional().nullable(),
  supportPhone: z.string().trim().max(30).optional().nullable(),
  heroKicker: z.string().trim().max(60).optional().nullable(),
  ctaLabel: z.string().trim().max(40).optional().nullable(),
  rules: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
});

export const updateEventSchema = createEventSchema.partial().extend({
  published: z.boolean().optional(),
});

export const createContestantSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens.'),
  number: z.string().trim().min(1).max(10),
  category: z.string().trim().min(2).max(80),
  bio: z.string().trim().min(10).max(1000),
  city: z.string().trim().max(80).optional().nullable(),
  tagline: z.string().trim().max(160).optional().nullable(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a 6-digit hex code.')
    .default('#b76e59'),
  photoUrl: z.string().url().optional().nullable(),
  photoPublicId: z.string().trim().max(240).optional().nullable(),
  userId: z.string().trim().max(128).optional().nullable(),
});

export const updateContestantSchema = createContestantSchema.partial();

export const contestantSelfUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  city: z.string().trim().max(80).optional().nullable(),
  tagline: z.string().trim().max(160).optional().nullable(),
  bio: z.string().trim().min(10).max(1000).optional(),
  photoUrl: z.string().url().optional().nullable(),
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
  idempotencyKey: z.string().trim().min(8).max(128),
});

export const confirmSandboxVoteSchema = z.object({
  transactionId: z.string().trim().min(8).max(128),
});

export const payoutStatusSchema = z.enum(['pending', 'approved', 'settled', 'on_hold']);

export const createPayoutRequestSchema = z.object({
  eventId: z.string().min(1),
  amountFcfa: z.number().int().min(1000, 'Minimum payout request is 1,000 FCFA.'),
  channel: paymentMethodSchema,
  phoneNumber: z
    .string()
    .transform((val) => val.replace(/[\s+-]/g, '').replace(/^237/, ''))
    .refine((val) => /^6[0-9]{8}$/.test(val), {
      message: 'Enter a valid 9-digit Cameroon mobile number starting with 6.',
    }),
  accountName: z.string().trim().max(120).optional().nullable(),
  note: z.string().trim().max(200).optional().nullable(),
});

export const updatePayoutStatusSchema = z.object({
  status: payoutStatusSchema,
  note: z.string().trim().max(200).optional().nullable(),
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
