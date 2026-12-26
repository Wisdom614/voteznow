import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Globe,
  Layers,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { SingleStageArt, TicketShareArt } from '@/components/public/empty-art';
import {
  BentoVisibilityToggle,
  BentoVoteSimulator,
  HeroThemeShowcase,
} from '@/components/public/empty-playground';
import { FAQ } from '@/components/public/interactions';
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

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{ view?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const previewPlatform = resolvedSearchParams?.view === 'platform';
  const { event: activeEvent, contestants } = await getPublicActiveData();

  if (activeEvent && !previewPlatform) {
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

  const trustPillars = [
    {
      icon: Smartphone,
      title: tEmpty('trust1Title'),
      desc: tEmpty('trust1Desc'),
      carriers: true,
    },
    {
      icon: Layers,
      title: tEmpty('trust2Title'),
      desc: tEmpty('trust2Desc'),
      carriers: false,
    },
    {
      icon: ShieldCheck,
      title: tEmpty('trust3Title'),
      desc: tEmpty('trust3Desc'),
      carriers: false,
    },
    {
      icon: Globe,
      title: tEmpty('trust4Title'),
      desc: tEmpty('trust4Desc'),
      carriers: false,
    },
  ];

  const steps = [
    { num: '01', title: tEmpty('step1Title'), desc: tEmpty('step1Desc') },
    { num: '02', title: tEmpty('step2Title'), desc: tEmpty('step2Desc') },
    { num: '03', title: tEmpty('step3Title'), desc: tEmpty('step3Desc') },
  ];

  return (
    <PublicLayout emptyState>
      <main>
        {/* 1. Hero — value proposition + interactive 5-theme site takeover preview */}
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
              <ul className={styles.heroProofRow} aria-label={tEmpty('stripAria')}>
                <li>
                  <Check size={14} aria-hidden="true" />
                  <span>{tEmpty('heroProof1')}</span>
                </li>
                <li>
                  <Check size={14} aria-hidden="true" />
                  <span>{tEmpty('heroProof2')}</span>
                </li>
                <li>
                  <Check size={14} aria-hidden="true" />
                  <span>{tEmpty('heroProof3')}</span>
                </li>
              </ul>
            </div>

            <HeroThemeShowcase />
          </div>
        </section>

        {/* 2. Trust & Infrastructure Band */}
        <section className={styles.trustBand} aria-label={tEmpty('stripAria')}>
          <div className="site-wrap">
            <div className={styles.trustGrid}>
              {trustPillars.map(({ icon: Icon, title, desc, carriers }) => (
                <article key={title} className={styles.trustItem}>
                  <span className={styles.trustIcon} aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <div className={styles.trustBody}>
                    <h3>
                      {title}
                      {carriers && (
                        <span className={styles.carrierDots} aria-hidden="true">
                          <i className={styles.dotMtn} />
                          <i className={styles.dotOrange} />
                        </span>
                      )}
                    </h3>
                    <p>{desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Interactive Product Bento */}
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

              <article className={`${styles.bentoCard} ${styles.bentoCardWarm} ${styles.span6}`}>
                <div className={styles.bentoCardHead}>
                  <h3>{tEmpty('takeoverTitle')}</h3>
                  <p>{tEmpty('takeoverDesc')}</p>
                </div>
                <SingleStageArt />
              </article>

              <article className={`${styles.bentoCard} ${styles.span6}`}>
                <div className={styles.bentoCardHead}>
                  <h3>{tEmpty('whatsappTitle')}</h3>
                  <p>{tEmpty('whatsappDesc')}</p>
                </div>
                <TicketShareArt />
              </article>
            </div>
          </div>
        </section>

        {/* 4. Three-Step Launch Process */}
        <section className={styles.processSection}>
          <div className="site-wrap">
            <div className={styles.processHead}>
              <h2 className={styles.sectionTitle}>
                {tEmpty('processTitleLead')} <em>{tEmpty('processTitleEm')}</em>
              </h2>
              <p className={styles.sectionLead}>{tEmpty('stepsSubtitle')}</p>
            </div>

            <div className={styles.processGrid}>
              {steps.map((step) => (
                <article key={step.num} className={styles.processCard}>
                  <span className={styles.processNum}>{step.num}</span>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 5. FAQ Accordion */}
        <section className={styles.faqSection} id="faq">
          <div className={`site-wrap ${styles.faqGrid}`}>
            <div className={styles.faqAside}>
              <h2 className={styles.sectionTitle}>
                {tEmpty('faqTitleLead')} <em>{tEmpty('faqTitleEm')}</em>
              </h2>
              <p className={styles.sectionLead}>{tEmpty('faqLead')}</p>
              <Link className={styles.faqLink} href="/contact">
                {tEmpty('faqMoreHelp')} <ArrowRight size={15} />
              </Link>
            </div>
            <div className={styles.faqListWrap}>
              <FAQ />
            </div>
          </div>
        </section>

        {/* 6. Closing Studio CTA Card */}
        <section className={styles.closingWrap}>
          <div className="site-wrap">
            <div className={styles.closingCard}>
              <div className={styles.closingCopy}>
                <h2 className={styles.closingTitle}>
                  {tEmpty('closingTitleLead')} <em>{tEmpty('closingTitleEm')}</em>
                </h2>
                <p className={styles.closingSub}>{tEmpty('closingSub')}</p>
              </div>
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
