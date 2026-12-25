import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { createSignedUploadParams } from '@/lib/cloudinary/client';
import { cloudinarySignSchema } from '@/validations/schemas';

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(['organizer', 'contestant', 'super_admin']);
  if (auth.error) return auth.error;

  const parsed = cloudinarySignSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid upload request.', issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // Contestants may only upload images into the profiles folder.
  if (auth.session.role === 'contestant' && parsed.data.folder !== 'profiles') {
    return NextResponse.json(
      { error: 'Contestants may only upload profile photos.' },
      { status: 403 },
    );
  }

  try {
    const safePrefix =
      parsed.data.publicIdPrefix ||
      (auth.session.role === 'contestant' ? auth.session.uid : undefined);
    const params = createSignedUploadParams(parsed.data.folder, safePrefix);
    return NextResponse.json(params);
  } catch (error) {
    console.error('Unable to sign Cloudinary upload', error);
    return NextResponse.json({ error: 'Media upload signing is unavailable.' }, { status: 500 });
  }
}
