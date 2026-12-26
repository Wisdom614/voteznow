export type RankableContestant = {
  votes?: number | null;
  number?: string | null;
  name?: string | null;
};

/**
 * Sorts contestants descending by vote count, with deterministic tie-breakers
 * by numeric contestant number and then name.
 */
export function sortContestantsByVotes<T extends RankableContestant>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => {
    const diff = (b.votes ?? 0) - (a.votes ?? 0);
    if (diff !== 0) return diff;

    const aNum = Number(a.number);
    const bNum = Number(b.number);
    if (Number.isFinite(aNum) && Number.isFinite(bNum) && aNum !== bNum) {
      return aNum - bNum;
    }

    const numCmp = (a.number ?? '').localeCompare(b.number ?? '', undefined, { numeric: true });
    if (numCmp !== 0) return numCmp;

    return (a.name ?? '').localeCompare(b.name ?? '');
  });
}

/**
 * Computes standard competition rankings ("1-1-3" / Olympic ranking) for an
 * array already sorted descending by votes. Tied vote counts share the same rank.
 */
export function computeCompetitionRanks<T extends { votes?: number | null }>(
  sortedItems: readonly T[],
): number[] {
  const ranks: number[] = [];
  for (let i = 0; i < sortedItems.length; i++) {
    const currentVotes = sortedItems[i]?.votes ?? 0;
    const prevVotes = i > 0 ? sortedItems[i - 1]?.votes ?? 0 : null;
    if (i === 0) {
      ranks.push(1);
    } else if (currentVotes === prevVotes) {
      ranks.push(ranks[i - 1]);
    } else {
      ranks.push(i + 1);
    }
  }
  return ranks;
}

/**
 * Returns an id -> rank map using standard competition ranking, safe even if
 * the caller passes an unsorted or filtered list.
 */
export function buildCompetitionRankMap<
  T extends { id: string } & RankableContestant,
>(items: readonly T[]): Record<string, number> {
  const sorted = sortContestantsByVotes(items);
  const ranks = computeCompetitionRanks(sorted);
  const map: Record<string, number> = {};
  for (let i = 0; i < sorted.length; i++) {
    map[sorted[i].id] = ranks[i];
  }
  return map;
}
