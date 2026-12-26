import { describe, expect, it } from 'vitest';
import {
  buildCompetitionRankMap,
  computeCompetitionRanks,
  sortContestantsByVotes,
} from '@/lib/utils/ranking';

describe('competition ranking (tie-aware)', () => {
  it('assigns sequential ranks when all vote counts are distinct', () => {
    const sorted = sortContestantsByVotes([
      { id: 'c2', name: 'Bravo', number: '02', votes: 10 },
      { id: 'c1', name: 'Alpha', number: '01', votes: 20 },
      { id: 'c3', name: 'Charlie', number: '03', votes: 5 },
    ]);
    expect(sorted.map((c) => c.id)).toEqual(['c1', 'c2', 'c3']);
    expect(computeCompetitionRanks(sorted)).toEqual([1, 2, 3]);
  });

  it('gives tied leaders the same rank and skips the next position (1-1-3)', () => {
    const sorted = sortContestantsByVotes([
      { id: 'c3', name: 'Charlie', number: '03', votes: 5 },
      { id: 'c2', name: 'Bravo', number: '02', votes: 10 },
      { id: 'c1', name: 'Alpha', number: '01', votes: 10 },
    ]);
    expect(sorted.map((c) => c.id)).toEqual(['c1', 'c2', 'c3']);
    expect(computeCompetitionRanks(sorted)).toEqual([1, 1, 3]);
  });

  it('handles middle ties cleanly (1-2-2-4)', () => {
    const sorted = sortContestantsByVotes([
      { id: 'c1', name: 'A', number: '01', votes: 20 },
      { id: 'c2', name: 'B', number: '02', votes: 10 },
      { id: 'c3', name: 'C', number: '03', votes: 10 },
      { id: 'c4', name: 'D', number: '04', votes: 2 },
    ]);
    expect(computeCompetitionRanks(sorted)).toEqual([1, 2, 2, 4]);
  });

  it('ranks all contestants #1 when everyone has zero votes', () => {
    const sorted = sortContestantsByVotes([
      { id: 'c1', name: 'A', number: '01', votes: 0 },
      { id: 'c2', name: 'B', number: '02', votes: 0 },
      { id: 'c3', name: 'C', number: '03', votes: 0 },
    ]);
    expect(computeCompetitionRanks(sorted)).toEqual([1, 1, 1]);
  });

  it('builds a rank map correctly from unsorted input', () => {
    const map = buildCompetitionRankMap([
      { id: 'd', name: 'Delta', number: '04', votes: 1 },
      { id: 'b', name: 'Beta', number: '02', votes: 7 },
      { id: 'c', name: 'Gamma', number: '03', votes: 7 },
      { id: 'a', name: 'Alpha', number: '01', votes: 15 },
    ]);
    expect(map).toEqual({
      a: 1,
      b: 2,
      c: 2,
      d: 4,
    });
  });
});
