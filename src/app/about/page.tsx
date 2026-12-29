import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import styles from '@/components/public/editorial-pages.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const tMeta = await getTranslations('meta');
  return {
    title: tMeta('aboutTitle'),
    description: tMeta('aboutDesc'),
    alternates: { canonical: '/about' },
  };
}

export default async function AboutPage() {
  const [tPub, tEmpty, tCommon] = await Promise.all([
    getTranslations('publicPages'),
    getTranslations('emptyHome'),
    getTranslations('common'),
  ]);

  return (
    <PublicLayout emptyState>
      <main>
        <section className={styles.pageHero}>
          <div className="site-wrap">
            <h1 className={styles.heroTitle}>
              {tPub('aboutHeroLead')} <em>{tPub('aboutHeroEm')}</em>
            </h1>
            <p className={styles.heroLead}>{tPub('aboutHeroDesc')}</p>
          </div>
        </section>

        <section className={styles.section}>
          <div className="site-wrap">
            <h2 className={styles.sectionTitle}>{tPub('aboutHowTitle')}</h2>
            <div className={styles.principlesGrid}>
              <article className={`${styles.card} ${styles.cardWarm}`}>
                <span className={styles.cardNum}>01</span>
                <h3>{tPub('aboutP1Title')}</h3>
                <p>{tPub('aboutP1Desc')}</p>
              </article>
              <article className={`${styles.card} ${styles.cardWarm}`}>
                <span className={styles.cardNum}>02</span>
                <h3>{tPub('aboutP2Title')}</h3>
                <p>{tPub('aboutP2Desc')}</p>
              </article>
              <article className={`${styles.card} ${styles.cardWarm}`}>
                <span className={styles.cardNum}>03</span>
                <h3>{tPub('aboutP3Title')}</h3>
                <p>{tPub('aboutP3Desc')}</p>
              </article>
            </div>
          </div>
        </section>

        <section className={styles.sectionAlt}>
          <div className="site-wrap">
            <h2 className={styles.sectionTitle}>
              {tPub('aboutRolesTitleLead')} <em>{tPub('aboutRolesTitleEm')}</em>
            </h2>
            <div className={styles.rolesGrid}>
              <article className={styles.card}>
                <h3>{tPub('aboutOrgTitle')}</h3>
                <p>{tPub('aboutOrgDesc')}</p>
              </article>
              <article className={styles.card}>
                <h3>{tPub('aboutContTitle')}</h3>
                <p>{tPub('aboutContDesc')}</p>
              </article>
              <article className={styles.card}>
                <h3>{tPub('aboutVoterTitle')}</h3>
                <p>{tPub('aboutVoterDesc')}</p>
              </article>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className="site-wrap">
            <div className={styles.closingCard}>
              <h2 className={styles.closingTitle}>
                {tEmpty('closingTitleLead')} <em>{tEmpty('closingTitleEm')}</em>
              </h2>
              <div className={styles.closingActions}>
                <Link className="btn btn-primary" href="/contact">
                  {tCommon('hostAnEvent')} <ArrowRight size={16} />
                </Link>
                <Link className={`btn ${styles.closingGhost}`} href="/sign-in">
                  {tEmpty('organiserSignIn')}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
