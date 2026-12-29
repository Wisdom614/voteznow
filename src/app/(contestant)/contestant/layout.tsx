import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { requirePageRole } from '@/lib/auth/session';
import {
  CONTESTANT_CLIENT_NAMESPACES,
  pickMessageNamespaces,
  type AppMessages,
} from '@/i18n/messages';
import {
  findContestantForUser,
  getActiveCompetition,
  listEventContestants,
} from '@/lib/services/competitions';
import { ContestantShell } from '@/components/contestant/contestant-shell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function ContestantLayout({ children }: { children: React.ReactNode }) {
  const [session, locale, messages] = await Promise.all([
    requirePageRole(['contestant', 'super_admin'], '/contestant/dashboard'),
    getLocale(),
    getMessages(),
  ]);
  const clientMessages = pickMessageNamespaces(
    messages as AppMessages,
    CONTESTANT_CLIENT_NAMESPACES,
  );

  let activeEventTitle: string | null = null;
  let contestantNumber: string | null = null;
  let publicProfileHref: string | null = null;

  try {
    let linked = await findContestantForUser(session.uid);
    if (!linked && session.role === 'super_admin') {
      const active = await getActiveCompetition();
      if (active.event) {
        const contestants = await listEventContestants(active.event.id);
        if (contestants[0]) {
          linked = { event: active.event, contestant: contestants[0] };
        }
      }
    }
    if (linked) {
      activeEventTitle = linked.event.title;
      contestantNumber = linked.contestant.number;
      publicProfileHref = `/events/${linked.event.slug}/contestants/${linked.contestant.slug}`;
    }
  } catch (error) {
    console.error('Unable to load contestant shell context:', error);
  }

  return (
    <NextIntlClientProvider locale={locale} messages={clientMessages}>
      <ContestantShell
        user={session}
        activeEventTitle={activeEventTitle}
        contestantNumber={contestantNumber}
        publicProfileHref={publicProfileHref}
      >
        {children}
      </ContestantShell>
    </NextIntlClientProvider>
  );
}
