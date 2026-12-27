import {
  computeCompetitionRanks,
  sortContestantsByVotes,
  type RankableContestant,
} from '@/lib/utils/ranking';

export type EventVotingPhase = 'upcoming' | 'paused' | 'open' | 'closed' | 'announced';
export type WinnerDisplayMode = 'podium' | 'champion';

export interface EventLifecycleFields {
  status?: string | null;
  votingStartsAt?: string | null;
  votingPaused?: boolean | null;
  closesAt?: string | null;
  votingClosedAt?: string | null;
  winnersAnnouncedAt?: string | null;
}

/**
 * Returns true while the event's scheduled voting start time (`votingStartsAt`) is still in the future.
 */
export function isBeforeStartDate(
  votingStartsAt: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!votingStartsAt) return false;
  const parsed = Date.parse(votingStartsAt);
  if (!Number.isFinite(parsed)) return false;
  return nowMs < parsed;
}

/**
 * Returns true once the event's configured stop date (`closesAt`) has been reached.
 */
export function isStopDatePassed(
  closesAt: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!closesAt) return false;
  const parsed = Date.parse(closesAt);
  if (!Number.isFinite(parsed)) return false;
  return nowMs >= parsed;
}

/**
 * Resolves the live 5-phase voting lifecycle state for an event.
 * Precedence: announced > closed (completed / draft / manual close / past stop date) > paused > upcoming > open.
 */
export function getEventVotingPhase(
  event: EventLifecycleFields,
  nowMs: number = Date.now(),
): EventVotingPhase {
  if (Boolean(event.winnersAnnouncedAt)) {
    return 'announced';
  }
  if (
    event.status === 'completed' ||
    event.status === 'draft' ||
    Boolean(event.votingClosedAt) ||
    isStopDatePassed(event.closesAt, nowMs)
  ) {
    return 'closed';
  }
  if (Boolean(event.votingPaused)) {
    return 'paused';
  }
  if (isBeforeStartDate(event.votingStartsAt, nowMs)) {
    return 'upcoming';
  }
  return 'open';
}

/**
 * Returns true only when the event is active and accepting new votes.
 */
export function isEventAcceptingVotes(
  event: EventLifecycleFields,
  nowMs: number = Date.now(),
): boolean {
  return event.status === 'active' && getEventVotingPhase(event, nowMs) === 'open';
}

/**
 * Returns true when self-registration is enabled and the event has not closed,
 * completed, announced winners, or passed its stop date.
 * Allows both `draft` and `active` events so organisers can recruit contestants before launch.
 */
export function isEventAcceptingApplications(
  event: EventLifecycleFields & { contestantRegistrationMode?: string | null },
  nowMs: number = Date.now(),
): boolean {
  return (
    (event.contestantRegistrationMode ?? 'manual') === 'self_apply' &&
    event.status !== 'completed' &&
    !event.winnersAnnouncedAt &&
    !event.votingClosedAt &&
    !isStopDatePassed(event.closesAt, nowMs)
  );
}

/**
 * Resolves official champions (tie-aware) and podium runners-up from a contestant list.
 * When `announcedWinnerIds` are frozen at announcement time, those IDs take precedence.
 */
export function resolveOfficialWinners<T extends { id: string } & RankableContestant>(
  contestants: readonly T[],
  announcedWinnerIds?: readonly string[] | null,
): {
  champions: T[];
  runnersUp: T[];
  podium: T[];
  hasTieForFirst: boolean;
} {
  if (contestants.length === 0) {
    return { champions: [], runnersUp: [], podium: [], hasTieForFirst: false };
  }

  const sorted = sortContestantsByVotes(contestants);
  const ranks = computeCompetitionRanks(sorted);

  const pinnedSet =
    announcedWinnerIds && announcedWinnerIds.length > 0 ? new Set(announcedWinnerIds) : null;

  let champions: T[];
  if (pinnedSet) {
    champions = sorted.filter((item) => pinnedSet.has(item.id));
    if (champions.length === 0) {
      champions = sorted.filter((_, idx) => ranks[idx] === 1);
    }
  } else {
    champions = sorted.filter((_, idx) => ranks[idx] === 1);
  }

  const championIdSet = new Set(champions.map((c) => c.id));
  const runnersUp: T[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const item = sorted[i];
    if (championIdSet.has(item.id)) continue;
    if (ranks[i] <= 3 && runnersUp.length < 3) {
      runnersUp.push(item);
    }
  }

  return {
    champions,
    runnersUp,
    podium: [...champions, ...runnersUp],
    hasTieForFirst: champions.length > 1,
  };
}
