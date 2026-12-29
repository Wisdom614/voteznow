import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  Smartphone,
  Trophy,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { ContestantCard } from '@/components/public/contestants';
import { OfficialWinnersShowcase } from '@/components/public/official-winners-showcase';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { Breadcrumbs, EventHero, EventStats } from '@/components/public/page-parts';
import styles from '@/components/public/event-subpages.module.css';
import { EventLocaleProvider } from '@/components/shared/event-locale-provider';
import { JsonLd } from '@/components/shared/json-ld';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { eventMonogram } from '@/features/event-templates/registry';
import { ThemeDivider, ThemeTicker } from '@/features/event-templates/theme-art';
import { resolveEventLocale } from '@/i18n/server-locale';
import { resolvePublicAppOrigin } from '@/lib/app-origin';
import { buildEventJsonLd } from '@/lib/seo/json-ld';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatFcfa, formatNumber } from '@/lib/i18n/locale';
import { formatClosesAt, getPublicEventBySlug } from '@/lib/services/public-data';
import {
  getEventVotingPhase,
  isEventAcceptingApplications,
} from '@/lib/utils/event-lifecycle';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ eventSlug: string }>;
}): Promise<Metadata> {
  const { eventSlug } = await params;
  const { event, contestants } = await getPublicEventBySlug(eventSlug);
  if (!event) {
    const tMeta = await getTranslations('meta');
    return { title: tMeta('eventsEmpty') };
  }

  const { locale } = await resolveEventLocale(event.defaultLanguage);
  const tMeta = await getTranslations({ locale, namespace: 'meta' });
  const phase = getEventVotingPhase(event);
  const title = tMeta('officialVoting', { title: event.title });
  const description =
    phase === 'announced'
      ? tMeta('eventWinnersDesc', { title: event.title })
      : tMeta('eventDesc', {
          title: event.title,
          count: event.contestants || contestants.length,
          price: formatNumber(event.pricePerVoteFcfa, locale),
        });

  return {
    title,
    description,
    alternates: { canonical: `/events/${event.slug}` },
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

export default async function EventPage({
  params,
}: {
  params: Promise<{ eventSlug: string }>;
}) {
  const { eventSlug } = await params;
  const [{ event, contestants }, tPubMissing] = await Promise.all([
    getPublicEventBySlug(eventSlug),
    getTranslations('publicPages'),
  ]);

  if (!event) {
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent
          compact
          heading={tPubMissing('eventUnavailableHeading')}
          emphasis={tPubMissing('eventUnavailableEm')}
          message={tPubMissing('eventUnavailableMsg')}
        />
      </PublicLayout>
    );
  }

  const { locale: eventLocale } = await resolveEventLocale(event.defaultLanguage);
  const [tPub, tCommon, tTpl] = await Promise.all([
    getTranslations({ locale: eventLocale, namespace: 'publicPages' }),
    getTranslations({ locale: eventLocale, namespace: 'common' }),
    getTranslations({ locale: eventLocale, namespace: `templates.${event.template}` }),
  ]);

  const term = tTpl('contestantTerm');
  const termPlural = tTpl('contestantPlural');
  const monogram = eventMonogram(event.title, event.logoLetters);
  const featured = contestants.slice(0, 6);
  const phase = getEventVotingPhase(event);
  const votingOpen = phase === 'open';
  const acceptingApplications = isEventAcceptingApplications(event);
  const winnerIds = phase === 'announced' ? event.announcedWinnerIds : undefined;

  return (
    <EventLocaleProvider defaultLanguage={event.defaultLanguage}>
      <JsonLd data={buildEventJsonLd(resolvePublicAppOrigin(), event)} />
      <EventTakeoverLayout event={event}>
        <div className={styles.page}>
          <EventHero event={event} locale={eventLocale} />
          <ThemeTicker
            template={event.template}
            items={[
              event.title,
              event.organizer,
              tPub('tickerVotePrice', {
                price: formatNumber(event.pricePerVoteFcfa, eventLocale),
              }),
              tPub('tickerContestants', {
                count: event.contestants,
                termPlural: termPlural.toUpperCase(),
              }),
              'MTN MOMO · ORANGE MONEY',
            ]}
          />
          <EventStats event={event} locale={eventLocale} />
          <Breadcrumbs items={[[event.title]]} locale={eventLocale} />

          {phase === 'announced' && (
            <OfficialWinnersShowcase event={event} contestants={contestants} />
          )}

          {phase === 'closed' && (
            <div className="site-wrap" style={{ paddingTop: 24 }}>
              <div className="hidden-results-banner" style={{ marginTop: 0 }}>
                <strong>{tPub('votingClosedBannerTitle')}</strong>{' '}
                {tPub('votingClosedBannerBody', { organizer: event.organizer })}
              </div>
            </div>
          )}

          <section className={styles.section} id="details">
            <div className={`site-wrap ${styles.overviewGrid}`}>
              <div style={{ display: 'grid', gap: 20 }}>
                <article className={`${styles.panel} profile-surface-card`}>
                  <p className={styles.overline}>
                    {tPub('aboutEvent', { title: event.title.toUpperCase() })}
                  </p>
                  <h2 className={styles.panelTitle}>{tPub('everyVoteCounts')}</h2>
                  <p className={styles.panelLead}>{event.description}</p>

                  {event.rules.length > 0 && (
                    <ul className={styles.rulesList}>
                      {event.rules.map((rule) => (
                        <li key={rule}>
                          <CheckCircle2 size={17} />
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>

                <article className={`${styles.panel} profile-surface-card`}>
                  <p className={styles.overline}>{tPub('fastAndSecure')}</p>
                  <h2 className={styles.panelTitle}>{tPub('howToVote')}</h2>
                  <div className={styles.stepsGrid}>
                    <div className={styles.stepItem}>
                      <span className={styles.stepNum}>01</span>
                      <div>
                        <h3>{tPub('step1Title', { term: term.toLowerCase() })}</h3>
                        <p>{tPub('step1Desc')}</p>
                      </div>
                    </div>
                    <div className={styles.stepItem}>
                      <span className={styles.stepNum}>02</span>
                      <div>
                        <h3>{tPub('step2Title')}</h3>
                        <p>
                          {tPub('step2Desc', {
                            price: formatNumber(event.pricePerVoteFcfa, eventLocale),
                          })}
                        </p>
                      </div>
                    </div>
                    <div className={styles.stepItem}>
                      <span className={styles.stepNum}>03</span>
                      <div>
                        <h3>{tPub('step3Title')}</h3>
                        <p>{tPub('step3Desc')}</p>
                      </div>
                    </div>
                  </div>
                </article>
              </div>

              <aside className={`${styles.summaryCard} ${styles.summarySticky} profile-surface-card`}>
                <div className={styles.orgRow}>
                  <span className={styles.orgMark}>
                    {event.logoMode === 'image' && event.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={optimizeCloudinaryUrl(event.logoUrl, 'logo')}
                        alt={event.organizer}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      monogram
                    )}
                  </span>
                  <div className={styles.orgMeta}>
                    <b>{event.organizer}</b>
                    <small>{tPub('officialPoweredBy')}</small>
                  </div>
                </div>

                <div className={styles.factList}>
                  <div className={styles.factRow}>
                    <span>
                      <Smartphone size={14} /> {tPub('voteRate')}
                    </span>
                    <b>{formatFcfa(event.pricePerVoteFcfa, eventLocale)}</b>
                  </div>
                  <div className={styles.factRow}>
                    <span>
                      <CalendarDays size={14} /> {tPub('eventSchedule')}
                    </span>
                    <b>
                      {event.closesAt
                        ? formatClosesAt(event.closesAt, eventLocale)
                        : tCommon('openNow')}
                    </b>
                  </div>
                  <div className={styles.factRow}>
                    <span>
                      {event.resultsVisible ? <Eye size={14} /> : <EyeOff size={14} />}{' '}
                      {tPub('standingsMode')}
                    </span>
                    <b>{event.resultsVisible ? tCommon('live') : tCommon('hidden')}</b>
                  </div>
                </div>

                <div className={styles.summaryActions}>
                  <Link
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                    href={
                      phase === 'announced'
                        ? `#winners`
                        : `/events/${event.slug}/contestants`
                    }
                  >
                    {phase === 'announced'
                      ? tPub('viewOfficialWinners')
                      : phase === 'closed'
                        ? tPub('viewFinalStandings')
                        : event.ctaLabel?.trim() || tTpl('defaultCta')}{' '}
                    <ArrowRight size={16} />
                  </Link>
                  <Link className={styles.secondaryBtn} href="/leaderboard">
                    <Trophy size={15} /> {tPub('fullLeaderboard')}
                  </Link>
                  {acceptingApplications && (
                    <Link className={styles.secondaryBtn} href={`/events/${event.slug}/apply`}>
                      {tPub('applyBannerCta')} <ArrowRight size={15} />
                    </Link>
                  )}
                </div>
              </aside>
            </div>
          </section>

          {featured.length > 0 && (
            <>
              <ThemeDivider template={event.template} />
              <section className={styles.section}>
                <div className="site-wrap">
                  <div className={styles.sectionHead}>
                    <div>
                      <p className={styles.overline}>{event.title}</p>
                      <h2>{tPub('featuredContestants')}</h2>
                    </div>
                    <Link
                      className={styles.sectionLink}
                      href={`/events/${event.slug}/contestants`}
                    >
                      {tCommon('viewAll')} <ArrowRight size={15} />
                    </Link>
                  </div>
                  <div className="contestant-grid">
                    {featured.map((item) => (
                      <ContestantCard
                        key={item.id}
                        contestant={item}
                        eventSlug={event.slug}
                        resultsVisible={event.resultsVisible}
                        votingOpen={votingOpen}
                        winnerIds={winnerIds}
                      />
                    ))}
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </EventTakeoverLayout>
    </EventLocaleProvider>
  );
}
