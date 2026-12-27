import Link from 'next/link';
import { ArrowRight, CalendarDays, Clock3, Crown, Lock, PauseCircle, Smartphone, Trophy, Users } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatNumber, type AppLocale } from '@/lib/i18n/locale';
import { daysUntilClose, formatClosesAt, type PublicEvent } from '@/lib/services/public-data';
import { getEventVotingPhase } from '@/lib/utils/event-lifecycle';
import { getEventTemplate } from './registry';
import { ThemeHeroArt } from './theme-art';

export async function TemplateEventHero({
  event,
  locale: localeOverride,
}: {
  event: PublicEvent;
  locale?: AppLocale;
}) {
  const locale = localeOverride ?? ((await getLocale()) === 'fr' ? 'fr' : 'en');
  const [tPub, tTpl] = await Promise.all([
    getTranslations({ locale, namespace: 'publicPages' }),
    getTranslations({ locale, namespace: `templates.${event.template}` }),
  ]);
  const spec = getEventTemplate(event.template);
  const phase = getEventVotingPhase(event);
  const kicker =
    phase === 'announced'
      ? tPub('officialWinnersOverline')
      : phase === 'closed'
        ? tPub('votingClosedBadge')
        : phase === 'paused'
          ? tPub('votingPausedBadge')
          : phase === 'upcoming'
            ? tPub('votingOpensSoonBadge')
            : event.heroKicker?.trim() || tTpl('defaultKicker');
  const cta =
    phase === 'announced'
      ? tPub('viewOfficialWinners')
      : phase === 'closed'
        ? tPub('viewFinalStandings')
        : event.ctaLabel?.trim() || tTpl('defaultCta');
  const primaryHref =
    phase === 'announced'
      ? `/events/${event.slug}#winners`
      : `/events/${event.slug}/contestants`;

  return (
    <section className="tpl-hero">
      <ThemeHeroArt template={event.template} compact />
      <div className="site-wrap tpl-hero-inner">
        <div className="tpl-hero-copy">
          <p className="tpl-kicker">{kicker}</p>
          <h1>{event.title}</h1>
          <p className="tpl-hero-desc">{event.description}</p>
          <div className="hero-buttons">
            <Link className="btn btn-primary" href={primaryHref}>
              {cta} <ArrowRight size={17} />
            </Link>
            <a className="btn btn-ghost" href="#details">
              {tPub('exploreTheEvent')}
            </a>
          </div>
        </div>
        <div className="tpl-hero-art" aria-hidden="true">
          <div className="tpl-emblem">
            <span>{spec.emblem}</span>
            <b>{event.title.slice(0, 2).toUpperCase()}</b>
            <small>{tTpl('name')}</small>
          </div>
        </div>
      </div>
    </section>
  );
}

export async function TemplateEventStats({
  event,
  locale: localeOverride,
}: {
  event: PublicEvent;
  locale?: AppLocale;
}) {
  const locale = localeOverride ?? ((await getLocale()) === 'fr' ? 'fr' : 'en');
  const [tPub, tCommon, tTpl] = await Promise.all([
    getTranslations({ locale, namespace: 'publicPages' }),
    getTranslations({ locale, namespace: 'common' }),
    getTranslations({ locale, namespace: `templates.${event.template}` }),
  ]);
  const phase = getEventVotingPhase(event);
  const hasCloseDate = Boolean(event.closesAt);
  const countLabel =
    event.contestants === 1
      ? tTpl('contestantTerm').toLowerCase()
      : tTpl('contestantPlural').toLowerCase();

  return (
    <div className="tpl-stats-band">
      <div className="tpl-stats site-wrap">
        <div>
          {phase === 'announced' ? (
            <Crown />
          ) : phase === 'closed' ? (
            <Lock />
          ) : phase === 'paused' ? (
            <PauseCircle />
          ) : (
            <Clock3 />
          )}
          <span>
            {phase === 'announced' ? (
              <>
                <b>{tPub('winnersAnnouncedStatus')}</b> {tPub('results')}
              </>
            ) : phase === 'closed' ? (
              <>
                <b>{tPub('votingClosedStatus')}</b> {tPub('finalStandingsTitle')}
              </>
            ) : phase === 'paused' ? (
              <>
                <b>{tPub('votingPausedStatus')}</b> {tPub('votingPausedBadge')}
              </>
            ) : phase === 'upcoming' ? (
              <>
                <b>
                  {event.votingStartsAt
                    ? formatClosesAt(event.votingStartsAt, locale)
                    : tPub('opensSoonShort')}
                </b>{' '}
                {tPub('votingOpensSoonBadge')}
              </>
            ) : (
              <>
                <b>{hasCloseDate ? daysUntilClose(event.closesAt) : tCommon('open')}</b>{' '}
                {hasCloseDate ? tPub('daysLeft') : tPub('votingActive')}
              </>
            )}
          </span>
        </div>
        <div>
          <Users />
          <span>
            <b>{event.contestants}</b> {countLabel}
          </span>
        </div>
        <div>
          <Trophy />
          <span>
            <b>
              {event.resultsVisible ? formatNumber(event.totalVotes, locale) : tCommon('hidden')}
            </b>{' '}
            {event.resultsVisible ? tPub('votesCast') : tPub('results')}
          </span>
        </div>
        <div>
          {hasCloseDate ? <CalendarDays /> : <Smartphone />}
          <span>
            {hasCloseDate ? (
              <>
                {tPub('ends')} <b>{formatClosesAt(event.closesAt, locale)}</b>
              </>
            ) : (
              <>
                <b>MTN · Orange</b> Mobile Money
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
