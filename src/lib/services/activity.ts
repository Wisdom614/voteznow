import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { csvCell } from '@/lib/security/csv';

export type AuditCategory =
  | 'all'
  | 'security'
  | 'disputes'
  | 'votes'
  | 'payouts'
  | 'competitions'
  | 'governance';

export type AuditSeverity = 'info' | 'warn' | 'critical';

export interface ActivityLogEntry {
  id: string;
  action: string;
  category: Exclude<AuditCategory, 'all'>;
  severity: AuditSeverity;
  actorUid: string;
  actorRole: string | null;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown>;
  createdAt: string | null;
}

export interface ActivityLogCounts {
  total: number;
  critical: number;
  warn: number;
  security: number;
}

const CRITICAL_SECURITY_ACTIONS = new Set([
  'security.webhook_invalid_signature',
  'security.trans_id_mismatch',
  'security.payment_mismatch',
]);

const WARN_COMPETITION_ACTIONS = new Set([
  'contestant.deleted',
  'competition.closed',
  'event.voting_paused',
]);

const WARN_GOVERNANCE_ACTIONS = new Set([
  'organizer.payout_phone.changed',
  'user.role.updated',
  'user.suspended',
  'user.unsuspended',
  'user.sessions.revoked',
  'platform.settings.updated',
]);

const DEDUPE_COOLDOWN_MS = 60_000;
const DEDUPE_MAX_KEYS = 1000;
const securityDedupeMap = new Map<string, number>();

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return (value.toDate() as Date).toISOString();
  }
  return null;
}

function pruneDedupe(now: number): void {
  if (securityDedupeMap.size <= DEDUPE_MAX_KEYS) return;
  for (const [key, expiresAt] of securityDedupeMap) {
    if (expiresAt <= now) {
      securityDedupeMap.delete(key);
    }
  }
  while (securityDedupeMap.size > DEDUPE_MAX_KEYS) {
    const oldest = securityDedupeMap.keys().next().value;
    if (oldest === undefined) break;
    securityDedupeMap.delete(oldest);
  }
}

export function classifyAuditAction(action: string): {
  category: Exclude<AuditCategory, 'all'>;
  severity: AuditSeverity;
} {
  if (action.startsWith('security.')) {
    return {
      category: 'security',
      severity: CRITICAL_SECURITY_ACTIONS.has(action) ? 'critical' : 'warn',
    };
  }

  if (action.startsWith('dispute.') || action === 'admin.transaction.reconciled') {
    return {
      category: 'disputes',
      severity: action === 'dispute.created' ? 'warn' : 'info',
    };
  }

  if (action.startsWith('vote.')) {
    return { category: 'votes', severity: 'info' };
  }

  if (action.startsWith('payout.')) {
    const isWarn =
      action.includes('failed') || action.includes('rejected') || action.includes('on_hold');
    return { category: 'payouts', severity: isWarn ? 'warn' : 'info' };
  }

  if (
    action.startsWith('competition.') ||
    action.startsWith('event.') ||
    action.startsWith('contestant.') ||
    action.startsWith('application.')
  ) {
    return {
      category: 'competitions',
      severity: WARN_COMPETITION_ACTIONS.has(action) ? 'warn' : 'info',
    };
  }

  return {
    category: 'governance',
    severity: WARN_GOVERNANCE_ACTIONS.has(action) ? 'warn' : 'info',
  };
}

/**
 * Fire-and-forget, dedupe-throttled security event logger (max 1 write per key per 60s).
 * Never throws and adds zero latency to guarded API responses.
 */
export function recordSecurityEvent(input: {
  action: string;
  actorUid?: string;
  targetType?: string;
  targetId?: string;
  severity?: 'warn' | 'critical';
  details?: Record<string, unknown>;
  dedupeKey?: string;
}): void {
  try {
    const now = Date.now();
    pruneDedupe(now);
    const key =
      input.dedupeKey ?? `${input.action}:${input.targetId ?? ''}:${input.actorUid ?? ''}`;
    const existingExpiry = securityDedupeMap.get(key);
    if (existingExpiry !== undefined && existingExpiry > now) {
      return;
    }
    securityDedupeMap.set(key, now + DEDUPE_COOLDOWN_MS);

    const db = getFirebaseAdminFirestore();
    void db
      .collection('auditLogs')
      .add({
        action: input.action,
        actorUid: input.actorUid ?? 'system',
        actorRole: null,
        targetType: input.targetType ?? 'security',
        targetId: input.targetId ?? 'system',
        severity: input.severity ?? 'warn',
        details: input.details ?? {},
        createdAt: FieldValue.serverTimestamp(),
      })
      .catch(() => {
        // Never allow telemetry failures to break request handling.
      });
  } catch {
    // Ignore outside initialized runtime environments (e.g. unit tests without credentials).
  }
}

export async function queryActivityLogs(params: {
  category?: AuditCategory;
  severity?: 'all' | AuditSeverity;
  query?: string;
  fromIso?: string;
  toIso?: string;
  limit?: number;
}): Promise<{ logs: ActivityLogEntry[]; counts: ActivityLogCounts }> {
  const db = getFirebaseAdminFirestore();
  const limit = Math.min(250, Math.max(1, Math.round(params.limit ?? 80)));
  const fetchLimit = Math.min(300, Math.max(limit * 2, 150));

  let firestoreQuery: FirebaseFirestore.Query = db.collection('auditLogs');

  if (params.fromIso) {
    const fromDate = new Date(params.fromIso);
    if (!Number.isNaN(fromDate.getTime())) {
      firestoreQuery = firestoreQuery.where('createdAt', '>=', Timestamp.fromDate(fromDate));
    }
  }

  if (params.toIso) {
    const toDate = new Date(params.toIso);
    if (!Number.isNaN(toDate.getTime())) {
      firestoreQuery = firestoreQuery.where('createdAt', '<=', Timestamp.fromDate(toDate));
    }
  }

  const snapshot = await firestoreQuery.orderBy('createdAt', 'desc').limit(fetchLimit).get();

  const allEntries: ActivityLogEntry[] = snapshot.docs.map((doc) => {
    const data = doc.data();
    const action = String(data.action ?? 'activity');
    const classified = classifyAuditAction(action);
    const storedSeverity =
      data.severity === 'critical' || data.severity === 'warn' ? data.severity : null;

    return {
      id: doc.id,
      action,
      category: classified.category,
      severity: storedSeverity ?? classified.severity,
      actorUid: String(data.actorUid ?? ''),
      actorRole: typeof data.actorRole === 'string' ? data.actorRole : null,
      targetType: String(data.targetType ?? ''),
      targetId: String(data.targetId ?? ''),
      details: (data.details as Record<string, unknown> | undefined) ?? undefined,
      createdAt: toIso(data.createdAt),
    };
  });

  const counts: ActivityLogCounts = {
    total: allEntries.length,
    critical: 0,
    warn: 0,
    security: 0,
  };
  for (const entry of allEntries) {
    if (entry.severity === 'critical') counts.critical += 1;
    else if (entry.severity === 'warn') counts.warn += 1;
    if (entry.category === 'security') counts.security += 1;
  }

  let filtered = allEntries;
  if (params.category && params.category !== 'all') {
    filtered = filtered.filter((entry) => entry.category === params.category);
  }
  if (params.severity && params.severity !== 'all') {
    filtered = filtered.filter((entry) => entry.severity === params.severity);
  }

  const needle = params.query?.trim().toLowerCase() ?? '';
  if (needle) {
    filtered = filtered.filter((entry) => {
      const detailsStr = entry.details ? JSON.stringify(entry.details) : '';
      return [
        entry.action,
        entry.actorUid,
        entry.targetType,
        entry.targetId,
        detailsStr,
      ].some((field) => field.toLowerCase().includes(needle));
    });
  }

  return {
    logs: filtered.slice(0, limit),
    counts,
  };
}

export function buildActivityCsv(logs: ActivityLogEntry[]): string {
  const header = [
    'Timestamp',
    'Severity',
    'Category',
    'Action',
    'Actor UID',
    'Target Type',
    'Target ID',
    'Details',
  ].join(',');

  const lines = logs.map((entry) =>
    [
      entry.createdAt ?? '',
      entry.severity,
      entry.category,
      entry.action,
      entry.actorUid,
      entry.targetType,
      entry.targetId,
      entry.details ? JSON.stringify(entry.details) : '',
    ]
      .map(csvCell)
      .join(','),
  );

  return [header, ...lines].join('\n');
}
