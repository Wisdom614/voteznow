import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { listUserProfiles } from '@/lib/firebase/firestore';

export async function GET() {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  try {
    const users = await listUserProfiles(100);
    return NextResponse.json({ users });
  } catch (error) {
    console.error('Failed to list users', error);
    return NextResponse.json({ error: 'Unable to load users.' }, { status: 500 });
  }
}
