import { NextIntlClientProvider } from 'next-intl';
import type { EventDefaultLanguage } from '@/lib/i18n/locale';
import { loadMessages } from '@/i18n/messages';
import { resolveEventLocale } from '@/i18n/server-locale';

export async function EventLocaleProvider({
  defaultLanguage,
  children,
}: {
  defaultLanguage?: EventDefaultLanguage | null;
  children: React.ReactNode;
}) {
  const { locale, overridden } = await resolveEventLocale(defaultLanguage);
  if (!overridden) {
    return <>{children}</>;
  }
  const messages = await loadMessages(locale);
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
