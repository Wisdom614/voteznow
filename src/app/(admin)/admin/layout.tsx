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

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [session, active, settings, locale, messages] = await Promise.all([
    requirePageRole(['super_admin'], '/admin/dashboard'),
    getActiveCompetition(),
    getPlatformSettings(),
    getLocale(),
    getMessages(),
  ]);
  const clientMessages = pickMessageNamespaces(
    messages as AppMessages,
    ADMIN_CLIENT_NAMESPACES,
  );

  return (
    <NextIntlClientProvider locale={locale} messages={clientMessages}>
      <AdminShell
        user={session}
        activeEventTitle={active.event?.title ?? null}
        votingPaused={settings.votingPaused}
      >
        {children}
      </AdminShell>
    </NextIntlClientProvider>
  );
}
