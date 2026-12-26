import Link from 'next/link';
import { ArrowRight, Smartphone, Trophy, Users } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { Breadcrumbs } from '@/components/public/page-parts';
import { ContestantDirectory } from '@/components/public/contestants';
import styles from '@/components/public/event-subpages.module.css';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventLocaleProvider } from '@/components/shared/event-locale-provider';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { ThemeHeroArt } from '@/features/event-templates/theme-art';
import { resolveEventLocale } from '@/i18n/server-locale';
import { formatFcfa } from '@/lib/i18n/locale';
import { getPublicEventBySlug } from '@/lib/services/public-data';
import { getEventVotingPhase } from '@/lib/utils/event-lifecycle';

export const dynamic = 'force-dynamic';

export default async function ContestantsPage({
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
          heading={tPubMissing('noFinalistsHeading')}
          emphasis={tPubMissing('noFinalistsEm')}
          message={tPubMissing('noFinalistsMsg')}
        />
      </PublicLayout>
    );
  }

  const { locale: eventLocale } = await resolveEventLocale(event.defaultLanguage);
  const [tPub, tTpl] = await Promise.all([
    getTranslations({ locale: eventLocale, namespace: 'publicPages' }),
    getTranslations({ locale: eventLocale, namespace: `templates.${event.template}` }),
  ]);
  const term = tTpl('contestantTerm');
  const termPlural = tTpl('contestantPlural');
  const phase = getEventVotingPhase(event);
  const votingOpen = phase === 'open';
  const winnerIds = phase === 'announced' ? event.announcedWinnerIds : undefined;
  const countLabel =
    event.contestants === 1 ? term.toLowerCase() : termPlural.toLowerCase();

  return (
    <EventLocaleProvider defaultLanguage={event.defaultLanguage}>
      <EventTakeoverLayout event={event}>
        <div className={styles.page}>
          <section className={styles.galleryHero}>
            <ThemeHeroArt template={event.template} compact />
            <div className={`site-wrap ${styles.galleryHeroInner}`}>
              <p className={styles.galleryKicker}>{event.title}</p>
              <h1>{tPub('meetTheTerm', { termPlural: termPlural.toLowerCase() })}</h1>
              <p>{event.description}</p>
              <div className={styles.galleryBar}>
                <div className={styles.galleryChips}>
                  <span className={styles.galleryChip}>
                    <Users size={14} /> <b>{event.contestants}</b> {countLabel}
                  </span>
                  <span className={styles.galleryChip}>
                    <Smartphone size={14} />{' '}
                    <b>{formatFcfa(event.pricePerVoteFcfa, eventLocale)}</b> {tPub('perVote')}
                  </span>
                </div>
                <Link className={styles.galleryLink} href="/leaderboard">
                  <Trophy size={14} /> {tPub('fullLeaderboard')} <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </section>

          <Breadcrumbs
            items={[[event.title, `/events/${event.slug}`], [termPlural]]}
            locale={eventLocale}
          />

          <main className={`site-wrap ${styles.section}`} style={{ minHeight: 420 }}>
            {contestants.length === 0 ? (
              <div className="empty-state">{tPub('finalistsSoon', { termPlural })}</div>
            ) : (
              <ContestantDirectory
                contestants={contestants}
                eventSlug={event.slug}
                resultsVisible={event.resultsVisible}
                votingOpen={votingOpen}
                winnerIds={winnerIds}
              />
            )}
          </main>
        </div>
      </EventTakeoverLayout>
    </EventLocaleProvider>
  );
}
