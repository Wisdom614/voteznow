import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { revokeUserSessions, setUserSuspension } from '@/lib/firebase/firestore';
import { getUserBehaviorProfile } from '@/lib/services/risk-radar';
import { formatZodValidationError } from '@/validations/format';
import { adminUserActionSchema } from '@/validations/schemas';

const SAFE_UID_RE = /^[a-zA-Z0-9_-]{4,128}$/;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ uid: string }> },
) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { uid } = await context.params;
  if (!SAFE_UID_RE.test(uid)) {
    return NextResponse.json({ error: 'Invalid user ID.' }, { status: 400 });
  }

  try {
    const profile = await getUserBehaviorProfile(uid);
    if (!profile) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    return NextResponse.json({ profile });
  } catch (error) {
    console.error('Failed to load user behavior profile:', error);
    return NextResponse.json(
      { error: 'Unable to load user profile right now.' },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ uid: string }> },
) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { uid } = await context.params;
  if (!SAFE_UID_RE.test(uid)) {
    return NextResponse.json({ error: 'Invalid user ID.' }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminUserActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      formatZodValidationError(parsed.error, 'Please review the action details.'),
      { status: 400 },
    );
  }

  try {
    if (parsed.data.action === 'revoke_sessions') {
      await revokeUserSessions(uid, auth.session.uid);
      return NextResponse.json({ ok: true });
    }

    if (parsed.data.action === 'suspend') {
      const user = await setUserSuspension(
        uid,
        true,
        parsed.data.reason ?? null,
        auth.session.uid,
      );
      return NextResponse.json({ user });
    }

    const user = await setUserSuspension(uid, false, null, auth.session.uid);
    return NextResponse.json({ user });
  } catch (error) {
    if (error instanceof Error && error.message === 'CANNOT_SUSPEND_SELF') {
      return NextResponse.json(
        { error: 'You cannot suspend your own administrator account.' },
        { status: 400 },
      );
    }
    console.error('Failed to execute admin user action:', error);
    return NextResponse.json(
      { error: 'Unable to apply this account action right now.' },
      { status: 500 },
    );
  }
}
