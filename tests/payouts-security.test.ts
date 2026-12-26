import { describe, expect, it } from 'vitest';
import {
  isReservedPayoutStatus,
  isTransitionAllowed,
  maskCameroonPhone,
} from '@/lib/services/payout-helpers';
import { adminPayoutActionSchema, createPayoutRequestSchema } from '@/validations/schemas';

describe('payout state machine & masking', () => {
  it('allows valid forward transitions and blocks terminal reversals', () => {
    expect(isTransitionAllowed('pending', 'approved')).toBe(true);
    expect(isTransitionAllowed('pending', 'processing')).toBe(true);
    expect(isTransitionAllowed('pending', 'settled')).toBe(true);
    expect(isTransitionAllowed('approved', 'processing')).toBe(true);
    expect(isTransitionAllowed('processing', 'settled')).toBe(true);
    expect(isTransitionAllowed('processing', 'failed')).toBe(true);

    // Anti-double-pay & immutability
    expect(isTransitionAllowed('processing', 'processing')).toBe(false);
    expect(isTransitionAllowed('settled', 'pending')).toBe(false);
    expect(isTransitionAllowed('settled', 'processing')).toBe(false);
    expect(isTransitionAllowed('settled', 'rejected')).toBe(false);
    expect(isTransitionAllowed('rejected', 'approved')).toBe(false);
    expect(isTransitionAllowed('failed', 'settled')).toBe(false);
  });

  it('reserves balance for active payouts and releases rejected/failed ones', () => {
    expect(isReservedPayoutStatus('pending')).toBe(true);
    expect(isReservedPayoutStatus('approved')).toBe(true);
    expect(isReservedPayoutStatus('processing')).toBe(true);
    expect(isReservedPayoutStatus('on_hold')).toBe(true);
    expect(isReservedPayoutStatus('rejected')).toBe(false);
    expect(isReservedPayoutStatus('failed')).toBe(false);
    expect(isReservedPayoutStatus('settled')).toBe(false);
  });

  it('masks Cameroon Mobile Money numbers cleanly', () => {
    expect(maskCameroonPhone('670123456')).toBe('670 ••• 456');
    expect(maskCameroonPhone('+237 690 111 222')).toBe('690 ••• 222');
    expect(maskCameroonPhone('')).toBe('••• ••• •••');
  });
});

describe('payout validation schemas', () => {
  const validPayload = {
    eventId: 'evt-1',
    amountFcfa: 25000,
    channel: 'mtn' as const,
    phoneNumber: '670123456',
    accountName: 'Besong Wisdom',
    idempotencyKey: '11111111-2222-3333-4444-555555555555',
    reauthIdToken: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.dummy-token-value',
  };

  it('accepts valid step-up payout requests', () => {
    const res = createPayoutRequestSchema.safeParse(validPayload);
    expect(res.success).toBe(true);
  });

  it('enforces 1,000–500,000 FCFA limits and step-up reauth token', () => {
    expect(createPayoutRequestSchema.safeParse({ ...validPayload, amountFcfa: 500 }).success).toBe(
      false,
    );
    expect(
      createPayoutRequestSchema.safeParse({ ...validPayload, amountFcfa: 600_000 }).success,
    ).toBe(false);
    expect(
      createPayoutRequestSchema.safeParse({ ...validPayload, reauthIdToken: '' }).success,
    ).toBe(false);
    expect(
      createPayoutRequestSchema.safeParse({ ...validPayload, idempotencyKey: 'short' }).success,
    ).toBe(false);
    expect(
      createPayoutRequestSchema.safeParse({ ...validPayload, phoneNumber: '610123456' }).success,
    ).toBe(false);
  });

  it('requires settlement reference for manual settlement actions', () => {
    expect(adminPayoutActionSchema.safeParse({ action: 'settle_manual' }).success).toBe(false);
    expect(
      adminPayoutActionSchema.safeParse({
        action: 'settle_manual',
        settlementRef: 'MP261226.1234.A5',
      }).success,
    ).toBe(true);
    expect(adminPayoutActionSchema.safeParse({ action: 'disburse_fapshi' }).success).toBe(true);
    expect(adminPayoutActionSchema.safeParse({ action: 'sync_fapshi' }).success).toBe(true);
    expect(adminPayoutActionSchema.safeParse({ action: 'reject', note: 'Verify' }).success).toBe(
      true,
    );
  });
});
