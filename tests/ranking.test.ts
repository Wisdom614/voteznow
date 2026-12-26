import { describe, expect, it } from 'vitest';
import {
  buildCompetitionRankMap,
  computeCompetitionRanks,
  formatContestantNumber,
  formatOrdinalRank,
  normalizeContestantSearchQuery,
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

describe('contestant number and rank formatting', () => {
  it('formats permanent contestant numbers with No. (EN) and N° (FR)', () => {
    expect(formatContestantNumber('05', 'en')).toBe('No. 05');
    expect(formatContestantNumber('05', 'fr')).toBe('N° 05');
    expect(formatContestantNumber('#05', 'en')).toBe('No. 05');
    expect(formatContestantNumber('No. 05', 'fr')).toBe('N° 05');
    expect(formatContestantNumber('N° 05', 'en')).toBe('No. 05');
    expect(formatContestantNumber('A12', 'en')).toBe('No. A12');
    expect(formatContestantNumber('A12', 'fr')).toBe('N° A12');
    expect(formatContestantNumber('   ', 'en')).toBe('');
    expect(formatContestantNumber(null, 'fr')).toBe('');
  });

  it('formats leaderboard ranks as localized ordinals', () => {
    expect(formatOrdinalRank(1, 'en')).toBe('1st');
    expect(formatOrdinalRank(2, 'en')).toBe('2nd');
    expect(formatOrdinalRank(3, 'en')).toBe('3rd');
    expect(formatOrdinalRank(4, 'en')).toBe('4th');
    expect(formatOrdinalRank(11, 'en')).toBe('11th');
    expect(formatOrdinalRank(12, 'en')).toBe('12th');
    expect(formatOrdinalRank(13, 'en')).toBe('13th');
    expect(formatOrdinalRank(21, 'en')).toBe('21st');
    expect(formatOrdinalRank(22, 'en')).toBe('22nd');
    expect(formatOrdinalRank(23, 'en')).toBe('23rd');
    expect(formatOrdinalRank(101, 'en')).toBe('101st');

    expect(formatOrdinalRank(1, 'fr')).toBe('1er');
    expect(formatOrdinalRank(2, 'fr')).toBe('2e');
    expect(formatOrdinalRank(3, 'fr')).toBe('3e');
    expect(formatOrdinalRank(4, 'fr')).toBe('4e');
    expect(formatOrdinalRank(11, 'fr')).toBe('11e');
    expect(formatOrdinalRank(21, 'fr')).toBe('21e');
    expect(formatOrdinalRank(0, 'en')).toBe('');
  });

  it('normalizes search queries across #, No., and N° prefixes', () => {
    expect(normalizeContestantSearchQuery('#05')).toBe('05');
    expect(normalizeContestantSearchQuery('No. 05')).toBe('05');
    expect(normalizeContestantSearchQuery('N° 05')).toBe('05');
    expect(normalizeContestantSearchQuery('  05  ')).toBe('05');
    expect(normalizeContestantSearchQuery('Amara')).toBe('amara');
  });
});
