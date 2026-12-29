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
    category: 'technology',
    creator: 'Krenux',
    publisher: 'Krenux',
    title: t('title'),
    description: t('description'),
    keywords: [
      'best voting platform in Cameroon',
      'free voting platform Cameroon',
      'online voting platform Cameroon',
      'free online voting website',
      'create a voting contest Cameroon',
      'MTN MoMo voting platform',
      'Orange Money voting',
      'Miss and Master voting Cameroon',
      'pageant voting website',
      'campus and university voting Cameroon',
      'church awards voting platform',
      'startup pitch competition voting',
      'paid online voting FCFA',
      'live leaderboard voting app',
      'meilleure plateforme de vote au Cameroun',
      'plateforme de vote en ligne gratuite Cameroun',
      'vote en ligne MTN Mobile Money Orange Money',
      'concours Miss et Master Cameroun',
      'créer un concours de vote en ligne',
      'VotezNow',
      'Krenux',
    ],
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
      title: t('title'),
      description: t('description'),
      type: 'website',
      locale: locale === 'fr' ? 'fr_CM' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('title'),
      description: t('description'),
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
