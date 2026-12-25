import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { Breadcrumbs } from '@/components/public/page-parts';
import { VoteCheckout } from '@/components/public/interactions';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventLocaleProvider } from '@/components/shared/event-locale-provider';
import { resolveEventLocale } from '@/i18n/server-locale';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { isSandboxVotingAllowed } from '@/lib/fapshi/client';
import { formatNumber } from '@/lib/i18n/locale';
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
  const [tCheckout, tCommon, tTpl] = await Promise.all([
    getTranslations({ locale, namespace: 'checkout' }),
    getTranslations({ locale, namespace: 'common' }),
    getTranslations({ locale, namespace: `templates.${event.template}` }),
  ]);
  const term = tTpl('contestantTerm');
  const sandboxMode = isSandboxVotingAllowed();

  return (
    <EventLocaleProvider defaultLanguage={event.defaultLanguage}>
      <EventTakeoverLayout event={event}>
        <Breadcrumbs
          locale={locale}
          items={[[event.title, `/events/${event.slug}`], [tCommon('vote')]]}
        />
        <main className="vote-page site-wrap">
          <section className="vote-summary">
            <p className="overline vote-desktop-only">{event.title.toUpperCase()}</p>
            <h1 className="vote-desktop-only">
              {tCheckout('voteForTitle')}
              <br />
              <em>{contestant.name}.</em>
            </h1>
            <p className="vote-desktop-only">
              {tCheckout('summaryDesc', {
                term: term.toLowerCase(),
                number: contestant.number,
              })}
            </p>

            <div className="vote-person">
              <div style={{ background: contestant.color, overflow: 'hidden' }}>
                {contestant.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={contestant.photoUrl}
                    alt={contestant.name}
                    className="mini-avatar-img"
                  />
                ) : (
                  contestant.name
                    .split(' ')
                    .map((x) => x[0])
                    .join('')
                )}
              </div>
              <span>
                <b>{contestant.name}</b>
                <small>
                  {term} #{contestant.number} · {event.title}
                </small>
              </span>
              <strong className="vote-price-pill">
                {formatNumber(event.pricePerVoteFcfa, locale)} <small>FCFA/vote</small>
              </strong>
            </div>

            {sandboxMode && (
              <p className="simulation-note vote-desktop-only">{tCheckout('sandboxBanner')}</p>
            )}
          </section>

          <VoteCheckout
            eventId={event.id}
            eventSlug={event.slug}
            eventTitle={event.title}
            contestantId={contestant.id}
            contestantSlug={contestant.slug}
            contestantName={contestant.name}
            contestantNumber={contestant.number}
            pricePerVoteFcfa={event.pricePerVoteFcfa}
            sandboxMode={sandboxMode}
          />
        </main>
      </EventTakeoverLayout>
    </EventLocaleProvider>
  );
}
