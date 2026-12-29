import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import styles from '@/components/public/editorial-pages.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const tMeta = await getTranslations('meta');
  return {
    title: tMeta('privacyTitle'),
    description: tMeta('privacyDesc'),
    alternates: { canonical: '/privacy' },
  };
}

export default async function PrivacyPage() {
  const tPub = await getTranslations('publicPages');
  const sections = [
    { id: 'data-collected', label: tPub('privacyS1Title') },
    { id: 'how-used', label: tPub('privacyS2Title') },
    { id: 'payments-media', label: tPub('privacyS3Title') },
    { id: 'retention-rights', label: tPub('privacyS4Title') },
    { id: 'contact', label: tPub('privacyS5Title') },
  ];

  return (
    <PublicLayout emptyState>
      <main>
        <section className={styles.pageHero}>
          <div className="site-wrap">
            <h1 className={styles.heroTitle}>
              {tPub('privacyTitleLead')} <em>{tPub('privacyTitleEm')}</em>
            </h1>
            <p className={styles.heroLead}>{tPub('privacyLead')}</p>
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
              <section className={styles.legalSection} id="data-collected">
                <h2>{tPub('privacyS1Title')}</h2>
                <p>{tPub('privacyS1Intro')}</p>
                <ul>
                  <li>{tPub('privacyS1Item1')}</li>
                  <li>{tPub('privacyS1Item2')}</li>
                  <li>{tPub('privacyS1Item3')}</li>
                  <li>{tPub('privacyS1Item4')}</li>
                </ul>
              </section>

              <section className={styles.legalSection} id="how-used">
                <h2>{tPub('privacyS2Title')}</h2>
                <p>{tPub('privacyS2Intro')}</p>
                <ul>
                  <li>{tPub('privacyS2Item1')}</li>
                  <li>{tPub('privacyS2Item2')}</li>
                  <li>{tPub('privacyS2Item3')}</li>
                  <li>{tPub('privacyS2Item4')}</li>
                  <li>{tPub('privacyS2Item5')}</li>
                </ul>
              </section>

              <section className={styles.legalSection} id="payments-media">
                <h2>{tPub('privacyS3Title')}</h2>
                <p>{tPub('privacyS3P1')}</p>
                <p>{tPub('privacyS3P2')}</p>
              </section>

              <section className={styles.legalSection} id="retention-rights">
                <h2>{tPub('privacyS4Title')}</h2>
                <p>{tPub('privacyS4P1')}</p>
              </section>

              <section className={styles.legalSection} id="contact">
                <h2>{tPub('privacyS5Title')}</h2>
                <p>
                  {tPub('privacyS5P1Lead')}{' '}
                  <Link href="/contact" style={{ color: '#0e8a73', fontWeight: 700 }}>
                    {tPub('privacyS5Link')}
                  </Link>{' '}
                  {tPub('privacyS5P1Tail')}
                </p>
              </section>
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
