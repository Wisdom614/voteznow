import type { ContestantDocument, EventDocument } from '@/types/domain';

export function areEventResultsVisible(event: Pick<EventDocument, 'resultVisibility' | 'winnersAnnouncedAt'>): boolean {
  return event.resultVisibility === 'live' || Boolean(event.winnersAnnouncedAt);
}

/**
 * Returns a safe public projection of an event, stripping internal revenue and organizer IDs
 * and masking totalVotes whenever results are hidden.
 */
export function sanitizePublicEvent(event: EventDocument) {
  const resultsVisible = areEventResultsVisible(event);
  const {
    totalRevenueFcfa: _rev,
    organizerId: _orgId,
    ...rest
  } = event as EventDocument & { totalRevenueFcfa?: number };
  void _rev;
  void _orgId;
  return {
    ...rest,
    totalVotes: resultsVisible ? event.totalVotes : 0,
  };
}

/**
 * Returns a safe public projection of contestants, stripping userId links, masking votes
 * when results are hidden, and sorting by ballot number instead of vote rank when hidden.
 */
export function sanitizePublicContestants(
  event: Pick<EventDocument, 'resultVisibility' | 'winnersAnnouncedAt'>,
  contestants: ContestantDocument[],
) {
  const resultsVisible = areEventResultsVisible(event);
  const ordered = resultsVisible
    ? contestants
    : [...contestants].sort((a, b) =>
        a.number.localeCompare(b.number, undefined, { numeric: true }),
      );

  return ordered.map((c) => {
    const { userId: _userId, ...rest } = c;
    void _userId;
    return {
      ...rest,
      votes: resultsVisible ? c.votes : null,
    };
  });
}
