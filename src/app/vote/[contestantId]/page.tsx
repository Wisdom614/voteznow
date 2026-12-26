import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Lock } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { VoteCheckout } from '@/components/public/interactions';
import voteStyles from '@/components/public/vote-checkout.module.css';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventLocaleProvider } from '@/components/shared/event-locale-provider';
import { resolveEventLocale } from '@/i18n/server-locale';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { isSandboxVotingAllowed } from '@/lib/fapshi/client';
import { getPublicContestantById } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ contestantId: string }>;
}): Promise<Metadata> {
  const { contestantId } = await params;
  const [{ event, contestant }, tMeta] = await Promise.all([
    getPublicContestantById(contestantId),
    getTranslations('meta'),
  ]);
  if (event && contestant) {
    const title = tMeta('voteForTitle', {
      name: contestant.name,
      number: contestant.number,
      event: event.title,
    });
    const description = tMeta('voteForDesc', { name: contestant.name, event: event.title });
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        images: contestant.photoUrl
          ? [{ url: contestant.photoUrl, alt: contestant.name }]
          : undefined,
      },
      twitter: {
        card: contestant.photoUrl ? 'summary_large_image' : 'summary',
        title,
        description,
        images: contestant.photoUrl ? [contestant.photoUrl] : undefined,
      },
    };
  }
  return { title: tMeta('voteTitle') };
}

export default async function VotePage({
  params,
}: {
  params: Promise<{ contestantId: string }>;
}) {
  const { contestantId } = await params;
  const { event, contestant } = await getPublicContestantById(contestantId);

  if (!event || !contestant) {
    const tCheckoutClosed = await getTranslations('checkout');
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent
          compact
          heading={tCheckoutClosed('closedHeading')}
          emphasis={tCheckoutClosed('closedEm')}
          message={tCheckoutClosed('closedMsg')}
        />
      </PublicLayout>
    );
  }

  const { locale } = await resolveEventLocale(event.defaultLanguage);
  const [tCheckout, tTpl] = await Promise.all([
    getTranslations({ locale, namespace: 'checkout' }),
    getTranslations({ locale, namespace: `templates.${event.template}` }),
  ]);
  const term = tTpl('contestantTerm');
  const firstName = contestant.name.split(' ')[0] || contestant.name;
  const sandboxMode = isSandboxVotingAllowed();
  const profileHref = `/events/${event.slug}/contestants/${contestant.slug}`;

  return (
    <EventLocaleProvider defaultLanguage={event.defaultLanguage}>
      <EventTakeoverLayout event={event}>
        <main className={voteStyles.shell}>
          <div className={voteStyles.topBar}>
            <Link href={profileHref} className={voteStyles.backLink}>
              <ArrowLeft size={15} />
              <span>{tCheckout('backToProfile', { name: firstName })}</span>
            </Link>
            <span className={voteStyles.secureCue}>
              <Lock size={13} />
              <span>Mobile Money</span>
            </span>
          </div>

          {sandboxMode && (
            <p className={voteStyles.sandboxNote}>{tCheckout('sandboxBanner')}</p>
          )}

          <VoteCheckout
            eventId={event.id}
            eventSlug={event.slug}
            eventTitle={event.title}
            contestantId={contestant.id}
            contestantSlug={contestant.slug}
            contestantName={contestant.name}
            contestantNumber={contestant.number}
            contestantPhotoUrl={contestant.photoUrl ?? null}
            contestantColor={contestant.color}
            contestantTerm={term}
            pricePerVoteFcfa={event.pricePerVoteFcfa}
            sandboxMode={sandboxMode}
          />
        </main>
      </EventTakeoverLayout>
    </EventLocaleProvider>
  );
}
