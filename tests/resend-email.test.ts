import { describe, expect, it } from 'vitest';
import {
  buildContactAdminAlertTemplate,
  buildContactConfirmationTemplate,
  buildPasswordResetTemplate,
  buildVerifyEmailTemplate,
  escapeHtml,
} from '@/lib/resend/templates';

const VENDOR_PATTERN = /\b(firebase|firestore|cloudinary|fapshi|resend|vercel)\b/i;

describe('transactional email templates', () => {
  it('escapes HTML injection payloads safely', () => {
    const escaped = escapeHtml('<script>alert("xss")</script> & \'test\'');
    expect(escaped).not.toContain('<script>');
    expect(escaped).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;');
  });

  it('builds bilingual verify email templates with plain-text fallback and Krenux credit', () => {
    const en = buildVerifyEmailTemplate({
      name: 'Besong Wisdom',
      verifyUrl: 'https://vote.krenux.com/verify?code=abc123',
      locale: 'en',
    });
    const fr = buildVerifyEmailTemplate({
      name: 'Besong Wisdom',
      verifyUrl: 'https://vote.krenux.com/verify?code=abc123',
      locale: 'fr',
    });

    for (const tpl of [en, fr]) {
      expect(tpl.subject.length).toBeGreaterThan(10);
      expect(tpl.html).toContain('https://vote.krenux.com/verify?code=abc123');
      expect(tpl.text).toContain('https://vote.krenux.com/verify?code=abc123');
      expect(tpl.html).toContain('vote@krenux.com');
      expect(tpl.html).toContain('Krenux');
      expect(tpl.text).toContain('Krenux');
      expect(VENDOR_PATTERN.test(tpl.html)).toBe(false);
      expect(VENDOR_PATTERN.test(tpl.text)).toBe(false);
    }
  });

  it('builds bilingual password reset templates with plain-text fallback', () => {
    const en = buildPasswordResetTemplate({
      resetUrl: 'https://vote.krenux.com/reset?oob=xyz',
      locale: 'en',
    });
    const fr = buildPasswordResetTemplate({
      resetUrl: 'https://vote.krenux.com/reset?oob=xyz',
      locale: 'fr',
    });

    for (const tpl of [en, fr]) {
      expect(tpl.html).toContain('https://vote.krenux.com/reset?oob=xyz');
      expect(tpl.text).toContain('https://vote.krenux.com/reset?oob=xyz');
      expect(VENDOR_PATTERN.test(tpl.html)).toBe(false);
    }
  });

  it('escapes user-submitted content in contact confirmation and admin alert emails', () => {
    const confirmation = buildContactConfirmationTemplate({
      name: '<b>Amara</b>',
      inquiryId: 'inq_123456789',
      topic: 'host_event',
      locale: 'en',
    });
    expect(confirmation.html).not.toContain('<b>Amara</b>');
    expect(confirmation.html).toContain('&lt;b&gt;Amara&lt;/b&gt;');
    expect(confirmation.text).toContain('inq_123456789');

    const alert = buildContactAdminAlertTemplate({
      inquiryId: 'inq_123456789',
      name: 'Amara <script>x</script>',
      email: 'amara@example.com',
      phone: '+237677120450',
      topic: 'host_event',
      eventDate: '2027-02-14',
      message: 'Line 1\n<img src=x onerror=alert(1)>',
    });
    expect(alert.html).not.toContain('<script>');
    expect(alert.html).not.toContain('<img src=x');
    expect(alert.html).toContain('Line 1<br />&lt;img');
    expect(alert.text).toContain('amara@example.com');
  });
});
