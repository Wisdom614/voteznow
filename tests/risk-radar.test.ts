import { describe, expect, it } from 'vitest';
import type { PayoutRequestDoc } from '@/lib/services/payouts';
import { evaluateRiskSignals, type RiskTxSample } from '@/lib/services/risk-radar';
import { adminUserActionSchema } from '@/validations/schemas';

const NOW_MS = Date.parse('2026-12-29T16:00:00.000Z');
const minsAgo = (m: number) => new Date(NOW_MS - m * 60_000).toISOString();

function makeTx(overrides: Partial<RiskTxSample>): RiskTxSample {
  return {
    id: 'tx-default',
    eventId: 'evt-1',
    contestantId: 'c-1',
    contestantName: 'Contestant A',
    votes: 10,
    amountFcfa: 1000,
    phoneLast4: '1111',
    status: 'fulfilled',
    createdAt: minsAgo(2),
    ...overrides,
  };
}

function makePayout(overrides: Partial<PayoutRequestDoc>): PayoutRequestDoc {
  return {
    id: 'p-1',
    eventId: 'evt-1',
    eventTitle: 'COT Awards',
    organizerId: 'org-1',
    organizerName: 'Organiser',
    amountFcfa: 50000,
    channel: 'mtn',
    phoneLast4: '4321',
    phoneMasked: '••• 4321',
    accountName: null,
    status: 'pending',
    disbursementMethod: null,
    providerTransId: null,
    settlementRef: null,
    failureReason: null,
    idempotencyKey: null,
    riskFlags: [],
    note: null,
    reviewedBy: null,
    settledAt: null,
    createdAt: minsAgo(5),
    updatedAt: minsAgo(5),
    ...overrides,
  };
}

describe('evaluateRiskSignals', () => {
  it('returns empty alerts when transactions and payouts are healthy', () => {
    const alerts = evaluateRiskSignals({
      nowMs: NOW_MS,
      transactions: [
        makeTx({ id: 'tx-1', status: 'fulfilled', createdAt: minsAgo(3) }),
        makeTx({ id: 'tx-2', status: 'pending', createdAt: minsAgo(4) }),
      ],
      payouts: [makePayout({ id: 'p-1', riskFlags: [] })],
    });

    expect(alerts).toEqual([]);
  });

  it('detects stuck pending, probing bursts, velocity spikes, and flagged payouts ordered by severity', () => {
    const transactions: RiskTxSample[] = [
      // Critical stuck pending (>= 30m)
      makeTx({ id: 'stuck-crit', status: 'pending', phoneLast4: '9999', createdAt: minsAgo(42) }),
      // Warn probing (3 failed in last hour)
      makeTx({ id: 'f1', status: 'failed', phoneLast4: '7777', createdAt: minsAgo(5) }),
      makeTx({ id: 'f2', status: 'failed', phoneLast4: '7777', createdAt: minsAgo(12) }),
      makeTx({ id: 'f3', status: 'failed', phoneLast4: '7777', createdAt: minsAgo(20) }),
      // Vote velocity spike (>= 250 votes in 10m)
      makeTx({
        id: 'v1',
        status: 'fulfilled',
        contestantId: 'c-fast',
        contestantName: 'Fast Runner',
        votes: 300,
        amountFcfa: 30000,
        createdAt: minsAgo(3),
      }),
    ];

    const payouts: PayoutRequestDoc[] = [
      // Critical payout (2+ risk flags)
      makePayout({
        id: 'p-crit',
        riskFlags: ['phone_changed_recently', 'high_amount'],
        status: 'pending',
      }),
      // Ignored settled payout even with flags
      makePayout({
        id: 'p-done',
        riskFlags: ['high_amount'],
        status: 'settled',
      }),
    ];

    const alerts = evaluateRiskSignals({ transactions, payouts, nowMs: NOW_MS });
    const types = alerts.map((a) => a.type);

    expect(types).toContain('stuck_pending_payment');
    expect(types).toContain('failed_payment_probing');
    expect(types).toContain('vote_velocity_spike');
    expect(types).toContain('payout_risk_flagged');
    expect(alerts.find((a) => a.targetId === 'p-done')).toBeUndefined();

    // Critical alerts must sort before warnings
    const firstWarnIndex = alerts.findIndex((a) => a.severity === 'warn');
    const lastCritIndex = alerts.map((a) => a.severity).lastIndexOf('critical');
    expect(lastCritIndex).toBeLessThan(firstWarnIndex);
  });
});

describe('adminUserActionSchema', () => {
  it('accepts suspend, unsuspend, and revoke_sessions actions and rejects invalid ones', () => {
    expect(adminUserActionSchema.safeParse({ action: 'suspend', reason: 'Fraud' }).success).toBe(
      true,
    );
    expect(adminUserActionSchema.safeParse({ action: 'unsuspend' }).success).toBe(true);
    expect(adminUserActionSchema.safeParse({ action: 'revoke_sessions' }).success).toBe(true);
    expect(adminUserActionSchema.safeParse({ action: 'delete_forever' }).success).toBe(false);
  });
});
