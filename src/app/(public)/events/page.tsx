import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CalendarDays, CheckCircle2, Eye, EyeOff, Smartphone, Trophy } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { ContestantDirectory } from '@/components/public/contestants';
import { OfficialWinnersShowcase } from '@/components/public/official-winners-showcase';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventHero, EventStats, TrustStrip } from '@/components/public/page-parts';
import styles from '@/components/public/event-subpages.module.css';
import { EventLocaleProvider } from '@/components/shared/event-locale-provider';
import { resolveEventLocale } from '@/i18n/server-locale';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { eventMonogram } from '@/features/event-templates/registry';
import { ThemeDivider, ThemeTicker } from '@/features/event-templates/theme-art';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatFcfa, formatNumber } from '@/lib/i18n/locale';
import { formatClosesAt, getPublicActiveData } from '@/lib/services/public-data';
import { getEventVotingPhase } from '@/lib/utils/event-lifecycle';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const [{ event }, tMeta] = await Promise.all([getPublicActiveData(), getTranslations('meta')]);
  if (event) {
    return {
      title: tMeta('officialVoting', { title: event.title }),
      description: event.description,
      alternates: { canonical: `/events/${event.slug}` },
    };
  }
  return {
    title: tMeta('eventsEmpty'),
    alternates: { canonical: '/events' },
  };
}

export default async function EventsPage() {
  const { event, contestants } = await getPublicActiveData();

  if (!event) {
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent />
        <TrustStrip />
      </PublicLayout>
    );
  }

  const { locale: eventLocale } = await resolveEventLocale(event.defaultLanguage);
  const [tPub, tCommon, tTpl] = await Promise.all([
    getTranslations({ locale: eventLocale, namespace: 'publicPages' }),
    getTranslations({ locale: eventLocale, namespace: 'common' }),
    getTranslations({ locale: eventLocale, namespace: `templates.${event.template}` }),
  ]);
  const termPlural = tTpl('contestantPlural');
  const monogram = eventMonogram(event.title, event.logoLetters);
  const phase = getEventVotingPhase(event);
  const votingOpen = phase === 'open';
  const winnerIds = phase === 'announced' ? event.announcedWinnerIds : undefined;

  return (
    <EventLocaleProvider defaultLanguage={event.defaultLanguage}>
      <EventTakeoverLayout event={event}>
        <div className={styles.page}>
          <EventHero event={event} locale={eventLocale} />
          <ThemeTicker
            template={event.template}
            items={[
              event.title,
              event.organizer,
              tPub('tickerVotePrice', { price: formatNumber(event.pricePerVoteFcfa, eventLocale) }),
              tPub('tickerContestants', {
                count: event.contestants,
                termPlural: termPlural.toUpperCase(),
              }),
              'MTN MOMO · ORANGE MONEY',
            ]}
          />
          <EventStats event={event} locale={eventLocale} />

          {phase === 'announced' && (
            <OfficialWinnersShowcase event={event} contestants={contestants} />
          )}

          <section className={styles.section} id="details">
            <div className={`site-wrap ${styles.overviewGrid}`}>
              <article className={`${styles.panel} profile-surface-card`}>
                <p className={styles.overline}>{tPub('currentCompetition')}</p>
                <h2 className={styles.panelTitle}>{tPub('meetTheFinalists')}</h2>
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

              <aside className={`${styles.summaryCard} profile-surface-card`}>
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
                    <small>{tPub('presentedBy')}</small>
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
                    <b>{event.closesAt ? formatClosesAt(event.closesAt, eventLocale) : tCommon('openNow')}</b>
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
                  <Link className={styles.secondaryBtn} href="/leaderboard">
                    <Trophy size={15} /> {tPub('fullLeaderboard')}
                  </Link>
                </div>
              </aside>
            </div>
          </section>

          <ThemeDivider template={event.template} />

          <section className={styles.section} id="contestants">
            <div className="site-wrap">
              <div className={styles.sectionHead}>
                <div>
                  <p className={styles.overline}>{event.title}</p>
                  <h2>{tPub('chooseContestant')}</h2>
                </div>
                <Link className={styles.sectionLink} href="/leaderboard">
                  {tPub('fullLeaderboard')} <ArrowRight size={15} />
                </Link>
              </div>
              {contestants.length === 0 ? (
                <div className="empty-state">{tPub('finalistsWillPublish')}</div>
              ) : (
                <ContestantDirectory
                  contestants={contestants}
                  eventSlug={event.slug}
                  resultsVisible={event.resultsVisible}
                  votingOpen={votingOpen}
                  winnerIds={winnerIds}
                />
              )}
            </div>
          </section>
        </div>
      </EventTakeoverLayout>
    </EventLocaleProvider>
  );
}
