'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { EmptyStageArt } from '@/components/public/empty-art';
import styles from '@/components/public/empty-state.module.css';

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const tEmpty = useTranslations('emptyHome');
  const tCommon = useTranslations('common');

  useEffect(() => {
    console.error('Unhandled route error:', error);
  }, [error]);

  return (
    <main
      className={styles.emptyCompactWrap}
      style={{ minHeight: '100vh', display: 'grid', alignItems: 'center' }}
    >
      <div className="site-wrap">
        <div className={styles.emptyCompactCard}>
          <div
            style={{
              padding: '18px 24px',
              borderBottom: '1px solid #ece6da',
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <Link href="/" className="vz-logo">
              <span>V</span>VotezNow
            </Link>
          </div>
          <EmptyStageArt compact />
          <div className={styles.emptyCompactBody}>
            <h1 className={styles.emptyHeading} style={{ fontSize: 'clamp(28px, 4.8vw, 40px)' }}>
              {tEmpty('errorLead')} <em>{tEmpty('errorEm')}</em>
            </h1>
            <p className={styles.emptyMsg}>{tEmpty('errorMsg')}</p>
            <div className={styles.emptyCompactActions}>
              <button className="btn btn-primary" type="button" onClick={() => reset()}>
                <RotateCcw size={16} /> {tCommon('tryAgain')}
              </button>
              <Link className="btn btn-secondary" href="/">
                {tCommon('backToHome')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
