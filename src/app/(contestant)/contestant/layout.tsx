import { requirePageRole } from '@/lib/auth/session';
import {
  findContestantForUser,
  getActiveCompetition,
  listEventContestants,
} from '@/lib/services/competitions';
import { ContestantShell } from '@/components/contestant/contestant-shell';

export const dynamic = 'force-dynamic';

export default async function ContestantLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePageRole(['contestant', 'super_admin'], '/contestant/dashboard');

  let activeEventTitle: string | null = null;
  let contestantNumber: string | null = null;
  let publicProfileHref: string | null = null;

  try {
    let linked = await findContestantForUser(session.uid);
    if (!linked && session.role === 'super_admin') {
      const active = await getActiveCompetition();
      if (active.event) {
        const contestants = await listEventContestants(active.event.id);
        if (contestants[0]) {
          linked = { event: active.event, contestant: contestants[0] };
        }
      }
    }
    if (linked) {
      activeEventTitle = linked.event.title;
      contestantNumber = linked.contestant.number;
      publicProfileHref = `/events/${linked.event.slug}/contestants/${linked.contestant.slug}`;
    }
  } catch (error) {
    console.error('Unable to load contestant shell context:', error);
  }

  return (
    <ContestantShell
      user={session}
      activeEventTitle={activeEventTitle}
      contestantNumber={contestantNumber}
      publicProfileHref={publicProfileHref}
    >
      {children}
    </ContestantShell>
  );
}
