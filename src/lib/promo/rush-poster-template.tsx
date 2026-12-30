import React, { type ReactElement } from 'react';
import {
  getPosterTheme,
  type PosterDisplayFont,
  type PosterFormat,
} from '@/lib/promo/poster-themes';
import { KrenuxPromoCredit } from '@/lib/promo/krenux-badge';
import { buildQrSvgData } from '@/lib/promo/qr-svg';
import { formatContestantNumber, formatOrdinalRank } from '@/lib/utils/ranking';
import type { EventColorPalette, EventTemplateKey } from '@/types/domain';

export interface RushPosterLeader {
  name: string;
  number: string;
  votes: number;
  rank: number;
  photoUrl?: string | null;
  category?: string | null;
}

export interface RushPosterInput {
  mode: 'countdown' | 'standings';
  template: EventTemplateKey;
  colorPalette?: EventColorPalette | null;
  format: PosterFormat;
  locale: 'en' | 'fr';
  eventTitle: string;
  eventSlug: string;
  pricePerVoteFcfa: number;
  closesAtIso?: string | null;
  closesAtLabel?: string | null;
  resultsVisible: boolean;
  totalVotes: number;
  leaders: RushPosterLeader[];
  eventUrl: string;
  shortHost: string;
  nowMs?: number;
}

export interface CountdownUrgency {
  heroNumber: string;
  heroUnit: string;
  badgeLabel: string;
  progressPct: number;
  isUrgent: boolean;
}

const SANS_FONT = "'DM Sans', sans-serif";

function displayFontStack(font: PosterDisplayFont): string {
  return `'${font}', ${font === 'Playfair Display' ? 'serif' : 'sans-serif'}`;
}

function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter((part) => /[a-zA-Z0-9\u00C0-\u024F]/.test(part))
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'VZ'
  );
}

function shortName(name: string, maxLen = 22): string {
  const clean = name.trim();
  if (clean.length <= maxLen) return clean;
  const parts = clean.split(/\s+/);
  if (parts.length >= 2 && `${parts[0]} ${parts[1][0]}.`.length <= maxLen) {
    return `${parts[0]} ${parts[1][0]}.`;
  }
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function medalColors(rank: number): { bg: string; ink: string; bar: string } {
  if (rank === 1) return { bg: '#f6c94c', ink: '#231304', bar: '#f6c94c' };
  if (rank === 2) return { bg: '#e2e8f0', ink: '#0f172a', bar: '#cbd5e1' };
  return { bg: '#e7a774', ink: '#241106', bar: '#d99058' };
}

/**
 * Calculates crisp bilingual countdown copy and urgency ring percentage.
 */
export function computeCountdownUrgency(
  closesAtIso: string | null | undefined,
  locale: 'en' | 'fr',
  nowMs: number = Date.now(),
): CountdownUrgency {
  if (!closesAtIso) {
    return {
      heroNumber: locale === 'fr' ? 'BIENTÔT' : 'SOON',
      heroUnit: locale === 'fr' ? 'CLÔTURE DES VOTES' : 'VOTING CLOSES',
      badgeLabel: locale === 'fr' ? 'DERNIER APPEL' : 'FINAL CALL',
      progressPct: 82,
      isUrgent: true,
    };
  }
  const target = Date.parse(closesAtIso);
  if (!Number.isFinite(target)) {
    return {
      heroNumber: locale === 'fr' ? 'BIENTÔT' : 'SOON',
      heroUnit: locale === 'fr' ? 'CLÔTURE DES VOTES' : 'VOTING CLOSES',
      badgeLabel: locale === 'fr' ? 'DERNIER APPEL' : 'FINAL CALL',
      progressPct: 82,
      isUrgent: true,
    };
  }
  const diffMs = target - nowMs;
  if (diffMs <= 0) {
    return {
      heroNumber: '00',
      heroUnit: locale === 'fr' ? 'VOTES CLÔTURÉS' : 'VOTING CLOSED',
      badgeLabel: locale === 'fr' ? 'TERMINÉ' : 'CLOSED',
      progressPct: 100,
      isUrgent: true,
    };
  }
  if (diffMs < 3_600_000) {
    const mins = Math.max(1, Math.ceil(diffMs / 60_000));
    return {
      heroNumber: String(mins),
      heroUnit: locale === 'fr' ? 'MINUTES RESTANTES' : 'MINUTES LEFT',
      badgeLabel: locale === 'fr' ? 'DERNIÈRES MINUTES' : 'FINAL MINUTES',
      progressPct: 96,
      isUrgent: true,
    };
  }
  if (diffMs <= 48 * 3_600_000) {
    const hrs = Math.max(1, Math.ceil(diffMs / 3_600_000));
    return {
      heroNumber: String(hrs),
      heroUnit: locale === 'fr' ? 'HEURES RESTANTES' : 'HOURS LEFT',
      badgeLabel: locale === 'fr' ? 'DERNIÈRES HEURES' : 'FINAL HOURS',
      progressPct: diffMs <= 24 * 3_600_000 ? 90 : 78,
      isUrgent: true,
    };
  }
  const days = Math.ceil(diffMs / 86_400_000);
  return {
    heroNumber: String(days),
    heroUnit:
      locale === 'fr'
        ? days === 1
          ? 'JOUR RESTANT'
          : 'JOURS RESTANTS'
        : days === 1
          ? 'DAY LEFT'
          : 'DAYS LEFT',
    badgeLabel: locale === 'fr' ? 'COMPTE À REBOURS' : 'COUNTDOWN',
    progressPct: Math.max(25, Math.min(72, 100 - days * 5)),
    isUrgent: days <= 3,
  };
}

function RushQrCard({
  qr,
  headline,
  rateLine,
  displayRoute,
  bg,
  ink,
  isStory,
  isLight,
}: {
  qr: ReturnType<typeof buildQrSvgData>;
  headline: string;
  rateLine: string;
  displayRoute: string;
  bg: string;
  ink: string;
  isStory: boolean;
  isLight?: boolean;
}) {
  const qrSize = isStory ? 152 : 112;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        background: bg,
        color: ink,
        borderRadius: isStory ? '26px' : '20px',
        border: isLight ? '1.5px solid rgba(154,116,43,0.22)' : 'none',
        padding: isStory ? '22px 28px' : '14px 22px',
        gap: isStory ? '24px' : '18px',
        boxShadow: isLight
          ? '0 16px 40px rgba(33,27,21,0.1)'
          : '0 22px 54px rgba(0,0,0,0.34)',
      }}
    >
      <div
        style={{
          display: 'flex',
          width: `${qrSize}px`,
          height: `${qrSize}px`,
          borderRadius: '12px',
          background: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <svg viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`} width={qrSize - 14} height={qrSize - 14}>
          <rect x="0" y="0" width={qr.viewBoxSize} height={qr.viewBoxSize} fill="#ffffff" />
          <path d={qr.path} fill={ink} />
        </svg>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: isStory ? '6px' : '3px', flex: 1 }}>
        <div style={{ display: 'flex', fontSize: isStory ? '30px' : '24px', fontWeight: 700, letterSpacing: '-0.02em', color: ink }}>
          {headline}
        </div>
        <div style={{ display: 'flex', fontSize: isStory ? '18px' : '15px', fontWeight: 500, color: '#475569' }}>
          {rateLine}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: isStory ? '16px' : '14px',
              fontWeight: 700,
              color: '#64748b',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
          >
            {displayRoute}
          </div>
          <KrenuxPromoCredit
            size={isStory ? 18 : 15}
            variant="light"
            label="krenux.com"
            color="#64748b"
            fontSize={isStory ? 15 : 12}
            clipId="krenux-rush-qr"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Pure Satori template for Mid-Campaign Rush Posters (Story 1080x1920 & Square 1080x1080):
 * - Countdown mode: monumental urgency numeral inside SVG progress ring + finalist strip (zero leaked scores).
 * - Live Top-3 Standings mode: race leaderboard cards with rank medals, progress bars, and momentum gap cues.
 * Strictly uses font weights 500 & 700.
 */
export function renderRushPosterElement(input: RushPosterInput): ReactElement {
  const {
    mode,
    template,
    colorPalette,
    format,
    locale,
    eventTitle,
    eventSlug,
    pricePerVoteFcfa,
    closesAtIso,
    closesAtLabel,
    resultsVisible,
    totalVotes,
    leaders,
    eventUrl,
    shortHost,
    nowMs,
  } = input;

  const theme = getPosterTheme(template, colorPalette);
  const isStory = format === 'story';
  const width = 1080;
  const height = isStory ? 1920 : 1080;
  const displayFont = displayFontStack(theme.displayFont);
  const qr = buildQrSvgData(eventUrl);
  const fmt = locale === 'fr' ? 'fr-FR' : 'en-US';
  const rateLine = `${pricePerVoteFcfa.toLocaleString(fmt)} FCFA / vote · MTN MoMo · Orange Money`;
  const displayRoute = `${shortHost}/events/${eventSlug}`;
  const urgency = computeCountdownUrgency(closesAtIso, locale, nowMs);

  const showStandings = mode === 'standings' && resultsVisible && leaders.length > 0;

  if (showStandings) {
    const top3 = leaders.slice(0, 3);
    const leaderVotes = Math.max(1, top3[0]?.votes ?? 0);
    const runnerVotes = top3[1]?.votes ?? 0;
    const headline = locale === 'fr' ? 'TOP 3 EN DIRECT' : 'LIVE TOP 3';
    const prompt =
      locale === 'fr'
        ? 'QUI PRENDRA LA TÊTE ?'
        : 'WHO TAKES THE CROWN?';
    const scanHeadline =
      locale === 'fr'
        ? 'Scannez pour voter'
        : 'Scan to push your favorite';

    return (
      <div
        style={{
          width: `${width}px`,
          height: `${height}px`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: theme.bg,
          color: theme.ink,
          fontFamily: SANS_FONT,
          padding: isStory ? '138px 72px 146px' : '46px 60px 44px',
          position: 'relative',
        }}
      >
        <div style={{ position: 'absolute', top: isStory ? '220px' : '80px', left: '60px', width: '960px', height: '960px', backgroundImage: theme.glow, display: 'flex' }} />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', top: 0, left: 0 }}>
          <circle cx="980" cy="140" r="220" fill="none" stroke={theme.subtleLine} strokeWidth="2" />
          <circle cx="100" cy={height - 200} r="200" fill="none" stroke={theme.subtleLine} strokeWidth="2" />
          <path d={`M ${width * 0.14} ${height * 0.18} l 4 11 l 11 4 l -11 4 l -4 11 l -4 -11 l -11 -4 l 11 -4 Z`} fill={theme.accent} opacity="0.65" />
          <path d={`M ${width * 0.87} ${height * 0.15} l 5 12 l 12 5 l -12 5 l -5 12 l -5 -12 l -12 -5 l 12 -5 Z`} fill={theme.accent} opacity="0.65" />
        </svg>

        {/* Top Header */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: isStory ? '10px' : '4px', width: '100%' }}>
          <div style={{ display: 'flex', fontSize: isStory ? '20px' : '15px', fontWeight: 700, letterSpacing: '0.24em', textTransform: 'uppercase', color: theme.muted }}>
            {eventTitle}
          </div>
          <div
            style={{
              display: 'flex',
              fontFamily: "'Barlow Condensed', sans-serif",
              fontSize: isStory ? '122px' : '84px',
              fontWeight: 700,
              lineHeight: 0.9,
              letterSpacing: '0.04em',
              color: theme.accent,
              textShadow: theme.isLight ? 'none' : '0 6px 24px rgba(0,0,0,0.34)',
            }}
          >
            {headline}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: isStory ? '20px' : '15px', fontWeight: 700, letterSpacing: '0.2em', color: theme.ink }}>
            <span>{prompt}</span>
            {closesAtIso && (
              <span style={{ color: theme.accent }}>
                · {urgency.heroNumber} {urgency.heroUnit}
              </span>
            )}
          </div>
        </div>

        {/* Race Leaderboard Rows */}
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: isStory ? '24px' : '14px' }}>
          {top3.map((leader, idx) => {
            const rank = leader.rank || idx + 1;
            const medal = medalColors(rank);
            const pctOfLeader = Math.max(12, Math.round((leader.votes / leaderVotes) * 100));
            const sharePct = totalVotes > 0 ? Math.round((leader.votes / totalVotes) * 100) : 0;
            const numLabel = formatContestantNumber(leader.number, locale);
            const avatarSize = isStory ? 112 : 76;

            let momentumText: string;
            if (rank === 1 && top3.length >= 2) {
              const lead = Math.max(0, leader.votes - runnerVotes);
              momentumText =
                lead === 0
                  ? locale === 'fr'
                    ? 'À égalité en tête'
                    : 'Tied for the lead'
                  : locale === 'fr'
                    ? `En tête de +${lead.toLocaleString(fmt)}`
                    : `Leading by +${lead.toLocaleString(fmt)}`;
            } else if (rank === 1) {
              momentumText = locale === 'fr' ? 'En tête' : 'Leading';
            } else {
              const gap = Math.max(0, leaderVotes - leader.votes);
              momentumText =
                gap === 0
                  ? locale === 'fr'
                    ? 'À égalité avec le 1er'
                    : 'Tied with 1st'
                  : locale === 'fr'
                    ? `${gap.toLocaleString(fmt)} votes derrière le 1er`
                    : `${gap.toLocaleString(fmt)} behind 1st`;
            }

            const cardBg = theme.isLight ? '#ffffff' : 'rgba(255,255,255,0.08)';
            const cardBorder =
              rank === 1
                ? `2.5px solid ${theme.accent}`
                : theme.isLight
                  ? '1.5px solid rgba(33,27,21,0.14)'
                  : '1.5px solid rgba(255,255,255,0.18)';

            return (
              <div
                key={`${leader.number}-${idx}`}
                style={{
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  width: '100%',
                  background: cardBg,
                  border: cardBorder,
                  borderRadius: isStory ? '28px' : '20px',
                  padding: isStory ? '24px 28px' : '16px 22px',
                  gap: isStory ? '24px' : '18px',
                  boxShadow: rank === 1 ? '0 20px 44px rgba(0,0,0,0.28)' : 'none',
                }}
              >
                {/* Rank Badge */}
                <div
                  style={{
                    display: 'flex',
                    width: `${isStory ? 74 : 54}px`,
                    height: `${isStory ? 74 : 54}px`,
                    borderRadius: '999px',
                    background: medal.bg,
                    color: medal.ink,
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: "'Barlow Condensed', sans-serif",
                    fontSize: `${isStory ? 34 : 26}px`,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {formatOrdinalRank(rank, locale)}
                </div>

                {/* Circular Avatar / Monogram */}
                <div
                  style={{
                    display: 'flex',
                    width: `${avatarSize}px`,
                    height: `${avatarSize}px`,
                    borderRadius: '999px',
                    border: `3px solid ${rank === 1 ? theme.accent : 'rgba(255,255,255,0.35)'}`,
                    background: theme.frameBg,
                    overflow: 'hidden',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {leader.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={leader.photoUrl}
                      alt={leader.name}
                      width={avatarSize}
                      height={avatarSize}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 18%' }}
                    />
                  ) : (
                    <div style={{ display: 'flex', fontFamily: displayFont, fontSize: `${Math.round(avatarSize * 0.36)}px`, fontWeight: 700, color: theme.accent }}>
                      {initialsOf(leader.name)}
                    </div>
                  )}
                </div>

                {/* Name, Bar & Momentum */}
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: isStory ? '10px' : '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <div style={{ display: 'flex', fontFamily: displayFont, fontSize: `${isStory ? 36 : 26}px`, fontWeight: 700, lineHeight: 1.05, color: theme.ink }}>
                        {shortName(leader.name, 18)}
                      </div>
                      <div style={{ display: 'flex', fontSize: isStory ? '17px' : '13px', fontWeight: 700, letterSpacing: '0.08em', color: theme.muted }}>
                        {`${numLabel} · ${momentumText}`}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', flexShrink: 0 }}>
                      <div style={{ display: 'flex', fontFamily: "'Barlow Condensed', sans-serif", fontSize: `${isStory ? 44 : 32}px`, fontWeight: 700, lineHeight: 1, color: rank === 1 ? theme.accent : theme.ink }}>
                        {leader.votes.toLocaleString(fmt)}
                      </div>
                      <div style={{ display: 'flex', fontSize: isStory ? '15px' : '12px', fontWeight: 700, letterSpacing: '0.08em', color: theme.muted }}>
                        {totalVotes > 0 ? `${sharePct}%` : locale === 'fr' ? 'votes' : 'votes'}
                      </div>
                    </div>
                  </div>

                  {/* Race Progress Bar */}
                  <div
                    style={{
                      display: 'flex',
                      width: '100%',
                      height: `${isStory ? 14 : 10}px`,
                      borderRadius: '999px',
                      background: theme.isLight ? 'rgba(33,27,21,0.1)' : 'rgba(255,255,255,0.14)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        width: `${pctOfLeader}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background: rank === 1 ? theme.accent : medal.bar,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <RushQrCard
          qr={qr}
          headline={scanHeadline}
          rateLine={rateLine}
          displayRoute={displayRoute}
          bg={theme.qrBg}
          ink={theme.qrInk}
          isStory={isStory}
          isLight={theme.isLight}
        />
      </div>
    );
  }

  /* Countdown / Final Hours Mode (safe when results are hidden — zero scores shown!) */
  const ringSize = isStory ? 500 : 340;
  const r = isStory ? 218 : 148;
  const circ = 2 * Math.PI * r;
  const dashLen = (urgency.progressPct / 100) * circ;
  const shownAvatars = leaders.slice(0, 3);
  const momentumLine =
    locale === 'fr' ? 'CHAQUE VOTE COMPTE MAINTENANT' : 'EVERY VOTE COUNTS NOW';
  const scanHeadline =
    locale === 'fr'
      ? 'Scannez avant la clôture'
      : 'Scan before voting closes';

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: theme.bg,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: isStory ? '140px 72px 148px' : '46px 60px 44px',
        position: 'relative',
      }}
    >
      <div style={{ position: 'absolute', top: isStory ? '360px' : '110px', left: '60px', width: '960px', height: '960px', backgroundImage: theme.glow, display: 'flex' }} />
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', top: 0, left: 0 }}>
        <circle cx={width / 2} cy={isStory ? 840 : 480} r={isStory ? 350 : 240} fill="none" stroke={theme.subtleLine} strokeWidth="2" strokeDasharray="8 8" />
        <path d={`M ${width * 0.14} ${height * 0.22} l 5 13 l 13 5 l -13 5 l -5 13 l -5 -13 l -13 -5 l 13 -5 Z`} fill={theme.accent} opacity="0.72" />
        <path d={`M ${width * 0.86} ${height * 0.2} l 5 13 l 13 5 l -13 5 l -5 13 l -5 -13 l -13 -5 l 13 -5 Z`} fill={theme.accent} opacity="0.72" />
      </svg>

      {/* Top Urgency Header */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: isStory ? '12px' : '6px' }}>
        <div style={{ display: 'flex', fontSize: isStory ? '22px' : '16px', fontWeight: 700, letterSpacing: '0.28em', color: theme.accent }}>
          {urgency.badgeLabel}
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: displayFont,
            fontSize: `${isStory ? 54 : 38}px`,
            fontWeight: 700,
            lineHeight: 1.06,
            color: theme.ink,
            textAlign: 'center',
            maxWidth: '900px',
          }}
        >
          {eventTitle}
        </div>
      </div>

      {/* Monumental Countdown Progress Ring */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: isStory ? '36px' : '18px' }}>
        <div
          style={{
            display: 'flex',
            position: 'relative',
            width: `${ringSize}px`,
            height: `${ringSize}px`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            width={ringSize}
            height={ringSize}
            viewBox={`0 0 ${ringSize} ${ringSize}`}
            style={{ position: 'absolute', top: 0, left: 0 }}
          >
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={r}
              fill="none"
              stroke={theme.isLight ? 'rgba(33,27,21,0.12)' : 'rgba(255,255,255,0.14)'}
              strokeWidth={isStory ? 22 : 16}
            />
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={r}
              fill="none"
              stroke={theme.accent}
              strokeWidth={isStory ? 22 : 16}
              strokeLinecap="round"
              strokeDasharray={`${dashLen.toFixed(1)} ${circ.toFixed(1)}`}
              transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
            />
          </svg>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '8px' }}>
            <div
              style={{
                display: 'flex',
                fontFamily: "'Barlow Condensed', sans-serif",
                fontSize:
                  urgency.heroNumber.length >= 4
                    ? isStory
                      ? '92px'
                      : '64px'
                    : isStory
                      ? '196px'
                      : '132px',
                fontWeight: 700,
                lineHeight: 0.88,
                color: theme.accent,
              }}
            >
              {urgency.heroNumber}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: isStory ? '24px' : '17px',
                fontWeight: 700,
                letterSpacing: '0.2em',
                color: theme.ink,
              }}
            >
              {urgency.heroUnit}
            </div>
            {closesAtLabel && (
              <div style={{ display: 'flex', fontSize: isStory ? '19px' : '14px', fontWeight: 500, color: theme.muted }}>
                {closesAtLabel}
              </div>
            )}
          </div>
        </div>

        {/* Finalist Avatar Strip (zero vote counts leaked) */}
        {shownAvatars.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: isStory ? '28px' : '22px' }}>
            {shownAvatars.map((item, idx) => {
              const av = isStory ? 116 : 78;
              return (
                <div key={`${item.number}-${idx}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      width: `${av}px`,
                      height: `${av}px`,
                      borderRadius: '999px',
                      border: `3.5px solid ${theme.accent}`,
                      background: theme.frameBg,
                      overflow: 'hidden',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {item.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.photoUrl}
                        alt={item.name}
                        width={av}
                        height={av}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 18%' }}
                      />
                    ) : (
                      <div style={{ display: 'flex', fontFamily: displayFont, fontSize: `${Math.round(av * 0.36)}px`, fontWeight: 700, color: theme.accent }}>
                        {initialsOf(item.name)}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', fontSize: isStory ? '16px' : '13px', fontWeight: 700, letterSpacing: '0.08em', color: theme.muted }}>
                    {formatContestantNumber(item.number, locale)}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ display: 'flex', fontSize: isStory ? '22px' : '16px', fontWeight: 700, letterSpacing: '0.2em', color: theme.accent }}>
          {momentumLine}
        </div>
      </div>

      <RushQrCard
        qr={qr}
        headline={scanHeadline}
        rateLine={rateLine}
        displayRoute={displayRoute}
        bg={theme.qrBg}
        ink={theme.qrInk}
        isStory={isStory}
        isLight={theme.isLight}
      />
    </div>
  );
}
