import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { resolvePublicAppOrigin } from '@/lib/app-origin';
import { getFirebaseAdminAuth } from '@/lib/firebase/admin';
import type { AppLocale } from '@/lib/i18n/locale';
import { isResendConfigured, sendTransactionalEmail } from '@/lib/resend/client';
import { buildVerifyEmailTemplate } from '@/lib/resend/templates';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/security/rate-limit';

const requestSchema = z.object({
  idToken: z.string().min(20),
  name: z.string().max(120).optional(),
  locale: z.enum(['en', 'fr']).optional(),
});

function resolveLocale(request: NextRequest, bodyLocale?: AppLocale): AppLocale {
  if (bodyLocale === 'fr' || bodyLocale === 'en') return bodyLocale;
  const cookieLocale = request.cookies.get('NEXT_LOCALE')?.value;
  return cookieLocale === 'fr' ? 'fr' : 'en';
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`send-verify:${ip}`, 5, 15 * 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many verification emails requested. Please wait a few minutes.',
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'An authentication token is required.' }, { status: 400 });
  }

  if (!isResendConfigured()) {
    return NextResponse.json({ ok: false, fallback: true }, { status: 200 });
  }

  try {
    const auth = getFirebaseAdminAuth();
    const decoded = await auth.verifyIdToken(parsed.data.idToken);

    if (!decoded.email) {
      return NextResponse.json({ error: 'No email address found for this account.' }, { status: 400 });
    }

    if (decoded.email_verified) {
      return NextResponse.json({ ok: true, alreadyVerified: true });
    }

    const origin = resolvePublicAppOrigin({ request });
    const verifyUrl = await auth.generateEmailVerificationLink(decoded.email, {
      url: `${origin}/sign-in?verified=1`,
    });

    const locale = resolveLocale(request, parsed.data.locale);
    const email = buildVerifyEmailTemplate({
      name: parsed.data.name || decoded.name || null,
      verifyUrl,
      locale,
    });

    await sendTransactionalEmail({
      to: decoded.email,
      subject: email.subject,
      html: email.html,
      text: email.text,
      tags: [{ name: 'category', value: 'email_verification' }],
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Failed to send verification email:', error);
    return NextResponse.json(
      { error: 'Unable to send verification email right now. Please try again shortly.' },
      { status: 500 },
    );
  }
}
