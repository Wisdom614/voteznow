import { KrenuxMark } from './krenux-mark';
import styles from './page-skeleton.module.css';

export function PageSkeleton({
  variant = 'public',
}: {
  variant?: 'public' | 'portal' | 'admin';
}) {
  if (variant === 'public') {
    return (
      <div className={styles.loaderPublic} role="status" aria-busy="true" aria-label="Loading VotezNow">
        <span className={styles.loaderGlow} aria-hidden="true" />
        <div className={styles.loaderStage}>
          <div className={styles.loaderOrbit} aria-hidden="true">
            <span className={styles.loaderOrbitDot} />
          </div>
          <div className={styles.loaderCoinBob} aria-hidden="true">
            <div className={styles.loaderCoin}>
              <span className={styles.loaderCoinRim} />
              <span className={styles.loaderCoinCore}>
                <b>100</b>
                <small>FCFA</small>
              </span>
              <span className={styles.loaderCoinGlint} />
            </div>
          </div>
          <span className={styles.loaderFloor} aria-hidden="true" />
        </div>
        <div className={styles.loaderBar} aria-hidden="true">
          <span className={styles.loaderBarSweep} />
        </div>
        <p className={styles.loaderLabel}>
          <span>VOTEZNOW</span>
          <i aria-hidden="true">·</i>
          <KrenuxMark size={14} variant="dark" />
          <strong>KRENUX</strong>
        </p>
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
