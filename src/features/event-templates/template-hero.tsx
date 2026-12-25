import Link from 'next/link';
import { ArrowRight, CalendarDays, Clock3, Smartphone, Trophy, Users } from 'lucide-react';
import { daysUntilClose, formatClosesAt, type PublicEvent } from '@/lib/services/public-data';
import { getEventTemplate } from './registry';
import { ThemeHeroArt } from './theme-art';

export function TemplateEventHero({ event }: { event: PublicEvent }) {
  const spec = getEventTemplate(event.template);
  const kicker = event.heroKicker?.trim() || spec.defaultKicker;
  const cta = event.ctaLabel?.trim() || spec.defaultCta;

  return (
    <section
      className="tpl-hero"
      style={
        event.coverImageUrl
          ? {
              backgroundImage: `${spec.heroScrim}, url(${event.coverImageUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      <ThemeHeroArt template={event.template} compact />
      <div className="site-wrap tpl-hero-inner">
        <div className="tpl-hero-copy">
          <p className="tpl-kicker">{kicker}</p>
          <h1>{event.title}</h1>
          <p className="tpl-hero-desc">{event.description}</p>
          <div className="hero-buttons">
            <Link className="btn btn-primary" href={`/events/${event.slug}/contestants`}>
              {cta} <ArrowRight size={17} />
            </Link>
            <a className="btn btn-ghost" href="#details">
              Explore the event
            </a>
          </div>
        </div>
        {!event.coverImageUrl && (
          <div className="tpl-hero-art" aria-hidden="true">
            <div className="tpl-emblem">
              <span>{spec.emblem}</span>
              <b>{event.title.slice(0, 2).toUpperCase()}</b>
              <small>{spec.name}</small>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function TemplateEventStats({ event }: { event: PublicEvent }) {
  const spec = getEventTemplate(event.template);
  const hasCloseDate = Boolean(event.closesAt);
  return (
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
          <b>{event.contestants}</b> {spec.contestantTerm.toLowerCase()}
          {event.contestants === 1 ? '' : 's'}
        </span>
      </div>
      <div>
        <Trophy />
        <span>
          <b>{event.resultsVisible ? event.totalVotes.toLocaleString() : 'Hidden'}</b>{' '}
          {event.resultsVisible ? 'votes cast' : 'results'}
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
              <b>MTN · Orange</b> Mobile Money
            </>
          )}
        </span>
      </div>
    </div>
  );
}

