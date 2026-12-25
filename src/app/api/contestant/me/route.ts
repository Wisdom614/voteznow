import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
  findContestantForUser,
  updateContestantDetails,
} from '@/lib/services/competitions';
import { contestantSelfUpdateSchema } from '@/validations/schemas';

export async function GET() {
  const auth = await requireApiRole(['contestant', 'super_admin']);
  if (auth.error) return auth.error;

  try {
    const result = await findContestantForUser(auth.session.uid);
    return NextResponse.json(result ?? { event: null, contestant: null });
  } catch (error) {
    console.error('Failed to load contestant profile', error);
    return NextResponse.json({ error: 'Unable to load contestant profile.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiRole(['contestant', 'super_admin']);
  if (auth.error) return auth.error;

  const parsed = contestantSelfUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid profile update payload.', issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const linked = await findContestantForUser(auth.session.uid);
    if (!linked) {
      return NextResponse.json(
        { error: 'Your account is not linked to an active contestant profile yet.' },
        { status: 404 },
      );
    }

    const contestant = await updateContestantDetails(
      linked.event.id,
      linked.contestant.id,
      parsed.data,
      auth.session,
    );
    return NextResponse.json({ event: linked.event, contestant });
  } catch (error) {
    console.error('Failed to update contestant profile', error);
    return NextResponse.json({ error: 'Unable to save profile changes.' }, { status: 500 });
  }
}
