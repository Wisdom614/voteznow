import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '@/components/public/site-shell';
import styles from '@/components/public/editorial-pages.module.css';

export const metadata: Metadata = {
  title: 'About — VotezNow',
  description:
    'How VotezNow runs dedicated online competition voting for Cameroon with custom event branding and Mobile Money.',
};

export default function AboutPage() {
  return (
    <PublicLayout emptyState>
      <main>
        <section className={styles.pageHero}>
          <div className="site-wrap">
            <h1 className={styles.heroTitle}>
              Dedicated online voting built for <em>Cameroon.</em>
            </h1>
            <p className={styles.heroLead}>
              VotezNow turns a single active competition into its own branded website — complete
              with custom layout theme, contestant profiles, shareable links, and direct MTN MoMo
              and Orange Money checkout.
            </p>
          </div>
        </section>

        <section className={styles.section}>
          <div className="site-wrap">
            <h2 className={styles.sectionTitle}>How the platform works</h2>
            <div className={styles.principlesGrid}>
              <article className={`${styles.card} ${styles.cardWarm}`}>
                <span className={styles.cardNum}>01</span>
                <h3>One live spotlight at a time</h3>
                <p>
                  Instead of burying competitions inside a crowded directory, the active event takes
                  over the VotezNow homepage with its own logo, navigation, theme, and footer.
                </p>
              </article>
              <article className={`${styles.card} ${styles.cardWarm}`}>
                <span className={styles.cardNum}>02</span>
                <h3>Fast Mobile Money checkout</h3>
                <p>
                  Voters type any vote count, see the exact FCFA total before paying, and enter their
                  9-digit Cameroon number with automatic MTN MoMo or Orange Money detection.
                </p>
              </article>
              <article className={`${styles.card} ${styles.cardWarm}`}>
                <span className={styles.cardNum}>03</span>
                <h3>Transparent vote accounting</h3>
                <p>
                  Every vote is linked to a server-verified transaction record. Organisers can keep
                  standings live or hide totals until the final reveal.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className={styles.sectionAlt}>
          <div className="site-wrap">
            <h2 className={styles.sectionTitle}>
              Built for everyone <em>involved.</em>
            </h2>
            <div className={styles.rolesGrid}>
              <article className={styles.card}>
                <h3>Organisers</h3>
                <p>
                  Manage events, upload logos and portraits, pick from five distinct design themes,
                  set your FCFA rate per vote, review analytics, and request payouts from Organiser
                  Studio.
                </p>
              </article>
              <article className={styles.card}>
                <h3>Contestants</h3>
                <p>
                  Update your bio, city, tagline, and portrait photo, monitor incoming support, and
                  share a direct checkout link that sends supporters straight to your vote screen.
                </p>
              </article>
              <article className={styles.card}>
                <h3>Voters</h3>
                <p>
                  No account required to vote. Open a shared link, choose your vote count, confirm
                  with MTN MoMo or Orange Money, and pass the link along to friends in one tap.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className="site-wrap">
            <div className={styles.closingCard}>
              <h2 className={styles.closingTitle}>
                Planning an award show, <em>pageant, or campus vote?</em>
              </h2>
              <div className={styles.closingActions}>
                <Link className="btn btn-primary" href="/contact">
                  Host an event <ArrowRight size={16} />
                </Link>
                <Link className={`btn ${styles.closingGhost}`} href="/sign-in">
                  Organiser sign in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
