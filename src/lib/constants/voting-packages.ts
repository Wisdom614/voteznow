export type VotingPackageId = 'spark' | 'shine' | 'star' | 'legend';

export interface VotingPackage {
  id: VotingPackageId;
  name: string;
  votes: number;
  priceFcfa: number;
  popular?: boolean;
}

export const DEFAULT_PRICE_PER_VOTE_FCFA = 100;
export const MIN_VOTES_PER_ORDER = 1;
export const MAX_VOTES_PER_ORDER = 10000;
export const QUICK_VOTE_PRESETS = [1, 5, 10, 25, 50, 100] as const;

export const VOTING_PACKAGES: VotingPackage[] = [
  { id: 'spark', name: 'Spark', votes: 10, priceFcfa: 500 },
  { id: 'shine', name: 'Shine', votes: 30, priceFcfa: 1200, popular: true },
  { id: 'star', name: 'Star', votes: 75, priceFcfa: 2500 },
  { id: 'legend', name: 'Legend', votes: 200, priceFcfa: 5000 },
];

export const PLATFORM_COMMISSION_RATE = 0.15;

export function getVotingPackage(packageId: string): VotingPackage | null {
  return VOTING_PACKAGES.find((item) => item.id === packageId) ?? null;
}
