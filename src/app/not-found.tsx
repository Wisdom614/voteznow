import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PublicLayout } from '@/components/public/site-shell';
import { EmptyStageArt } from '@/components/public/empty-art';
import styles from '@/components/public/empty-state.module.css';

export default async function NotFound() {
  const [tEmpty, tCommon] = await Promise.all([
    getTranslations('emptyHome'),
    getTranslations('common'),
  ]);

  return (
    <PublicLayout emptyState>
      <main className={styles.emptyCompactWrap}>
        <div className="site-wrap">
          <div className={styles.emptyCompactCard}>
            <EmptyStageArt compact />
            <div className={styles.emptyCompactBody}>
              <h1 className={styles.emptyHeading} style={{ fontSize: 'clamp(30px, 5vw, 44px)' }}>
                {tEmpty('notFoundLead')} <em>{tEmpty('notFoundEm')}</em>
              </h1>
              <p className={styles.emptyMsg}>{tEmpty('notFoundMsg')}</p>
              <div className={styles.emptyCompactActions}>
                <Link className="btn btn-primary" href="/">
                  {tCommon('backToHome')} <ArrowRight size={16} />
                </Link>
                <Link className="btn btn-secondary" href="/contact">
                  {tCommon('hostAnEvent')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </PublicLayout>
  );
}
