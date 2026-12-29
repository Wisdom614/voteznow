import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import styles from '@/components/public/editorial-pages.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const tMeta = await getTranslations('meta');
  return {
    title: tMeta('termsTitle'),
    description: tMeta('termsDesc'),
    alternates: { canonical: '/terms' },
  };
}

export default async function TermsPage() {
  const tPub = await getTranslations('publicPages');
  const sections = [
    { id: 'platform-role', label: tPub('termsS1Title') },
    { id: 'paid-voting', label: tPub('termsS2Title') },
    { id: 'organiser-terms', label: tPub('termsS3Title') },
    { id: 'contestant-content', label: tPub('termsS4Title') },
    { id: 'payouts-fees', label: tPub('termsS5Title') },
    { id: 'contact', label: tPub('termsS6Title') },
  ];

  return (
    <PublicLayout emptyState>
      <main>
        <section className={styles.pageHero}>
          <div className="site-wrap">
            <h1 className={styles.heroTitle}>
              {tPub('termsTitleLead')} <em>{tPub('termsTitleEm')}</em>
            </h1>
            <p className={styles.heroLead}>{tPub('termsLead')}</p>
            <p className={styles.legalUpdated}>{tPub('lastUpdated')}</p>
          </div>
        </section>

        <section className={styles.section}>
          <div className={`site-wrap ${styles.legalGrid}`}>
            <nav className={styles.tocCard} aria-label={tPub('onThisPage')}>
              <strong>{tPub('onThisPage')}</strong>
              {sections.map((s) => (
                <a key={s.id} href={`#${s.id}`}>
                  {s.label}
                </a>
              ))}
            </nav>

            <div className={styles.legalBody}>
              <section className={styles.legalSection} id="platform-role">
                <h2>{tPub('termsS1Title')}</h2>
                <p>{tPub('termsS1P1')}</p>
              </section>

              <section className={styles.legalSection} id="paid-voting">
                <h2>{tPub('termsS2Title')}</h2>
                <p>{tPub('termsS2P1')}</p>
                <ul>
                  <li>{tPub('termsS2Item1')}</li>
                  <li>{tPub('termsS2Item2')}</li>
                  <li>{tPub('termsS2Item3')}</li>
                </ul>
              </section>

              <section className={styles.legalSection} id="organiser-terms">
                <h2>{tPub('termsS3Title')}</h2>
                <p>{tPub('termsS3P1')}</p>
              </section>

              <section className={styles.legalSection} id="contestant-content">
                <h2>{tPub('termsS4Title')}</h2>
                <p>{tPub('termsS4P1')}</p>
              </section>

              <section className={styles.legalSection} id="payouts-fees">
                <h2>{tPub('termsS5Title')}</h2>
                <p>{tPub('termsS5P1')}</p>
              </section>

              <section className={styles.legalSection} id="contact">
                <h2>{tPub('termsS6Title')}</h2>
                <p>
                  {tPub('termsS6P1Lead')}{' '}
                  <Link href="/contact" style={{ color: '#0e8a73', fontWeight: 700 }}>
                    {tPub('termsS6Link')}
                  </Link>{' '}
                  {tPub('termsS6P1Tail')}
                </p>
              </section>
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
