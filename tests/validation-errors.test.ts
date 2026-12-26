import { describe, expect, it } from 'vitest';
import { formatZodValidationError } from '../src/validations/format';
import { createEventSchema } from '../src/validations/schemas';

describe('event validation error formatting', () => {
  it('flags a 1-letter slug and short description with exact field errors', () => {
    const parsed = createEventSchema.safeParse({
      title: 'Best computer engineering student',
      slug: 'c',
      organizerName: 'Nellyvon',
      description: 'Short',
      template: 'campus',
      pricePerVoteFcfa: 100,
    });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const formatted = formatZodValidationError(
        parsed.error,
        'Please review the highlighted event details.',
      );
      expect(formatted.fieldErrors.slug).toContain('at least 3 characters');
      expect(formatted.fieldErrors.description).toContain('at least 10 characters');
      expect(formatted.error).toContain('URL slug:');
      expect(formatted.error).toContain('Description:');
    }
  });

  it('flags invalid supportEmail and heroKicker length cleanly', () => {
    const parsed = createEventSchema.safeParse({
      title: 'Best computer engineering student',
      slug: 'best-ce-student',
      organizerName: 'Nellyvon',
      description: 'Celebrating the brightest computer engineering minds.',
      supportEmail: 'not-an-email',
      heroKicker: 'x'.repeat(65),
    });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const formatted = formatZodValidationError(parsed.error, 'Invalid');
      expect(formatted.fieldErrors.supportEmail).toBe('Enter a valid support email.');
      expect(formatted.fieldErrors.heroKicker).toBe('Hero kicker cannot exceed 60 characters.');
    }
  });

  it('accepts a complete full event creation payload with all fields', () => {
    const parsed = createEventSchema.safeParse({
      title: 'Best computer engineering student',
      slug: 'best-computer-engineering-student',
      organizerName: 'Nellyvon',
      description: 'Celebrating the brightest computer engineering minds across campus.',
      template: 'campus',
      heroVisualMode: 'stage',
      heroKicker: 'Engineering Week 2026',
      ctaLabel: 'Vote now',
      defaultLanguage: 'auto',
      votingMode: 'paid',
      pricePerVoteFcfa: 100,
      resultVisibility: 'live',
      commercialModel: 'revenue_share',
      closesAt: '2027-01-31T22:59:00.000Z',
      logoMode: 'letter',
      logoUrl: null,
      logoLetters: 'BCE',
      coverImageUrl: null,
      supportEmail: 'hello@nellyvon.cm',
      supportPhone: '+237 670 000 000',
      rules: ['One vote costs 100 FCFA.', 'Voting closes on January 31.'],
    });

    expect(parsed.success).toBe(true);
  });
});
