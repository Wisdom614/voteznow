import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { LOCALE_COOKIE_NAME } from '@/lib/i18n/locale';

const localeBodySchema = z.object({
  locale: z.enum(['en', 'fr']),
});

export async function POST(request: NextRequest) {
  try {
    const json = await request.json();
    const parsed = localeBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid locale' }, { status: 400 });
    }

    const { locale } = parsed.data;
    const response = NextResponse.json({ ok: true, locale });
    response.cookies.set(LOCALE_COOKIE_NAME, locale, {
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
      sameSite: 'lax',
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
