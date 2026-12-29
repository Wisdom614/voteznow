import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { LeaderboardBoard } from '@/components/public/leaderboard-board';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventLocaleProvider } from '@/components/shared/event-locale-provider';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { resolveEventLocale } from '@/i18n/server-locale';
import { getPublicActiveData } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const [{ event }, tMeta] = await Promise.all([getPublicActiveData(), getTranslations('meta')]);
  if (event) {
    return {
      title: tMeta('leaderboardTitle', { title: event.title }),
      description: event.description,
      alternates: { canonical: '/leaderboard' },
    };
  }
  return {
    title: tMeta('leaderboardEmpty'),
    alternates: { canonical: '/leaderboard' },
  };
}

export default async function LeaderboardPage() {
  const { event, contestants } = await getPublicActiveData();

  if (!event) {
    const tPubEmpty = await getTranslations('publicPages');
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent
          compact
          heading={tPubEmpty('leaderboardEmptyHeading')}
          emphasis={tPubEmpty('leaderboardEmptyEm')}
          message={tPubEmpty('leaderboardEmptyMsg')}
        />
      </PublicLayout>
    );
  }

  await resolveEventLocale(event.defaultLanguage);

  return (
    <EventLocaleProvider defaultLanguage={event.defaultLanguage}>
      <EventTakeoverLayout event={event}>
        <LeaderboardBoard event={event} contestants={contestants} />
      </EventTakeoverLayout>
    </EventLocaleProvider>
  );
}
