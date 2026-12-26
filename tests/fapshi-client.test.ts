import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import {
  extractFapshiWebhookSecret,
  FAPSHI_MIN_AMOUNT_FCFA,
  verifyFapshiWebhookSignature,
} from '../src/lib/fapshi/client';

describe('fapshi webhook helpers', () => {
  const originalSecret = process.env.FAPSHI_WEBHOOK_SECRET;

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.FAPSHI_WEBHOOK_SECRET;
    } else {
      process.env.FAPSHI_WEBHOOK_SECRET = originalSecret;
    }
  });

  it('enforces the official 100 FCFA minimum amount', () => {
    expect(FAPSHI_MIN_AMOUNT_FCFA).toBe(100);
  });

  it('reads x-wh-secret before legacy webhook headers', () => {
    const headers = new Headers({
      'x-wh-secret': 'official-secret',
      'x-fapshi-signature': 'legacy-sig',
      'x-webhook-signature': 'fallback-sig',
    });
    expect(extractFapshiWebhookSecret(headers)).toBe('official-secret');

    const legacy = new Headers({ 'x-fapshi-signature': 'legacy-sig' });
    expect(extractFapshiWebhookSecret(legacy)).toBe('legacy-sig');

    expect(extractFapshiWebhookSecret(new Headers())).toBeNull();
  });

  it('verifies plain-text x-wh-secret and HMAC-SHA256 hex digest safely', () => {
    process.env.FAPSHI_WEBHOOK_SECRET = 'whsec_test_12345';
    const rawBody = JSON.stringify({ status: 'SUCCESSFUL', externalId: 'tx-1' });
    const hmac = createHmac('sha256', 'whsec_test_12345').update(rawBody).digest('hex');

    expect(verifyFapshiWebhookSignature(rawBody, 'whsec_test_12345')).toBe(true);
    expect(verifyFapshiWebhookSignature(rawBody, hmac)).toBe(true);
    expect(verifyFapshiWebhookSignature(rawBody, 'wrong-secret')).toBe(false);
    expect(verifyFapshiWebhookSignature(rawBody, null)).toBe(false);
  });

  it('rejects verification when FAPSHI_WEBHOOK_SECRET is unset', () => {
    delete process.env.FAPSHI_WEBHOOK_SECRET;
    expect(verifyFapshiWebhookSignature('{}', 'anything')).toBe(false);
  });
});
