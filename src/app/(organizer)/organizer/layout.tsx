import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { requirePageRole } from '@/lib/auth/session';
import {
  ORGANIZER_CLIENT_NAMESPACES,
  pickMessageNamespaces,
  type AppMessages,
} from '@/i18n/messages';
import { getActiveCompetition, listEvents } from '@/lib/services/competitions';
import { OrganizerShell } from '@/components/organizer/organizer-shell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function OrganizerLayout({ children }: { children: React.ReactNode }) {
  const [session, locale, messages] = await Promise.all([
    requirePageRole(['organizer', 'super_admin'], '/organizer/dashboard'),
    getLocale(),
    getMessages(),
  ]);
  const clientMessages = pickMessageNamespaces(
    messages as AppMessages,
    ORGANIZER_CLIENT_NAMESPACES,
  );

  let currentEventTitle: string | null = null;
  let currentEventLive = false;

  try {
    const [events, active] = await Promise.all([
      listEvents(session.role === 'super_admin' ? undefined : session.uid),
      getActiveCompetition(),
    ]);
    const primaryEvent =
      events.find((e) => e.id === active.event?.id) ??
      events.find((e) => e.status === 'active') ??
      events[0] ??
      null;
    if (primaryEvent) {
      currentEventTitle = primaryEvent.title;
      currentEventLive = primaryEvent.status === 'active';
    }
  } catch (error) {
    console.error('Unable to load organizer shell context:', error);
  }

  return (
    <NextIntlClientProvider locale={locale} messages={clientMessages}>
      <OrganizerShell
        user={session}
        currentEventTitle={currentEventTitle}
        currentEventLive={currentEventLive}
      >
        {children}
      </OrganizerShell>
    </NextIntlClientProvider>
  );
}
