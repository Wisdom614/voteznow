import { getServerSession } from '@/lib/auth/session';
import {
  findContestantForUser,
  getActiveCompetition,
  listEventContestants,
} from '@/lib/services/competitions';
import { ContestantProfileEditor } from '@/features/contestants/contestant-profile-editor';

export const dynamic = 'force-dynamic';

export default async function ContestantProfilePage() {
  const session = await getServerSession();
  let linked = session ? await findContestantForUser(session.uid) : null;

  // Allow super_admin to preview/edit the first contestant of the active event.
  if (!linked && session?.role === 'super_admin') {
    const active = await getActiveCompetition();
    if (active.event) {
      const contestants = await listEventContestants(active.event.id);
      if (contestants[0]) {
        linked = { event: active.event, contestant: contestants[0] };
      }
    }
  }

  return (
    <ContestantProfileEditor
      event={linked?.event ?? null}
      contestant={linked?.contestant ?? null}
      userRole={session?.role ?? 'contestant'}
    />
  );
}
