import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { EmptyStageArt } from './empty-art';
import styles from './empty-state.module.css';

export async function NoOngoingEvent({
  variant = 'full',
  compact = false,
  kicker: _kicker,
  heading,
  emphasis,
  message,
}: {
  variant?: 'full' | 'compact';
  compact?: boolean;
  kicker?: string;
  heading?: string;
  emphasis?: string;
  message?: string;
}) {
  const [tEmpty, tCommon] = await Promise.all([
    getTranslations('emptyHome'),
    getTranslations('common'),
  ]);

  const resolvedHeading = heading ?? tEmpty('noCompetitionHeading');
  const resolvedEmphasis = emphasis ?? tEmpty('noCompetitionEm');
  const resolvedMessage = message ?? tEmpty('noCompetitionMsg');

  if (compact || variant === 'compact') {
    return (
      <section className={styles.emptyCompactWrap}>
        <div className="site-wrap">
          <div className={styles.emptyCompactCard}>
            <EmptyStageArt compact />
            <div className={styles.emptyCompactBody}>
              <h1 className={styles.emptyHeading} style={{ fontSize: 'clamp(30px, 5vw, 44px)' }}>
                {resolvedHeading} <em>{resolvedEmphasis}</em>
              </h1>
              <p className={styles.emptyMsg}>{resolvedMessage}</p>
              <div className={styles.emptyCompactActions}>
                <Link className="btn btn-secondary" href="/">
                  {tCommon('backToHome')}
                </Link>
                <Link className="btn btn-primary" href="/contact">
                  {tCommon('hostAnEvent')} <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <main>
      <section className={styles.emptyFull}>
        <div className={`site-wrap ${styles.emptyFullGrid}`}>
          <div className={styles.heroCopy}>
            <h1 className={styles.emptyHeading}>
              {resolvedHeading} <em>{resolvedEmphasis}</em>
            </h1>
            <p className={styles.heroLead}>{resolvedMessage}</p>
            <div className={styles.actions}>
              <Link className="btn btn-primary" href="/contact">
                {tCommon('hostAnEvent')} <ArrowRight size={17} />
              </Link>
              <Link className="btn btn-secondary" href="/sign-in">
                {tEmpty('organiserSignIn')}
              </Link>
            </div>
          </div>

          <EmptyStageArt />
        </div>
      </section>

      <section className={styles.emptyStripWrap} aria-label={tEmpty('stripAria')}>
        <div className={`site-wrap ${styles.emptyStrip}`}>
          <article className={styles.emptyStripCard}>
            <span className={styles.emptyStripNum}>01</span>
            <h3>{tEmpty('strip1Title')}</h3>
            <p>{tEmpty('strip1Desc')}</p>
          </article>
          <article className={styles.emptyStripCard}>
            <span className={styles.emptyStripNum}>02</span>
            <h3>{tEmpty('strip2Title')}</h3>
            <p>{tEmpty('strip2Desc')}</p>
          </article>
          <article className={styles.emptyStripCard}>
            <span className={styles.emptyStripNum}>03</span>
            <h3>{tEmpty('strip3Title')}</h3>
            <p>{tEmpty('strip3Desc')}</p>
          </article>
        </div>
      </section>
    </main>
  );
}
