import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Crown,
  Lock,
  PauseCircle,
  Smartphone,
  Trophy,
  Users,
} from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { ContestantDirectory } from '@/components/public/contestants';
import { OfficialWinnersShowcase } from '@/components/public/official-winners-showcase';
import { ScrollProgressBar, ScrollReveal } from '@/components/public/scroll-reveal';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import { formatDateTime, formatFcfa, formatNumber, type AppLocale } from '@/lib/i18n/locale';
import {
  getEventVotingPhase,
  isEventAcceptingApplications,
} from '@/lib/utils/event-lifecycle';
import { formatContestantNumber, formatOrdinalRank } from '@/lib/utils/ranking';
import {
  daysUntilClose,
  formatClosesAt,
  type PublicContestant,
  type PublicEvent,
} from '@/lib/services/public-data';
import { HeroLiveCountdown, HeroStageCard } from './hero-stage-module';
import { eventMonogram, getEventTemplate } from './registry';
import {
  StartupPitchArt,
  StartupRadarStage,
  StartupTractionArt,
  StartupVoteFlowArt,
} from './startup-art';
import { ThemeDivider, ThemeHeroArt, ThemeTicker } from './theme-art';

export async function EventTakeoverHome({
  event,
  contestants,
  locale: localeOverride,
}: {
  event: PublicEvent;
  contestants: PublicContestant[];
  locale?: AppLocale;
}) {
  const locale = localeOverride ?? ((await getLocale()) === 'fr' ? 'fr' : 'en');
  const [tPub, tCommon, tTpl] = await Promise.all([
    getTranslations({ locale, namespace: 'publicPages' }),
    getTranslations({ locale, namespace: 'common' }),
    getTranslations({ locale, namespace: `templates.${event.template}` }),
  ]);

  const spec = getEventTemplate(event.template);
  const phase = getEventVotingPhase(event);
  const votingOpen = phase === 'open';
  const acceptingApplications = isEventAcceptingApplications(event);
  const winnerIds = phase === 'announced' ? event.announcedWinnerIds : undefined;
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
  const primaryHeroHref =
    phase === 'announced' ? '#winners' : phase === 'closed' ? '#standings' : '#finalists';
  const term = tTpl('contestantTerm');
  const termLower = term.toLowerCase();
  const termPlural = tTpl('contestantPlural');
  const topFive = contestants.slice(0, 5);
  const maxVotes = Math.max(1, topFive[0]?.votes ?? 1);
  const hasCloseDate = Boolean(event.closesAt);
  const hasStartDate = Boolean(event.votingStartsAt);
  const countdownTarget =
    phase === 'upcoming' && hasStartDate ? event.votingStartsAt : event.closesAt;
  const hasRules = event.rules.length > 0;
  const monogram = eventMonogram(event.title, event.logoLetters);
  const countLabel = event.contestants === 1 ? termLower : termPlural.toLowerCase();
  const initialDays =
    countdownTarget && !Number.isNaN(Date.parse(countdownTarget))
      ? Math.max(0, Math.floor((Date.parse(countdownTarget) - Date.now()) / 86_400_000))
      : 0;
  const visualMode =
    event.heroVisualMode === 'poster' && !event.coverImageUrl
      ? 'stage'
      : event.heroVisualMode ?? 'stage';

  /* =====================================================================
   * BESPOKE FULL-PAGE STARTUP DEMO DAY ARCHITECTURE
   * Vercel Ship × YC Demo Day × Swiss Editorial precision.
   * Zero SVG illustrations, pure HTML/CSS kinetic art & scroll choreography.
   * ===================================================================== */
  if (event.template === 'startup') {
    const featuredStartups = contestants.slice(0, 3);
    const totalVoteSum = Math.max(
      1,
      event.totalVotes || contestants.reduce((acc, c) => acc + (c.votes ?? 0), 0),
    );

    return (
      <main className="startup-page">
        <ScrollProgressBar />

        {/* 1. Obsidian Radar Demo Day Hero */}
        <section className="startup-hero-section">
          <StartupRadarStage />

          <div className="site-wrap startup-hero-grid">
            <div className="startup-hero-copy">
              <p className="tpl-kicker startup-kicker">{kicker}</p>
              <h1>{event.title}</h1>
              <p className="tpl-hero-desc">{event.description}</p>

              <div className="hero-buttons startup-hero-actions">
                <a className="btn btn-primary" href={primaryHeroHref}>
                  {cta} <ArrowRight size={17} />
                </a>
                {acceptingApplications ? (
                  <Link
                    className="btn btn-ghost startup-apply-btn"
                    href={`/events/${event.slug}/apply`}
                  >
                    {tPub('applyStartupCta')}
                  </Link>
                ) : (
                  <a
                    className="btn btn-ghost"
                    href={event.resultsVisible ? '#standings' : '#how-to-vote'}
                  >
                    {event.resultsVisible ? tPub('liveStandings') : tPub('howToVote')}
                  </a>
                )}
              </div>

              <div className="startup-telemetry-line">
                <span>
                  <b>{event.contestants}</b> {countLabel}
                </span>
                <i aria-hidden="true">/</i>
                <span>
                  <b>{formatFcfa(event.pricePerVoteFcfa, locale)}</b> {tPub('perVote')}
                </span>
                <i aria-hidden="true">/</i>
                <span>MTN MoMo · OM</span>
              </div>
            </div>

            {/* 3D-Elevated Founder Pass / Command Deck */}
            <div className="startup-founder-pass">
              <span className="startup-pass-sheen" aria-hidden="true" />
              <div className="startup-deck-head">
                <span className="startup-deck-status">
                  {phase === 'upcoming'
                    ? tPub('startupDeckUpcoming')
                    : phase === 'paused'
                      ? tPub('startupDeckPaused')
                      : phase === 'closed'
                        ? tPub('votingClosedBadge')
                        : phase === 'announced'
                          ? tPub('winnersAnnouncedBadge')
                          : tPub('startupDeckStatus')}
                </span>
                <span className="startup-deck-crest" aria-hidden="true">
                  {event.logoMode === 'image' && event.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={optimizeCloudinaryUrl(event.logoUrl, 'logo')}
                      alt=""
                      decoding="async"
                    />
                  ) : (
                    monogram
                  )}
                </span>
              </div>

              {(phase === 'upcoming' && hasStartDate) ||
              phase === 'paused' ||
              hasCloseDate ? (
                <div className="startup-deck-cd">
                  {(phase === 'upcoming' && hasStartDate) ||
                  (phase === 'open' && hasCloseDate) ? (
                    <p
                      style={{
                        margin: '0 0 8px',
                        fontSize: 11,
                        letterSpacing: '0.12em',
                        textTransform: 'uppercase',
                        color: 'rgba(241, 245, 249, 0.82)',
                        fontWeight: 700,
                      }}
                    >
                      {phase === 'upcoming'
                        ? tPub('votingOpensIn')
                        : tPub('votingClosesIn')}
                    </p>
                  ) : null}
                  <HeroLiveCountdown
                    closesAt={event.closesAt}
                    startsAt={event.votingStartsAt}
                    variant="card"
                    initialDays={initialDays}
                    votingPhase={phase}
                  />
                </div>
              ) : null}

              <div className="startup-deck-metrics">
                <div className="startup-metric-copy">
                  <small>{event.resultsVisible ? tPub('votesCast') : tPub('untilReveal')}</small>
                  <strong>
                    {event.resultsVisible
                      ? formatNumber(event.totalVotes, locale)
                      : tCommon('hidden')}
                  </strong>
                </div>
                <div className="startup-spark-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              </div>

              {featuredStartups.length > 0 && (
                <div className="startup-deck-list-wrap">
                  <div className="startup-deck-list-label">{tPub('featuredStartups')}</div>
                  <div className="startup-deck-list">
                    {featuredStartups.map((item) => (
                      <Link
                        key={item.id}
                        href={`/events/${event.slug}/contestants/${item.slug}`}
                        className="startup-deck-row"
                      >
                        <span className="startup-deck-avatar" style={{ background: item.color }}>
                          {item.photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={optimizeCloudinaryUrl(item.photoUrl, 'avatar')}
                              alt=""
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            item.name.slice(0, 2).toUpperCase()
                          )}
                        </span>
                        <span className="startup-deck-info">
                          <b>{item.name}</b>
                          <small>{item.tagline?.trim() || item.category}</small>
                        </span>
                        <span className="startup-deck-num">
                          {formatContestantNumber(item.number, locale)}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {acceptingApplications && (
                <Link href={`/events/${event.slug}/apply`} className="startup-deck-apply">
                  <span>{tPub('applyStartupCta')}</span>
                  <ArrowRight size={15} />
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* 2. Kinetic Monospace Ticker */}
        <ThemeTicker
          template="startup"
          items={[
            event.title,
            event.organizer,
            tPub('tickerVotePrice', { price: formatNumber(event.pricePerVoteFcfa, locale) }),
            tPub('tickerContestants', {
              count: event.contestants,
              termPlural: termPlural.toUpperCase(),
            }),
            'MTN MOMO · ORANGE MONEY',
          ]}
        />

        {/* 3. Architectural 4-Column Telemetry Band */}
        <div className="startup-metrics-band">
          <div className="site-wrap startup-metrics-grid">
            <ScrollReveal delay={0} className="startup-metric-cell">
              <span className="startup-cell-idx">{tPub('startupMetricStatus')}</span>
              <strong>
                {phase === 'announced'
                  ? tPub('winnersAnnouncedStatus')
                  : phase === 'closed'
                    ? tPub('votingClosedStatus')
                    : phase === 'paused'
                      ? tPub('votingPausedStatus')
                      : phase === 'upcoming'
                        ? hasStartDate
                          ? formatClosesAt(event.votingStartsAt, locale)
                          : tPub('opensSoonShort')
                        : hasCloseDate
                          ? `${daysUntilClose(event.closesAt)} ${tPub('daysLeft')}`
                          : tCommon('open')}
              </strong>
            </ScrollReveal>

            <ScrollReveal delay={60} className="startup-metric-cell">
              <span className="startup-cell-idx">{tPub('startupMetricTeams')}</span>
              <strong>
                {event.contestants} {countLabel}
              </strong>
            </ScrollReveal>

            <ScrollReveal delay={120} className="startup-metric-cell">
              <span className="startup-cell-idx">{tPub('startupMetricVotes')}</span>
              <strong>
                {event.resultsVisible
                  ? `${formatNumber(event.totalVotes, locale)} ${tPub('votesCast')}`
                  : tCommon('hidden')}
              </strong>
            </ScrollReveal>

            <ScrollReveal delay={180} className="startup-metric-cell">
              <span className="startup-cell-idx">{tPub('startupMetricRate')}</span>
              <strong>
                {formatFcfa(event.pricePerVoteFcfa, locale)} / {tCommon('voteSingular')}
              </strong>
            </ScrollReveal>
          </div>
        </div>

        {/* Official Winners / Closed Banner */}
        {phase === 'announced' && (
          <OfficialWinnersShowcase event={event} contestants={contestants} />
        )}

        {phase === 'closed' && (
          <div className="site-wrap" style={{ paddingTop: 28 }}>
            <div className="hidden-results-banner" style={{ marginTop: 0 }}>
              <strong>{tPub('votingClosedBannerTitle')}</strong>{' '}
              {tPub('votingClosedBannerBody', { organizer: event.organizer })}
            </div>
          </div>
        )}

        {phase === 'upcoming' && (
          <div className="site-wrap" style={{ paddingTop: 28 }}>
            <div className="hidden-results-banner" style={{ marginTop: 0 }}>
              <strong>{tPub('votingUpcomingBannerTitle')}</strong>{' '}
              {tPub('votingUpcomingBannerBody', {
                date: event.votingStartsAt
                  ? formatDateTime(event.votingStartsAt, locale)
                  : tPub('opensSoonShort'),
              })}
            </div>
          </div>
        )}

        {phase === 'paused' && (
          <div className="site-wrap" style={{ paddingTop: 28 }}>
            <div className="hidden-results-banner" style={{ marginTop: 0 }}>
              <strong>{tPub('votingPausedBannerTitle')}</strong>{' '}
              {tPub('votingPausedBannerBody', { organizer: event.organizer })}
            </div>
          </div>
        )}

        {/* 4. Warm-Chalk YC-Directory Startups Section */}
        <section className="startup-directory-section" id="finalists">
          <div className="site-wrap">
            {acceptingApplications && (
              <ScrollReveal variant="scale" className="startup-apply-card">
                <div className="startup-apply-copy">
                  <span className="startup-section-idx startup-idx-mint">
                    {tPub('startupDirIndex')}
                  </span>
                  <h3>{tPub('applyStartupBannerTitle')}</h3>
                  <p>{tPub('applyStartupBannerDesc')}</p>
                  <Link className="btn btn-primary" href={`/events/${event.slug}/apply`}>
                    {tPub('applyStartupCta')} <ArrowRight size={16} />
                  </Link>
                </div>
                <StartupPitchArt />
              </ScrollReveal>
            )}

            <ScrollReveal className="startup-section-head">
              <div>
                <span className="startup-section-idx">{tPub('startupDirIndex')}</span>
                <h2>
                  {tPub('chooseYour')} <em>{termLower}.</em>
                </h2>
              </div>
              <Link className="startup-section-link" href="/leaderboard">
                {tPub('fullLeaderboard')} <ArrowRight size={16} />
              </Link>
            </ScrollReveal>

            <ScrollReveal delay={70}>
              {contestants.length === 0 ? (
                <div className="empty-state">{tPub('finalistsSoon', { termPlural })}</div>
              ) : (
                <ContestantDirectory
                  contestants={contestants}
                  eventSlug={event.slug}
                  resultsVisible={event.resultsVisible}
                  votingOpen={votingOpen}
                  winnerIds={winnerIds}
                />
              )}
            </ScrollReveal>
          </div>
        </section>

        {/* 5. Cinematic Dark-Obsidian Live Traction Leaderboard */}
        <section className="startup-leaderboard-section" id="standings">
          <div className="site-wrap">
            <div className="startup-lb-head">
              <ScrollReveal>
                <span className="startup-section-idx startup-idx-orange">
                  {tPub('startupTractionIndex')}
                </span>
                <h2>
                  {event.resultsVisible ? (
                    <>
                      {tPub('currentLeadersLead')} <em>{tPub('currentLeadersEm')}</em>
                    </>
                  ) : (
                    <>
                      {tPub('totalsStayLead')} <em>{tPub('totalsStayEm')}</em>
                    </>
                  )}
                </h2>
              </ScrollReveal>
              <ScrollReveal variant="scale" delay={80} className="startup-lb-art-slot">
                <StartupTractionArt />
              </ScrollReveal>
            </div>

            {!event.resultsVisible ? (
              <div className="startup-hidden-panel">
                <Lock size={18} aria-hidden="true" />
                <div>
                  <strong>{tPub('hiddenSuspense')}</strong>
                  <p>{tPub('hiddenSuspenseBody', { term: termLower, organizer: event.organizer })}</p>
                </div>
              </div>
            ) : topFive.length === 0 ? (
              <div className="startup-hidden-panel">
                <p>{tPub('rankingsStartSoon')}</p>
              </div>
            ) : (
              <div className="startup-lb-list">
                {topFive.map((item, index) => {
                  const displayRank = item.rank ?? index + 1;
                  const sharePct = Math.round(((item.votes ?? 0) / totalVoteSum) * 100);
                  const barPct = Math.max(4, Math.round(((item.votes ?? 0) / maxVotes) * 100));
                  return (
                    <ScrollReveal
                      key={item.id}
                      delay={index * 65}
                      className={`startup-lb-row${displayRank === 1 ? ' is-leader' : ''}`}
                    >
                      <span className="startup-lb-rank">
                        {String(displayRank).padStart(2, '0')}
                      </span>

                      <div className="startup-lb-avatar" style={{ background: item.color }}>
                        {item.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={optimizeCloudinaryUrl(item.photoUrl, 'avatar')}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          item.name.slice(0, 2).toUpperCase()
                        )}
                      </div>

                      <div className="startup-lb-info">
                        <div className="startup-lb-titleline">
                          <h3>{item.name}</h3>
                          <span className="startup-lb-share">
                            {tPub('startupShareOfVotes', { pct: sharePct })}
                          </span>
                        </div>
                        <p>
                          {formatContestantNumber(item.number, locale)} · {item.category} ·{' '}
                          {formatNumber(item.votes ?? 0, locale)} {tCommon('votes')}
                        </p>
                        <div className="startup-lb-track">
                          <i style={{ width: `${barPct}%` }} />
                        </div>
                      </div>

                      {votingOpen ? (
                        <Link className="btn btn-primary btn-sm startup-lb-cta" href={`/vote/${item.id}`}>
                          {tCommon('vote')}
                        </Link>
                      ) : (
                        <Link
                          className="btn btn-ghost btn-sm startup-lb-cta"
                          href={`/events/${event.slug}/contestants/${item.slug}`}
                        >
                          {tCommon('profile')}
                        </Link>
                      )}
                    </ScrollReveal>
                  );
                })}
              </div>
            )}

            <div className="startup-lb-foot">
              <Link className="startup-section-link-dark" href="/leaderboard">
                {tCommon('viewAll')} <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* 6. Warm-Chalk Governance & Vote Flow Band */}
        <section className="startup-governance-section" id="rules">
          <div className="site-wrap">
            <div className={`startup-gov-grid${hasRules ? '' : ' is-single'}`}>
              <ScrollReveal className="startup-flow-card" delay={0}>
                <div id="how-to-vote">
                  <span className="startup-section-idx">{tPub('startupFlowIndex')}</span>
                  <h2>{tPub('howToVote')}</h2>
                  <StartupVoteFlowArt />
                  <div className="startup-flow-steps">
                    <div className="startup-flow-step">
                      <span>01</span>
                      <div>
                        <h3>{tPub('step1Title', { term: termLower })}</h3>
                        <p>{tPub('step1Desc')}</p>
                      </div>
                    </div>
                    <div className="startup-flow-step">
                      <span>02</span>
                      <div>
                        <h3>{tPub('step2Title')}</h3>
                        <p>{tPub('step2Desc', { price: formatNumber(event.pricePerVoteFcfa, locale) })}</p>
                      </div>
                    </div>
                    <div className="startup-flow-step">
                      <span>03</span>
                      <div>
                        <h3>{tPub('step3Title')}</h3>
                        <p>{tPub('step3Desc')}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollReveal>

              {hasRules && (
                <ScrollReveal className="startup-rules-card" delay={90}>
                  <span className="startup-section-idx">{tPub('startupGovIndex')}</span>
                  <h2>{tPub('votingRules')}</h2>
                  <ul className="startup-rules-list">
                    {event.rules.map((rule, idx) => (
                      <li key={rule}>
                        <span className="startup-rule-num">{String(idx + 1).padStart(2, '0')}</span>
                        <span className="startup-rule-text">{rule}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="startup-presenter-box">
                    <small>{tPub('presentedBy')}</small>
                    <b>{event.organizer}</b>
                  </div>
                </ScrollReveal>
              )}
            </div>
          </div>
        </section>
      </main>
    );
  }

  /* =====================================================================
   * ALL OTHER 7 THEMES (unchanged architecture)
   * ===================================================================== */
  const isTraditionalStage = event.template === 'traditional' && visualMode === 'stage';
  const isChurchStage = event.template === 'church' && visualMode === 'stage';
  const previewAvatars = contestants.slice(0, 5);
  const extraCount = Math.max(0, event.contestants - previewAvatars.length);

  return (
    <main>
      <section className="ev-hero">
        <ThemeHeroArt template={event.template} />
        {isTraditionalStage ? (
          <div className="site-wrap trad-hero-canopy">
            <div className="trad-crest-diamond" aria-hidden="true">
              {event.logoMode === 'image' && event.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={optimizeCloudinaryUrl(event.logoUrl, 'logo')}
                  alt=""
                  decoding="async"
                />
              ) : (
                <b>{monogram}</b>
              )}
            </div>

            <p className="tpl-kicker trad-kicker-ruled">
              <span aria-hidden="true">◆</span>
              <span>{kicker}</span>
              <span aria-hidden="true">◆</span>
            </p>

            <h1>{event.title}</h1>
            <p className="tpl-hero-desc">{event.description}</p>

            <div className="hero-buttons ev-hero-centered-actions">
              <a className="btn btn-primary" href={primaryHeroHref}>
                {cta} <ArrowRight size={17} />
              </a>
              <a
                className="btn btn-ghost"
                href={event.resultsVisible ? '#standings' : '#how-to-vote'}
              >
                {event.resultsVisible ? tPub('liveStandings') : tPub('howToVote')}
              </a>
            </div>

            <div className="trad-courtyard-bar">
              {(hasCloseDate || hasStartDate || phase === 'paused') && (
                <div className="trad-courtyard-cd">
                  <HeroLiveCountdown
                    closesAt={event.closesAt}
                    startsAt={event.votingStartsAt}
                    variant="card"
                    initialDays={initialDays}
                    votingPhase={phase}
                  />
                </div>
              )}

              <a href="#finalists" className="ev-lineup-strip trad-courtyard-lineup">
                {previewAvatars.length > 0 && (
                  <div className="ev-lineup-avatars" aria-hidden="true">
                    {previewAvatars.map((item) => (
                      <span
                        key={item.id}
                        className="ev-lineup-avatar"
                        style={{ background: item.color }}
                      >
                        {item.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={optimizeCloudinaryUrl(item.photoUrl, 'avatar')}
                            alt=""
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          item.name.slice(0, 2).toUpperCase()
                        )}
                      </span>
                    ))}
                    {extraCount > 0 && (
                      <span className="ev-lineup-avatar ev-lineup-more">+{extraCount}</span>
                    )}
                  </div>
                )}
                <div className="ev-lineup-copy">
                  <b>
                    {tPub('competingCount', {
                      count: event.contestants,
                      termPlural: termPlural.toLowerCase(),
                    })}
                  </b>
                  <small>
                    {formatFcfa(event.pricePerVoteFcfa, locale)} / {tCommon('voteSingular')}
                  </small>
                </div>
                <ArrowRight size={16} className="ev-lineup-arrow" />
              </a>
            </div>
          </div>
        ) : isChurchStage ? (
          <div className="site-wrap church-hero-sanctuary">
            <div className="church-arch-window" aria-hidden="true">
              <div className="church-arch-cross">
                <svg viewBox="0 0 24 32" width="18" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <line x1="12" y1="2" x2="12" y2="30" />
                  <line x1="4" y1="10" x2="20" y2="10" />
                </svg>
              </div>
              {event.logoMode === 'image' && event.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={optimizeCloudinaryUrl(event.logoUrl, 'logo')}
                  alt=""
                  className="church-arch-logo"
                  decoding="async"
                />
              ) : (
                <b className="church-arch-monogram">{monogram}</b>
              )}
              <small className="church-arch-caption">{event.organizer}</small>
            </div>

            <div className="church-hero-copy">
              <p className="tpl-kicker church-kicker-ruled">
                <span>{kicker}</span>
              </p>

              <h1>{event.title}</h1>
              <p className="tpl-hero-desc">{event.description}</p>

              <div className="hero-buttons">
                <a className="btn btn-primary" href={primaryHeroHref}>
                  {cta} <ArrowRight size={17} />
                </a>
                <a
                  className="btn btn-ghost"
                  href={event.resultsVisible ? '#standings' : '#how-to-vote'}
                >
                  {event.resultsVisible ? tPub('liveStandings') : tPub('howToVote')}
                </a>
              </div>

              <div className="church-meta-bar">
                {(hasCloseDate || hasStartDate || phase === 'paused') && (
                  <HeroLiveCountdown
                    closesAt={event.closesAt}
                    startsAt={event.votingStartsAt}
                    variant="inline"
                    initialDays={initialDays}
                    votingPhase={phase}
                  />
                )}
                <a href="#finalists" className="ev-lineup-strip church-lineup-pill">
                  {previewAvatars.length > 0 && (
                    <div className="ev-lineup-avatars" aria-hidden="true">
                      {previewAvatars.map((item) => (
                        <span
                          key={item.id}
                          className="ev-lineup-avatar"
                          style={{ background: item.color }}
                        >
                          {item.photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={optimizeCloudinaryUrl(item.photoUrl, 'avatar')}
                              alt=""
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            item.name.slice(0, 2).toUpperCase()
                          )}
                        </span>
                      ))}
                      {extraCount > 0 && (
                        <span className="ev-lineup-avatar ev-lineup-more">+{extraCount}</span>
                      )}
                    </div>
                  )}
                  <div className="ev-lineup-copy">
                    <b>
                      {tPub('competingCount', {
                        count: event.contestants,
                        termPlural: termPlural.toLowerCase(),
                      })}
                    </b>
                    <small>
                      {formatFcfa(event.pricePerVoteFcfa, locale)} / {tCommon('voteSingular')}
                    </small>
                  </div>
                  <ArrowRight size={16} className="ev-lineup-arrow" />
                </a>
              </div>
            </div>
          </div>
        ) : visualMode === 'minimal' ? (
          <div className="site-wrap ev-hero-centered">
            {event.template === 'church' && (
              <span className="church-minimal-cross" aria-hidden="true">
                <svg viewBox="0 0 24 32" width="18" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <line x1="12" y1="2" x2="12" y2="30" />
                  <line x1="4" y1="10" x2="20" y2="10" />
                </svg>
              </span>
            )}
            <p className="tpl-kicker">{kicker}</p>
            <h1>{event.title}</h1>
            <p className="tpl-hero-desc">{event.description}</p>
            <div className="hero-buttons ev-hero-centered-actions">
              <a className="btn btn-primary" href={primaryHeroHref}>
                {cta} <ArrowRight size={17} />
              </a>
              <a
                className="btn btn-ghost"
                href={event.resultsVisible ? '#standings' : '#how-to-vote'}
              >
                {event.resultsVisible ? tPub('liveStandings') : tPub('howToVote')}
              </a>
            </div>
            {(hasCloseDate || hasStartDate || phase === 'paused') && (
              <HeroLiveCountdown
                closesAt={event.closesAt}
                startsAt={event.votingStartsAt}
                variant="inline"
                initialDays={initialDays}
                votingPhase={phase}
              />
            )}
          </div>
        ) : (
          <div className="site-wrap ev-hero-grid">
            <div className="ev-hero-copy">
              <p className="tpl-kicker">{kicker}</p>
              <h1>{event.title}</h1>
              <p className="tpl-hero-desc">{event.description}</p>
              <div className="hero-buttons">
                <a className="btn btn-primary" href={primaryHeroHref}>
                  {cta} <ArrowRight size={17} />
                </a>
                <a
                  className="btn btn-ghost"
                  href={event.resultsVisible ? '#standings' : '#how-to-vote'}
                >
                  {event.resultsVisible ? tPub('liveStandings') : tPub('howToVote')}
                </a>
              </div>
            </div>

            <div className="ev-hero-visual">
              {visualMode === 'poster' && event.coverImageUrl ? (
                <div className="ev-poster-optin">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={optimizeCloudinaryUrl(event.coverImageUrl, 'hero')}
                    alt={event.title}
                    fetchPriority="high"
                    decoding="async"
                  />
                </div>
              ) : (
                <HeroStageCard
                  event={event}
                  contestants={contestants}
                  termPlural={termPlural}
                  monogram={monogram}
                  closesLabel={hasCloseDate ? formatClosesAt(event.closesAt, locale) : null}
                  initialDays={initialDays}
                />
              )}
            </div>
          </div>
        )}
      </section>

      {event.template === 'church' && <div className="church-glass-ribbon" aria-hidden="true" />}

      <ThemeTicker
        template={event.template}
        items={[
          event.title,
          event.organizer,
          tPub('tickerVotePrice', { price: formatNumber(event.pricePerVoteFcfa, locale) }),
          tPub('tickerContestants', {
            count: event.contestants,
            termPlural: termPlural.toUpperCase(),
          }),
          'MTN MOMO · ORANGE MONEY',
        ]}
      />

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
                    {hasStartDate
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
                {event.resultsVisible
                  ? formatNumber(event.totalVotes, locale)
                  : tCommon('hidden')}
              </b>{' '}
              {event.resultsVisible ? tPub('votesCast') : tPub('untilReveal')}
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
                  <b>{formatFcfa(event.pricePerVoteFcfa, locale)}</b> {tPub('perVote')}
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {phase === 'announced' && (
        <OfficialWinnersShowcase event={event} contestants={contestants} />
      )}

      {phase === 'closed' && (
        <div className="site-wrap" style={{ paddingTop: 28 }}>
          <div className="hidden-results-banner" style={{ marginTop: 0 }}>
            <strong>{tPub('votingClosedBannerTitle')}</strong>{' '}
            {tPub('votingClosedBannerBody', { organizer: event.organizer })}
          </div>
        </div>
      )}

      {phase === 'upcoming' && (
        <div className="site-wrap" style={{ paddingTop: 28 }}>
          <div className="hidden-results-banner" style={{ marginTop: 0 }}>
            <strong>{tPub('votingUpcomingBannerTitle')}</strong>{' '}
            {tPub('votingUpcomingBannerBody', {
              date: event.votingStartsAt
                ? formatDateTime(event.votingStartsAt, locale)
                : tPub('opensSoonShort'),
            })}
          </div>
        </div>
      )}

      {phase === 'paused' && (
        <div className="site-wrap" style={{ paddingTop: 28 }}>
          <div className="hidden-results-banner" style={{ marginTop: 0 }}>
            <strong>{tPub('votingPausedBannerTitle')}</strong>{' '}
            {tPub('votingPausedBannerBody', { organizer: event.organizer })}
          </div>
        </div>
      )}

      <section className="ev-section site-wrap" id="finalists">
        <div className="ev-section-head">
          <div>
            <p className="overline">{event.title.toUpperCase()}</p>
            <h2>
              {tPub('chooseYour')} <em>{termLower}.</em>
            </h2>
          </div>
          <Link className="text-action" href="/leaderboard">
            {tPub('fullLeaderboard')} <ArrowRight size={16} />
          </Link>
        </div>

        {acceptingApplications && (
          <div className="ev-apply-banner">
            <div>
              <b>{tPub('applyBannerTitle')}</b>
              <p>{tPub('applyBannerDesc')}</p>
            </div>
            <Link className="btn btn-primary btn-sm" href={`/events/${event.slug}/apply`}>
              {tPub('applyBannerCta')} <ArrowRight size={15} />
            </Link>
          </div>
        )}

        {contestants.length === 0 ? (
          <div className="empty-state">{tPub('finalistsSoon', { termPlural })}</div>
        ) : (
          <ContestantDirectory
            contestants={contestants}
            eventSlug={event.slug}
            resultsVisible={event.resultsVisible}
            votingOpen={votingOpen}
            winnerIds={winnerIds}
          />
        )}
      </section>

      <ThemeDivider template={event.template} />
      <section className="ev-section ev-section-alt" id="standings">
        <div className="site-wrap">
          <div className="ev-section-head">
            <div>
              <p className="overline">
                {spec.emblem}{' '}
                {event.resultsVisible
                  ? tPub('liveStandingsOverline')
                  : tPub('resultStatusOverline')}
              </p>
              <h2>
                {event.resultsVisible ? (
                  <>
                    {tPub('currentLeadersLead')} <em>{tPub('currentLeadersEm')}</em>
                  </>
                ) : (
                  <>
                    {tPub('totalsStayLead')} <em>{tPub('totalsStayEm')}</em>
                  </>
                )}
              </h2>
            </div>
            <Link className="text-action" href="/leaderboard">
              {tCommon('viewAll')} <ArrowRight size={16} />
            </Link>
          </div>

          {!event.resultsVisible ? (
            <div className="hidden-results-banner" style={{ marginTop: 0 }}>
              <strong>{tPub('hiddenSuspense')}</strong>{' '}
              {tPub('hiddenSuspenseBody', { term: termLower, organizer: event.organizer })}
            </div>
          ) : topFive.length === 0 ? (
            <div className="empty-state">{tPub('rankingsStartSoon')}</div>
          ) : (
            <div className="ev-standings">
              {topFive.map((item, index) => {
                const displayRank = item.rank ?? index + 1;
                return (
                <article className="ev-standing-row" key={item.id}>
                  <span className="ev-standing-rank">
                    {displayRank <= 3 ? <Trophy size={17} /> : <span>{displayRank}</span>}
                  </span>
                  <div className="mini-avatar" style={{ background: item.color }}>
                    {item.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={optimizeCloudinaryUrl(item.photoUrl, 'avatar')}
                        alt={item.name}
                        className="mini-avatar-img"
                        loading="lazy"
                        decoding="async"
                      />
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
                      {formatOrdinalRank(displayRank, locale)} · {term}{' '}
                      {formatContestantNumber(item.number, locale)} ·{' '}
                      {formatNumber(item.votes ?? 0, locale)} {tCommon('votes')}
                    </p>
                    <div className="ev-standing-bar">
                      <i
                        style={{
                          width: `${Math.max(4, Math.round(((item.votes ?? 0) / maxVotes) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                  {votingOpen ? (
                    <Link className="btn btn-primary btn-sm" href={`/vote/${item.id}`}>
                      {tCommon('vote')}
                    </Link>
                  ) : (
                    <Link
                      className="btn btn-ghost btn-sm"
                      href={`/events/${event.slug}/contestants/${item.slug}`}
                    >
                      {tCommon('profile')}
                    </Link>
                  )}
                </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="ev-section site-wrap" id="rules">
        <div className={`ev-rules-grid ${hasRules ? '' : 'ev-rules-grid-single'}`}>
          {hasRules && (
            <article className="ev-rules-card">
              <p className="overline">{tPub('officialGuidelines')}</p>
              <h2>{tPub('votingRules')}</h2>
              <ul className="ev-rules-list">
                {event.rules.map((rule) => (
                  <li key={rule}>
                    <CheckCircle2 size={17} />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
              <div className="ev-presenter">
                {tPub('presentedBy')}
                <b>{event.organizer}</b>
              </div>
            </article>
          )}

          <article className="ev-steps-card" id="how-to-vote">
            <p className="overline">{tPub('fastAndSecure')}</p>
            <h2>{tPub('howToVote')}</h2>
            <div className="ev-steps-list">
              <div className="ev-step">
                <span>01</span>
                <div>
                  <h3>{tPub('step1Title', { term: termLower })}</h3>
                  <p>{tPub('step1Desc')}</p>
                </div>
              </div>
              <div className="ev-step">
                <span>02</span>
                <div>
                  <h3>{tPub('step2Title')}</h3>
                  <p>{tPub('step2Desc', { price: formatNumber(event.pricePerVoteFcfa, locale) })}</p>
                </div>
              </div>
              <div className="ev-step">
                <span>03</span>
                <div>
                  <h3>{tPub('step3Title')}</h3>
                  <p>{tPub('step3Desc')}</p>
                </div>
              </div>
            </div>
            {!hasRules && (
              <div className="ev-presenter">
                {tPub('presentedBy')}
                <b>{event.organizer}</b>
              </div>
            )}
          </article>
        </div>
      </section>
    </main>
  );
}
