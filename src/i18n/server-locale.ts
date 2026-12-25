import { cookies } from 'next/headers';
import { getLocale } from 'next-intl/server';
import {
  DEFAULT_LOCALE,
  isAppLocale,
  LOCALE_COOKIE_NAME,
  type AppLocale,
  type EventDefaultLanguage,
} from '@/lib/i18n/locale';

export async function resolveEventLocale(
  eventDefaultLanguage?: EventDefaultLanguage | null,
): Promise<{ locale: AppLocale; overridden: boolean }> {
  try {
    const cookieStore = await cookies();
    const cookieValue = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
    if (isAppLocale(cookieValue)) {
      return { locale: cookieValue, overridden: false };
    }
  } catch {
    // Fallback below if cookies are unavailable during static rendering.
  }

  if (eventDefaultLanguage === 'en' || eventDefaultLanguage === 'fr') {
    const requestLocale = await getLocale();
    return {
      locale: eventDefaultLanguage,
      overridden: requestLocale !== eventDefaultLanguage,
    };
  }

  const requestLocale = await getLocale();
  return {
    locale: isAppLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE,
    overridden: false,
  };
}
