import type {
  OrganizerFinanceSummary,
  PlatformFinanceSummary,
} from '@/lib/services/payouts';
import type { PlatformAnalyticsSummary } from '@/lib/services/voting';

/**
 * Safely resolves a server-side data fetch, logging the failure and returning
 * a typed fallback instead of crashing the entire Server Component route.
 */
export async function safeFetch<T>(
  promise: Promise<T>,
  fallback: T,
  label: string,
): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    console.error(`[safeFetch] ${label}:`, error);
    return fallback;
  }
}

export const EMPTY_PLATFORM_FINANCE: PlatformFinanceSummary = {
  grossRevenueFcfa: 0,
  platformFeesFcfa: 0,
  organizerNetTotalFcfa: 0,
  settledPayoutsFcfa: 0,
  pendingPayoutsFcfa: 0,
  availablePayoutPoolFcfa: 0,
  pendingCount: 0,
};

export const EMPTY_ORGANIZER_FINANCE: OrganizerFinanceSummary = {
  grossRevenueFcfa: 0,
  platformFeesFcfa: 0,
  netEarnedFcfa: 0,
  pendingPayoutsFcfa: 0,
  settledPayoutsFcfa: 0,
  availableBalanceFcfa: 0,
};

export const EMPTY_PLATFORM_ANALYTICS: PlatformAnalyticsSummary = {
  totalVotes: 0,
  votesLast7Days: 0,
  totalOrders: 0,
  avgOrderFcfa: 0,
  mtnVotes: 0,
  orangeVotes: 0,
  mtnShare: 0,
  orangeShare: 0,
  registeredUsers: 0,
  organizerCount: 0,
  totalEvents: 0,
  dailyBuckets: [],
};
