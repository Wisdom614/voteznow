import type { z } from 'zod';

const FIELD_LABELS: Record<string, string> = {
  title: 'Competition title',
  slug: 'URL slug',
  description: 'Description',
  organizerName: 'Organiser name',
  template: 'Theme template',
  pricePerVoteFcfa: 'Price per vote',
  resultVisibility: 'Result visibility',
  commercialModel: 'Commercial model',
  votingStartsAt: 'Voting start date & time',
  closesAt: 'Closing date & time',
  coverImageUrl: 'Cover poster URL',
  heroVisualMode: 'Hero visual mode',
  logoMode: 'Logo style',
  logoUrl: 'Event logo URL',
  logoLetters: 'Logo letters',
  defaultLanguage: 'Default language',
  supportEmail: 'Support email',
  supportPhone: 'Support phone',
  applicationWhatsappPhone: 'Application WhatsApp number',
  applicantPhone: 'WhatsApp phone',
  applicantEmail: 'Email address',
  assignedNumber: 'Assigned voting number',
  rejectionReason: 'Rejection reason',
  amountFcfa: 'Withdrawal amount',
  phoneNumber: 'Mobile Money number',
  reauthIdToken: 'Password confirmation',
  settlementRef: 'Settlement reference',
  idempotencyKey: 'Request key',
  heroKicker: 'Hero kicker',
  ctaLabel: 'Vote button label',
  rules: 'Competition rules',
  name: 'Full name',
  number: 'Contestant number',
  category: 'Category',
  bio: 'Bio',
  city: 'City',
  tagline: 'Tagline',
  websiteUrl: 'Website link',
  color: 'Accent colour',
  photoUrl: 'Photo URL',
};

export interface FormattedValidationError {
  error: string;
  fieldErrors: Record<string, string>;
  issues: ReturnType<z.ZodError['flatten']>;
}

export function formatZodValidationError(
  zodError: z.ZodError,
  fallbackTitle: string,
): FormattedValidationError {
  const issues = zodError.flatten();
  const fieldErrors: Record<string, string> = {};

  for (const [key, messages] of Object.entries(issues.fieldErrors)) {
    if (Array.isArray(messages) && typeof messages[0] === 'string' && messages[0].trim()) {
      fieldErrors[key] = messages[0].trim();
    }
  }

  const entries = Object.entries(fieldErrors);
  if (entries.length === 0) {
    const formMsg = issues.formErrors[0]?.trim();
    return {
      error: formMsg || fallbackTitle,
      fieldErrors,
      issues,
    };
  }

  const preview = entries
    .slice(0, 3)
    .map(([field, message]) => `${FIELD_LABELS[field] ?? field}: ${message}`)
    .join(' ');
  const extra = entries.length > 3 ? ` (+${entries.length - 3} more)` : '';

  return {
    error: `${preview}${extra}`,
    fieldErrors,
    issues,
  };
}
