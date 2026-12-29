import { describe, expect, it } from 'vitest';
import { evaluateEventIntegrity } from '@/lib/services/disputes';
import { createDisputeSchema, updateDisputeSchema } from '@/validations/schemas';

describe('evaluateEventIntegrity', () => {
  it('returns verified with zero discrepancies when all counters and revenue match', () => {
    const result = evaluateEventIntegrity({
      eventTotalVotes: 250,
      contestantsVotesSum: 250,
      voteRecordsSum: 250,
      fulfilledTxVotesSum: 250,
      voteRecordsRevenueFcfa: 25000,
      ledgerGrossRevenueFcfa: 25000,
    });

    expect(result.isVerified).toBe(true);
    expect(result.discrepancies).toEqual([]);
  });

  it('flags event counter vs contestants sum mismatch', () => {
    const result = evaluateEventIntegrity({
      eventTotalVotes: 251,
      contestantsVotesSum: 250,
      voteRecordsSum: 250,
      fulfilledTxVotesSum: 250,
      voteRecordsRevenueFcfa: 25000,
      ledgerGrossRevenueFcfa: 25000,
    });

    expect(result.isVerified).toBe(false);
    expect(result.discrepancies).toHaveLength(1);
    expect(result.discrepancies[0]).toContain('Event totalVotes (251)');
  });

  it('flags contestants sum vs vote records sum mismatch', () => {
    const result = evaluateEventIntegrity({
      eventTotalVotes: 250,
      contestantsVotesSum: 250,
      voteRecordsSum: 245,
      fulfilledTxVotesSum: 245,
      voteRecordsRevenueFcfa: 24500,
      ledgerGrossRevenueFcfa: 24500,
    });

    expect(result.isVerified).toBe(false);
    expect(result.discrepancies).toHaveLength(1);
    expect(result.discrepancies[0]).toContain('Contestants sum (250)');
  });

  it('flags vote records sum vs fulfilled transactions mismatch', () => {
    const result = evaluateEventIntegrity({
      eventTotalVotes: 250,
      contestantsVotesSum: 250,
      voteRecordsSum: 250,
      fulfilledTxVotesSum: 240,
      voteRecordsRevenueFcfa: 25000,
      ledgerGrossRevenueFcfa: 25000,
    });

    expect(result.isVerified).toBe(false);
    expect(result.discrepancies).toHaveLength(1);
    expect(result.discrepancies[0]).toContain('fulfilled transactions sum (240)');
  });

  it('flags vote revenue vs commission ledger gross revenue mismatch', () => {
    const result = evaluateEventIntegrity({
      eventTotalVotes: 250,
      contestantsVotesSum: 250,
      voteRecordsSum: 250,
      fulfilledTxVotesSum: 250,
      voteRecordsRevenueFcfa: 25000,
      ledgerGrossRevenueFcfa: 24000,
    });

    expect(result.isVerified).toBe(false);
    expect(result.discrepancies).toHaveLength(1);
    expect(result.discrepancies[0]).toContain('commission ledger gross (24000 FCFA)');
  });
});

describe('dispute validation schemas', () => {
  it('accepts a valid createDisputeSchema payload', () => {
    const parsed = createDisputeSchema.safeParse({
      category: 'missing_votes',
      subject: 'Voter debited 1000 FCFA',
      description: 'Customer paid via Mobile Money and votes are still pending.',
      eventId: 'event-123',
      transactionId: 'tx-456',
      phoneLast4: '7890',
      reporterName: 'Paul Biya Jr',
      reporterContact: '670000000',
    });

    expect(parsed.success).toBe(true);
  });

  it('accepts empty or null phoneLast4 and rejects invalid digits', () => {
    expect(
      createDisputeSchema.safeParse({
        category: 'other',
        subject: 'General inquiry',
        description: 'Checking something quickly.',
        phoneLast4: '',
      }).success,
    ).toBe(true);

    expect(
      createDisputeSchema.safeParse({
        category: 'other',
        subject: 'General inquiry',
        description: 'Checking something quickly.',
        phoneLast4: '12ab',
      }).success,
    ).toBe(false);
  });

  it('rejects too-short subject or invalid status in updateDisputeSchema', () => {
    expect(
      createDisputeSchema.safeParse({
        category: 'double_charge',
        subject: 'ab',
        description: 'Valid description text.',
      }).success,
    ).toBe(false);

    expect(
      updateDisputeSchema.safeParse({
        status: 'closed_forever',
      }).success,
    ).toBe(false);

    expect(
      updateDisputeSchema.safeParse({
        status: 'resolved',
        resolution: 'votes_credited',
        resolutionNote: 'Re-synced with payment gateway and credited 10 votes.',
      }).success,
    ).toBe(true);
  });
});
