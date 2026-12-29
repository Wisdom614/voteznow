import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import {
  PromoKitShowcaseArt,
  StudioWorkflowArt,
} from '@/components/public/empty-art';
import {
  BentoVisibilityToggle,
  BentoVoteSimulator,
  HeroThemeShowcase,
} from '@/components/public/empty-playground';
import { ScrollProgressBar, ScrollReveal } from '@/components/public/scroll-reveal';
import {
  HeroKineticField,
  LiveVoteStream,
  ResendVoteCube,
  ScrollRollingCoin,
} from '@/components/public/landing-kinetic-motion';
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
      alternates: { canonical: '/' },
    };
  }
  return {
    title: tMeta('title'),
    description: tMeta('description'),
    alternates: { canonical: '/' },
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

  const facts = [
    { num: '01', val: tEmpty('fact1Val'), sub: tEmpty('fact1Sub') },
    { num: '02', val: tEmpty('fact2Val'), sub: tEmpty('fact2Sub') },
    { num: '03', val: tEmpty('fact3Val'), sub: tEmpty('fact3Sub') },
    { num: '04', val: tEmpty('fact4Val'), sub: tEmpty('fact4Sub') },
  ];

  const steps = [
    { num: '01', title: tEmpty('step1Title'), desc: tEmpty('step1Desc') },
    { num: '02', title: tEmpty('step2Title'), desc: tEmpty('step2Desc') },
    { num: '03', title: tEmpty('step3Title'), desc: tEmpty('step3Desc') },
  ];

  return (
    <PublicLayout emptyState>
      <main>
        <ScrollProgressBar />
        <ScrollRollingCoin />

        {/* 1. Spacious Hero — concise headline + interactive 7-theme showcase */}
        <section className={styles.hero}>
          <HeroKineticField />
          <div className={`site-wrap ${styles.heroGrid}`}>
            <div className={styles.heroCopy}>
              <h1 className={`${styles.heroTitle} ${styles.heroEnterTitle}`}>
                {tEmpty('heroTitleLead')} <em>{tEmpty('heroTitleEm')}</em>
              </h1>
              <p className={`${styles.heroLead} ${styles.heroEnterLead}`}>{tEmpty('heroLead')}</p>
              <div className={`${styles.actions} ${styles.heroEnterActions}`}>
                <Link className="btn btn-primary" href="/contact">
                  {tCommon('hostAnEvent')} <ArrowRight size={17} />
                </Link>
                <Link className="btn btn-secondary" href="/sign-in">
                  {tEmpty('organiserSignIn')}
                </Link>
              </div>
            </div>

            <div className={styles.heroEnterStage}>
              <HeroThemeShowcase />
            </div>
          </div>
        </section>

        {/* 2. Ultra-clean 4-Fact Strip (no prose paragraphs) */}
        <section className={styles.factBand} aria-label={tEmpty('stripAria')}>
          <div className="site-wrap">
            <div className={styles.factGrid}>
              {facts.map((fact, idx) => (
                <ScrollReveal key={fact.num} delay={idx * 70} className={styles.factItem}>
                  <span className={styles.factNum}>{fact.num}</span>
                  <span className={styles.factVal}>{fact.val}</span>
                  <span className={styles.factSub}>{fact.sub}</span>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Spacious Interactive Product Bento */}
        <section className={styles.bentoSection} id="how-it-works">
          <div className="site-wrap">
            <ScrollReveal className={styles.bentoHead}>
              <h2 className={styles.sectionTitle}>
                {tEmpty('bentoTitleLead')} <em>{tEmpty('bentoTitleEm')}</em>
              </h2>
              <p className={styles.sectionLead}>{tEmpty('bentoLead')}</p>
            </ScrollReveal>

            <div className={styles.bentoGrid}>
              <ScrollReveal spotlight className={`${styles.bentoCard} ${styles.span7}`}>
                <div className={styles.bentoCardHead}>
                  <span className={styles.bentoIndex}>{tEmpty('bentoIdx1')}</span>
                  <h3>{tEmpty('simTitle')}</h3>
                  <p className={styles.bentoDesc}>{tEmpty('simDesc')}</p>
                </div>
                <BentoVoteSimulator />
              </ScrollReveal>

              <ScrollReveal spotlight delay={80} className={`${styles.bentoCard} ${styles.bentoCardWarm} ${styles.span5}`}>
                <div className={styles.bentoCardHead}>
                  <span className={styles.bentoIndex}>{tEmpty('bentoIdx2')}</span>
                  <h3>{tEmpty('visTitle')}</h3>
                  <p className={styles.bentoDesc}>{tEmpty('visDesc')}</p>
                </div>
                <BentoVisibilityToggle />
              </ScrollReveal>

              <ScrollReveal spotlight delay={40} className={`${styles.bentoCard} ${styles.bentoCardWarm} ${styles.span6}`}>
                <div className={styles.bentoCardHead}>
                  <span className={styles.bentoIndex}>{tEmpty('bentoIdx3')}</span>
                  <h3>{tEmpty('promoKitTitle')}</h3>
                  <p className={styles.bentoDesc}>{tEmpty('promoKitShort')}</p>
                </div>
                <PromoKitShowcaseArt />
              </ScrollReveal>

              <ScrollReveal spotlight delay={110} className={`${styles.bentoCard} ${styles.span6}`}>
                <div className={styles.bentoCardHead}>
                  <span className={styles.bentoIndex}>{tEmpty('bentoIdx4')}</span>
                  <h3>{tEmpty('studioFlowTitle')}</h3>
                  <p className={styles.bentoDesc}>{tEmpty('studioFlowShort')}</p>
                </div>
                <StudioWorkflowArt />
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* 4. Dark Editorial Centerpiece — Three Steps + Rising CSS Podium */}
        <section className={styles.processDarkSection}>
          <div className="site-wrap">
            <div className={styles.processDarkHead}>
              <ScrollReveal className={styles.processDarkCopy}>
                <h2 className={styles.processDarkTitle}>
                  {tEmpty('processTitleLead')} <em>{tEmpty('processTitleEm')}</em>
                </h2>
                <p className={styles.processDarkLead}>{tEmpty('stepsSubtitle')}</p>
              </ScrollReveal>
              <ScrollReveal variant="scale" delay={80} className={styles.launchArcSlot}>
                <ResendVoteCube />
              </ScrollReveal>
            </div>

            <ScrollReveal delay={110}>
              <LiveVoteStream />
            </ScrollReveal>

            <div className={styles.processDarkGrid}>
              {steps.map((step, idx) => (
                <ScrollReveal key={step.num} delay={idx * 90} className={styles.processDarkCard}>
                  <span className={styles.processDarkNum}>{step.num}</span>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* 5. FAQ Accordion */}
        <section className={styles.faqSection} id="faq">
          <div className={`site-wrap ${styles.faqGrid}`}>
            <ScrollReveal className={styles.faqAside}>
              <h2 className={styles.sectionTitle}>
                {tEmpty('faqTitleLead')} <em>{tEmpty('faqTitleEm')}</em>
              </h2>
              <p className={styles.sectionLead}>{tEmpty('faqLead')}</p>
              <Link className={styles.faqLink} href="/contact">
                {tEmpty('faqMoreHelp')} <ArrowRight size={15} />
              </Link>
            </ScrollReveal>
            <ScrollReveal delay={70} className={styles.faqListWrap}>
              <FAQ />
            </ScrollReveal>
          </div>
        </section>

        {/* 6. Architectural Closing CTA */}
        <section className={styles.closingWrap}>
          <div className="site-wrap">
            <ScrollReveal variant="scale" className={styles.closingCard}>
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
            </ScrollReveal>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
