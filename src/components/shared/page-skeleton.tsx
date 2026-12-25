import styles from './page-skeleton.module.css';

export function PageSkeleton({
  variant = 'public',
}: {
  variant?: 'public' | 'portal' | 'admin';
}) {
  if (variant === 'public') {
    return (
      <div className={styles.wrapPublic} aria-busy="true" aria-label="Loading page">
        <div className="site-wrap">
          <div className={styles.heroGrid}>
            <div>
              <div className={`${styles.block} ${styles.lineLg}`} />
              <div className={`${styles.block} ${styles.lineMd}`} />
              <div className={`${styles.block} ${styles.lineSm}`} />
              <div className={styles.btnRow}>
                <div className={`${styles.block} ${styles.btnSk}`} />
                <div className={`${styles.block} ${styles.btnSk}`} />
              </div>
            </div>
            <div className={`${styles.block} ${styles.cardHero}`} />
          </div>
          <div className={styles.grid3}>
            <div className={`${styles.block} ${styles.statCard}`} />
            <div className={`${styles.block} ${styles.statCard}`} />
            <div className={`${styles.block} ${styles.statCard}`} />
          </div>
        </div>
      </div>
    );
  }

  const wrapClass = variant === 'admin' ? styles.wrapAdmin : styles.wrapPortal;

  return (
    <div className={wrapClass} aria-busy="true" aria-label="Loading workspace">
      <div className={styles.portalHead}>
        <div className={`${styles.block} ${styles.lineLg}`} style={{ width: '44%', height: 34 }} />
        <div className={`${styles.block} ${styles.lineSm}`} style={{ width: '60%', marginBottom: 0 }} />
      </div>
      <div className={styles.grid3} style={{ marginTop: 18 }}>
        <div className={`${styles.block} ${styles.statCard}`} />
        <div className={`${styles.block} ${styles.statCard}`} />
        <div className={`${styles.block} ${styles.statCard}`} />
      </div>
      <div className={`${styles.block} ${styles.panel}`} />
    </div>
  );
}
