import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import { DEFAULT_PUBLIC_APP_ORIGIN, resolvePublicAppOrigin } from '@/lib/app-origin';
import { JsonLd } from '@/components/shared/json-ld';
import { buildOrganizationAndWebsiteJsonLd } from '@/lib/seo/json-ld';
import { FirebaseAppCheckBootstrap } from '@/components/shared/firebase-app-check';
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
  const [t, locale] = await Promise.all([getTranslations('meta'), getLocale()]);
  const appUrl = resolvePublicAppOrigin();
  let metadataBase: URL;
  try {
    metadataBase = new URL(appUrl);
  } catch {
    metadataBase = new URL(DEFAULT_PUBLIC_APP_ORIGIN);
  }
  return {
    metadataBase,
    applicationName: 'VotezNow',
    creator: 'Krenux',
    publisher: 'Krenux',
    title: t('title'),
    description: t('description'),
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    openGraph: {
      siteName: 'VotezNow',
      type: 'website',
      locale: locale === 'fr' ? 'fr_CM' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
    },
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
        <JsonLd data={buildOrganizationAndWebsiteJsonLd(resolvePublicAppOrigin())} />
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          <FirebaseAppCheckBootstrap />
          <RuntimeRecovery />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
