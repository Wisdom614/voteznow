import { describe, expect, it } from 'vitest';
import {
  getEventVotingPhase,
  isBeforeStartDate,
  isEventAcceptingApplications,
  isEventAcceptingVotes,
  isStopDatePassed,
  resolveOfficialWinners,
} from '@/lib/utils/event-lifecycle';

const NOW = Date.parse('2026-12-26T12:00:00.000Z');
const PAST = '2026-12-26T11:59:59.000Z';
const EXACT = '2026-12-26T12:00:00.000Z';
const FUTURE = '2026-12-27T12:00:00.000Z';

describe('event lifecycle helpers', () => {
  it('checks start date and stop date accurately', () => {
    expect(isBeforeStartDate(FUTURE, NOW)).toBe(true);
    expect(isBeforeStartDate(EXACT, NOW)).toBe(false);
    expect(isBeforeStartDate(PAST, NOW)).toBe(false);
    expect(isBeforeStartDate(null, NOW)).toBe(false);
    expect(isBeforeStartDate('not-a-date', NOW)).toBe(false);

    expect(isStopDatePassed(PAST, NOW)).toBe(true);
    expect(isStopDatePassed(EXACT, NOW)).toBe(true);
    expect(isStopDatePassed(FUTURE, NOW)).toBe(false);
    expect(isStopDatePassed(null, NOW)).toBe(false);
    expect(isStopDatePassed(undefined, NOW)).toBe(false);
    expect(isStopDatePassed('not-a-date', NOW)).toBe(false);
  });

  it('computes upcoming, paused, open, closed, and announced phases with proper precedence', () => {
    expect(getEventVotingPhase({ status: 'active', closesAt: FUTURE }, NOW)).toBe('open');
    expect(getEventVotingPhase({ status: 'active', closesAt: null }, NOW)).toBe('open');

    // Upcoming & paused states keep active events visible without accepting votes
    expect(
      getEventVotingPhase({ status: 'active', votingStartsAt: FUTURE, closesAt: null }, NOW),
    ).toBe('upcoming');
    expect(
      getEventVotingPhase({ status: 'active', votingStartsAt: EXACT, closesAt: null }, NOW),
    ).toBe('open');
    expect(
      getEventVotingPhase({ status: 'active', votingStartsAt: PAST, closesAt: null }, NOW),
    ).toBe('open');
    expect(
      getEventVotingPhase(
        { status: 'active', votingPaused: true, votingStartsAt: FUTURE, closesAt: null },
        NOW,
      ),
    ).toBe('paused');

    expect(getEventVotingPhase({ status: 'active', closesAt: PAST }, NOW)).toBe('closed');
    expect(
      getEventVotingPhase(
        { status: 'active', closesAt: FUTURE, votingClosedAt: PAST, votingPaused: true },
        NOW,
      ),
    ).toBe('closed');
    expect(getEventVotingPhase({ status: 'completed', closesAt: FUTURE }, NOW)).toBe('closed');
    expect(getEventVotingPhase({ status: 'draft', closesAt: FUTURE }, NOW)).toBe('closed');

    // Announced always takes precedence
    expect(
      getEventVotingPhase(
        {
          status: 'completed',
          closesAt: PAST,
          votingClosedAt: PAST,
          votingPaused: true,
          votingStartsAt: FUTURE,
          winnersAnnouncedAt: EXACT,
        },
        NOW,
      ),
    ).toBe('announced');
  });

  it('gates votes and applications cleanly', () => {
    expect(isEventAcceptingVotes({ status: 'active', closesAt: FUTURE }, NOW)).toBe(true);
    expect(
      isEventAcceptingVotes({ status: 'active', votingStartsAt: FUTURE, closesAt: null }, NOW),
    ).toBe(false);
    expect(
      isEventAcceptingVotes({ status: 'active', votingPaused: true, closesAt: FUTURE }, NOW),
    ).toBe(false);
    expect(isEventAcceptingVotes({ status: 'active', closesAt: PAST }, NOW)).toBe(false);
    expect(
      isEventAcceptingVotes(
        { status: 'active', closesAt: FUTURE, votingClosedAt: PAST },
        NOW,
      ),
    ).toBe(false);
    expect(isEventAcceptingVotes({ status: 'draft', closesAt: FUTURE }, NOW)).toBe(false);

    // Self-apply remains open during upcoming & paused phases before close
    expect(
      isEventAcceptingApplications(
        {
          status: 'active',
          contestantRegistrationMode: 'self_apply',
          votingStartsAt: FUTURE,
          closesAt: null,
        },
        NOW,
      ),
    ).toBe(true);
    expect(
      isEventAcceptingApplications(
        {
          status: 'active',
          contestantRegistrationMode: 'self_apply',
          votingPaused: true,
          closesAt: FUTURE,
        },
        NOW,
      ),
    ).toBe(true);

    // Draft events with self_apply can accept applications before closing
    expect(
      isEventAcceptingApplications(
        { status: 'draft', contestantRegistrationMode: 'self_apply', closesAt: FUTURE },
        NOW,
      ),
    ).toBe(true);
    expect(
      isEventAcceptingApplications(
        { status: 'active', contestantRegistrationMode: 'self_apply', closesAt: PAST },
        NOW,
      ),
    ).toBe(false);
    expect(
      isEventAcceptingApplications(
        {
          status: 'active',
          contestantRegistrationMode: 'self_apply',
          closesAt: FUTURE,
          votingClosedAt: EXACT,
        },
        NOW,
      ),
    ).toBe(false);
    expect(
      isEventAcceptingApplications(
        {
          status: 'active',
          contestantRegistrationMode: 'manual',
          closesAt: FUTURE,
        },
        NOW,
      ),
    ).toBe(false);
  });

  it('resolves single, tied, pinned, and empty official winners', () => {
    expect(resolveOfficialWinners([])).toEqual({
      champions: [],
      runnersUp: [],
      podium: [],
      hasTieForFirst: false,
    });

    const single = resolveOfficialWinners([
      { id: 'c3', name: 'C', number: '03', votes: 10 },
      { id: 'c1', name: 'A', number: '01', votes: 50 },
      { id: 'c2', name: 'B', number: '02', votes: 30 },
      { id: 'c4', name: 'D', number: '04', votes: 5 },
    ]);
    expect(single.hasTieForFirst).toBe(false);
    expect(single.champions.map((c) => c.id)).toEqual(['c1']);
    expect(single.runnersUp.map((c) => c.id)).toEqual(['c2', 'c3']);
    expect(single.podium.map((c) => c.id)).toEqual(['c1', 'c2', 'c3']);

    const tied = resolveOfficialWinners([
      { id: 'c1', name: 'A', number: '01', votes: 40 },
      { id: 'c2', name: 'B', number: '02', votes: 40 },
      { id: 'c3', name: 'C', number: '03', votes: 20 },
    ]);
    expect(tied.hasTieForFirst).toBe(true);
    expect(tied.champions.map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(tied.runnersUp.map((c) => c.id)).toEqual(['c3']);

    const pinned = resolveOfficialWinners(
      [
        { id: 'c1', name: 'A', number: '01', votes: 50 },
        { id: 'c2', name: 'B', number: '02', votes: 30 },
      ],
      ['c2'],
    );
    expect(pinned.champions.map((c) => c.id)).toEqual(['c2']);
    expect(pinned.runnersUp.map((c) => c.id)).toEqual(['c1']);
  });
});
