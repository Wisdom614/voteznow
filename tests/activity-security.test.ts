import { describe, expect, it } from 'vitest';
import {
  buildActivityCsv,
  classifyAuditAction,
  type ActivityLogEntry,
} from '@/lib/services/activity';

describe('classifyAuditAction', () => {
  it('classifies security events with critical and warning severities', () => {
    expect(classifyAuditAction('security.webhook_invalid_signature')).toEqual({
      category: 'security',
      severity: 'critical',
    });
    expect(classifyAuditAction('security.trans_id_mismatch')).toEqual({
      category: 'security',
      severity: 'critical',
    });
    expect(classifyAuditAction('security.payment_mismatch')).toEqual({
      category: 'security',
      severity: 'critical',
    });
    expect(classifyAuditAction('security.unauthorized_access')).toEqual({
      category: 'security',
      severity: 'warn',
    });
    expect(classifyAuditAction('security.rate_limited')).toEqual({
      category: 'security',
      severity: 'warn',
    });
  });

  it('classifies disputes, votes, payouts, competitions, and governance actions', () => {
    expect(classifyAuditAction('dispute.created')).toEqual({
      category: 'disputes',
      severity: 'warn',
    });
    expect(classifyAuditAction('admin.transaction.reconciled')).toEqual({
      category: 'disputes',
      severity: 'info',
    });
    expect(classifyAuditAction('vote.fulfilled')).toEqual({
      category: 'votes',
      severity: 'info',
    });
    expect(classifyAuditAction('payout.failed.fapshi')).toEqual({
      category: 'payouts',
      severity: 'warn',
    });
    expect(classifyAuditAction('payout.settled.manual')).toEqual({
      category: 'payouts',
      severity: 'info',
    });
    expect(classifyAuditAction('contestant.deleted')).toEqual({
      category: 'competitions',
      severity: 'warn',
    });
    expect(classifyAuditAction('application.submitted')).toEqual({
      category: 'competitions',
      severity: 'info',
    });
    expect(classifyAuditAction('organizer.payout_phone.changed')).toEqual({
      category: 'governance',
      severity: 'warn',
    });
    expect(classifyAuditAction('inquiry.status.updated')).toEqual({
      category: 'governance',
      severity: 'info',
    });
  });
});

describe('buildActivityCsv', () => {
  it('outputs headers, rows, and neutralizes CSV formula injection', () => {
    const entries: ActivityLogEntry[] = [
      {
        id: 'log-1',
        action: 'security.webhook_invalid_signature',
        category: 'security',
        severity: 'critical',
        actorUid: '=cmd|"/C calc"!A0',
        actorRole: null,
        targetType: 'webhook',
        targetId: '1.2.3.4',
        details: { ip: '1.2.3.4' },
        createdAt: '2026-12-29T15:00:00.000Z',
      },
    ];

    const csv = buildActivityCsv(entries);
    const lines = csv.split('\n');

    expect(lines[0]).toBe(
      'Timestamp,Severity,Category,Action,Actor UID,Target Type,Target ID,Details',
    );
    expect(lines[1]).toContain('critical');
    expect(lines[1]).toContain('security.webhook_invalid_signature');
    expect(lines[1]).toContain(`"'=cmd|`);
    expect(lines[1]).toContain('1.2.3.4');
  });
});
