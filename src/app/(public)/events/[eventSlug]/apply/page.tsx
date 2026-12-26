import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ContestantApplyFlow } from '@/components/public/contestant-apply-flow';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { PublicLayout } from '@/components/public/site-shell';
import { EventLocaleProvider } from '@/components/shared/event-locale-provider';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { resolveEventLocale } from '@/i18n/server-locale';
import { getApplyEventBySlug } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ eventSlug: string }>;
}): Promise<Metadata> {
  const { eventSlug } = await params;
  const { event } = await getApplyEventBySlug(eventSlug);
  if (!event) {
    return { title: 'Applications unavailable — VotezNow' };
  }
  return {
    title: `Apply — ${event.title}`,
    description: `Submit your contestant application for ${event.title}.`,
  };
}

export default async function EventApplyPage({
  params,
}: {
  params: Promise<{ eventSlug: string }>;
}) {
  const { eventSlug } = await params;
  const [{ event, status, categories, organizerWhatsappPhone }, tApplyFallback] = await Promise.all([
    getApplyEventBySlug(eventSlug),
    getTranslations('apply'),
  ]);

  if (!event || status === 'not_found') {
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent
          compact
          heading={tApplyFallback('closedHeading')}
          emphasis={tApplyFallback('closedEm')}
          message={tApplyFallback('notFoundMsg')}
        />
      </PublicLayout>
    );
  }

  const { locale } = await resolveEventLocale(event.defaultLanguage);
  const tApply = await getTranslations({ locale, namespace: 'apply' });

  if (status !== 'open') {
    return (
      <EventLocaleProvider defaultLanguage={event.defaultLanguage}>
        <EventTakeoverLayout event={event}>
          <main className="site-wrap" style={{ padding: '48px 0 80px', maxWidth: 560, textAlign: 'center' }}>
            <h1 style={{ fontSize: 'clamp(28px, 6vw, 40px)', margin: '0 0 12px' }}>
              {tApply('closedHeading')} <em>{tApply('closedEm')}</em>
            </h1>
            <p style={{ color: 'var(--tpl-muted-ink, #5b6778)', lineHeight: 1.6, margin: '0 0 24px' }}>
              {tApply('closedMsg', { event: event.title })}
            </p>
            <Link className="btn btn-primary" href={`/events/${event.slug}`}>
              {tApply('backToEvent')}
            </Link>
          </main>
        </EventTakeoverLayout>
      </EventLocaleProvider>
    );
  }

  return (
    <EventLocaleProvider defaultLanguage={event.defaultLanguage}>
      <EventTakeoverLayout event={event}>
        <ContestantApplyFlow
          event={event}
          suggestedCategories={categories}
          initialOrganizerWhatsapp={organizerWhatsappPhone}
        />
      </EventTakeoverLayout>
    </EventLocaleProvider>
  );
}
