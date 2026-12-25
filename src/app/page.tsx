import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '@/components/public/site-shell';
import { SingleStageArt, TicketShareArt } from '@/components/public/empty-art';
import {
  BentoVisibilityToggle,
  BentoVoteSimulator,
  HeroThemeShowcase,
} from '@/components/public/empty-playground';
import styles from '@/components/public/empty-state.module.css';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { EventTakeoverHome } from '@/features/event-templates/event-takeover-home';
import { getPublicActiveData } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { event } = await getPublicActiveData();
  if (event) {
    return {
      title: `${event.title} — Official Voting`,
      description: event.description,
    };
  }
  return {
    title: 'VotezNow — Competition Voting in Cameroon',
    description:
      'Online competition voting with custom event branding, live leaderboards, and MTN MoMo & Orange Money.',
  };
}

export default async function HomePage() {
  const { event: activeEvent, contestants } = await getPublicActiveData();

  // When a competition is live, the entire landing page transforms into
  // that event's dedicated voting experience (distinct nav, colors, copy & vibe).
  if (activeEvent) {
    return (
      <EventTakeoverLayout event={activeEvent}>
        <EventTakeoverHome event={activeEvent} contestants={contestants} />
      </EventTakeoverLayout>
    );
  }

  return (
    <PublicLayout emptyState>
      <main>
        {/* Warm editorial hero with live interactive 5-theme showcase */}
        <section className={styles.hero}>
          <div className={`site-wrap ${styles.heroGrid}`}>
            <div className={styles.heroCopy}>
              <h1 className={styles.heroTitle}>
                No event is open for voting <em>today.</em>
              </h1>
              <p className={styles.heroLead}>
                VotezNow gives one competition at a time the full storefront — custom logo, layout
                theme, contestant pages, and Mobile Money checkout. Switch themes on the right to
                preview how your event looks live.
              </p>
              <div className={styles.actions}>
                <Link className="btn btn-primary" href="/contact">
                  Host an event <ArrowRight size={17} />
                </Link>
                <Link className="btn btn-secondary" href="/sign-in">
                  Organiser sign in
                </Link>
              </div>
            </div>

            <HeroThemeShowcase />
          </div>
        </section>

        {/* Asymmetric 12-column Bento grid with interactive playgrounds */}
        <section className={styles.bentoSection} id="how-it-works">
          <div className="site-wrap">
            <div className={styles.bentoHead}>
              <h2 className={styles.sectionTitle}>
                Everything built for live <em>competition voting.</em>
              </h2>
              <p className={styles.sectionLead}>
                Try the checkout calculator and visibility switch below. Every control matches what
                voters and organisers get during a live event.
              </p>
            </div>

            <div className={styles.bentoGrid}>
              <article className={`${styles.bentoCard} ${styles.span7}`}>
                <div className={styles.bentoCardHead}>
                  <h3>Automatic Mobile Money checkout</h3>
                  <p>
                    Voters enter any vote count and see the live FCFA total. Type a Cameroon number
                    with the visible 237 prefix and the network is detected automatically.
                  </p>
                </div>
                <BentoVoteSimulator />
              </article>

              <article className={`${styles.bentoCard} ${styles.bentoCardWarm} ${styles.span5}`}>
                <div className={styles.bentoCardHead}>
                  <h3>Control result suspense</h3>
                  <p>
                    Keep vote totals live while polls are open, or hide standings until the moment
                    you announce the winner.
                  </p>
                </div>
                <BentoVisibilityToggle />
              </article>

              <article className={`${styles.bentoCard} ${styles.span4}`}>
                <div className={styles.bentoCardHead}>
                  <h3>Full-site brand takeover</h3>
                  <p>
                    Your logo, copy, rules, price per vote, and theme replace the homepage while
                    voting is open.
                  </p>
                </div>
                <SingleStageArt />
              </article>

              <article className={`${styles.bentoCard} ${styles.bentoCardWarm} ${styles.span4}`}>
                <div className={styles.bentoCardHead}>
                  <h3>Built to share on WhatsApp</h3>
                  <p>
                    Every candidate gets a profile with rich photo previews and one-tap links that
                    open checkout directly.
                  </p>
                </div>
                <TicketShareArt />
              </article>

              <article className={`${styles.bentoCard} ${styles.span4}`}>
                <div className={styles.bentoCardHead}>
                  <h3>Launch in three steps</h3>
                  <p>From draft event to verified Mobile Money votes.</p>
                </div>
                <div className={styles.stepList}>
                  <div className={styles.stepRow}>
                    <span className={styles.stepNum}>01</span>
                    <div>
                      <h4>Set branding &amp; pricing</h4>
                      <p>Upload your logo, pick one of five themes, and set your FCFA vote rate.</p>
                    </div>
                  </div>
                  <div className={styles.stepRow}>
                    <span className={styles.stepNum}>02</span>
                    <div>
                      <h4>Add contestants</h4>
                      <p>Upload portraits, numbers, bios, and shareable links for each entry.</p>
                    </div>
                  </div>
                  <div className={styles.stepRow}>
                    <span className={styles.stepNum}>03</span>
                    <div>
                      <h4>Go live &amp; collect votes</h4>
                      <p>Track verified payments, standings, and payouts from Organiser Studio.</p>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Rounded deep-ink closing studio CTA card */}
        <section className={styles.closingWrap}>
          <div className="site-wrap">
            <div className={styles.closingCard}>
              <h2 className={styles.closingTitle}>
                Planning an award show, <em>pageant, or campus vote?</em>
              </h2>
              <div className={styles.closingActions}>
                <Link className="btn btn-primary" href="/contact">
                  Contact the team <ArrowRight size={17} />
                </Link>
                <Link className={`btn ${styles.closingGhost}`} href="/sign-in">
                  Open Organiser Studio
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
