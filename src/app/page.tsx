import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { SingleStageArt, TicketShareArt } from '@/components/public/empty-art';
import {
  BentoVisibilityToggle,
  BentoVoteSimulator,
  HeroThemeShowcase,
} from '@/components/public/empty-playground';
import styles from '@/components/public/empty-state.module.css';
import { EventLocaleProvider } from '@/components/shared/event-locale-provider';
import { resolveEventLocale } from '@/i18n/server-locale';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { EventTakeoverHome } from '@/features/event-templates/event-takeover-home';
import { getPublicActiveData } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const [{ event }, tMeta] = await Promise.all([getPublicActiveData(), getTranslations('meta')]);
  if (event) {
    return {
      title: tMeta('officialVoting', { title: event.title }),
      description: event.description,
    };
  }
  return {
    title: tMeta('title'),
    description: tMeta('description'),
  };
}

export default async function HomePage() {
  const { event: activeEvent, contestants } = await getPublicActiveData();

  if (activeEvent) {
    const { locale: eventLocale } = await resolveEventLocale(activeEvent.defaultLanguage);
    return (
      <EventLocaleProvider defaultLanguage={activeEvent.defaultLanguage}>
        <EventTakeoverLayout event={activeEvent}>
          <EventTakeoverHome
            event={activeEvent}
            contestants={contestants}
            locale={eventLocale}
          />
        </EventTakeoverLayout>
      </EventLocaleProvider>
    );
  }

  const [tEmpty, tCommon] = await Promise.all([
    getTranslations('emptyHome'),
    getTranslations('common'),
  ]);

  return (
    <PublicLayout emptyState>
      <main>
        <section className={styles.hero}>
          <div className={`site-wrap ${styles.heroGrid}`}>
            <div className={styles.heroCopy}>
              <h1 className={styles.heroTitle}>
                {tEmpty('heroTitleLead')} <em>{tEmpty('heroTitleEm')}</em>
              </h1>
              <p className={styles.heroLead}>{tEmpty('heroLead')}</p>
              <div className={styles.actions}>
                <Link className="btn btn-primary" href="/contact">
                  {tCommon('hostAnEvent')} <ArrowRight size={17} />
                </Link>
                <Link className="btn btn-secondary" href="/sign-in">
                  {tEmpty('organiserSignIn')}
                </Link>
              </div>
            </div>

            <HeroThemeShowcase />
          </div>
        </section>

        <section className={styles.bentoSection} id="how-it-works">
          <div className="site-wrap">
            <div className={styles.bentoHead}>
              <h2 className={styles.sectionTitle}>
                {tEmpty('bentoTitleLead')} <em>{tEmpty('bentoTitleEm')}</em>
              </h2>
              <p className={styles.sectionLead}>{tEmpty('bentoLead')}</p>
            </div>

            <div className={styles.bentoGrid}>
              <article className={`${styles.bentoCard} ${styles.span7}`}>
                <div className={styles.bentoCardHead}>
                  <h3>{tEmpty('simTitle')}</h3>
                  <p>{tEmpty('simDesc')}</p>
                </div>
                <BentoVoteSimulator />
              </article>

              <article className={`${styles.bentoCard} ${styles.bentoCardWarm} ${styles.span5}`}>
                <div className={styles.bentoCardHead}>
                  <h3>{tEmpty('visTitle')}</h3>
                  <p>{tEmpty('visDesc')}</p>
                </div>
                <BentoVisibilityToggle />
              </article>

              <article className={`${styles.bentoCard} ${styles.span4}`}>
                <div className={styles.bentoCardHead}>
                  <h3>{tEmpty('takeoverTitle')}</h3>
                  <p>{tEmpty('takeoverDesc')}</p>
                </div>
                <SingleStageArt />
              </article>

              <article className={`${styles.bentoCard} ${styles.bentoCardWarm} ${styles.span4}`}>
                <div className={styles.bentoCardHead}>
                  <h3>{tEmpty('whatsappTitle')}</h3>
                  <p>{tEmpty('whatsappDesc')}</p>
                </div>
                <TicketShareArt />
              </article>

              <article className={`${styles.bentoCard} ${styles.span4}`}>
                <div className={styles.bentoCardHead}>
                  <h3>{tEmpty('stepsTitle')}</h3>
                  <p>{tEmpty('stepsSubtitle')}</p>
                </div>
                <div className={styles.stepList}>
                  <div className={styles.stepRow}>
                    <span className={styles.stepNum}>01</span>
                    <div>
                      <h4>{tEmpty('step1Title')}</h4>
                      <p>{tEmpty('step1Desc')}</p>
                    </div>
                  </div>
                  <div className={styles.stepRow}>
                    <span className={styles.stepNum}>02</span>
                    <div>
                      <h4>{tEmpty('step2Title')}</h4>
                      <p>{tEmpty('step2Desc')}</p>
                    </div>
                  </div>
                  <div className={styles.stepRow}>
                    <span className={styles.stepNum}>03</span>
                    <div>
                      <h4>{tEmpty('step3Title')}</h4>
                      <p>{tEmpty('step3Desc')}</p>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className={styles.closingWrap}>
          <div className="site-wrap">
            <div className={styles.closingCard}>
              <h2 className={styles.closingTitle}>
                {tEmpty('closingTitleLead')} <em>{tEmpty('closingTitleEm')}</em>
              </h2>
              <div className={styles.closingActions}>
                <Link className="btn btn-primary" href="/contact">
                  {tEmpty('contactTeam')} <ArrowRight size={17} />
                </Link>
                <Link className={`btn ${styles.closingGhost}`} href="/sign-in">
                  {tEmpty('openStudio')}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
