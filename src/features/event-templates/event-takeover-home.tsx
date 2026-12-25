import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Smartphone,
  Trophy,
  Users,
} from 'lucide-react';
import { ContestantDirectory } from '@/components/public/contestants';
import {
  daysUntilClose,
  formatClosesAt,
  type PublicContestant,
  type PublicEvent,
} from '@/lib/services/public-data';
import { eventMonogram, getEventTemplate } from './registry';
import { ThemeDivider, ThemeHeroArt, ThemeTicker } from './theme-art';

export function EventTakeoverHome({
  event,
  contestants,
}: {
  event: PublicEvent;
  contestants: PublicContestant[];
}) {
  const spec = getEventTemplate(event.template);
  const kicker = event.heroKicker?.trim() || spec.defaultKicker;
  const cta = event.ctaLabel?.trim() || spec.defaultCta;
  const term = spec.contestantTerm;
  const termLower = term.toLowerCase();
  const termPlural = `${term}s`;
  const showcaseImage = event.coverImageUrl || contestants[0]?.photoUrl || null;
  const topFive = contestants.slice(0, 5);
  const maxVotes = Math.max(1, topFive[0]?.votes ?? 1);
  const hasCloseDate = Boolean(event.closesAt);
  const hasRules = event.rules.length > 0;
  const monogram = eventMonogram(event.title, event.logoLetters);

  return (
    <main>
      {/* Dedicated Live-Event Hero */}
      <section className="ev-hero">
        <ThemeHeroArt template={event.template} />
        <div className="site-wrap ev-hero-grid">
          <div className="ev-hero-copy">
            <p className="tpl-kicker">{kicker}</p>
            <h1>{event.title}</h1>
            <p className="tpl-hero-desc">{event.description}</p>
            <div className="hero-buttons">
              <a className="btn btn-primary" href="#finalists">
                {cta} <ArrowRight size={17} />
              </a>
              <a className="btn btn-ghost" href={event.resultsVisible ? '#standings' : '#how-to-vote'}>
                {event.resultsVisible ? 'Live standings' : 'How to vote'}
              </a>
            </div>
          </div>

          <div className="ev-hero-visual">
            {showcaseImage ? (
              <div className="ev-poster-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={showcaseImage} alt={event.title} />
                <div className="ev-poster-meta">
                  <div>
                    <b>{event.title}</b>
                    <small>
                      {event.contestants} {termLower}
                      {event.contestants === 1 ? '' : 's'} ·{' '}
                      {hasCloseDate ? `Ends ${formatClosesAt(event.closesAt)}` : 'Voting open now'}
                    </small>
                  </div>
                  <span className="ev-poster-emblem">
                    {event.logoMode === 'image' && event.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={event.logoUrl}
                        alt=""
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          borderRadius: '50%',
                        }}
                      />
                    ) : (
                      monogram
                    )}
                  </span>
                </div>
              </div>
            ) : (
              <div className="tpl-emblem" style={{ width: 290, height: 320 }}>
                {event.logoMode === 'image' && event.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={event.logoUrl}
                    alt={event.title}
                    style={{
                      width: 110,
                      height: 110,
                      borderRadius: '20px',
                      objectFit: 'cover',
                      marginBottom: 8,
                    }}
                  />
                ) : (
                  <b>{monogram}</b>
                )}
                <small>{event.organizer}</small>
              </div>
            )}
          </div>
        </div>
      </section>

      <ThemeTicker
        template={event.template}
        items={[
          event.title,
          event.organizer,
          `${event.pricePerVoteFcfa.toLocaleString()} FCFA / VOTE`,
          `${event.contestants} ${termPlural.toUpperCase()}`,
          'MTN MOMO · ORANGE MONEY',
        ]}
      />

      {/* Template-Themed Live Stat Bar */}
      <div className="tpl-stats site-wrap">
        <div>
          <Clock3 />
          <span>
            <b>{hasCloseDate ? daysUntilClose(event.closesAt) : 'Open'}</b>{' '}
            {hasCloseDate ? 'days left' : 'voting active'}
          </span>
        </div>
        <div>
          <Users />
          <span>
            <b>{event.contestants}</b> {termLower}
            {event.contestants === 1 ? '' : 's'}
          </span>
        </div>
        <div>
          <Trophy />
          <span>
            <b>{event.resultsVisible ? event.totalVotes.toLocaleString() : 'Hidden'}</b>{' '}
            {event.resultsVisible ? 'votes cast' : 'until reveal'}
          </span>
        </div>
        <div>
          {hasCloseDate ? <CalendarDays /> : <Smartphone />}
          <span>
            {hasCloseDate ? (
              <>
                Ends <b>{formatClosesAt(event.closesAt)}</b>
              </>
            ) : (
              <>
                <b>{event.pricePerVoteFcfa.toLocaleString()} FCFA</b> per vote
              </>
            )}
          </span>
        </div>
      </div>

      {/* Live Contestant Voting Directory */}
      <section className="ev-section site-wrap" id="finalists">
        <div className="ev-section-head">
          <div>
            <p className="overline">{event.title.toUpperCase()}</p>
            <h2>
              Choose your <em>{termLower}.</em>
            </h2>
          </div>
          <Link className="text-action" href="/leaderboard">
            Full leaderboard <ArrowRight size={16} />
          </Link>
        </div>

        {contestants.length === 0 ? (
          <div className="empty-state">
            {term}s are being finalised and will appear here shortly.
          </div>
        ) : (
          <ContestantDirectory
            contestants={contestants}
            eventSlug={event.slug}
            resultsVisible={event.resultsVisible}
          />
        )}
      </section>

      {/* Live Standings Band */}
      <ThemeDivider template={event.template} />
      <section className="ev-section ev-section-alt" id="standings">
        <div className="site-wrap">
          <div className="ev-section-head">
            <div>
              <p className="overline">
                {spec.emblem} {event.resultsVisible ? 'LIVE STANDINGS' : 'RESULT STATUS'}
              </p>
              <h2>
                {event.resultsVisible ? (
                  <>
                    Current <em>leaders.</em>
                  </>
                ) : (
                  <>
                    Totals stay <em>hidden.</em>
                  </>
                )}
              </h2>
            </div>
            <Link className="text-action" href="/leaderboard">
              View all <ArrowRight size={16} />
            </Link>
          </div>

          {!event.resultsVisible ? (
            <div className="hidden-results-banner" style={{ marginTop: 0 }}>
              <strong>Live totals are hidden for suspense.</strong> Keep backing your favourite{' '}
              {termLower} — final rankings will be revealed by {event.organizer}.
            </div>
          ) : topFive.length === 0 ? (
            <div className="empty-state">Rankings will update live as soon as voting begins.</div>
          ) : (
            <div className="ev-standings">
              {topFive.map((item, index) => (
                <article className="ev-standing-row" key={item.id}>
                  <span className="ev-standing-rank">
                    {index < 3 ? <Trophy size={17} /> : index + 1}
                  </span>
                  <div className="mini-avatar" style={{ background: item.color }}>
                    {item.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.photoUrl} alt={item.name} className="mini-avatar-img" />
                    ) : (
                      item.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                    )}
                  </div>
                  <div className="ev-standing-info">
                    <h3>{item.name}</h3>
                    <p>
                      {term} #{item.number} · {(item.votes ?? 0).toLocaleString()} votes
                    </p>
                    <div className="ev-standing-bar">
                      <i
                        style={{
                          width: `${Math.max(4, Math.round(((item.votes ?? 0) / maxVotes) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                  <Link className="btn btn-primary btn-sm" href={`/vote/${item.id}`}>
                    Vote
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Official Rules (only if organiser added rules) & How to Vote */}
      <section className="ev-section site-wrap" id="rules">
        <div className={`ev-rules-grid ${hasRules ? '' : 'ev-rules-grid-single'}`}>
          {hasRules && (
            <article className="ev-rules-card">
              <p className="overline">OFFICIAL GUIDELINES</p>
              <h2>Voting rules</h2>
              <ul className="ev-rules-list">
                {event.rules.map((rule) => (
                  <li key={rule}>
                    <CheckCircle2 size={17} />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
              <div className="ev-presenter">
                Presented by
                <b>{event.organizer}</b>
              </div>
            </article>
          )}

          <article className="ev-steps-card" id="how-to-vote">
            <p className="overline">FAST &amp; SECURE</p>
            <h2>How to vote</h2>
            <div className="ev-steps-list">
              <div className="ev-step">
                <span>01</span>
                <div>
                  <h3>Pick your {termLower}</h3>
                  <p>Browse the gallery above and tap Vote on the person you support.</p>
                </div>
              </div>
              <div className="ev-step">
                <span>02</span>
                <div>
                  <h3>Enter your vote count</h3>
                  <p>
                    Pick any number of votes at {event.pricePerVoteFcfa.toLocaleString()} FCFA per
                    vote — your total updates live.
                  </p>
                </div>
              </div>
              <div className="ev-step">
                <span>03</span>
                <div>
                  <h3>Enter your number &amp; pay</h3>
                  <p>
                    We automatically detect MTN MoMo or Orange Money from your Cameroon number.
                  </p>
                </div>
              </div>
            </div>
            {!hasRules && (
              <div className="ev-presenter">
                Presented by
                <b>{event.organizer}</b>
              </div>
            )}
          </article>
        </div>
      </section>
    </main>
  );
}
