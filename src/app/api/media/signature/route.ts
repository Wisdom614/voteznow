import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { createSignedUploadParams } from '@/lib/cloudinary/client';
import { checkRateLimit, rateLimitResponse } from '@/lib/security/rate-limit';
import { cloudinarySignSchema } from '@/validations/schemas';

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(['organizer', 'contestant', 'super_admin']);
  if (auth.error) return auth.error;

  const limit = checkRateLimit(`media-sign:${auth.session.uid}`, 20, 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many upload requests. Please wait a moment.',
    );
  }

  const parsed = cloudinarySignSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid upload request.', issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // Contestants may only upload images into the profiles folder under their own UID prefix.
  if (auth.session.role === 'contestant' && parsed.data.folder !== 'profiles') {
    return NextResponse.json(
      { error: 'Contestants may only upload profile photos.' },
      { status: 403 },
    );
  }

  try {
    const safePrefix =
      auth.session.role === 'contestant' ? auth.session.uid : parsed.data.publicIdPrefix;
    const params = createSignedUploadParams(parsed.data.folder, safePrefix);
    return NextResponse.json(params);
  } catch (error) {
    console.error('Unable to sign Cloudinary upload', error);
    return NextResponse.json({ error: 'Media upload signing is unavailable.' }, { status: 500 });
  }
}
