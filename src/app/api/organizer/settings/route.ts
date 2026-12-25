import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { getOrganizerSettings, saveOrganizerSettings } from '@/lib/services/organizer-settings';
import { organizerSettingsSchema } from '@/validations/schemas';

export async function GET() {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  try {
    const settings = await getOrganizerSettings(auth.session.uid, {
      organizationName: auth.session.displayName ?? undefined,
      contactEmail: auth.session.email ?? undefined,
    });
    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Failed to load organizer settings', error);
    return NextResponse.json({ error: 'Unable to load settings.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  const parsed = organizerSettingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Check your organisation details and try again.', issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const settings = await saveOrganizerSettings(auth.session.uid, parsed.data);
    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Failed to save organizer settings', error);
    return NextResponse.json({ error: 'Unable to save settings.' }, { status: 500 });
  }
}
