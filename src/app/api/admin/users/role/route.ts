import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { setUserRole } from '@/lib/firebase/firestore';
import { updateUserRoleSchema } from '@/validations/schemas';

export async function PATCH(request: NextRequest) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const parsed = updateUserRoleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Valid uid and role are required.', issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (parsed.data.uid === auth.session.uid && parsed.data.role !== 'super_admin') {
    return NextResponse.json(
      { error: 'You cannot remove your own Super Admin role.' },
      { status: 400 },
    );
  }

  try {
    const user = await setUserRole(parsed.data.uid, parsed.data.role, auth.session.uid);
    return NextResponse.json({ user });
  } catch (error) {
    console.error('Failed to update user role', error);
    return NextResponse.json({ error: 'Unable to update user role.' }, { status: 500 });
  }
}
