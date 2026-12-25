import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '@/components/public/site-shell';
import { EmptyStageArt } from '@/components/public/empty-art';
import styles from '@/components/public/empty-state.module.css';

export default function NotFound() {
  return (
    <PublicLayout emptyState>
      <main className={styles.emptyCompactWrap}>
        <div className="site-wrap">
          <div className={styles.emptyCompactCard}>
            <EmptyStageArt compact />
            <div className={styles.emptyCompactBody}>
              <h1 className={styles.emptyHeading} style={{ fontSize: 'clamp(30px, 5vw, 44px)' }}>
                We couldn&apos;t find <em>this page.</em>
              </h1>
              <p className={styles.emptyMsg}>
                The link you followed may have expired, moved, or belonged to a competition that has
                already closed.
              </p>
              <div className={styles.emptyCompactActions}>
                <Link className="btn btn-primary" href="/">
                  Back to home <ArrowRight size={16} />
                </Link>
                <Link className="btn btn-secondary" href="/contact">
                  Host an event
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </PublicLayout>
  );
}
