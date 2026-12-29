import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { resolvePublicAppOrigin } from '@/lib/app-origin';
import { getFirebaseAdminAuth } from '@/lib/firebase/admin';
import type { AppLocale } from '@/lib/i18n/locale';
import { isResendConfigured, sendTransactionalEmail } from '@/lib/resend/client';
import { buildPasswordResetTemplate } from '@/lib/resend/templates';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/security/rate-limit';

const requestSchema = z.object({
  email: z.string().trim().email(),
  locale: z.enum(['en', 'fr']).optional(),
});

function resolveLocale(request: NextRequest, bodyLocale?: AppLocale): AppLocale {
  if (bodyLocale === 'fr' || bodyLocale === 'en') return bodyLocale;
  const cookieLocale = request.cookies.get('NEXT_LOCALE')?.value;
  return cookieLocale === 'fr' ? 'fr' : 'en';
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`pwd-reset:${ip}`, 5, 15 * 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many password reset requests. Please wait a few minutes.',
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  if (!isResendConfigured()) {
    return NextResponse.json({ ok: false, fallback: true }, { status: 200 });
  }

  try {
    const auth = getFirebaseAdminAuth();
    const origin = resolvePublicAppOrigin({ request });
    const resetUrl = await auth.generatePasswordResetLink(parsed.data.email, {
      url: `${origin}/sign-in`,
    });

    const locale = resolveLocale(request, parsed.data.locale);
    const email = buildPasswordResetTemplate({ resetUrl, locale });

    await sendTransactionalEmail({
      to: parsed.data.email,
      subject: email.subject,
      html: email.html,
      text: email.text,
      tags: [{ name: 'category', value: 'password_reset' }],
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code) : undefined;
    // Prevent email enumeration: always return success when account doesn't exist.
    if (code === 'auth/user-not-found') {
      return NextResponse.json({ ok: true });
    }
    console.error('Failed to send password reset email:', error);
    return NextResponse.json(
      { error: 'Unable to send password reset email right now. Please try again shortly.' },
      { status: 500 },
    );
  }
}
