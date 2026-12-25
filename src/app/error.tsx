'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { EmptyStageArt } from '@/components/public/empty-art';
import styles from '@/components/public/empty-state.module.css';

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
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
              Something <em>went wrong.</em>
            </h1>
            <p className={styles.emptyMsg}>
              We ran into a temporary issue loading this page. No duplicate votes were charged —
              please try again in a moment.
            </p>
            <div className={styles.emptyCompactActions}>
              <button className="btn btn-primary" type="button" onClick={() => reset()}>
                <RotateCcw size={16} /> Try again
              </button>
              <Link className="btn btn-secondary" href="/">
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
