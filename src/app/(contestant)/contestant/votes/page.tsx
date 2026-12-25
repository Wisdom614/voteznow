import { getServerSession } from '@/lib/auth/session';
import {
  findContestantForUser,
  getActiveCompetition,
  listEventContestants,
} from '@/lib/services/competitions';
import { listEventVotes } from '@/lib/services/voting';
import { ContestantVotesView } from '@/features/contestants/contestant-votes-view';

export const dynamic = 'force-dynamic';

export default async function ContestantVotesPage() {
  const session = await getServerSession();
  let linked = session ? await findContestantForUser(session.uid) : null;

  if (!linked && session?.role === 'super_admin') {
    const active = await getActiveCompetition();
    if (active.event) {
      const contestants = await listEventContestants(active.event.id);
      if (contestants[0]) {
        linked = { event: active.event, contestant: contestants[0] };
      }
    }
  }

  const votes = linked
    ? await listEventVotes(linked.event.id, { contestantId: linked.contestant.id })
    : [];

  return (
    <ContestantVotesView
      contestantName={linked?.contestant.name ?? null}
      totalVotes={linked?.contestant.votes ?? 0}
      votes={votes}
    />
  );
}
