import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicLayout } from '@/components/public/site-shell';
import styles from '@/components/public/editorial-pages.module.css';

export const metadata: Metadata = {
  title: 'Privacy Policy — VotezNow',
  description: 'How VotezNow handles account, voting, payment, and media information.',
};

const SECTIONS = [
  { id: 'data-collected', label: 'Information we collect' },
  { id: 'how-used', label: 'How we use information' },
  { id: 'payments-media', label: 'Payments & media' },
  { id: 'retention-rights', label: 'Retention & your choices' },
  { id: 'contact', label: 'Questions' },
];

export default function PrivacyPage() {
  return (
    <PublicLayout emptyState>
      <main>
        <section className={styles.pageHero}>
          <div className="site-wrap">
            <h1 className={styles.heroTitle}>
              Privacy <em>policy.</em>
            </h1>
            <p className={styles.heroLead}>
              A plain-language overview of what information VotezNow collects, why we need it, and
              how we keep it protected.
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
              <section className={styles.legalSection} id="data-collected">
                <h2>Information we collect</h2>
                <p>We only collect data needed to run competitions, accounts, and support:</p>
                <ul>
                  <li>
                    <strong>Account details:</strong> name, email address, and assigned portal role
                    when you sign up via Firebase Authentication.
                  </li>
                  <li>
                    <strong>Voting records:</strong> selected contestant, vote count, FCFA amount,
                    optional display name, Mobile Money carrier, phone number used for checkout, and
                    transaction reference.
                  </li>
                  <li>
                    <strong>Event &amp; contestant content:</strong> event descriptions, branding
                    logos, contestant bios, cities, taglines, and portrait images uploaded by
                    organisers or contestants.
                  </li>
                  <li>
                    <strong>Contact inquiries:</strong> your name, email, optional phone number,
                    event date, and message submitted through the contact form.
                  </li>
                </ul>
              </section>

              <section className={styles.legalSection} id="how-used">
                <h2>How we use information</h2>
                <p>Information is used strictly to operate and protect VotezNow:</p>
                <ul>
                  <li>Processing and verifying Mobile Money vote transactions.</li>
                  <li>Preventing duplicate or fraudulent vote submissions.</li>
                  <li>Displaying public competition pages, contestant profiles, and standings.</li>
                  <li>Calculating organiser commissions and fulfilling payout requests.</li>
                  <li>Responding to voter support requests and event hosting inquiries.</li>
                </ul>
              </section>

              <section className={styles.legalSection} id="payments-media">
                <h2>Payments &amp; media storage</h2>
                <p>
                  VotezNow uses trusted infrastructure partners to run reliably: Google Firebase
                  (Authentication and Cloud Firestore) for accounts and structured data, Cloudinary
                  for uploaded event logos and contestant portraits, and authorised Cameroon Mobile
                  Money payment partners for MTN MoMo and Orange Money transactions.
                </p>
                <p>
                  We do not sell personal data or phone numbers to third-party advertisers or
                  marketing brokers.
                </p>
              </section>

              <section className={styles.legalSection} id="retention-rights">
                <h2>Retention &amp; your choices</h2>
                <p>
                  Transaction and ledger records are retained for auditing, payout reconciliation,
                  and dispute resolution. If you want to update your account information, remove an
                  uploaded contestant image, or request deletion of an unused account, please reach
                  out through our contact page.
                </p>
              </section>

              <section className={styles.legalSection} id="contact">
                <h2>Questions</h2>
                <p>
                  Have a privacy question or need help with your data? Send us a note on the{' '}
                  <Link href="/contact" style={{ color: '#0e8a73', fontWeight: 700 }}>
                    contact page
                  </Link>{' '}
                  and include the email address or transaction reference associated with your
                  request.
                </p>
              </section>
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
