import { getServerSession } from '@/lib/auth/session';
import { listUserProfiles } from '@/lib/firebase/firestore';
import { AdminUsersManager } from '@/features/auth/admin-users-manager';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const [session, users] = await Promise.all([getServerSession(), listUserProfiles(100)]);
  return <AdminUsersManager initialUsers={users} currentUid={session?.uid ?? ''} />;
}
