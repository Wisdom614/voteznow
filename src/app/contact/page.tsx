import type { Metadata } from 'next';
import { PublicLayout } from '@/components/public/site-shell';
import { ContactForm } from '@/components/public/contact-form';
import { FAQ } from '@/components/public/interactions';
import styles from '@/components/public/editorial-pages.module.css';

export const metadata: Metadata = {
  title: 'Contact — VotezNow',
  description:
    'Book a competition slot on VotezNow or get help with a Mobile Money vote transaction.',
};

export default function ContactPage() {
  return (
    <PublicLayout emptyState>
      <main>
        <section className={styles.pageHero}>
          <div className="site-wrap">
            <h1 className={styles.heroTitle}>
              Host your next event or get <em>support.</em>
            </h1>
            <p className={styles.heroLead}>
              Tell us about an upcoming competition you want to run on VotezNow, or reach out if
              you need help confirming a Mobile Money vote.
            </p>
          </div>
        </section>

        <section className={styles.section}>
          <div className={`site-wrap ${styles.contactGrid}`}>
            <aside className={styles.infoStack}>
              <article className={styles.infoCard}>
                <h2>Booking a competition slot</h2>
                <p>To help us prepare your setup quickly, include:</p>
                <ul>
                  <li>Competition title and target launch / closing dates</li>
                  <li>Estimated number of contestants</li>
                  <li>Your preferred theme (Royal, Spotlight, Champion, Campus, or Prestige)</li>
                  <li>Desired price per vote in FCFA</li>
                </ul>
              </article>

              <article className={styles.infoCard}>
                <h2>Need help with a vote?</h2>
                <p>
                  Select <strong>Voter support</strong> and share the transaction reference from
                  your checkout screen along with the MTN MoMo or Orange Money number used so we can
                  verify the payment status right away.
                </p>
              </article>
            </aside>

            <ContactForm />
          </div>
        </section>

        <section className={styles.sectionAlt}>
          <div className="site-wrap">
            <div className={styles.faqWrap}>
              <h2 className={styles.sectionTitle}>Common questions</h2>
              <FAQ />
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
