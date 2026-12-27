import { getServerSession } from '@/lib/auth/session';
import { listUserProfiles } from '@/lib/firebase/firestore';
import { safeFetch } from '@/lib/utils/safe-fetch';
import { AdminUsersManager } from '@/features/auth/admin-users-manager';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const [session, users] = await Promise.all([
    getServerSession(),
    safeFetch(listUserProfiles(100), [], 'admin.users.list'),
  ]);
  return <AdminUsersManager initialUsers={users} currentUid={session?.uid ?? ''} />;
}
