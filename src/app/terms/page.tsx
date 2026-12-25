import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicLayout } from '@/components/public/site-shell';
import styles from '@/components/public/editorial-pages.module.css';

export const metadata: Metadata = {
  title: 'Terms of Use — VotezNow',
  description: 'Terms governing competitions, paid Mobile Money voting, organisers, and contestants.',
};

const SECTIONS = [
  { id: 'platform-role', label: 'Platform role' },
  { id: 'paid-voting', label: 'Paid voting & finality' },
  { id: 'organiser-terms', label: 'Organiser responsibilities' },
  { id: 'contestant-content', label: 'Contestant profiles & media' },
  { id: 'payouts-fees', label: 'Commissions & payouts' },
  { id: 'contact', label: 'Support & disputes' },
];

export default function TermsPage() {
  return (
    <PublicLayout emptyState>
      <main>
        <section className={styles.pageHero}>
          <div className="site-wrap">
            <h1 className={styles.heroTitle}>
              Terms of <em>use.</em>
            </h1>
            <p className={styles.heroLead}>
              Clear rules covering how VotezNow operates competitions, paid Mobile Money votes,
              organiser accounts, and payouts.
            </p>
            <p className={styles.legalUpdated}>Last updated: December 2026</p>
          </div>
        </section>

        <section className={styles.section}>
          <div className={`site-wrap ${styles.legalGrid}`}>
            <nav className={styles.tocCard} aria-label="On this page">
              <strong>On this page</strong>
              {SECTIONS.map((s) => (
                <a key={s.id} href={`#${s.id}`}>
                  {s.label}
                </a>
              ))}
            </nav>

            <div className={styles.legalBody}>
              <section className={styles.legalSection} id="platform-role">
                <h2>Platform role</h2>
                <p>
                  VotezNow provides the digital voting website, payment integration, standings
                  engine, and management portals for competitions run by independent organisers.
                  Each organiser is responsible for their event&apos;s eligibility rules, schedule,
                  prizes, and official winner announcements.
                </p>
              </section>

              <section className={styles.legalSection} id="paid-voting">
                <h2>Paid voting &amp; finality</h2>
                <p>
                  Votes are priced in FCFA at the rate published by the organiser on the voting
                  page. Before confirming payment, the voter chooses the vote count and reviews the
                  exact total and auto-detected Mobile Money network (MTN MoMo or Orange Money).
                </p>
                <ul>
                  <li>Confirmed paid votes are recorded immediately and are final.</li>
                  <li>
                    Votes are non-refundable once payment is verified, except where required by law
                    or when a payment is captured twice in error.
                  </li>
                  <li>
                    VotezNow may temporarily pause voting or hold suspicious transactions to protect
                    competition integrity.
                  </li>
                </ul>
              </section>

              <section className={styles.legalSection} id="organiser-terms">
                <h2>Organiser responsibilities</h2>
                <p>
                  Organisers must publish accurate competition descriptions, closing dates, vote
                  prices, and any event-specific voting rules. Organisers must also ensure they have
                  permission to feature every contestant listed in their event.
                </p>
              </section>

              <section className={styles.legalSection} id="contestant-content">
                <h2>Contestant profiles &amp; media</h2>
                <p>
                  Photos, logos, bios, and taglines uploaded to VotezNow must not infringe another
                  person&apos;s copyright, privacy, or contain unlawful content. We reserve the
                  right to remove content that violates these terms.
                </p>
              </section>

              <section className={styles.legalSection} id="payouts-fees">
                <h2>Commissions &amp; payouts</h2>
                <p>
                  Organiser balances are calculated from verified transactions after deducting the
                  applicable platform commission agreed for the event. Payout requests are reviewed
                  by VotezNow administrators and settled to the organiser&apos;s designated MTN MoMo
                  or Orange Money account.
                </p>
              </section>

              <section className={styles.legalSection} id="contact">
                <h2>Support &amp; disputes</h2>
                <p>
                  If you encounter a payment issue or have a question about a competition, reach out
                  via the{' '}
                  <Link href="/contact" style={{ color: '#0e8a73', fontWeight: 700 }}>
                    contact page
                  </Link>{' '}
                  with your transaction reference and phone number so we can investigate promptly.
                </p>
              </section>
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
