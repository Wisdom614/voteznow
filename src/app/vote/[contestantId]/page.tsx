import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Clock3, Crown, Lock, PauseCircle } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { VoteCheckout } from '@/components/public/interactions';
import voteStyles from '@/components/public/vote-checkout.module.css';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventLocaleProvider } from '@/components/shared/event-locale-provider';
import { resolveEventLocale } from '@/i18n/server-locale';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { HeroLiveCountdown } from '@/features/event-templates/hero-stage-module';
import { isSandboxVotingAllowed } from '@/lib/fapshi/client';
import { formatDateTime, formatShortDate } from '@/lib/i18n/locale';
import { getPublicContestantById } from '@/lib/services/public-data';
import { getEventVotingPhase, isEventAcceptingApplications } from '@/lib/utils/event-lifecycle';
import { formatContestantNumber } from '@/lib/utils/ranking';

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
      alternates: { canonical: `/vote/${contestant.id}` },
      robots: { index: false, follow: true },
      openGraph: {
        title,
        description,
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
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
  const phase = getEventVotingPhase(event);

  if (phase !== 'open') {
    const isAnnounced = phase === 'announced';
    const isUpcoming = phase === 'upcoming';
    const isPaused = phase === 'paused';
    const acceptingApplications = isEventAcceptingApplications(event);
    const closedDate = event.votingClosedAt ?? event.closesAt;
    const resultsHref = isAnnounced ? `/events/${event.slug}#winners` : '/leaderboard';
    const startInitialDays =
      isUpcoming && event.votingStartsAt && !Number.isNaN(Date.parse(event.votingStartsAt))
        ? Math.max(0, Math.floor((Date.parse(event.votingStartsAt) - Date.now()) / 86_400_000))
        : 0;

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
                {isAnnounced ? (
                  <Crown size={13} />
                ) : isUpcoming ? (
                  <Clock3 size={13} />
                ) : isPaused ? (
                  <PauseCircle size={13} />
                ) : (
                  <Lock size={13} />
                )}
                <span>{event.title}</span>
              </span>
            </div>

            <div className={voteStyles.receipt} style={{ textAlign: 'center', padding: '32px 22px' }}>
              <div className={voteStyles.receiptHero}>
                <span className={voteStyles.receiptCheck}>
                  {isAnnounced ? (
                    <Crown size={28} />
                  ) : isUpcoming ? (
                    <Clock3 size={28} />
                  ) : isPaused ? (
                    <PauseCircle size={28} />
                  ) : (
                    <Lock size={26} />
                  )}
                </span>
                <h1 className={voteStyles.receiptHeroAmount} style={{ fontSize: 26 }}>
                  {isAnnounced
                    ? tCheckout('winnersAnnouncedTitle')
                    : isUpcoming
                      ? tCheckout('votingUpcomingTitle')
                      : isPaused
                        ? tCheckout('votingPausedTitle')
                        : tCheckout('votingClosedTitle')}
                </h1>
                <p className={voteStyles.receiptSubtitle} style={{ maxWidth: 420, margin: '8px auto 0' }}>
                  {isAnnounced
                    ? tCheckout('winnersAnnouncedBody', { event: event.title })
                    : isUpcoming
                      ? tCheckout('votingUpcomingBody', {
                          event: event.title,
                          date: event.votingStartsAt
                            ? formatDateTime(event.votingStartsAt, locale)
                            : event.title,
                        })
                      : isPaused
                        ? tCheckout('votingPausedBody', { event: event.title })
                        : tCheckout('votingClosedBody', {
                            event: event.title,
                            date: closedDate ? formatShortDate(closedDate, locale) : event.title,
                          })}
                </p>
              </div>

              {isUpcoming && event.votingStartsAt && (
                <div style={{ marginTop: 18 }}>
                  <HeroLiveCountdown
                    closesAt={event.closesAt}
                    startsAt={event.votingStartsAt}
                    variant="inline"
                    initialDays={startInitialDays}
                    votingPhase="upcoming"
                  />
                </div>
              )}

              <div className={voteStyles.summaryBox} style={{ textAlign: 'left', marginTop: 18 }}>
                <div className={voteStyles.summaryRow}>
                  <span>{term}</span>
                  <b>
                    {contestant.name} · {formatContestantNumber(contestant.number, locale)}
                  </b>
                </div>
              </div>

              <div style={{ display: 'grid', gap: 10, marginTop: 20 }}>
                {isUpcoming || isPaused ? (
                  <>
                    <Link className="btn btn-primary" href={profileHref} style={{ width: '100%' }}>
                      {tCheckout('backToProfile', { name: firstName })}
                    </Link>
                    <Link
                      className="btn btn-secondary"
                      href={
                        acceptingApplications
                          ? `/events/${event.slug}/apply`
                          : `/events/${event.slug}/contestants`
                      }
                      style={{ width: '100%' }}
                    >
                      {tCheckout('exploreLineupCta')}
                    </Link>
                  </>
                ) : (
                  <>
                    <Link className="btn btn-primary" href={resultsHref} style={{ width: '100%' }}>
                      {isAnnounced ? tCheckout('viewWinnersCta') : tCheckout('viewStandingsCta')}
                    </Link>
                    <Link className="btn btn-secondary" href={profileHref} style={{ width: '100%' }}>
                      {tCheckout('backToProfile', { name: firstName })}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </main>
        </EventTakeoverLayout>
      </EventLocaleProvider>
    );
  }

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
            eventTemplate={event.template}
            contestantId={contestant.id}
            contestantSlug={contestant.slug}
            contestantName={contestant.name}
            contestantNumber={contestant.number}
            contestantCategory={contestant.category ?? null}
            contestantCity={contestant.city ?? null}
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
