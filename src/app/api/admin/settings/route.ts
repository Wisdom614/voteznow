import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { getPlatformSettings, updatePlatformSettings } from '@/lib/services/platform-settings';
import { platformSettingsSchema } from '@/validations/schemas';

export async function GET() {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  try {
    const settings = await getPlatformSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Failed to load platform settings', error);
    return NextResponse.json({ error: 'Unable to load platform settings.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const parsed = platformSettingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Check the commission rate and settings payload.', issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const settings = await updatePlatformSettings(parsed.data, auth.session);
    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Failed to update platform settings', error);
    return NextResponse.json({ error: 'Unable to update platform settings.' }, { status: 500 });
  }
}
