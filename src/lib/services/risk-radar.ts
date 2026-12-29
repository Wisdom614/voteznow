import type { EventDocument, UserProfile } from '@/types/domain';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { getUserProfile } from '@/lib/firebase/firestore';
import { listEvents } from '@/lib/services/competitions';
import { listPayoutRequests, type PayoutRequestDoc } from '@/lib/services/payouts';
import type { TransactionStatus } from '@/lib/services/voting';

export type RiskAlertType =
  | 'stuck_pending_payment'
  | 'failed_payment_probing'
  | 'vote_velocity_spike'
  | 'payout_risk_flagged';

export interface RiskAlert {
  id: string;
  type: RiskAlertType;
  severity: 'warn' | 'critical';
  title: string;
  detail: string;
  targetHref: string;
  targetId: string;
  detectedAt: string;
}

export interface RiskTxSample {
  id: string;
  eventId: string;
  contestantId: string;
  contestantName: string;
  votes: number;
  amountFcfa: number;
  phoneLast4: string;
  status: TransactionStatus;
  createdAt: string | null;
}

export interface RiskRadarSummary {
  total: number;
  critical: number;
  warn: number;
  stuckPending: number;
  probingFlags: number;
  velocitySpikes: number;
  payoutRisks: number;
  securityEvents24h: number;
}

export interface RiskRadarReport {
  alerts: RiskAlert[];
  summary: RiskRadarSummary;
  generatedAt: string;
}

export interface UserBehaviorTx {
  id: string;
  eventTitle: string;
  contestantName: string;
  votes: number;
  amountFcfa: number;
  paymentMethod: 'mtn' | 'orange';
  phoneLast4: string;
  status: TransactionStatus;
  createdAt: string | null;
}

export interface UserBehaviorAudit {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  createdAt: string | null;
}

export interface UserBehaviorProfile {
  user: UserProfile;
  stats: {
    ownedEventsCount: number;
    voteOrdersCount: number;
    fulfilledOrdersCount: number;
    failedOrdersCount: number;
    totalSpentFcfa: number;
    totalVotesCast: number;
    payoutsCount: number;
    recentAuditCount: number;
  };
  ownedEvents: Pick<EventDocument, 'id' | 'title' | 'slug' | 'status' | 'totalVotes'>[];
  recentTransactions: UserBehaviorTx[];
  recentPayouts: PayoutRequestDoc[];
  recentAudit: UserBehaviorAudit[];
}

const TEN_MINUTES_MS = 10 * 60_000;
const THIRTY_MINUTES_MS = 30 * 60_000;
const ONE_HOUR_MS = 60 * 60_000;
const ONE_DAY_MS = 24 * 60 * 60_000;

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return (value.toDate() as Date).toISOString();
  }
  return null;
}

function toMs(iso: string | null): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Pure deterministic anti-fraud analyzer computing operational & abuse signals
 * from recent payment transactions and payout requests.
 */
export function evaluateRiskSignals(input: {
  transactions: RiskTxSample[];
  payouts: PayoutRequestDoc[];
  nowMs?: number;
}): RiskAlert[] {
  const nowMs = input.nowMs ?? Date.now();
  const alerts: RiskAlert[] = [];

  const probingByPhone = new Map<string, { count: number; latestIso: string; eventId: string }>();
  const velocityByContestant = new Map<
    string,
    { orders: number; votes: number; name: string; latestIso: string }
  >();

  for (const tx of input.transactions) {
    const createdMs = toMs(tx.createdAt);
    const createdIso = tx.createdAt ?? new Date(nowMs).toISOString();
    const ageMs = createdMs > 0 ? nowMs - createdMs : 0;

    // 1. Stuck pending payments (>= 10 min)
    if (tx.status === 'pending' && createdMs > 0 && ageMs >= TEN_MINUTES_MS) {
      const minutes = Math.floor(ageMs / 60_000);
      alerts.push({
        id: `stuck:${tx.id}`,
        type: 'stuck_pending_payment',
        severity: ageMs >= THIRTY_MINUTES_MS ? 'critical' : 'warn',
        title: `Stuck pending payment (${minutes}m)`,
        detail: `${tx.votes} votes (${tx.amountFcfa} FCFA) for ${tx.contestantName} · •••• ${tx.phoneLast4 || '----'}`,
        targetHref: '/admin/disputes',
        targetId: tx.id,
        detectedAt: createdIso,
      });
    }

    // 2. Failed/abandoned payment probing in the last hour
    if (
      (tx.status === 'failed' || tx.status === 'pending') &&
      tx.phoneLast4 &&
      createdMs > 0 &&
      ageMs >= 0 &&
      ageMs <= ONE_HOUR_MS
    ) {
      const existing = probingByPhone.get(tx.phoneLast4);
      if (!existing) {
        probingByPhone.set(tx.phoneLast4, { count: 1, latestIso: createdIso, eventId: tx.eventId });
      } else {
        existing.count += 1;
        if (toMs(createdIso) > toMs(existing.latestIso)) {
          existing.latestIso = createdIso;
        }
      }
    }

    // 3. Vote velocity spikes in the last 10 minutes
    if (tx.status === 'fulfilled' && createdMs > 0 && ageMs >= 0 && ageMs <= TEN_MINUTES_MS) {
      const existing = velocityByContestant.get(tx.contestantId);
      if (!existing) {
        velocityByContestant.set(tx.contestantId, {
          orders: 1,
          votes: tx.votes,
          name: tx.contestantName,
          latestIso: createdIso,
        });
      } else {
        existing.orders += 1;
        existing.votes += tx.votes;
        if (toMs(createdIso) > toMs(existing.latestIso)) {
          existing.latestIso = createdIso;
        }
      }
    }
  }

  for (const [phoneLast4, info] of probingByPhone) {
    if (info.count >= 3) {
      alerts.push({
        id: `probe:${phoneLast4}`,
        type: 'failed_payment_probing',
        severity: info.count >= 5 ? 'critical' : 'warn',
        title: `Repeated unfulfilled checkouts (•••• ${phoneLast4})`,
        detail: `${info.count} failed or pending attempts in the past hour.`,
        targetHref: '/admin/disputes',
        targetId: phoneLast4,
        detectedAt: info.latestIso,
      });
    }
  }

  for (const [contestantId, info] of velocityByContestant) {
    if (info.orders >= 8 || info.votes >= 250) {
      alerts.push({
        id: `velocity:${contestantId}`,
        type: 'vote_velocity_spike',
        severity: 'warn',
        title: `High vote velocity: ${info.name}`,
        detail: `${info.votes} votes across ${info.orders} orders in the last 10 minutes.`,
        targetHref: '/admin/disputes',
        targetId: contestantId,
        detectedAt: info.latestIso,
      });
    }
  }

  // 4. Unresolved payouts carrying risk flags
  for (const payout of input.payouts) {
    if (
      payout.riskFlags.length > 0 &&
      payout.status !== 'settled' &&
      payout.status !== 'rejected' &&
      payout.status !== 'failed'
    ) {
      alerts.push({
        id: `payout:${payout.id}`,
        type: 'payout_risk_flagged',
        severity: payout.riskFlags.length >= 2 ? 'critical' : 'warn',
        title: `Flagged payout: ${payout.amountFcfa.toLocaleString('en-US')} FCFA`,
        detail: `${payout.organizerName} (${payout.eventTitle}) · ${payout.riskFlags.join(', ')}`,
        targetHref: '/admin/finance',
        targetId: payout.id,
        detectedAt: payout.createdAt ?? new Date(nowMs).toISOString(),
      });
    }
  }

  alerts.sort((a, b) => {
    if (a.severity !== b.severity) {
      return a.severity === 'critical' ? -1 : 1;
    }
    return toMs(b.detectedAt) - toMs(a.detectedAt);
  });

  return alerts;
}

export async function getRiskRadarReport(): Promise<RiskRadarReport> {
  const db = getFirebaseAdminFirestore();
  const nowMs = Date.now();

  const [txSnap, payouts, auditSnap] = await Promise.all([
    db.collection('paymentTransactions').orderBy('createdAt', 'desc').limit(250).get(),
    listPayoutRequests(),
    db.collection('auditLogs').orderBy('createdAt', 'desc').limit(100).get(),
  ]);

  const transactions: RiskTxSample[] = txSnap.docs.map((doc) => {
    const data = doc.data();
    const status: TransactionStatus =
      data.status === 'fulfilled'
        ? 'fulfilled'
        : data.status === 'failed'
          ? 'failed'
          : 'pending';
    return {
      id: doc.id,
      eventId: String(data.eventId ?? ''),
      contestantId: String(data.contestantId ?? ''),
      contestantName: String(data.contestantName ?? 'Contestant'),
      votes: Number(data.votes ?? 0),
      amountFcfa: Number(data.amountFcfa ?? 0),
      phoneLast4: String(data.phoneLast4 ?? ''),
      status,
      createdAt: toIso(data.createdAt),
    };
  });

  let securityEvents24h = 0;
  for (const doc of auditSnap.docs) {
    const data = doc.data();
    const action = String(data.action ?? '');
    if (!action.startsWith('security.')) continue;
    const createdMs = toMs(toIso(data.createdAt));
    if (createdMs > 0 && nowMs - createdMs <= ONE_DAY_MS) {
      securityEvents24h += 1;
    }
  }

  const alerts = evaluateRiskSignals({ transactions, payouts, nowMs });

  const summary: RiskRadarSummary = {
    total: alerts.length,
    critical: alerts.filter((a) => a.severity === 'critical').length,
    warn: alerts.filter((a) => a.severity === 'warn').length,
    stuckPending: alerts.filter((a) => a.type === 'stuck_pending_payment').length,
    probingFlags: alerts.filter((a) => a.type === 'failed_payment_probing').length,
    velocitySpikes: alerts.filter((a) => a.type === 'vote_velocity_spike').length,
    payoutRisks: alerts.filter((a) => a.type === 'payout_risk_flagged').length,
    securityEvents24h,
  };

  return {
    alerts,
    summary,
    generatedAt: new Date(nowMs).toISOString(),
  };
}

export async function getUserBehaviorProfile(
  uid: string,
): Promise<UserBehaviorProfile | null> {
  const db = getFirebaseAdminFirestore();

  const [user, ownedEvents, txSnap, payouts, auditSnap] = await Promise.all([
    getUserProfile(uid),
    listEvents(uid),
    db.collection('paymentTransactions').where('voterUid', '==', uid).limit(100).get(),
    listPayoutRequests(uid),
    db.collection('auditLogs').where('actorUid', '==', uid).limit(50).get(),
  ]);

  if (!user) return null;

  const allTx: UserBehaviorTx[] = txSnap.docs
    .map((doc) => {
      const data = doc.data();
      const status: TransactionStatus =
        data.status === 'fulfilled'
          ? 'fulfilled'
          : data.status === 'failed'
            ? 'failed'
            : 'pending';
      return {
        id: doc.id,
        eventTitle: String(data.eventTitle ?? 'Competition'),
        contestantName: String(data.contestantName ?? 'Contestant'),
        votes: Number(data.votes ?? 0),
        amountFcfa: Number(data.amountFcfa ?? 0),
        paymentMethod: (data.paymentMethod === 'orange' ? 'orange' : 'mtn') as 'mtn' | 'orange',
        phoneLast4: String(data.phoneLast4 ?? ''),
        status,
        createdAt: toIso(data.createdAt),
      };
    })
    .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));

  let fulfilledOrdersCount = 0;
  let failedOrdersCount = 0;
  let totalSpentFcfa = 0;
  let totalVotesCast = 0;

  for (const tx of allTx) {
    if (tx.status === 'fulfilled') {
      fulfilledOrdersCount += 1;
      totalSpentFcfa += tx.amountFcfa;
      totalVotesCast += tx.votes;
    } else if (tx.status === 'failed') {
      failedOrdersCount += 1;
    }
  }

  const allAudit: UserBehaviorAudit[] = auditSnap.docs
    .map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        action: String(data.action ?? 'activity'),
        targetType: String(data.targetType ?? ''),
        targetId: String(data.targetId ?? ''),
        createdAt: toIso(data.createdAt),
      };
    })
    .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));

  return {
    user,
    stats: {
      ownedEventsCount: ownedEvents.length,
      voteOrdersCount: allTx.length,
      fulfilledOrdersCount,
      failedOrdersCount,
      totalSpentFcfa,
      totalVotesCast,
      payoutsCount: payouts.length,
      recentAuditCount: allAudit.length,
    },
    ownedEvents: ownedEvents.map((e) => ({
      id: e.id,
      title: e.title,
      slug: e.slug,
      status: e.status,
      totalVotes: e.totalVotes,
    })),
    recentTransactions: allTx.slice(0, 15),
    recentPayouts: payouts.slice(0, 10),
    recentAudit: allAudit.slice(0, 20),
  };
}
