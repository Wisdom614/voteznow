import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { requirePageRole } from '@/lib/auth/session';
import {
  ADMIN_CLIENT_NAMESPACES,
  pickMessageNamespaces,
  type AppMessages,
} from '@/i18n/messages';
import { getActiveCompetition } from '@/lib/services/competitions';
import { getPlatformSettings } from '@/lib/services/platform-settings';
import { AdminShell } from '@/components/admin/admin-shell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [session, locale, messages] = await Promise.all([
    requirePageRole(['super_admin'], '/admin/dashboard'),
    getLocale(),
    getMessages(),
  ]);
  const clientMessages = pickMessageNamespaces(
    messages as AppMessages,
    ADMIN_CLIENT_NAMESPACES,
  );

  let activeEventTitle: string | null = null;
  let votingPaused = false;

  try {
    const [active, settings] = await Promise.all([
      getActiveCompetition(),
      getPlatformSettings(),
    ]);
    activeEventTitle = active.event?.title ?? null;
    votingPaused = settings.votingPaused;
  } catch (error) {
    console.error('Unable to load admin shell context:', error);
  }

  return (
    <NextIntlClientProvider locale={locale} messages={clientMessages}>
      <AdminShell
        user={session}
        activeEventTitle={activeEventTitle}
        votingPaused={votingPaused}
      >
        {children}
      </AdminShell>
    </NextIntlClientProvider>
  );
}
