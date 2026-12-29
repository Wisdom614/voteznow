import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { ContactForm } from '@/components/public/contact-form';
import { FAQ } from '@/components/public/interactions';
import { JsonLd } from '@/components/shared/json-ld';
import { buildFaqJsonLd } from '@/lib/seo/json-ld';
import styles from '@/components/public/editorial-pages.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const tMeta = await getTranslations('meta');
  return {
    title: tMeta('contactTitle'),
    description: tMeta('contactDesc'),
    alternates: { canonical: '/contact' },
  };
}

export default async function ContactPage() {
  const [tPub, tFaq] = await Promise.all([
    getTranslations('publicPages'),
    getTranslations('publicPages.faq'),
  ]);
  const faqItems = (['1', '2', '3', '4', '5', '6'] as const).map((num) => ({
    question: tFaq(`q${num}`),
    answer: tFaq(`a${num}`),
  }));

  return (
    <PublicLayout emptyState>
      <JsonLd data={buildFaqJsonLd(faqItems)} />
      <main>
        <section className={styles.pageHero}>
          <div className="site-wrap">
            <h1 className={styles.heroTitle}>
              {tPub('contactHeroLead')} <em>{tPub('contactHeroEm')}</em>
            </h1>
            <p className={styles.heroLead}>{tPub('contactHeroDesc')}</p>
          </div>
        </section>

        <section className={styles.section}>
          <div className={`site-wrap ${styles.contactGrid}`}>
            <aside className={styles.infoStack}>
              <article className={styles.infoCard}>
                <h2>{tPub('contactSlotTitle')}</h2>
                <p>{tPub('contactSlotIntro')}</p>
                <ul>
                  <li>{tPub('contactSlotItem1')}</li>
                  <li>{tPub('contactSlotItem2')}</li>
                  <li>{tPub('contactSlotItem3')}</li>
                  <li>{tPub('contactSlotItem4')}</li>
                </ul>
              </article>

              <article className={styles.infoCard}>
                <h2>{tPub('contactHelpTitle')}</h2>
                <p>{tPub('contactHelpBody')}</p>
              </article>
            </aside>

            <ContactForm />
          </div>
        </section>

        <section className={styles.sectionAlt}>
          <div className="site-wrap">
            <div className={styles.faqWrap}>
              <h2 className={styles.sectionTitle}>{tPub('contactFaqTitle')}</h2>
              <FAQ />
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
