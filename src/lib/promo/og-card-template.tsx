import React, { type ReactElement } from 'react';
import { KrenuxPromoCredit, renderKrenuxMarkSvg } from '@/lib/promo/krenux-badge';
import {
  POSTER_THEMES,
  toPosterPhotoUrl,
  type PosterDisplayFont,
} from '@/lib/promo/poster-themes';
import type { EventVotingPhase } from '@/lib/utils/event-lifecycle';
import { formatContestantNumber, formatOrdinalRank } from '@/lib/utils/ranking';
import type { EventTemplateKey, WinnerDisplayMode } from '@/types/domain';

export const OG_SIZE = { width: 1200, height: 630 } as const;

const SANS_FONT = "'DM Sans', sans-serif";

export interface ContestantOgInput {
  template: EventTemplateKey;
  locale: 'en' | 'fr';
  eventTitle: string;
  contestantName: string;
  contestantNumber: string;
  category?: string | null;
  city?: string | null;
  photoUrl?: string | null;
  pricePerVoteFcfa: number;
  resultsVisible: boolean;
  votes: number;
  rank: number | null;
  leaderVotes: number;
  phase: EventVotingPhase;
  isOfficialWinner: boolean;
  mode: 'profile' | 'vote';
}

export interface EventOgMember {
  name: string;
  number: string;
  photoUrl?: string | null;
  votes?: number;
  rank?: number;
}

export interface EventOgInput {
  template: EventTemplateKey;
  locale: 'en' | 'fr';
  eventTitle: string;
  organizerName?: string | null;
  logoUrl?: string | null;
  logoLetters?: string | null;
  pricePerVoteFcfa: number;
  totalContestants: number;
  phase: EventVotingPhase;
  displayMode: WinnerDisplayMode;
  contestants: EventOgMember[];
  champions?: Array<{
    name: string;
    number: string;
    photoUrl?: string | null;
    votes: number;
  }>;
  runnersUp?: Array<{
    name: string;
    number: string;
    photoUrl?: string | null;
    rank: number;
    votes: number;
  }>;
  totalVotes?: number;
}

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

function scaledNameSize(name: string, base: number, displayFont: PosterDisplayFont): number {
  const len = name.trim().length;
  const condensed = displayFont === 'Barlow Condensed';
  if (len <= 14) return condensed ? base + 8 : base;
  if (len <= 22) return condensed ? base - 2 : base - 10;
  return condensed ? base - 12 : base - 20;
}

function starburstPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 20,
): string {
  const step = Math.PI / points;
  let d = '';
  for (let i = 0; i < points * 2; i += 1) {
    const a = i * step - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    d += `${i === 0 ? 'M' : 'L'} ${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)} `;
  }
  return `${d}Z`;
}

function StarburstBadge({
  label,
  locale,
  fill,
  textColor,
  size = 132,
}: {
  label: string;
  locale: 'en' | 'fr';
  fill: string;
  textColor: string;
  size?: number;
}) {
  const prefix = locale === 'fr' ? 'N°' : 'NO.';
  const digits = label.replace(/^(no\.?|n°)\s*/i, '').trim() || label;
  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width: `${size}px`,
        height: `${size}px`,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path d={starburstPath(60, 60, 56, 44, 20)} fill={fill} />
      </svg>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          lineHeight: 1,
          gap: '2px',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: `${Math.round(size * 0.14)}px`,
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: textColor,
          }}
        >
          {prefix}
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: "'Barlow Condensed', sans-serif",
            fontSize: `${Math.round(size * 0.34)}px`,
            fontWeight: 700,
            color: textColor,
            lineHeight: 0.92,
          }}
        >
          {digits}
        </div>
      </div>
    </div>
  );
}

function rosetteColors(rank: number) {
  if (rank === 2) {
    return { outer: '#e2e8f0', edge: '#94a3b8', inner: '#f8fafc', ring: '#64748b', ink: '#0f172a', tail: '#475569', tailShade: '#334155' };
  }
  if (rank === 3) {
    return { outer: '#e7a774', edge: '#a85d2d', inner: '#fbdbc0', ring: '#92400e', ink: '#241106', tail: '#7c3f1c', tailShade: '#5c2b10' };
  }
  return { outer: '#f6c94c', edge: '#c58316', inner: '#fff2b8', ring: '#b46f0e', ink: '#231304', tail: '#b91c1c', tailShade: '#881313' };
}

function MiniPleatedRosette({
  rank,
  locale,
  size = 76,
}: {
  rank: number;
  locale: 'en' | 'fr';
  size?: number;
}) {
  const pal = rosetteColors(rank);
  const label = formatOrdinalRank(rank, locale);
  const svgH = Math.round(size * 1.28);
  const centerY = Math.round(size * 0.46);
  return (
    <div style={{ display: 'flex', position: 'relative', width: `${size}px`, height: `${svgH}px`, flexShrink: 0 }}>
      <svg width={size} height={svgH} viewBox="0 0 100 128" style={{ position: 'absolute', top: 0, left: 0 }}>
        <path d="M 30 66 L 14 118 L 28 108 L 38 122 L 49 70 Z" fill={pal.tail} />
        <path d="M 70 66 L 86 118 L 72 108 L 62 122 L 51 70 Z" fill={pal.tailShade} />
        <path d={starburstPath(50, 44, 38, 33, 20)} fill={pal.outer} stroke={pal.edge} strokeWidth="2.2" />
        <circle cx="50" cy="44" r="27" fill={pal.inner} stroke={pal.ring} strokeWidth="2.4" />
      </svg>
      <div
        style={{
          position: 'absolute',
          top: `${centerY - Math.round(size * 0.2)}px`,
          left: 0,
          width: `${size}px`,
          height: `${Math.round(size * 0.4)}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: "'Barlow Condensed', sans-serif",
          fontSize: `${Math.round(size * (label.length >= 4 ? 0.25 : 0.28))}px`,
          fontWeight: 700,
          color: pal.ink,
          lineHeight: 1,
        }}
      >
        {label}
      </div>
    </div>
  );
}

function GoldCrownIcon({ accent, size = 72 }: { accent: string; size?: number }) {
  return (
    <svg width={size} height={Math.round(size * 0.52)} viewBox="0 0 180 94">
      <ellipse cx="26" cy="64" rx="14" ry="5.5" transform="rotate(-48 26 64)" fill={accent} opacity="0.62" />
      <ellipse cx="18" cy="46" rx="14" ry="5.5" transform="rotate(-18 18 46)" fill={accent} opacity="0.72" />
      <ellipse cx="154" cy="64" rx="14" ry="5.5" transform="rotate(48 154 64)" fill={accent} opacity="0.62" />
      <ellipse cx="162" cy="46" rx="14" ry="5.5" transform="rotate(18 162 46)" fill={accent} opacity="0.72" />
      <path d="M 48 66 L 42 30 L 68 48 L 90 18 L 112 48 L 138 30 L 132 66 Z" fill={accent} />
      <rect x="46" y="70" width="88" height="9" rx="4" fill={accent} />
    </svg>
  );
}

function SunburstBackdrop({
  cx,
  cy,
  color,
  opacity = 0.08,
  rays = 24,
}: {
  cx: number;
  cy: number;
  color: string;
  opacity?: number;
  rays?: number;
}) {
  const radius = 1500;
  const step = (Math.PI * 2) / rays;
  const paths: string[] = [];
  for (let i = 0; i < rays; i += 2) {
    const a1 = i * step;
    const a2 = (i + 1) * step;
    paths.push(
      `M ${cx} ${cy} L ${(cx + Math.cos(a1) * radius).toFixed(0)} ${(cy + Math.sin(a1) * radius).toFixed(0)} L ${(cx + Math.cos(a2) * radius).toFixed(0)} ${(cy + Math.sin(a2) * radius).toFixed(0)} Z`,
    );
  }
  return (
    <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: 'absolute', top: 0, left: 0 }}>
      {paths.map((d, i) => (
        <path key={i} d={d} fill={color} opacity={opacity} />
      ))}
    </svg>
  );
}

function OgBackdropAccent({
  template,
  accent,
  subtle,
}: {
  template: EventTemplateKey;
  accent: string;
  subtle: string;
}) {
  if (template === 'church' || template === 'traditional' || template === 'campus') {
    return (
      <SunburstBackdrop
        cx={910}
        cy={315}
        color={template === 'church' ? '#c49845' : accent}
        opacity={template === 'church' ? 0.1 : 0.08}
      />
    );
  }
  return (
    <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: 'absolute', top: 0, left: 0 }}>
      <circle cx="930" cy="315" r="290" fill="none" stroke={subtle} strokeWidth="2" />
      <circle cx="930" cy="315" r="370" fill="none" stroke={subtle} strokeWidth="1.5" opacity="0.55" />
      <circle cx="110" cy="70" r="90" fill={accent} opacity="0.06" />
      <circle cx="1140" cy="570" r="110" fill={accent} opacity="0.06" />
      <path d="M -40 520 C 320 620, 820 420, 1260 540" fill="none" stroke={accent} strokeWidth="2" opacity="0.18" />
    </svg>
  );
}

function LaurelCrest({
  monogram,
  accent,
  subtle,
  ink,
  displayFont,
  size = 310,
}: {
  monogram: string;
  accent: string;
  subtle: string;
  ink: string;
  displayFont: string;
  size?: number;
}) {
  return (
    <div style={{ display: 'flex', position: 'relative', width: `${size}px`, height: `${size}px`, alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} viewBox="0 0 320 320" style={{ position: 'absolute', top: 0, left: 0 }}>
        <circle cx="160" cy="160" r="142" fill="none" stroke={subtle} strokeWidth="2" />
        <circle cx="160" cy="160" r="122" fill="none" stroke={accent} strokeWidth="1.8" strokeDasharray="6 6" opacity="0.72" />
        <circle cx="160" cy="160" r="98" fill="none" stroke={accent} strokeWidth="2.4" opacity="0.88" />
        <ellipse cx="48" cy="212" rx="22" ry="9" transform="rotate(-48 48 212)" fill={accent} opacity="0.65" />
        <ellipse cx="36" cy="176" rx="22" ry="9" transform="rotate(-24 36 176)" fill={accent} opacity="0.75" />
        <ellipse cx="40" cy="138" rx="20" ry="8" transform="rotate(6 40 138)" fill={accent} opacity="0.68" />
        <ellipse cx="272" cy="212" rx="22" ry="9" transform="rotate(48 272 212)" fill={accent} opacity="0.65" />
        <ellipse cx="284" cy="176" rx="22" ry="9" transform="rotate(24 284 176)" fill={accent} opacity="0.75" />
        <ellipse cx="280" cy="138" rx="20" ry="8" transform="rotate(-6 280 138)" fill={accent} opacity="0.68" />
        <path d="M 160 6 L 170 18 L 160 30 L 150 18 Z" fill={accent} opacity="0.9" />
      </svg>
      <div style={{ display: 'flex', fontFamily: displayFont, fontSize: `${Math.round(size * 0.28)}px`, fontWeight: 700, color: ink }}>
        {monogram}
      </div>
    </div>
  );
}

function MiniPolaroid({
  name,
  number,
  photoUrl,
  rank,
  locale,
  width,
  photoH,
  accent,
  ink,
  innerBg,
  displayFont,
  rosetteSize,
  rosetteAlign = 'left',
  tiltDeg = 0,
  featured = false,
  styleExtra,
}: {
  name: string;
  number: string;
  photoUrl?: string | null;
  rank?: number;
  locale: 'en' | 'fr';
  width: number;
  photoH: number;
  accent: string;
  ink: string;
  innerBg: string;
  displayFont: string;
  rosetteSize?: number;
  rosetteAlign?: 'left' | 'right';
  tiltDeg?: number;
  featured?: boolean;
  styleExtra?: Record<string, string | number>;
}) {
  const pad = 9;
  const innerW = width - pad * 2;
  const numLabel = formatContestantNumber(number, locale);
  const maxChars = featured ? 18 : 11;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        width: `${width}px`,
        background: '#ffffff',
        borderRadius: '16px',
        border: featured ? `2.5px solid ${accent}` : '1.5px solid rgba(15,23,42,0.1)',
        padding: `${pad}px ${pad}px 12px`,
        boxShadow: featured ? '0 24px 52px rgba(0,0,0,0.4)' : '0 16px 34px rgba(0,0,0,0.28)',
        ...(tiltDeg !== 0 ? { transform: `rotate(${tiltDeg}deg)` } : {}),
        flexShrink: 0,
        ...styleExtra,
      }}
    >
      <div
        style={{
          display: 'flex',
          width: `${innerW}px`,
          height: `${photoH}px`,
          borderRadius: '10px',
          background: innerBg,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={name}
            width={innerW}
            height={photoH}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 18%' }}
          />
        ) : (
          <div style={{ display: 'flex', fontFamily: displayFont, fontSize: `${Math.round(innerW * 0.34)}px`, fontWeight: 700, color: accent }}>
            {initialsOf(name)}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '8px', gap: '1px' }}>
        <div style={{ display: 'flex', fontFamily: displayFont, fontSize: `${featured ? 19 : 15}px`, fontWeight: 700, color: ink, whiteSpace: 'nowrap' }}>
          {shortName(name, maxChars)}
        </div>
        <div style={{ display: 'flex', fontSize: `${featured ? 12 : 11}px`, fontWeight: 700, letterSpacing: '0.06em', color: '#64748b' }}>
          {numLabel}
        </div>
      </div>

      {typeof rank === 'number' && rosetteSize && (
        <div
          style={{
            position: 'absolute',
            top: `${-Math.round(rosetteSize * 0.3)}px`,
            ...(rosetteAlign === 'right'
              ? { right: `${-Math.round(rosetteSize * 0.24)}px` }
              : { left: `${-Math.round(rosetteSize * 0.24)}px` }),
            display: 'flex',
          }}
        >
          <MiniPleatedRosette rank={rank} locale={locale} size={rosetteSize} />
        </div>
      )}
    </div>
  );
}

/**
 * Branded 1200x630 OpenGraph Card for Contestant Profile & Direct Vote pages.
 */
export function renderContestantOgCard(input: ContestantOgInput): ReactElement {
  const {
    template,
    locale,
    eventTitle,
    contestantName,
    contestantNumber,
    category,
    city,
    photoUrl,
    pricePerVoteFcfa,
    resultsVisible,
    votes,
    rank,
    leaderVotes,
    phase,
    isOfficialWinner,
    mode,
  } = input;

  const theme = POSTER_THEMES[template] ?? POSTER_THEMES.royal;
  const displayFont = displayFontStack(theme.displayFont);
  const resolvedPhoto = toPosterPhotoUrl(photoUrl, 480, 560);
  const numLabel = formatContestantNumber(contestantNumber, locale);
  const firstName = contestantName.trim().split(/\s+/)[0] || contestantName;
  const useArchFrame = template === 'royal' || template === 'prestige' || template === 'church';

  const kicker = isOfficialWinner
    ? locale === 'fr'
      ? 'LAURÉAT OFFICIEL'
      : 'OFFICIAL WINNER'
    : mode === 'vote'
      ? locale === 'fr'
        ? 'VOTE DIRECT'
        : 'DIRECT VOTE'
      : locale === 'fr'
        ? 'FINALISTE OFFICIEL'
        : 'OFFICIAL FINALIST';

  const subtitle = [category?.trim(), city?.trim()].filter(Boolean).join(' · ');
  const numFmt = locale === 'fr' ? 'fr-FR' : 'en-US';
  const behind = Math.max(0, leaderVotes - votes);

  let statusLine =
    locale === 'fr'
      ? `${pricePerVoteFcfa.toLocaleString(numFmt)} FCFA / vote · MTN MoMo & Orange Money`
      : `${pricePerVoteFcfa.toLocaleString(numFmt)} FCFA / vote · MTN MoMo & Orange Money`;

  if (isOfficialWinner) {
    statusLine =
      locale === 'fr'
        ? `${formatOrdinalRank(1, 'fr')} · ${votes.toLocaleString(numFmt)} votes vérifiés`
        : `${formatOrdinalRank(1, 'en')} · ${votes.toLocaleString(numFmt)} verified votes`;
  } else if (resultsVisible && rank === 1 && votes > 0) {
    statusLine =
      locale === 'fr'
        ? `1er · ${votes.toLocaleString(numFmt)} votes`
        : `1st place · ${votes.toLocaleString(numFmt)} votes`;
  } else if (resultsVisible && rank !== null && leaderVotes > 0) {
    statusLine =
      locale === 'fr'
        ? `${formatOrdinalRank(rank, 'fr')} · ${behind.toLocaleString(numFmt)} votes derrière le 1er`
        : `${formatOrdinalRank(rank, 'en')} place · ${behind.toLocaleString(numFmt)} votes behind 1st`;
  }

  const ctaLabel =
    phase !== 'open'
      ? locale === 'fr'
        ? 'Voir les résultats →'
        : 'View results →'
      : locale === 'fr'
        ? `Voter pour ${shortName(firstName, 14)} →`
        : `Vote for ${shortName(firstName, 14)} →`;

  const portraitW = useArchFrame ? 356 : 376;
  const portraitH = useArchFrame ? 450 : 376;
  const frameRadius = useArchFrame ? '178px 178px 22px 22px' : '999px';
  const innerRadius = useArchFrame ? '170px 170px 16px 16px' : '999px';

  return (
    <div
      style={{
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: theme.bg,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: '54px 66px',
        position: 'relative',
      }}
    >
      {/* Radial portrait halo */}
      <div
        style={{
          position: 'absolute',
          top: '-80px',
          right: '-40px',
          width: '780px',
          height: '780px',
          backgroundImage: theme.glow,
          display: 'flex',
        }}
      />
      <OgBackdropAccent template={template} accent={theme.accent} subtle={theme.subtleLine} />

      {/* Left Editorial Column */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '616px',
          height: '100%',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div
            style={{
              display: 'flex',
              fontSize: '19px',
              fontWeight: 700,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: theme.muted,
            }}
          >
            {eventTitle}
          </div>
          <div style={{ display: 'flex', width: '76px', height: '3px', background: theme.accent }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div
            style={{
              display: 'flex',
              fontSize: '18px',
              fontWeight: 700,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: theme.accent,
            }}
          >
            {kicker}
          </div>
          <div
            style={{
              display: 'flex',
              fontFamily: displayFont,
              fontSize: `${scaledNameSize(contestantName, 68, theme.displayFont)}px`,
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: theme.displayFont === 'Barlow Condensed' ? '0.02em' : '-0.02em',
              color: theme.ink,
            }}
          >
            {shortName(contestantName, 26)}
          </div>
          {subtitle && (
            <div
              style={{
                display: 'flex',
                fontSize: '21px',
                fontWeight: 500,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: theme.muted,
              }}
            >
              {subtitle}
            </div>
          )}
          <div
            style={{
              display: 'flex',
              fontSize: '23px',
              fontWeight: 500,
              color: theme.ink,
              opacity: 0.9,
              marginTop: '6px',
            }}
          >
            {statusLine}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '26px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: theme.accent,
              color: theme.accentInk,
              padding: '17px 34px',
              borderRadius: '10px',
              fontSize: '24px',
              fontWeight: 700,
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap',
              boxShadow: theme.isLight ? '0 10px 24px rgba(33,27,21,0.16)' : '0 14px 34px rgba(0,0,0,0.34)',
            }}
          >
            {ctaLabel}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '20px',
              fontWeight: 700,
              letterSpacing: '0.04em',
              color: theme.muted,
            }}
          >
            <div style={{ display: 'flex' }}>VotezNow ·</div>
            <KrenuxPromoCredit
              size={20}
              variant={theme.isLight ? 'light' : 'dark'}
              label="Krenux"
              color={theme.muted}
              fontSize={18}
              clipId="krenux-og-cand"
            />
          </div>
        </div>
      </div>

      {/* Right Portrait Column */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '410px',
          height: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            position: 'relative',
            padding: useArchFrame ? '10px' : '0px',
            borderRadius: frameRadius,
            border: useArchFrame ? `1.5px solid ${theme.frameOuterBorder}` : 'none',
          }}
        >
          <div
            style={{
              display: 'flex',
              width: `${portraitW}px`,
              height: `${portraitH}px`,
              borderRadius: innerRadius,
              border: useArchFrame ? `3px solid ${theme.frameBorder}` : `9px solid #ffffff`,
              background: theme.frameBg,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 26px 60px rgba(0,0,0,0.42)',
            }}
          >
            {resolvedPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolvedPhoto}
                alt={contestantName}
                width={portraitW}
                height={portraitH}
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 18%' }}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  fontFamily: displayFont,
                  fontSize: `${Math.round(portraitW * 0.34)}px`,
                  fontWeight: 700,
                  color: theme.accent,
                }}
              >
                {initialsOf(contestantName)}
              </div>
            )}
          </div>

          {/* Overlapping badge painted LAST */}
          {isOfficialWinner ? (
            <div style={{ position: 'absolute', top: '-22px', left: '-24px', display: 'flex' }}>
              <MiniPleatedRosette rank={1} locale={locale} size={102} />
            </div>
          ) : (
            <div style={{ position: 'absolute', bottom: '8px', left: '-38px', display: 'flex' }}>
              <StarburstBadge
                label={numLabel}
                locale={locale}
                fill={theme.accent}
                textColor={theme.accentInk}
                size={134}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Branded 1200x630 OpenGraph Card for Event Landing Pages (Live & Official Winners).
 */
export function renderEventOgCard(input: EventOgInput): ReactElement {
  const {
    template,
    locale,
    eventTitle,
    organizerName,
    logoUrl,
    logoLetters,
    pricePerVoteFcfa,
    totalContestants,
    phase,
    displayMode,
    contestants,
    champions = [],
    runnersUp = [],
    totalVotes = 0,
  } = input;

  const theme = POSTER_THEMES[template] ?? POSTER_THEMES.royal;
  const displayFont = displayFontStack(theme.displayFont);
  const numFmt = locale === 'fr' ? 'fr-FR' : 'en-US';
  const isAnnounced = phase === 'announced' && champions.length > 0;

  if (isAnnounced) {
    const shownChamps = champions.slice(0, 2);
    const isTie = shownChamps.length > 1;
    const primary = shownChamps[0];
    const shownRunners = displayMode === 'podium' ? runnersUp.slice(0, 2) : [];
    const hasPodium = !isTie && shownRunners.length >= 1;
    const sharePct =
      totalVotes > 0 ? Math.round(((primary?.votes ?? 0) / totalVotes) * 100) : 0;

    const headline = isTie
      ? locale === 'fr'
        ? 'EX ÆQUO OFFICIELS'
        : 'OFFICIAL CO-WINNERS'
      : shownRunners.length > 0
        ? locale === 'fr'
          ? 'PODIUM OFFICIEL'
          : 'OFFICIAL WINNERS'
        : locale === 'fr'
          ? 'LAURÉAT OFFICIEL'
          : 'OFFICIAL WINNER';

    const tallyLine =
      totalVotes > 0 && !isTie
        ? locale === 'fr'
          ? `${(primary?.votes ?? 0).toLocaleString(numFmt)} votes vérifiés · ${sharePct} %`
          : `${(primary?.votes ?? 0).toLocaleString(numFmt)} verified votes · ${sharePct}%`
        : totalVotes > 0 && isTie
          ? locale === 'fr'
            ? `${(primary?.votes ?? 0).toLocaleString(numFmt)} votes chacun`
            : `${(primary?.votes ?? 0).toLocaleString(numFmt)} votes each`
          : locale === 'fr'
            ? 'Résultats officiels vérifiés'
            : 'Official verified results';

    const cta = locale === 'fr' ? 'Voir les résultats →' : 'View official results →';

    return (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: theme.bg,
          color: theme.ink,
          fontFamily: SANS_FONT,
          padding: '50px 60px',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '-80px',
            right: '-20px',
            width: '780px',
            height: '780px',
            backgroundImage: theme.glow,
            display: 'flex',
          }}
        />
        <OgBackdropAccent template={template} accent={theme.accent} subtle={theme.subtleLine} />

        {/* Left Winners Column */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '490px', height: '100%' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <GoldCrownIcon accent={theme.accent} size={78} />
            <div style={{ display: 'flex', fontSize: '18px', fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: theme.muted }}>
              {eventTitle}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', fontSize: '18px', fontWeight: 700, letterSpacing: '0.2em', color: theme.accent }}>
              {headline}
            </div>
            <div
              style={{
                display: 'flex',
                fontFamily: displayFont,
                fontSize: `${scaledNameSize(shownChamps.map((c) => c.name).join(' & '), isTie ? 48 : 58, theme.displayFont)}px`,
                fontWeight: 700,
                lineHeight: 1.04,
                color: theme.ink,
              }}
            >
              {shownChamps.map((c) => c.name).join(' & ')}
            </div>
            <div style={{ display: 'flex', fontSize: '21px', fontWeight: 500, color: theme.muted }}>
              {tallyLine}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div
              style={{
                display: 'flex',
                background: theme.accent,
                color: theme.accentInk,
                padding: '15px 30px',
                borderRadius: '10px',
                fontSize: '22px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
              }}
            >
              {cta}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '18px',
                fontWeight: 700,
                color: theme.muted,
              }}
            >
              <div style={{ display: 'flex' }}>VotezNow ·</div>
              <KrenuxPromoCredit
                size={18}
                variant={theme.isLight ? 'light' : 'dark'}
                label="Krenux"
                color={theme.muted}
                fontSize={17}
                clipId="krenux-og-winner"
              />
            </div>
          </div>
        </div>

        {/* Right Mini Podium Showcase */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '556px', height: '100%' }}>
          {hasPodium && primary ? (
            <div style={{ display: 'flex', position: 'relative', width: '556px', height: '380px' }}>
              {shownRunners[0] && (
                <MiniPolaroid
                  name={shownRunners[0].name}
                  number={shownRunners[0].number}
                  photoUrl={toPosterPhotoUrl(shownRunners[0].photoUrl, 300, 340)}
                  rank={shownRunners[0].rank || 2}
                  locale={locale}
                  width={168}
                  photoH={186}
                  accent={theme.accent}
                  ink={theme.isLight ? theme.darkBand : '#111827'}
                  innerBg={theme.isLight ? '#efe6d6' : theme.frameBg}
                  displayFont={displayFont}
                  rosetteSize={54}
                  tiltDeg={-4}
                  styleExtra={{ position: 'absolute', left: '4px', top: '92px' }}
                />
              )}
              {shownRunners[1] && (
                <MiniPolaroid
                  name={shownRunners[1].name}
                  number={shownRunners[1].number}
                  photoUrl={toPosterPhotoUrl(shownRunners[1].photoUrl, 300, 340)}
                  rank={shownRunners[1].rank || 3}
                  locale={locale}
                  width={168}
                  photoH={186}
                  accent={theme.accent}
                  ink={theme.isLight ? theme.darkBand : '#111827'}
                  innerBg={theme.isLight ? '#efe6d6' : theme.frameBg}
                  displayFont={displayFont}
                  rosetteSize={54}
                  rosetteAlign="right"
                  tiltDeg={4}
                  styleExtra={{ position: 'absolute', right: '4px', top: '92px' }}
                />
              )}
              <MiniPolaroid
                name={primary.name}
                number={primary.number}
                photoUrl={toPosterPhotoUrl(primary.photoUrl, 360, 420)}
                rank={1}
                locale={locale}
                width={204}
                photoH={238}
                accent={theme.accent}
                ink={theme.isLight ? theme.darkBand : '#111827'}
                innerBg={theme.isLight ? '#efe6d6' : theme.frameBg}
                displayFont={displayFont}
                rosetteSize={68}
                featured
                styleExtra={{ position: 'absolute', left: '176px', top: '26px' }}
              />
            </div>
          ) : isTie ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '24px' }}>
              {shownChamps.map((champ, i) => (
                <MiniPolaroid
                  key={`${champ.number}-${i}`}
                  name={champ.name}
                  number={champ.number}
                  photoUrl={toPosterPhotoUrl(champ.photoUrl, 340, 400)}
                  rank={1}
                  locale={locale}
                  width={222}
                  photoH={252}
                  accent={theme.accent}
                  ink={theme.isLight ? theme.darkBand : '#111827'}
                  innerBg={theme.isLight ? '#efe6d6' : theme.frameBg}
                  displayFont={displayFont}
                  rosetteSize={68}
                  tiltDeg={i === 0 ? -3 : 3}
                  featured
                />
              ))}
            </div>
          ) : (
            <MiniPolaroid
              name={primary?.name ?? eventTitle}
              number={primary?.number ?? '01'}
              photoUrl={toPosterPhotoUrl(primary?.photoUrl, 380, 440)}
              rank={1}
              locale={locale}
              width={292}
              photoH={328}
              accent={theme.accent}
              ink={theme.isLight ? theme.darkBand : '#111827'}
              innerBg={theme.isLight ? '#efe6d6' : theme.frameBg}
              displayFont={displayFont}
              rosetteSize={84}
              tiltDeg={-2}
              featured
            />
          )}
        </div>
      </div>
    );
  }

  /* Live / Closed Event Mode */
  const host = organizerName?.trim() || 'VotezNow';
  const presentsLine = locale === 'fr' ? `${host} PRÉSENTE` : `${host} PRESENTS`;
  const monogram = (logoLetters?.trim() || initialsOf(eventTitle)).slice(0, 3).toUpperCase();
  const resolvedLogo = toPosterPhotoUrl(logoUrl, 120, 120);
  const statsLine =
    locale === 'fr'
      ? `${totalContestants} finaliste${totalContestants === 1 ? '' : 's'} · ${pricePerVoteFcfa.toLocaleString(numFmt)} FCFA / vote`
      : `${totalContestants} finalist${totalContestants === 1 ? '' : 's'} · ${pricePerVoteFcfa.toLocaleString(numFmt)} FCFA / vote`;
  const ctaLabel =
    phase === 'closed'
      ? locale === 'fr'
        ? 'Votes clôturés'
        : 'Voting closed'
      : locale === 'fr'
        ? 'Voter maintenant →'
        : 'Vote now →';

  const top3 = contestants.slice(0, 3);

  return (
    <div
      style={{
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: theme.bg,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: '50px 62px',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '-80px',
          right: '-30px',
          width: '780px',
          height: '780px',
          backgroundImage: theme.glow,
          display: 'flex',
        }}
      />
      <OgBackdropAccent template={template} accent={theme.accent} subtle={theme.subtleLine} />

      {/* Left Event Column */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '496px', height: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {resolvedLogo ? (
            <div style={{ display: 'flex', width: '56px', height: '56px', borderRadius: '999px', border: `2px solid ${theme.accent}`, overflow: 'hidden', background: theme.frameBg, flexShrink: 0 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolvedLogo} alt={eventTitle} width={56} height={56} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          ) : (
            <div style={{ display: 'flex', width: '56px', height: '56px', borderRadius: '999px', border: `2px solid ${theme.accent}`, background: theme.frameBg, alignItems: 'center', justifyContent: 'center', fontFamily: displayFont, fontSize: '20px', fontWeight: 700, color: theme.accent, flexShrink: 0 }}>
              {monogram}
            </div>
          )}
          <div style={{ display: 'flex', fontSize: '17px', fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: theme.muted }}>
            {presentsLine}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div
            style={{
              display: 'flex',
              fontFamily: displayFont,
              fontSize: `${scaledNameSize(eventTitle, 64, theme.displayFont)}px`,
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: theme.displayFont === 'Barlow Condensed' ? '0.02em' : '-0.02em',
              color: theme.ink,
            }}
          >
            {eventTitle}
          </div>
          <div style={{ display: 'flex', width: '88px', height: '3px', background: theme.accent }} />
          <div style={{ display: 'flex', fontSize: '22px', fontWeight: 700, color: theme.accent }}>
            {statsLine}
          </div>
          <div style={{ display: 'flex', fontSize: '18px', fontWeight: 500, letterSpacing: '0.1em', color: theme.muted }}>
            MTN MoMo · Orange Money
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '22px' }}>
          <div
            style={{
              display: 'flex',
              background: theme.accent,
              color: theme.accentInk,
              padding: '16px 32px',
              borderRadius: '10px',
              fontSize: '23px',
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            {ctaLabel}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '19px',
              fontWeight: 700,
              color: theme.muted,
            }}
          >
            <div style={{ display: 'flex' }}>VotezNow ·</div>
            <KrenuxPromoCredit
              size={19}
              variant={theme.isLight ? 'light' : 'dark'}
              label="Krenux"
              color={theme.muted}
              fontSize={18}
              clipId="krenux-og-event"
            />
          </div>
        </div>
      </div>

      {/* Right Ensemble Triptych or Laurel Crest */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '550px', height: '100%' }}>
        {top3.length >= 2 ? (
          <div style={{ display: 'flex', position: 'relative', width: '550px', height: '360px' }}>
            {top3[1] && (
              <MiniPolaroid
                name={top3[1].name}
                number={top3[1].number}
                photoUrl={toPosterPhotoUrl(top3[1].photoUrl, 300, 340)}
                locale={locale}
                width={166}
                photoH={186}
                accent={theme.accent}
                ink={theme.isLight ? theme.darkBand : '#111827'}
                innerBg={theme.isLight ? '#efe6d6' : theme.frameBg}
                displayFont={displayFont}
                tiltDeg={-4}
                styleExtra={{ position: 'absolute', left: '4px', top: '76px' }}
              />
            )}
            {top3[2] && (
              <MiniPolaroid
                name={top3[2].name}
                number={top3[2].number}
                photoUrl={toPosterPhotoUrl(top3[2].photoUrl, 300, 340)}
                locale={locale}
                width={166}
                photoH={186}
                accent={theme.accent}
                ink={theme.isLight ? theme.darkBand : '#111827'}
                innerBg={theme.isLight ? '#efe6d6' : theme.frameBg}
                displayFont={displayFont}
                tiltDeg={4}
                styleExtra={{ position: 'absolute', right: '4px', top: '76px' }}
              />
            )}
            <MiniPolaroid
              name={top3[0].name}
              number={top3[0].number}
              photoUrl={toPosterPhotoUrl(top3[0].photoUrl, 360, 420)}
              locale={locale}
              width={202}
              photoH={236}
              accent={theme.accent}
              ink={theme.isLight ? theme.darkBand : '#111827'}
              innerBg={theme.isLight ? '#efe6d6' : theme.frameBg}
              displayFont={displayFont}
              featured
              styleExtra={{ position: 'absolute', left: '174px', top: '14px' }}
            />
          </div>
        ) : top3.length === 1 ? (
          <MiniPolaroid
            name={top3[0].name}
            number={top3[0].number}
            photoUrl={toPosterPhotoUrl(top3[0].photoUrl, 360, 420)}
            locale={locale}
            width={280}
            photoH={318}
            accent={theme.accent}
            ink={theme.isLight ? theme.darkBand : '#111827'}
            innerBg={theme.isLight ? '#efe6d6' : theme.frameBg}
            displayFont={displayFont}
            tiltDeg={-2}
            featured
          />
        ) : (
          <LaurelCrest
            monogram={monogram}
            accent={theme.accent}
            subtle={theme.frameOuterBorder}
            ink={theme.ink}
            displayFont={displayFont}
            size={320}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Fallback branded 1200x630 OpenGraph Card.
 */
export function renderFallbackOgCard(
  subtitle = 'Official Competition Voting',
): ReactElement {
  return (
    <div
      style={{
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(145deg, #072219 0%, #0b3529 55%, #114738 100%)',
        color: '#fffdf8',
        fontFamily: SANS_FONT,
        position: 'relative',
      }}
    >
      <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: 'absolute', top: 0, left: 0 }}>
        <circle cx="600" cy="315" r="240" fill="none" stroke="rgba(232,190,108,0.18)" strokeWidth="1.5" />
        <circle cx="600" cy="315" r="320" fill="none" stroke="rgba(232,190,108,0.1)" strokeWidth="1.5" />
      </svg>
      <div
        style={{
          display: 'flex',
          fontFamily: "'Playfair Display', serif",
          fontSize: '84px',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          color: '#fffdf8',
        }}
      >
        VotezNow
      </div>
      <div style={{ display: 'flex', width: '96px', height: '3px', background: '#e8be6c', margin: '18px 0' }} />
      <div
        style={{
          display: 'flex',
          fontSize: '26px',
          fontWeight: 500,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: '#e8be6c',
        }}
      >
        {subtitle}
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: '38px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          color: 'rgba(255,253,248,0.78)',
          fontSize: '18px',
          fontWeight: 500,
          letterSpacing: '0.06em',
        }}
      >
        <div style={{ display: 'flex' }}>Powered by</div>
        {renderKrenuxMarkSvg({ size: 22, variant: 'dark', clipId: 'krenux-og-fallback' })}
        <div style={{ display: 'flex', fontWeight: 700, color: '#fffdf8' }}>Krenux · krenux.com</div>
      </div>
    </div>
  );
}
