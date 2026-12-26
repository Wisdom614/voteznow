import { NextIntlClientProvider } from 'next-intl';
import type { EventDefaultLanguage } from '@/lib/i18n/locale';
import {
  EVENT_OVERRIDE_CLIENT_NAMESPACES,
  loadMessages,
  pickMessageNamespaces,
} from '@/i18n/messages';
import { resolveEventLocale } from '@/i18n/server-locale';
import { LocaleLangSync } from './runtime-recovery';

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
  const clientMessages = pickMessageNamespaces(messages, EVENT_OVERRIDE_CLIENT_NAMESPACES);
  return (
    <NextIntlClientProvider locale={locale} messages={clientMessages}>
      <LocaleLangSync locale={locale} />
      {children}
    </NextIntlClientProvider>
  );
}
