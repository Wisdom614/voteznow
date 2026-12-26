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

const NUMBER_PREFIX_RE = /^(?:#|n[o°]\.?\s*)/i;

/**
 * Formats a contestant's permanent ballot/entry number unambiguously so it is
 * never confused with a live leaderboard position.
 * English: "No. 05", French: "N° 05".
 */
export function formatContestantNumber(
  number: string | number | null | undefined,
  locale: string = 'en',
): string {
  const clean = String(number ?? '')
    .trim()
    .replace(NUMBER_PREFIX_RE, '')
    .trim();
  if (!clean) return '';
  return locale === 'fr' ? `N° ${clean}` : `No. ${clean}`;
}

/**
 * Formats a dynamic leaderboard standing as a localized ordinal so it reads
 * clearly as a position rather than a contestant identity number.
 * English: "1st", "2nd", "3rd", "4th"... French: "1er", "2e", "3e"...
 */
export function formatOrdinalRank(rank: number, locale: string = 'en'): string {
  if (!Number.isFinite(rank) || rank < 1) return '';
  const n = Math.floor(rank);
  if (locale === 'fr') {
    return n === 1 ? '1er' : `${n}e`;
  }
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  const mod10 = n % 10;
  if (mod10 === 1) return `${n}st`;
  if (mod10 === 2) return `${n}nd`;
  if (mod10 === 3) return `${n}rd`;
  return `${n}th`;
}

/**
 * Normalizes a contestant search query by stripping leading "#", "No.", or "N°"
 * prefixes so voters can search "05", "#05", "No. 05", or "N° 05".
 */
export function normalizeContestantSearchQuery(raw: string): string {
  return raw.trim().toLowerCase().replace(NUMBER_PREFIX_RE, '').trim();
}
