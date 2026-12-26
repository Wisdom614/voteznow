import { describe, expect, it } from 'vitest';
import {
  buildApplicationWhatsappMessage,
  buildApprovalWhatsappMessage,
  buildWhatsappUrl,
  formatWhatsappNumber,
} from '@/lib/utils/whatsapp';
import { createApplicationSchema, reviewApplicationSchema } from '@/validations/schemas';

describe('WhatsApp handoff utilities', () => {
  it('formats Cameroon local and international numbers into digits-only format', () => {
    expect(formatWhatsappNumber('670 123 456')).toBe('237670123456');
    expect(formatWhatsappNumber('+237 6 70 12 34 56')).toBe('237670123456');
    expect(formatWhatsappNumber('00237690000111')).toBe('237690000111');
    expect(formatWhatsappNumber('123')).toBeNull();
    expect(formatWhatsappNumber('')).toBeNull();
    expect(formatWhatsappNumber(null)).toBeNull();
  });

  it('builds strictly encoded wa.me URLs with zero bracket placeholders', () => {
    const message = buildApplicationWhatsappMessage({
      locale: 'en',
      eventTitle: 'Miss & Master Fonakeukeu',
      applicantName: 'Amara Ngono',
      category: 'People’s Choice',
      city: 'Douala',
      refCode: 'APP-4F9A',
      reviewUrl: 'https://voteznow.vercel.app/organizer/events?tab=applications&event=evt1',
    });

    expect(message).toContain('APP-4F9A');
    expect(message).toContain('Amara Ngono');
    expect(message).not.toMatch(/\[.+\]/);

    const url = buildWhatsappUrl('+237 670 123 456', message);
    expect(url).toMatch(/^https:\/\/wa\.me\/237670123456\?text=/);
    expect(url).toContain(encodeURIComponent('APP-4F9A'));
  });

  it('builds localized French messages for applications and approvals', () => {
    const appMsg = buildApplicationWhatsappMessage({
      locale: 'fr',
      eventTitle: 'Concours Campus',
      applicantName: 'Brice Tchoupo',
      category: 'Talent',
      refCode: 'APP-12AB',
      reviewUrl: 'https://voteznow.vercel.app/organizer/events?tab=applications&event=evt2',
    });
    expect(appMsg).toContain('Référence : APP-12AB');

    const approvalMsg = buildApprovalWhatsappMessage({
      locale: 'fr',
      eventTitle: 'Concours Campus',
      applicantName: 'Brice Tchoupo',
      assignedNumber: '04',
      voteUrl: 'https://voteznow.vercel.app/vote/c04',
    });
    expect(approvalMsg).toContain('N° 04');
    expect(approvalMsg).toContain('https://voteznow.vercel.app/vote/c04');
  });
});

describe('application validation schemas', () => {
  it('accepts valid contestant applications with optional empty email', () => {
    const parsed = createApplicationSchema.safeParse({
      name: 'Amara Ngono',
      category: 'People’s Choice',
      city: 'Yaoundé',
      bio: 'Passionate about youth mentorship and community impact across Cameroon.',
      applicantPhone: '+237 670 123 456',
      applicantEmail: '',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.applicantEmail).toBeNull();
    }
  });

  it('rejects missing phone or short bio with clear messages', () => {
    const parsed = createApplicationSchema.safeParse({
      name: 'A',
      category: 'T',
      bio: 'Too short',
      applicantPhone: '123',
    });
    expect(parsed.success).toBe(false);
  });

  it('validates organizer approval and rejection payloads', () => {
    expect(
      reviewApplicationSchema.safeParse({ action: 'approve', assignedNumber: '05' }).success,
    ).toBe(true);
    expect(
      reviewApplicationSchema.safeParse({ action: 'reject', rejectionReason: 'Photo unclear' })
        .success,
    ).toBe(true);
    expect(reviewApplicationSchema.safeParse({ action: 'delete' }).success).toBe(false);
  });
});
