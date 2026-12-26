import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import { RuntimeRecovery } from '@/components/shared/runtime-recovery';
import {
  PUBLIC_CLIENT_NAMESPACES,
  pickMessageNamespaces,
  type AppMessages,
} from '@/i18n/messages';
import { fontVariablesClass } from './fonts';
import './globals.css';
import '@/features/event-templates/event-templates.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return {
    title: t('title'),
    description: t('description'),
    other: {
      google: 'notranslate',
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  const clientMessages = pickMessageNamespaces(
    messages as AppMessages,
    PUBLIC_CLIENT_NAMESPACES,
  );
  return (
    <html lang={locale} className={fontVariablesClass} translate="no" suppressHydrationWarning>
      <body>
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          <RuntimeRecovery />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
