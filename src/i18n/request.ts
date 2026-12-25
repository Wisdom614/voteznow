import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import {
  DEFAULT_LOCALE,
  isAppLocale,
  LOCALE_COOKIE_NAME,
  parseAcceptLanguage,
  type AppLocale,
} from '@/lib/i18n/locale';
import { loadMessages } from './messages';

export default getRequestConfig(async ({ locale: explicitLocale }) => {
  let locale: AppLocale = DEFAULT_LOCALE;
  if (isAppLocale(explicitLocale)) {
    locale = explicitLocale;
  } else {
    try {
      const cookieStore = await cookies();
      const cookieValue = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
      if (isAppLocale(cookieValue)) {
        locale = cookieValue;
      } else {
        const headerStore = await headers();
        locale = parseAcceptLanguage(headerStore.get('accept-language'));
      }
    } catch {
      locale = DEFAULT_LOCALE;
    }
  }

  const messages = await loadMessages(locale);
  return {
    locale,
    messages,
  };
});
