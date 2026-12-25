import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { EmptyStageArt } from './empty-art';
import styles from './empty-state.module.css';

export function NoOngoingEvent({
  variant = 'full',
  compact = false,
  kicker: _kicker,
  heading = 'No competition is',
  emphasis = 'open right now.',
  message = 'Voting opens here as soon as an organiser publishes a live event. If you are planning a competition, you can book the next slot.',
}: {
  variant?: 'full' | 'compact';
  compact?: boolean;
  kicker?: string;
  heading?: string;
  emphasis?: string;
  message?: string;
}) {
  if (compact || variant === 'compact') {
    return (
      <section className={styles.emptyCompactWrap}>
        <div className="site-wrap">
          <div className={styles.emptyCompactCard}>
            <EmptyStageArt compact />
            <div className={styles.emptyCompactBody}>
              <h1 className={styles.emptyHeading} style={{ fontSize: 'clamp(30px, 5vw, 44px)' }}>
                {heading} <em>{emphasis}</em>
              </h1>
              <p className={styles.emptyMsg}>{message}</p>
              <div className={styles.emptyCompactActions}>
                <Link className="btn btn-secondary" href="/">
                  Back to home
                </Link>
                <Link className="btn btn-primary" href="/contact">
                  Host an event <ArrowRight size={16} />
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
              {heading} <em>{emphasis}</em>
            </h1>
            <p className={styles.heroLead}>{message}</p>
            <div className={styles.actions}>
              <Link className="btn btn-primary" href="/contact">
                Host an event <ArrowRight size={17} />
              </Link>
              <Link className="btn btn-secondary" href="/sign-in">
                Organiser sign in
              </Link>
            </div>
          </div>

          <EmptyStageArt />
        </div>
      </section>

      <section className={styles.emptyStripWrap} aria-label="How VotezNow works for events">
        <div className={`site-wrap ${styles.emptyStrip}`}>
          <article className={styles.emptyStripCard}>
            <h3>Dedicated event takeover</h3>
            <p>
              Each active competition gets the entire public VotezNow storefront with its own
              logo, colour theme, copy, and contestant pages.
            </p>
          </article>
          <article className={styles.emptyStripCard}>
            <h3>MTN MoMo &amp; Orange Money</h3>
            <p>
              Voters enter their 9-digit Cameroon number and the checkout detects the carrier
              automatically before confirming payment in FCFA.
            </p>
          </article>
          <article className={styles.emptyStripCard}>
            <h3>Custom pricing &amp; themes</h3>
            <p>
              Set your own FCFA rate per vote, choose from five layouts, and toggle live standings
              visibility anytime inside Organiser Studio.
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
