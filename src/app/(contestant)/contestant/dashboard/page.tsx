import { getServerSession } from '@/lib/auth/session';
import {
  findContestantForUser,
  getActiveCompetition,
  listEventContestants,
} from '@/lib/services/competitions';
import { daysUntilClose } from '@/lib/services/public-data';
import { buildCompetitionRankMap, sortContestantsByVotes } from '@/lib/utils/ranking';
import { listEventVotes } from '@/lib/services/voting';
import { ContestantDashboardView } from '@/features/contestants/contestant-dashboard-view';

export const dynamic = 'force-dynamic';

export default async function ContestantDashboardPage() {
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

  if (!linked) {
    return (
      <ContestantDashboardView
        event={null}
        contestant={null}
        rank={null}
        leaderVotes={0}
        totalEventVotes={0}
        rivalName={null}
        rivalDelta={0}
        orderCount={0}
        votesToday={0}
        daysLeft="—"
        recentVotes={[]}
        fallbackName={session?.displayName?.split(' ')[0] || 'Contestant'}
      />
    );
  }

  const [allContestants, votes] = await Promise.all([
    listEventContestants(linked.event.id),
    listEventVotes(linked.event.id, { contestantId: linked.contestant.id }),
  ]);

  const resultsVisible =
    linked.event.resultVisibility === 'live' ||
    Boolean(linked.event.winnersAnnouncedAt) ||
    session?.role === 'super_admin';

  const sorted = resultsVisible ? sortContestantsByVotes(allContestants) : [];
  const rankMap = resultsVisible ? buildCompetitionRankMap(sorted) : {};
  const rank = resultsVisible ? (rankMap[linked.contestant.id] ?? null) : null;
  const leaderVotes = resultsVisible ? (sorted[0]?.votes ?? 0) : 0;
  const totalEventVotes = resultsVisible
    ? sorted.reduce((sum, item) => sum + (item.votes ?? 0), 0)
    : 0;

  let rivalName: string | null = null;
  let rivalDelta = 0;
  if (resultsVisible) {
    if (rank === 1 && sorted.length > 1) {
      const nextRival = sorted.find((c) => c.id !== linked!.contestant.id);
      if (nextRival) {
        rivalName = nextRival.name;
        rivalDelta = Math.max(0, (linked.contestant.votes ?? 0) - (nextRival.votes ?? 0));
      }
    } else if (rank && rank > 1 && sorted[0]) {
      rivalName = sorted[0].name;
      rivalDelta = Math.max(0, (sorted[0].votes ?? 0) - (linked.contestant.votes ?? 0));
    }
  }

  const todayKey = new Date().toISOString().slice(0, 10);
  const votesToday = votes
    .filter((v) => v.createdAt?.slice(0, 10) === todayKey)
    .reduce((sum, v) => sum + v.votes, 0);

  return (
    <ContestantDashboardView
      event={linked.event}
      contestant={linked.contestant}
      rank={rank}
      leaderVotes={leaderVotes}
      totalEventVotes={totalEventVotes}
      rivalName={rivalName}
      rivalDelta={rivalDelta}
      orderCount={votes.length}
      votesToday={votesToday}
      daysLeft={daysUntilClose(linked.event.closesAt ?? null)}
      recentVotes={votes.slice(0, 5)}
      fallbackName={linked.contestant.name.split(' ')[0]}
    />
  );
}
