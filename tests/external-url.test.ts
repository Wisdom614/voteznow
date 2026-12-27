import { describe, expect, it } from 'vitest';
import {
  formatExternalUrlDisplay,
  getSafeExternalHref,
  normalizeAndValidateExternalUrl,
} from '../src/lib/security/external-url';

describe('external startup website URL security & formatting', () => {
  it('allows empty/null values as optional', () => {
    expect(normalizeAndValidateExternalUrl(null)).toEqual({
      valid: true,
      normalized: null,
      displayHost: null,
    });
    expect(normalizeAndValidateExternalUrl('   ')).toEqual({
      valid: true,
      normalized: null,
      displayHost: null,
    });
  });

  it('normalizes valid HTTPS links and bare domains', () => {
    expect(normalizeAndValidateExternalUrl('https://bueapay.cm/')).toEqual({
      valid: true,
      normalized: 'https://bueapay.cm',
      displayHost: 'bueapay.cm',
    });

    expect(normalizeAndValidateExternalUrl('bueapay.cm')).toEqual({
      valid: true,
      normalized: 'https://bueapay.cm',
      displayHost: 'bueapay.cm',
    });

    expect(normalizeAndValidateExternalUrl('www.bueapay.cm/demo?ref=cot')).toEqual({
      valid: true,
      normalized: 'https://www.bueapay.cm/demo?ref=cot',
      displayHost: 'bueapay.cm',
    });

    expect(getSafeExternalHref('https://github.com/cot-buea/agriscan')).toBe(
      'https://github.com/cot-buea/agriscan',
    );
  });

  it('formats visible destination strings cleanly', () => {
    expect(formatExternalUrlDisplay('https://www.bueapay.cm/')).toBe('bueapay.cm');
    expect(formatExternalUrlDisplay('https://github.com/cot-buea/agriscan/')).toBe(
      'github.com/cot-buea/agriscan',
    );
    expect(formatExternalUrlDisplay('javascript:alert(1)')).toBeNull();
  });

  it('blocks dangerous protocols and insecure http', () => {
    for (const bad of [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      'http://bueapay.cm',
      'ftp://files.bueapay.cm',
    ]) {
      const res = normalizeAndValidateExternalUrl(bad);
      expect(res.valid).toBe(false);
      expect(res.reason).toBe('protocol');
      expect(getSafeExternalHref(bad)).toBeNull();
    }
  });

  it('blocks userinfo spoofing, backslash confusion, whitespace, and oversized inputs', () => {
    expect(normalizeAndValidateExternalUrl('https://ubuea.cm@evil.com').valid).toBe(false);
    expect(normalizeAndValidateExternalUrl('https://safe.com\\@evil.com').valid).toBe(false);
    expect(normalizeAndValidateExternalUrl('https://safe.com/a b').valid).toBe(false);
    expect(
      normalizeAndValidateExternalUrl(`https://bueapay.cm/${'a'.repeat(2050)}`),
    ).toMatchObject({ valid: false, reason: 'too_long' });
  });

  it('blocks localhost, private IPs, IPv6, and non-443 ports', () => {
    for (const bad of [
      'https://localhost',
      'https://admin.localhost',
      'https://service.local',
      'https://127.0.0.1',
      'https://192.168.1.5',
      'https://169.254.169.254/latest/meta-data',
      'https://[::1]/test',
      'https://bueapay.cm:8443',
    ]) {
      const res = normalizeAndValidateExternalUrl(bad);
      expect(res.valid).toBe(false);
      expect(res.reason).toBe('unsafe_host');
    }
  });

  it('blocks IDN punycode and non-ASCII homograph phishing domains', () => {
    expect(normalizeAndValidateExternalUrl('https://xn--pple-43d.com')).toMatchObject({
      valid: false,
      reason: 'homograph',
    });
    // Cyrillic 'а' (U+0430) lookalike
    expect(normalizeAndValidateExternalUrl('https://\u0430pple.com')).toMatchObject({
      valid: false,
      reason: 'homograph',
    });
  });
});
