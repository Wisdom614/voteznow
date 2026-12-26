import { getServerSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

/**
 * Lightweight deployment readiness check.
 * Public callers receive only { status: 'ok', timestamp };
 * detailed boolean configuration checks are restricted to super_admin.
 */
export async function GET() {
  const timestamp = new Date().toISOString();
  const session = await getServerSession().catch(() => null);

  if (session?.role !== 'super_admin') {
    return Response.json(
      { status: 'ok', timestamp },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  }

  const firebaseClient = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  );
  const firebaseAdmin = Boolean(
    (process.env.FIREBASE_ADMIN_PROJECT_ID ||
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) &&
      process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
      process.env.FIREBASE_ADMIN_PRIVATE_KEY,
  );
  const appCheck = Boolean(process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY);
  const cloudinary = Boolean(
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
  const fapshiPayments = Boolean(
    process.env.FAPSHI_API_USER && process.env.FAPSHI_API_KEY,
  );
  const fapshiPayouts = Boolean(
    process.env.FAPSHI_PAYOUT_API_USER && process.env.FAPSHI_PAYOUT_API_KEY,
  );
  const fapshiWebhookSecret = Boolean(process.env.FAPSHI_WEBHOOK_SECRET);

  return Response.json(
    {
      status: 'ok',
      timestamp,
      checks: {
        firebaseClient,
        firebaseAdmin,
        appCheck,
        cloudinary,
        fapshiPayments,
        fapshiPayouts,
        fapshiWebhookSecret,
      },
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
