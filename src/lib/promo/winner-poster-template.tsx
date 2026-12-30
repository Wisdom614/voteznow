import type { ReactElement } from 'react';
import {
  getPosterTheme,
  type PosterDisplayFont,
  type PosterFormat,
  type PosterThemeSpec,
} from '@/lib/promo/poster-themes';
import { KrenuxPromoCredit } from '@/lib/promo/krenux-badge';
import { buildQrSvgData } from '@/lib/promo/qr-svg';
import { formatContestantNumber, formatOrdinalRank } from '@/lib/utils/ranking';
import type { EventColorPalette, EventTemplateKey, WinnerDisplayMode } from '@/types/domain';

export interface WinnerPosterMember {
  id: string;
  name: string;
  number: string;
  category?: string | null;
  city?: string | null;
  votes: number;
  rank: number;
  photoUrl?: string | null;
}

export interface WinnerPosterInput {
  template: EventTemplateKey;
  colorPalette?: EventColorPalette | null;
  format: PosterFormat;
  locale: 'en' | 'fr';
  eventTitle: string;
  eventSlug: string;
  announcedDateLabel?: string | null;
  displayMode: WinnerDisplayMode;
  totalVotes: number;
  champions: WinnerPosterMember[];
  runnersUp: WinnerPosterMember[];
  eventUrl: string;
  shortHost: string;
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

function shortName(name: string, maxLen = 20): string {
  const clean = name.trim();
  if (clean.length <= maxLen) return clean;
  const parts = clean.split(/\s+/);
  if (parts.length >= 2 && `${parts[0]} ${parts[1][0]}.`.length <= maxLen) {
    return `${parts[0]} ${parts[1][0]}.`;
  }
  return clean.slice(0, maxLen - 1).trimEnd() + '…';
}

function championNameSize(
  name: string,
  format: PosterFormat,
  isTie: boolean,
  displayFont: PosterDisplayFont,
): number {
  const len = name.trim().length;
  const condensed = displayFont === 'Barlow Condensed';
  if (isTie) {
    return format === 'story' ? (condensed ? 46 : 40) : condensed ? 36 : 30;
  }
  if (format === 'story') {
    if (len <= 14) return condensed ? 76 : 64;
    if (len <= 22) return condensed ? 64 : 54;
    return condensed ? 54 : 46;
  }
  if (len <= 16) return condensed ? 54 : 44;
  return condensed ? 44 : 36;
}

function rosettePalette(rank: number): {
  outer: string;
  outerEdge: string;
  inner: string;
  ring: string;
  ink: string;
  tail: string;
  tailShade: string;
} {
  if (rank === 2) {
    return {
      outer: '#e2e8f0',
      outerEdge: '#94a3b8',
      inner: '#f8fafc',
      ring: '#64748b',
      ink: '#0f172a',
      tail: '#475569',
      tailShade: '#334155',
    };
  }
  if (rank === 3) {
    return {
      outer: '#e7a774',
      outerEdge: '#a85d2d',
      inner: '#fbdbc0',
      ring: '#92400e',
      ink: '#241106',
      tail: '#7c3f1c',
      tailShade: '#5c2b10',
    };
  }
  return {
    outer: '#f6c94c',
    outerEdge: '#c58316',
    inner: '#fff2b8',
    ring: '#b46f0e',
    ink: '#231304',
    tail: '#b91c1c',
    tailShade: '#881313',
  };
}

function scallopedCirclePath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 20,
): string {
  const step = Math.PI / points;
  let d = '';
  for (let i = 0; i < points * 2; i += 1) {
    const angle = i * step - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    d += `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return `${d}Z`;
}

/**
 * 20-scallop pleated circular rosette SVG with twin V-notched hanging ribbon tails.
 * Renders the ordinal text as an HTML flex overlay so Satori always uses loaded fonts cleanly.
 */
function PleatedRosetteSvg({
  rank,
  locale,
  size = 112,
}: {
  rank: number;
  locale: 'en' | 'fr';
  size?: number;
}) {
  const pal = rosettePalette(rank);
  const label = formatOrdinalRank(rank, locale);
  const svgH = Math.round(size * 1.28);
  const circleCenterY = Math.round(size * 0.46);
  const scallopPath = scallopedCirclePath(50, 44, 38, 33, 20);
  const fontSize = Math.round(size * (label.length >= 4 ? 0.24 : 0.27));

  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width: `${size}px`,
        height: `${svgH}px`,
        flexShrink: 0,
      }}
    >
      <svg
        width={size}
        height={svgH}
        viewBox="0 0 100 128"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {/* Twin V-notched ribbon tails */}
        <path d="M 30 66 L 14 118 L 28 108 L 38 122 L 49 70 Z" fill={pal.tail} />
        <path d="M 70 66 L 86 118 L 72 108 L 62 122 L 51 70 Z" fill={pal.tailShade} />
        {/* Pleated rosette outer disc */}
        <path
          d={scallopPath}
          fill={pal.outer}
          stroke={pal.outerEdge}
          strokeWidth="2.2"
        />
        {/* Inner metallic double ring */}
        <circle cx="50" cy="44" r="27" fill={pal.inner} stroke={pal.ring} strokeWidth="2.6" />
        <circle
          cx="50"
          cy="44"
          r="22.5"
          fill="none"
          stroke={pal.outerEdge}
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          top: `${circleCenterY - Math.round(size * 0.22)}px`,
          left: 0,
          width: `${size}px`,
          height: `${Math.round(size * 0.44)}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: "'Barlow Condensed', sans-serif",
          fontSize: `${fontSize}px`,
          fontWeight: 700,
          letterSpacing: '0.02em',
          color: pal.ink,
          lineHeight: 1,
        }}
      >
        {label}
      </div>
    </div>
  );
}

/**
 * Full-bleed sunburst wedge rays radiating from (cx, cy).
 */
function SunburstRaysSvg({
  width,
  height,
  cx,
  cy,
  rayColor,
  opacity = 0.14,
  rayCount = 24,
}: {
  width: number;
  height: number;
  cx: number;
  cy: number;
  rayColor: string;
  opacity?: number;
  rayCount?: number;
}) {
  const radius = Math.max(width, height) * 1.35;
  const rays: string[] = [];
  const step = (Math.PI * 2) / rayCount;
  for (let i = 0; i < rayCount; i += 2) {
    const a1 = i * step;
    const a2 = (i + 1) * step;
    const x1 = cx + Math.cos(a1) * radius;
    const y1 = cy + Math.sin(a1) * radius;
    const x2 = cx + Math.cos(a2) * radius;
    const y2 = cy + Math.sin(a2) * radius;
    rays.push(
      `M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} Z`,
    );
  }
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: 'absolute', top: 0, left: 0 }}
    >
      {rays.map((d, idx) => (
        <path key={idx} d={d} fill={rayColor} opacity={opacity} />
      ))}
    </svg>
  );
}

/**
 * Swallowtail folded ceremonial ribbon banner with darker angled back-fold triangles.
 */
function FoldedCeremonialRibbonSvg({
  width,
  label,
  fill,
  foldFill,
  textColor,
  height = 84,
}: {
  width: number;
  label: string;
  fill: string;
  foldFill: string;
  textColor: string;
  height?: number;
}) {
  const viewW = 680;
  const viewH = 98;
  const fontSize = Math.round(height * (label.length >= 20 ? 0.28 : 0.34));
  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width: `${width}px`,
        height: `${height}px`,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${viewW} ${viewH}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {/* Left & right swallowtail back panels */}
        <path d="M 10 22 L 116 22 L 116 86 L 10 86 L 42 54 Z" fill={foldFill} />
        <path d="M 670 22 L 564 22 L 564 86 L 670 86 L 638 54 Z" fill={foldFill} />
        {/* Under-fold shadow triangles */}
        <path d="M 92 70 L 116 86 L 116 70 Z" fill="#000000" opacity="0.28" />
        <path d="M 588 70 L 564 86 L 564 70 Z" fill="#000000" opacity="0.28" />
        {/* Main front banner */}
        <path
          d="M 88 8 Q 340 -2, 592 8 L 588 70 Q 340 80, 92 70 Z"
          fill={fill}
        />
        {/* Crisp subtle inner highlight line */}
        <path
          d="M 102 16 Q 340 7, 578 16"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          opacity="0.34"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          top: `${Math.round(height * 0.08)}px`,
          left: '14%',
          right: '14%',
          height: `${Math.round(height * 0.64)}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          fontFamily: "'Barlow Condensed', sans-serif",
          fontSize: `${fontSize}px`,
          fontWeight: 700,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: textColor,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </div>
    </div>
  );
}

/**
 * Minimal sculpted gold crown crest for luxury gala winner posters.
 */
function GoldCrownSvg({ accent, size = 96 }: { accent: string; size?: number }) {
  return (
    <svg width={size} height={Math.round(size * 0.52)} viewBox="0 0 180 94">
      <ellipse cx="26" cy="64" rx="14" ry="5.5" transform="rotate(-48 26 64)" fill={accent} opacity="0.62" />
      <ellipse cx="18" cy="46" rx="14" ry="5.5" transform="rotate(-18 18 46)" fill={accent} opacity="0.72" />
      <ellipse cx="24" cy="28" rx="12" ry="5" transform="rotate(20 24 28)" fill={accent} opacity="0.6" />
      <ellipse cx="154" cy="64" rx="14" ry="5.5" transform="rotate(48 154 64)" fill={accent} opacity="0.62" />
      <ellipse cx="162" cy="46" rx="14" ry="5.5" transform="rotate(18 162 46)" fill={accent} opacity="0.72" />
      <ellipse cx="156" cy="28" rx="12" ry="5" transform="rotate(-20 156 28)" fill={accent} opacity="0.6" />
      <path d="M 48 66 L 42 30 L 68 48 L 90 18 L 112 48 L 138 30 L 132 66 Z" fill={accent} />
      <rect x="46" y="70" width="88" height="9" rx="4" fill={accent} />
      <circle cx="90" cy="14" r="5" fill={accent} />
      <circle cx="42" cy="25" r="4" fill={accent} />
      <circle cx="138" cy="25" r="4" fill={accent} />
    </svg>
  );
}

/**
 * Ref 6 inspired sweeping layered metallic-gold spiral ribbons + luminous bokeh orbs.
 */
function GalaSpiralPedestalSvg({
  width,
  height,
  gold,
  goldLight,
  goldDark,
}: {
  width: number;
  height: number;
  gold: string;
  goldLight: string;
  goldDark: string;
}) {
  const isStory = height > width;
  const baseY = isStory ? 1225 : 685;
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: 'absolute', top: 0, left: 0 }}
    >
      {/* Luminous atmospheric bokeh orbs */}
      <circle cx={width * 0.14} cy={height * 0.18} r={isStory ? 96 : 64} fill={gold} opacity="0.08" />
      <circle cx={width * 0.86} cy={height * 0.22} r={isStory ? 72 : 48} fill={goldLight} opacity="0.09" />
      <circle cx={width * 0.12} cy={height * 0.64} r={isStory ? 110 : 72} fill={gold} opacity="0.06" />
      <circle cx={width * 0.88} cy={height * 0.58} r={isStory ? 84 : 54} fill="none" stroke={gold} strokeWidth="2.5" opacity="0.16" />
      <circle cx={width * 0.22} cy={height * 0.34} r="10" fill={goldLight} opacity="0.32" />
      <circle cx={width * 0.78} cy={height * 0.32} r="8" fill={goldLight} opacity="0.28" />
      <circle cx={width * 0.82} cy={height * 0.13} r="6" fill={goldLight} opacity="0.4" />
      <circle cx={width * 0.24} cy={height * 0.11} r="7" fill={goldLight} opacity="0.35" />

      {/* Back curved spiral ribbon sweep */}
      <path
        d={`M ${-60} ${baseY - 40} C ${width * 0.22} ${baseY - 190}, ${width * 0.78} ${baseY - 180}, ${width + 60} ${baseY - 10} L ${width + 60} ${baseY + 48} C ${width * 0.76} ${baseY - 100}, ${width * 0.24} ${baseY - 110}, ${-60} ${baseY + 18} Z`}
        fill={goldDark}
        opacity="0.48"
      />
      {/* Mid flowing gold band */}
      <path
        d={`M ${-60} ${baseY + 62} C ${width * 0.2} ${baseY + 190}, ${width * 0.8} ${baseY + 190}, ${width + 60} ${baseY + 12} L ${width + 60} ${baseY + 78} C ${width * 0.78} ${baseY + 252}, ${width * 0.22} ${baseY + 252}, ${-60} ${baseY + 124} Z`}
        fill={gold}
        opacity="0.34"
      />
      {/* Fine champagne highlight rim */}
      <path
        d={`M ${-40} ${baseY + 62} C ${width * 0.2} ${baseY + 190}, ${width * 0.8} ${baseY + 190}, ${width + 40} ${baseY + 12}`}
        fill="none"
        stroke={goldLight}
        strokeWidth="3"
        opacity="0.62"
      />
      {/* Lower sweeping ribbon tail */}
      <path
        d={`M ${-60} ${baseY + 168} C ${width * 0.28} ${baseY + 310}, ${width * 0.74} ${baseY + 296}, ${width + 60} ${baseY + 148} L ${width + 60} ${baseY + 188} C ${width * 0.74} ${baseY + 332}, ${width * 0.28} ${baseY + 346}, ${-60} ${baseY + 206} Z`}
        fill={goldDark}
        opacity="0.32"
      />

      {/* Delicate 4-point celebration sparkles */}
      <path
        d={`M ${width * 0.16} ${height * 0.26} l 4 11 l 11 4 l -11 4 l -4 11 l -4 -11 l -11 -4 l 11 -4 Z`}
        fill={goldLight}
        opacity="0.72"
      />
      <path
        d={`M ${width * 0.84} ${height * 0.19} l 5 12 l 12 5 l -12 5 l -5 12 l -5 -12 l -12 -5 l 12 -5 Z`}
        fill={goldLight}
        opacity="0.78"
      />
      <path
        d={`M ${width * 0.86} ${baseY - 40} l 3.5 9 l 9 3.5 l -9 3.5 l -3.5 9 l -3.5 -9 l -9 -3.5 l 9 -3.5 Z`}
        fill={goldLight}
        opacity="0.68"
      />
    </svg>
  );
}

/**
 * Ref 3 & Ref 4 inspired graphic confetti ribbons, dot-matrix grids, + + + and ▷ ▷ ▷ markers.
 */
function GraphicCelebrationOverlay({
  accent,
  secondary,
  width,
  height,
  light = false,
}: {
  accent: string;
  secondary: string;
  width: number;
  height: number;
  light?: boolean;
}) {
  const isStory = height > width;
  const dotOpacity = light ? 0.26 : 0.34;
  const dots: Array<{ x: number; y: number }> = [];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      dots.push({ x: 54 + c * 18, y: (isStory ? 440 : 210) + r * 18 });
      dots.push({ x: width - 110 + c * 18, y: (isStory ? 1180 : 620) + r * 18 });
    }
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: 'absolute', top: 0, left: 0 }}
    >
      {/* Dot-matrix accent grids */}
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r="3.4" fill={light ? accent : '#ffffff'} opacity={dotOpacity} />
      ))}

      {/* Corner quarter rings */}
      <circle cx="0" cy={height * 0.08} r={isStory ? 130 : 96} fill="none" stroke={accent} strokeWidth="2" opacity="0.22" />
      <circle cx={width} cy={height * 0.78} r={isStory ? 140 : 100} fill="none" stroke={secondary} strokeWidth="2" opacity="0.22" />

      {/* Geometric + + + markers */}
      {[0, 1, 2].map((i) => (
        <g
          key={`plus-${i}`}
          transform={`translate(${width - 96 + i * 24}, ${isStory ? 390 : 185})`}
          opacity="0.58"
        >
          <rect x="-7" y="-2" width="14" height="4" rx="2" fill={secondary} />
          <rect x="-2" y="-7" width="4" height="14" rx="2" fill={secondary} />
        </g>
      ))}

      {/* Geometric triangle arrows ▷ ▷ ▷ */}
      {[0, 1, 2].map((i) => (
        <path
          key={`tri-${i}`}
          d={`M ${72 + i * 22} ${isStory ? 1240 : 690} l 12 7 l -12 7 Z`}
          fill="none"
          stroke={accent}
          strokeWidth="2.2"
          opacity="0.55"
        />
      ))}

      {/* Diagonal foil confetti streamers */}
      <rect
        x={width * 0.14}
        y={height * 0.08}
        width="26"
        height="9"
        rx="3"
        transform={`rotate(-28 ${width * 0.14} ${height * 0.08})`}
        fill={accent}
        opacity="0.72"
      />
      <rect
        x={width * 0.84}
        y={height * 0.11}
        width="28"
        height="10"
        rx="3"
        transform={`rotate(24 ${width * 0.84} ${height * 0.11})`}
        fill={secondary}
        opacity="0.7"
      />
      <rect
        x={width * 0.08}
        y={height * 0.52}
        width="22"
        height="8"
        rx="3"
        transform={`rotate(36 ${width * 0.08} ${height * 0.52})`}
        fill={secondary}
        opacity="0.62"
      />
      <rect
        x={width * 0.9}
        y={height * 0.44}
        width="24"
        height="9"
        rx="3"
        transform={`rotate(-34 ${width * 0.9} ${height * 0.44})`}
        fill={accent}
        opacity="0.66"
      />
      <rect
        x={width * 0.24}
        y={height * 0.24}
        width="16"
        height="6"
        rx="2"
        transform={`rotate(18 ${width * 0.24} ${height * 0.24})`}
        fill={accent}
        opacity="0.52"
      />
      <rect
        x={width * 0.78}
        y={height * 0.28}
        width="18"
        height="7"
        rx="2"
        transform={`rotate(-22 ${width * 0.78} ${height * 0.28})`}
        fill={secondary}
        opacity="0.52"
      />
      {/* 4-point sparkles */}
      <path
        d={`M ${width * 0.19} ${height * 0.19} l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 Z`}
        fill={accent}
        opacity="0.76"
      />
      <path
        d={`M ${width * 0.82} ${height * 0.74} l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 Z`}
        fill={secondary}
        opacity="0.72"
      />
    </svg>
  );
}

/**
 * Crisp white Polaroid Winner Card with top-left overlapping PleatedRosetteSvg painted LAST.
 * Handles both real portrait photography and spotless themed monogram fallbacks (no dark scrim on monograms).
 */
function PolaroidWinnerCard({
  member,
  rank,
  locale,
  width,
  photoHeight,
  accent,
  ink,
  innerBg,
  innerBorderColor,
  displayFont,
  rosetteSize,
  showVotes = false,
  tiltDeg = 0,
  goldBorder = false,
  styleExtra,
}: {
  member: WinnerPosterMember;
  rank: number;
  locale: 'en' | 'fr';
  width: number;
  photoHeight: number;
  accent: string;
  ink: string;
  innerBg: string;
  innerBorderColor?: string;
  displayFont: string;
  rosetteSize: number;
  showVotes?: boolean;
  tiltDeg?: number;
  goldBorder?: boolean;
  styleExtra?: Record<string, string | number>;
}) {
  const numLabel = formatContestantNumber(member.number, locale);
  const initials = initialsOf(member.name);
  const displayName = shortName(member.name, width >= 360 ? 24 : 18);
  const pad = width >= 360 ? 16 : 12;
  const innerW = width - pad * 2;
  const voteWord =
    member.votes === 1 ? 'vote' : 'votes';
  const voteText = `${member.votes.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US')} ${voteWord}`;
  const nameSize = width >= 420 ? 36 : width >= 320 ? 29 : width >= 260 ? 24 : 21;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        width: `${width}px`,
        background: '#ffffff',
        borderRadius: width >= 340 ? '24px' : '18px',
        border: goldBorder ? `2.5px solid ${accent}` : '1.5px solid rgba(15,23,42,0.08)',
        padding: `${pad}px ${pad}px ${pad + 10}px`,
        boxShadow: '0 26px 56px rgba(0,0,0,0.28)',
        ...(tiltDeg !== 0 ? { transform: `rotate(${tiltDeg}deg)` } : {}),
        flexShrink: 0,
        ...styleExtra,
      }}
    >
      {/* Portrait Window */}
      <div
        style={{
          display: 'flex',
          width: `${innerW}px`,
          height: `${photoHeight}px`,
          borderRadius: width >= 340 ? '16px' : '12px',
          border: innerBorderColor ? `2px solid ${innerBorderColor}` : 'none',
          background: innerBg,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {member.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.photoUrl}
            alt={member.name}
            width={innerW}
            height={photoHeight}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: '50% 18%',
            }}
          />
        ) : (
          <div
            style={{
              display: 'flex',
              width: '100%',
              height: '100%',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: displayFont,
              fontSize: `${Math.round(innerW * 0.34)}px`,
              fontWeight: 700,
              color: accent,
            }}
          >
            {initials}
          </div>
        )}
      </div>

      {/* White Polaroid Chin */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '4px',
          marginTop: `${width >= 340 ? 16 : 12}px`,
          padding: '0 6px',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontFamily: displayFont,
            fontSize: `${nameSize}px`,
            fontWeight: 700,
            lineHeight: 1.08,
            color: ink,
            textAlign: 'center',
            whiteSpace: 'nowrap',
          }}
        >
          {displayName}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: `${width >= 340 ? 18 : 14}px`,
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: '#64748b',
            whiteSpace: 'nowrap',
          }}
        >
          <span>{numLabel}</span>
          {showVotes && <span>· {voteText}</span>}
        </div>
      </div>

      {/* Pleated Rosette Badge painted LAST on top-left corner */}
      <div
        style={{
          position: 'absolute',
          top: `${-Math.round(rosetteSize * 0.28)}px`,
          left: `${-Math.round(rosetteSize * 0.22)}px`,
          display: 'flex',
        }}
      >
        <PleatedRosetteSvg rank={rank} locale={locale} size={rosetteSize} />
      </div>
    </div>
  );
}

/**
 * Compact verified results QR card shared cleanly across all 4 architectures.
 */
function VerifiedResultsFooter({
  qr,
  resultsNote,
  displayRoute,
  bg,
  ink,
  isLight = false,
  isStory,
}: {
  qr: ReturnType<typeof buildQrSvgData>;
  resultsNote: string;
  displayRoute: string;
  bg: string;
  ink: string;
  isLight?: boolean;
  isStory: boolean;
}) {
  const qrSize = isStory ? 106 : 86;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        background: bg,
        color: ink,
        borderRadius: isStory ? '22px' : '16px',
        border: isLight ? '1.5px solid rgba(154,116,43,0.22)' : 'none',
        padding: isStory ? '18px 26px' : '12px 20px',
        gap: isStory ? '22px' : '16px',
        boxShadow: isLight
          ? '0 14px 38px rgba(33,27,21,0.1)'
          : '0 22px 52px rgba(0,0,0,0.34)',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: isStory ? '5px' : '3px', flex: 1 }}>
        <div
          style={{
            display: 'flex',
            fontSize: isStory ? '22px' : '17px',
            fontWeight: 700,
            color: ink,
          }}
        >
          {resultsNote}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: isStory ? '17px' : '14px',
              fontWeight: 500,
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
            clipId="krenux-winner-qr"
          />
        </div>
      </div>
      <div style={{ display: 'flex', width: `${qrSize}px`, height: `${qrSize}px`, flexShrink: 0 }}>
        <svg viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`} width={qrSize} height={qrSize}>
          <rect x="0" y="0" width={qr.viewBoxSize} height={qr.viewBoxSize} fill={bg} />
          <path d={qr.path} fill={ink} />
        </svg>
      </div>
    </div>
  );
}

interface ComputedWinnerContext {
  theme: PosterThemeSpec;
  isStory: boolean;
  width: number;
  height: number;
  displayFont: string;
  qr: ReturnType<typeof buildQrSvgData>;
  shownChampions: WinnerPosterMember[];
  shownRunners: WinnerPosterMember[];
  isTie: boolean;
  primaryChamp: WinnerPosterMember | undefined;
  resultsNote: string;
  displayRoute: string;
  tallyLine: string | null;
  headlineWord: string;
  kickerLabel: string;
}

function buildWinnerContext(input: WinnerPosterInput): ComputedWinnerContext {
  const {
    template,
    format,
    locale,
    eventSlug,
    announcedDateLabel,
    displayMode,
    totalVotes,
    champions,
    runnersUp,
    eventUrl,
    shortHost,
  } = input;

  const theme = getPosterTheme(template, input.colorPalette);
  const isStory = format === 'story';
  const width = 1080;
  const height = isStory ? 1920 : 1080;
  const displayFont = displayFontStack(theme.displayFont);
  const qr = buildQrSvgData(eventUrl);
  const shownChampions = champions.slice(0, 2);
  const isTie = shownChampions.length > 1;
  const shownRunners = displayMode === 'podium' ? runnersUp.slice(0, 2) : [];
  const primaryChamp = shownChampions[0];
  const champVotes = primaryChamp?.votes ?? 0;
  const sharePct = totalVotes > 0 ? Math.round((champVotes / totalVotes) * 100) : 0;

  const tallyLine =
    totalVotes > 0 && !isTie
      ? locale === 'fr'
        ? `${champVotes.toLocaleString('fr-FR')} VOTES VÉRIFIÉS · ${sharePct} %`
        : `${champVotes.toLocaleString('en-US')} VERIFIED VOTES · ${sharePct}%`
      : totalVotes > 0 && isTie
        ? locale === 'fr'
          ? `${champVotes.toLocaleString('fr-FR')} VOTES CHACUN · EX ÆQUO`
          : `${champVotes.toLocaleString('en-US')} VOTES EACH · TIE`
        : null;

  const headlineWord = isTie
    ? locale === 'fr'
      ? 'EX ÆQUO'
      : 'CO-WINNERS'
    : shownRunners.length > 0
      ? locale === 'fr'
        ? 'LAURÉATS'
        : 'WINNERS'
      : locale === 'fr'
        ? 'LAURÉAT'
        : 'WINNER';

  const kickerLabel = isTie
    ? locale === 'fr'
      ? 'EX ÆQUO OFFICIELS'
      : 'OFFICIAL CO-WINNERS'
    : shownRunners.length > 0
      ? locale === 'fr'
        ? 'Podium officiel'
        : 'Official winners'
      : locale === 'fr'
        ? 'Lauréat officiel'
        : 'Official winner';

  const resultsNote = announcedDateLabel
    ? locale === 'fr'
      ? `Résultats officiels vérifiés · ${announcedDateLabel}`
      : `Official verified results · ${announcedDateLabel}`
    : locale === 'fr'
      ? 'Résultats officiels vérifiés · VotezNow'
      : 'Official verified results · VotezNow';

  return {
    theme,
    isStory,
    width,
    height,
    displayFont,
    qr,
    shownChampions,
    shownRunners,
    isTie,
    primaryChamp,
    resultsNote,
    displayRoute: `${shortHost}/events/${eventSlug}#winners`,
    tallyLine,
    headlineWord,
    kickerLabel,
  };
}

/* ============================================================================
 * ARCHITECTURE 1 — POLAROID PODIUM (spotlight, champion)
 * Inspired by Refs 1, 3 & 4: fanned polaroids + pleated rosettes + confetti
 * ============================================================================ */
function renderPolaroidPodiumWinner(
  input: WinnerPosterInput,
  ctx: ComputedWinnerContext,
): ReactElement {
  const {
    theme,
    isStory,
    width,
    height,
    displayFont,
    qr,
    shownChampions,
    shownRunners,
    isTie,
    primaryChamp,
    resultsNote,
    displayRoute,
    tallyLine,
    headlineWord,
  } = ctx;
  const { locale, eventTitle } = input;
  const hasPodium = !isTie && shownRunners.length >= 1;

  const renderStage = () => {
    if (hasPodium && primaryChamp) {
      const boxW = isStory ? 936 : 956;
      const boxH = isStory ? 590 : 446;
      const sideW = isStory ? 286 : 254;
      const sidePhotoH = isStory ? 316 : 230;
      const centerW = isStory ? 360 : 302;
      const centerPhotoH = isStory ? 410 : 286;
      const leftRunner = shownRunners[0];
      const rightRunner = shownRunners[1];

      return (
        <div
          style={{
            display: 'flex',
            position: 'relative',
            width: `${boxW}px`,
            height: `${boxH}px`,
          }}
        >
          {/* Left Runner-Up (2nd) painted FIRST */}
          {leftRunner && (
            <PolaroidWinnerCard
              member={leftRunner}
              rank={leftRunner.rank || 2}
              locale={locale}
              width={sideW}
              photoHeight={sidePhotoH}
              accent={theme.accent}
              ink="#111827"
              innerBg={theme.frameBg}
              displayFont={displayFont}
              rosetteSize={isStory ? 92 : 76}
              showVotes
              tiltDeg={-5}
              styleExtra={{
                position: 'absolute',
                left: isStory ? '10px' : '24px',
                top: isStory ? '96px' : '74px',
              }}
            />
          )}

          {/* Right Runner-Up (3rd) painted SECOND */}
          {rightRunner && (
            <PolaroidWinnerCard
              member={rightRunner}
              rank={rightRunner.rank || 3}
              locale={locale}
              width={sideW}
              photoHeight={sidePhotoH}
              accent={theme.accent}
              ink="#111827"
              innerBg={theme.frameBg}
              displayFont={displayFont}
              rosetteSize={isStory ? 92 : 76}
              showVotes
              tiltDeg={5}
              styleExtra={{
                position: 'absolute',
                right: isStory ? '10px' : '24px',
                top: isStory ? '96px' : '74px',
              }}
            />
          )}

          {/* Center Champion (1st) painted LAST on top */}
          <PolaroidWinnerCard
            member={primaryChamp}
            rank={1}
            locale={locale}
            width={centerW}
            photoHeight={centerPhotoH}
            accent={theme.accent}
            ink="#111827"
            innerBg={theme.frameBg}
            innerBorderColor={theme.accent}
            displayFont={displayFont}
            rosetteSize={isStory ? 116 : 92}
            showVotes
            goldBorder
            styleExtra={{
              position: 'absolute',
              left: `${Math.round((boxW - centerW) / 2)}px`,
              top: '6px',
            }}
          />
        </div>
      );
    }

    if (isTie) {
      const cardW = isStory ? 410 : 326;
      const photoH = isStory ? 450 : 284;
      return (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isStory ? '36px' : '32px',
            width: '100%',
            paddingTop: isStory ? '24px' : '16px',
          }}
        >
          {shownChampions.map((champ, idx) => (
            <PolaroidWinnerCard
              key={champ.id}
              member={champ}
              rank={1}
              locale={locale}
              width={cardW}
              photoHeight={photoH}
              accent={theme.accent}
              ink="#111827"
              innerBg={theme.frameBg}
              innerBorderColor={theme.accent}
              displayFont={displayFont}
              rosetteSize={isStory ? 110 : 86}
              showVotes
              tiltDeg={idx === 0 ? -3 : 3}
              goldBorder
            />
          ))}
        </div>
      );
    }

    // Ref 3: Elevated Single Winner White Card
    if (!primaryChamp) return null;
    const cardW = isStory ? 512 : 368;
    const photoH = isStory ? 548 : 318;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: isStory ? '32px' : '22px',
        }}
      >
        <PolaroidWinnerCard
          member={primaryChamp}
          rank={1}
          locale={locale}
          width={cardW}
          photoHeight={photoH}
          accent={theme.accent}
          ink="#111827"
          innerBg={theme.frameBg}
          innerBorderColor={theme.accent}
          displayFont={displayFont}
          rosetteSize={isStory ? 136 : 104}
          showVotes
          tiltDeg={-2}
          goldBorder
        />
      </div>
    );
  };

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: theme.bg,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: isStory ? '132px 72px 140px' : '46px 60px 44px',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: isStory ? '220px' : '60px',
          left: isStory ? '60px' : '160px',
          width: isStory ? '960px' : '760px',
          height: isStory ? '960px' : '760px',
          backgroundImage: theme.glow,
          display: 'flex',
        }}
      />
      <GraphicCelebrationOverlay
        accent={theme.accent}
        secondary={theme.secondaryAccent}
        width={width}
        height={height}
      />

      {/* Masthead */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: isStory ? '10px' : '4px',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: isStory ? '22px' : '17px',
            fontWeight: 700,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: theme.muted,
          }}
        >
          {eventTitle}
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: "'Barlow Condensed', sans-serif",
            fontSize: isStory
              ? isTie
                ? '132px'
                : '154px'
              : isTie
                ? '92px'
                : '106px',
            fontWeight: 700,
            lineHeight: 0.9,
            letterSpacing: '0.04em',
            color: theme.accent,
            textShadow: '0 8px 0 rgba(0,0,0,0.34), 0 18px 34px rgba(0,0,0,0.42)',
          }}
        >
          {headlineWord}
        </div>
        {tallyLine && (
          <div
            style={{
              display: 'flex',
              fontSize: isStory ? '20px' : '16px',
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: theme.secondaryAccent,
              marginTop: isStory ? '6px' : '2px',
            }}
          >
            {tallyLine}
          </div>
        )}
      </div>

      {/* Polaroid Stage */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
        }}
      >
        {renderStage()}
      </div>

      {/* Verified Results Footer */}
      <VerifiedResultsFooter
        qr={qr}
        resultsNote={resultsNote}
        displayRoute={displayRoute}
        bg={theme.qrBg}
        ink={theme.qrInk}
        isStory={isStory}
      />
    </div>
  );
}

/* ============================================================================
 * ARCHITECTURE 2 — GALA SPIRAL (royal, prestige)
 * Inspired by Ref 6: velvet glow + sweeping gold spiral ribbon + bokeh orbs
 * ============================================================================ */
function renderGalaSpiralWinner(
  input: WinnerPosterInput,
  ctx: ComputedWinnerContext,
): ReactElement {
  const {
    theme,
    isStory,
    width,
    height,
    displayFont,
    qr,
    shownChampions,
    shownRunners,
    isTie,
    primaryChamp,
    resultsNote,
    displayRoute,
    tallyLine,
    kickerLabel,
  } = ctx;
  const { locale, eventTitle } = input;

  const renderChampionFrame = (
    member: WinnerPosterMember,
    w: number,
    h: number,
    rosetteSize: number,
  ) => {
    const numLabel = formatContestantNumber(member.number, locale);
    const initials = initialsOf(member.name);
    return (
      <div
        key={member.id}
        style={{
          display: 'flex',
          position: 'relative',
          padding: isStory ? '10px' : '7px',
          borderRadius: theme.frameRadius,
          border: `1.5px solid ${theme.frameOuterBorder}`,
          boxShadow: '0 30px 76px rgba(0,0,0,0.52)',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            position: 'relative',
            width: `${w}px`,
            height: `${h}px`,
            borderRadius: theme.frameInnerRadius,
            border: `3px solid ${theme.accent}`,
            background: theme.frameBg,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {member.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={member.photoUrl}
              alt={member.name}
              width={w}
              height={h}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '50% 18%',
              }}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                width: '100%',
                height: '100%',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundImage: theme.glow,
                fontFamily: displayFont,
                fontSize: `${Math.round(w * 0.3)}px`,
                fontWeight: 700,
                color: theme.accent,
              }}
            >
              {initials}
            </div>
          )}

          {member.photoUrl && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: '40%',
                backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 0%, ${theme.scrimBottom} 100%)`,
                display: 'flex',
              }}
            />
          )}

          <div
            style={{
              position: 'absolute',
              bottom: isStory ? '20px' : '14px',
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: theme.accent,
              color: theme.accentInk,
              padding: isStory ? '7px 20px' : '5px 14px',
              borderRadius: '6px',
              fontSize: isStory ? '20px' : '15px',
              fontWeight: 700,
              letterSpacing: '0.1em',
              whiteSpace: 'nowrap',
            }}
          >
            {numLabel}
          </div>
        </div>

        {/* Pleated 1st Rosette overlapping top-left corner */}
        <div
          style={{
            position: 'absolute',
            top: `${-Math.round(rosetteSize * 0.24)}px`,
            left: `${-Math.round(rosetteSize * 0.2)}px`,
            display: 'flex',
          }}
        >
          <PleatedRosetteSvg rank={1} locale={locale} size={rosetteSize} />
        </div>
      </div>
    );
  };

  const renderRunnerMedallions = () => {
    if (shownRunners.length === 0) return null;
    const avatarSize = isStory ? 84 : 58;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isStory ? '44px' : '32px',
          width: '100%',
          paddingTop: isStory ? '18px' : '10px',
          borderTop: `1px solid ${theme.frameOuterBorder}`,
        }}
      >
        {shownRunners.map((runner, idx) => {
          const rank = runner.rank || idx + shownChampions.length + 1;
          const rankLabel = formatOrdinalRank(rank, locale);
          const numLabel = formatContestantNumber(runner.number, locale);
          const pal = rosettePalette(rank);
          return (
            <div
              key={runner.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: isStory ? '18px' : '12px',
              }}
            >
              <div style={{ display: 'flex', position: 'relative', flexShrink: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    width: `${avatarSize}px`,
                    height: `${avatarSize}px`,
                    borderRadius: '999px',
                    border: `3px solid ${pal.outer}`,
                    background: theme.frameBg,
                    overflow: 'hidden',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {runner.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={runner.photoUrl}
                      alt={runner.name}
                      width={avatarSize}
                      height={avatarSize}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: '50% 18%',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        fontSize: isStory ? '24px' : '18px',
                        fontWeight: 700,
                        color: theme.accent,
                      }}
                    >
                      {initialsOf(runner.name)}
                    </div>
                  )}
                </div>
                <div
                  style={{
                    position: 'absolute',
                    bottom: '-6px',
                    right: '-6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: pal.outer,
                    color: pal.ink,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: isStory ? '14px' : '11px',
                    fontWeight: 700,
                    border: `2px solid ${theme.darkBand}`,
                  }}
                >
                  {rankLabel}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <div
                  style={{
                    display: 'flex',
                    fontFamily: displayFont,
                    fontSize: isStory ? '26px' : '20px',
                    fontWeight: 700,
                    color: theme.ink,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {shortName(runner.name, 20)}
                </div>
                <div
                  style={{
                    display: 'flex',
                    fontSize: isStory ? '16px' : '13px',
                    fontWeight: 500,
                    color: theme.muted,
                    letterSpacing: '0.08em',
                  }}
                >
                  {numLabel}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const portraitW = isTie ? (isStory ? 330 : 250) : isStory ? 464 : 302;
  const portraitH = isTie ? (isStory ? 404 : 292) : isStory ? 556 : 360;
  const rosetteSize = isTie ? (isStory ? 96 : 74) : isStory ? 118 : 84;

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: theme.bg,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: isStory ? '130px 76px 142px' : '46px 62px 44px',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: isStory ? '280px' : '100px',
          left: isStory ? '60px' : '160px',
          width: isStory ? '960px' : '760px',
          height: isStory ? '960px' : '760px',
          backgroundImage: theme.glow,
          display: 'flex',
        }}
      />
      <GalaSpiralPedestalSvg
        width={width}
        height={height}
        gold={theme.accent}
        goldLight="#f9e6b2"
        goldDark="#8e6828"
      />

      {/* Editorial Luxury Masthead */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: isStory ? '12px' : '5px',
          width: '100%',
        }}
      >
        <GoldCrownSvg accent={theme.accent} size={isStory ? 124 : 88} />
        <div
          style={{
            display: 'flex',
            fontSize: isStory ? '20px' : '15px',
            fontWeight: 700,
            letterSpacing: '0.26em',
            textTransform: 'uppercase',
            color: theme.muted,
          }}
        >
          {eventTitle}
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: displayFont,
            fontSize: isStory ? (isTie ? '58px' : '70px') : isTie ? '42px' : '50px',
            fontWeight: 700,
            lineHeight: 1.0,
            letterSpacing: '0.02em',
            color: theme.accent,
          }}
        >
          {kickerLabel.toUpperCase()}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginTop: '4px',
          }}
        >
          <div style={{ display: 'flex', width: isStory ? '110px' : '72px', height: '1.5px', background: theme.accent, opacity: 0.65 }} />
          <div style={{ display: 'flex', width: '8px', height: '8px', background: theme.accent, transform: 'rotate(45deg)' }} />
          <div style={{ display: 'flex', width: isStory ? '110px' : '72px', height: '1.5px', background: theme.accent, opacity: 0.65 }} />
        </div>
      </div>

      {/* Hero Stage rising over the Gold Spiral Ribbon */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          gap: isStory ? '28px' : '14px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isStory ? '32px' : '24px',
            paddingTop: isStory ? '18px' : '12px',
          }}
        >
          {shownChampions.map((champ) =>
            renderChampionFrame(champ, portraitW, portraitH, rosetteSize),
          )}
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: isStory ? '8px' : '3px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontFamily: displayFont,
              fontSize: `${championNameSize(
                shownChampions.map((c) => c.name).join(' & '),
                input.format,
                isTie,
                theme.displayFont,
              )}px`,
              fontWeight: 700,
              lineHeight: 1.04,
              color: theme.ink,
              textAlign: 'center',
            }}
          >
            {shownChampions.map((c) => c.name).join(' & ')}
          </div>

          {!isTie && (primaryChamp?.category || primaryChamp?.city) && (
            <div
              style={{
                display: 'flex',
                fontSize: isStory ? '22px' : '16px',
                fontWeight: 500,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: theme.muted,
              }}
            >
              {[primaryChamp.category?.trim(), primaryChamp.city?.trim()]
                .filter(Boolean)
                .join(' · ')}
            </div>
          )}

          {tallyLine && (
            <div
              style={{
                display: 'flex',
                fontSize: isStory ? '20px' : '15px',
                fontWeight: 700,
                letterSpacing: '0.18em',
                color: theme.accent,
                marginTop: '4px',
              }}
            >
              {tallyLine}
            </div>
          )}
        </div>

        {renderRunnerMedallions()}
      </div>

      <VerifiedResultsFooter
        qr={qr}
        resultsNote={resultsNote}
        displayRoute={displayRoute}
        bg={theme.qrBg}
        ink={theme.qrInk}
        isStory={isStory}
      />
    </div>
  );
}

/* ============================================================================
 * ARCHITECTURE 3 — RIBBON CREST (campus, traditional)
 * Inspired by Ref 2: sunburst rays + circular medallion + folded ribbon banner
 * ============================================================================ */
function renderRibbonCrestWinner(
  input: WinnerPosterInput,
  ctx: ComputedWinnerContext,
): ReactElement {
  const {
    theme,
    isStory,
    width,
    height,
    displayFont,
    qr,
    shownChampions,
    shownRunners,
    isTie,
    primaryChamp,
    resultsNote,
    displayRoute,
    tallyLine,
    kickerLabel,
  } = ctx;
  const { locale, eventTitle } = input;
  const rayCenterY = isStory ? 720 : 340;
  const circleSize = isTie ? (isStory ? 290 : 210) : isStory ? 448 : 300;
  const ribbonText = isTie
    ? locale === 'fr'
      ? 'EX ÆQUO · 1RE PLACE'
      : 'CO-WINNERS · 1ST PLACE'
    : locale === 'fr'
      ? `1RE PLACE · ${formatContestantNumber(primaryChamp?.number ?? '00', locale)}`
      : `1ST PLACE · ${formatContestantNumber(primaryChamp?.number ?? '00', locale)}`;

  const renderCircle = (member: WinnerPosterMember, size: number) => (
    <div
      key={member.id}
      style={{
        display: 'flex',
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '999px',
        padding: isStory ? '12px' : '9px',
        background: '#ffffff',
        border: `5px solid ${theme.accent}`,
        boxShadow: '0 24px 56px rgba(0,0,0,0.36)',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          borderRadius: '999px',
          background: theme.frameBg,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {member.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.photoUrl}
            alt={member.name}
            width={size}
            height={size}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: '50% 18%',
            }}
          />
        ) : (
          <div
            style={{
              display: 'flex',
              fontFamily: displayFont,
              fontSize: `${Math.round(size * 0.34)}px`,
              fontWeight: 700,
              color: theme.accent,
            }}
          >
            {initialsOf(member.name)}
          </div>
        )}
      </div>
    </div>
  );

  const renderRunners = () => {
    if (shownRunners.length === 0) return null;
    const avatarSize = isStory ? 76 : 54;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isStory ? '40px' : '28px',
          width: '100%',
        }}
      >
        {shownRunners.map((runner, idx) => {
          const rank = runner.rank || idx + shownChampions.length + 1;
          const pal = rosettePalette(rank);
          const rankLabel = formatOrdinalRank(rank, locale);
          const numLabel = formatContestantNumber(runner.number, locale);
          return (
            <div
              key={runner.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: isStory ? '16px' : '12px',
                background: 'rgba(255,255,255,0.1)',
                border: '1.5px solid rgba(255,255,255,0.22)',
                borderRadius: '18px',
                padding: isStory ? '14px 24px' : '10px 18px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  width: `${avatarSize}px`,
                  height: `${avatarSize}px`,
                  borderRadius: '999px',
                  border: `3px solid ${pal.outer}`,
                  background: theme.frameBg,
                  overflow: 'hidden',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {runner.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={runner.photoUrl}
                    alt={runner.name}
                    width={avatarSize}
                    height={avatarSize}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: '50% 18%',
                    }}
                  />
                ) : (
                  <div style={{ display: 'flex', fontSize: '20px', fontWeight: 700, color: theme.accent }}>
                    {initialsOf(runner.name)}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div
                  style={{
                    display: 'flex',
                    fontSize: isStory ? '15px' : '12px',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    color: pal.outer,
                  }}
                >
                  {`${rankLabel} · ${numLabel}`}
                </div>
                <div
                  style={{
                    display: 'flex',
                    fontFamily: displayFont,
                    fontSize: isStory ? '26px' : '20px',
                    fontWeight: 700,
                    color: '#ffffff',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {shortName(runner.name, 18)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: theme.bg,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: isStory ? '132px 72px 142px' : '44px 58px 42px',
        position: 'relative',
      }}
    >
      {/* Full-bleed Sunburst Rays radiating from behind the central crest */}
      <SunburstRaysSvg
        width={width}
        height={height}
        cx={width / 2}
        cy={rayCenterY}
        rayColor={theme.accent}
        opacity={0.14}
        rayCount={28}
      />

      {/* Decorative flanking celebration star rays */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path
          d={`M ${width * 0.17} ${rayCenterY - 120} l 5 13 l 13 5 l -13 5 l -5 13 l -5 -13 l -13 -5 l 13 -5 Z`}
          fill={theme.accent}
          opacity="0.78"
        />
        <path
          d={`M ${width * 0.83} ${rayCenterY - 120} l 5 13 l 13 5 l -13 5 l -5 13 l -5 -13 l -13 -5 l 13 -5 Z`}
          fill={theme.accent}
          opacity="0.78"
        />
        <circle cx={width * 0.21} cy={rayCenterY - 40} r="6" fill="#ffffff" opacity="0.55" />
        <circle cx={width * 0.79} cy={rayCenterY - 40} r="6" fill="#ffffff" opacity="0.55" />
      </svg>

      {/* Top Event Header */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: isStory ? '10px' : '4px',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: isStory ? '22px' : '16px',
            fontWeight: 700,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: theme.muted,
          }}
        >
          {eventTitle}
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: displayFont,
            fontSize: isStory ? (isTie ? '58px' : '68px') : isTie ? '42px' : '48px',
            fontWeight: 700,
            lineHeight: 1.0,
            letterSpacing: theme.displayFont === 'Barlow Condensed' ? '0.04em' : '0em',
            color: theme.accent,
            textTransform: 'uppercase',
          }}
        >
          {kickerLabel}
        </div>
      </div>

      {/* Central Circular Crest + Folded Ceremonial Ribbon Banner + Name */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          gap: isStory ? '24px' : '12px',
        }}
      >
        {/* Crest wrapper — Ribbon painted LAST as centered flex sibling overlapping bottom edge */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: isStory ? '28px' : '22px' }}>
            {shownChampions.map((champ) => renderCircle(champ, circleSize))}
          </div>

          <div
            style={{
              display: 'flex',
              marginTop: isStory ? '-52px' : '-38px',
            }}
          >
            <FoldedCeremonialRibbonSvg
              width={isStory ? 620 : 480}
              height={isStory ? 88 : 66}
              label={ribbonText}
              fill={theme.accent}
              foldFill="#9a6412"
              textColor={theme.accentInk}
            />
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: isStory ? '8px' : '3px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontFamily: displayFont,
              fontSize: `${championNameSize(
                shownChampions.map((c) => c.name).join(' & '),
                input.format,
                isTie,
                theme.displayFont,
              )}px`,
              fontWeight: 700,
              lineHeight: 1.04,
              color: '#ffffff',
              textAlign: 'center',
            }}
          >
            {shownChampions.map((c) => c.name).join(' & ')}
          </div>
          {tallyLine && (
            <div
              style={{
                display: 'flex',
                fontSize: isStory ? '20px' : '15px',
                fontWeight: 700,
                letterSpacing: '0.18em',
                color: theme.accent,
              }}
            >
              {tallyLine}
            </div>
          )}
        </div>

        {renderRunners()}
      </div>

      <VerifiedResultsFooter
        qr={qr}
        resultsNote={resultsNote}
        displayRoute={displayRoute}
        bg={theme.qrBg}
        ink={theme.qrInk}
        isStory={isStory}
      />
    </div>
  );
}

/* ============================================================================
 * ARCHITECTURE 4 — SUNBURST GALLERY (church)
 * Inspired by Ref 5: warm ivory sunburst + 3 clean upright polaroids + gold confetti
 * ============================================================================ */
function renderSunburstGalleryWinner(
  input: WinnerPosterInput,
  ctx: ComputedWinnerContext,
): ReactElement {
  const {
    theme,
    isStory,
    width,
    height,
    displayFont,
    qr,
    shownChampions,
    shownRunners,
    isTie,
    primaryChamp,
    resultsNote,
    displayRoute,
    tallyLine,
    kickerLabel,
  } = ctx;
  const { locale, eventTitle } = input;
  const hasPodium = !isTie && shownRunners.length >= 1;
  const congrats = locale === 'fr' ? 'Félicitations' : 'Congratulations';

  const renderGallery = () => {
    if (hasPodium && primaryChamp) {
      const side = shownRunners.slice(0, 2);
      const items: Array<{ member: WinnerPosterMember; rank: number; featured: boolean }> = [];
      if (side[0]) items.push({ member: side[0], rank: side[0].rank || 2, featured: false });
      items.push({ member: primaryChamp, rank: 1, featured: true });
      if (side[1]) items.push({ member: side[1], rank: side[1].rank || 3, featured: false });

      return (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: isStory ? '22px' : '24px',
            width: '100%',
            paddingTop: isStory ? '44px' : '26px',
          }}
        >
          {items.map((item) => {
            const w = item.featured ? (isStory ? 316 : 272) : isStory ? 280 : 240;
            const photoH = item.featured ? (isStory ? 380 : 284) : isStory ? 320 : 240;
            return (
              <div
                key={item.member.id}
                style={{
                  display: 'flex',
                  marginBottom: item.featured ? (isStory ? '30px' : '22px') : '0px',
                }}
              >
                <PolaroidWinnerCard
                  member={item.member}
                  rank={item.rank}
                  locale={locale}
                  width={w}
                  photoHeight={photoH}
                  accent={theme.accent}
                  ink={theme.darkBand}
                  innerBg="#efe6d6"
                  innerBorderColor={item.featured ? theme.secondaryAccent : 'rgba(154,116,43,0.28)'}
                  displayFont={displayFont}
                  rosetteSize={item.featured ? (isStory ? 102 : 82) : isStory ? 84 : 68}
                  showVotes
                  goldBorder={item.featured}
                />
              </div>
            );
          })}
        </div>
      );
    }

    if (isTie) {
      const cardW = isStory ? 392 : 306;
      const photoH = isStory ? 440 : 280;
      return (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isStory ? '34px' : '28px',
            paddingTop: isStory ? '30px' : '18px',
          }}
        >
          {shownChampions.map((champ) => (
            <PolaroidWinnerCard
              key={champ.id}
              member={champ}
              rank={1}
              locale={locale}
              width={cardW}
              photoHeight={photoH}
              accent={theme.accent}
              ink={theme.darkBand}
              innerBg="#efe6d6"
              innerBorderColor={theme.secondaryAccent}
              displayFont={displayFont}
              rosetteSize={isStory ? 106 : 82}
              showVotes
              goldBorder
            />
          ))}
        </div>
      );
    }

    if (!primaryChamp) return null;
    const cardW = isStory ? 496 : 360;
    const photoH = isStory ? 548 : 316;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: isStory ? '30px' : '18px',
        }}
      >
        <PolaroidWinnerCard
          member={primaryChamp}
          rank={1}
          locale={locale}
          width={cardW}
          photoHeight={photoH}
          accent={theme.accent}
          ink={theme.darkBand}
          innerBg="#efe6d6"
          innerBorderColor={theme.secondaryAccent}
          displayFont={displayFont}
          rosetteSize={isStory ? 124 : 96}
          showVotes
          goldBorder
        />
      </div>
    );
  };

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: '#faf7f1',
        color: theme.darkBand,
        fontFamily: SANS_FONT,
        padding: isStory ? '136px 72px 146px' : '46px 60px 44px',
        position: 'relative',
      }}
    >
      {/* Warm golden-cream Sunburst Rays */}
      <SunburstRaysSvg
        width={width}
        height={height}
        cx={width / 2}
        cy={isStory ? 920 : 510}
        rayColor="#d4af64"
        opacity={0.14}
        rayCount={24}
      />

      {/* Sparse delicate gold foil confetti */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <rect x={width * 0.14} y={height * 0.12} width="20" height="7" rx="2" transform={`rotate(-24 ${width * 0.14} ${height * 0.12})`} fill="#c49845" opacity="0.48" />
        <rect x={width * 0.84} y={height * 0.15} width="22" height="8" rx="2" transform={`rotate(26 ${width * 0.84} ${height * 0.15})`} fill="#c49845" opacity="0.46" />
        <rect x={width * 0.08} y={height * 0.68} width="18" height="6" rx="2" transform={`rotate(32 ${width * 0.08} ${height * 0.68})`} fill="#b89242" opacity="0.42" />
        <rect x={width * 0.9} y={height * 0.62} width="20" height="7" rx="2" transform={`rotate(-28 ${width * 0.9} ${height * 0.62})`} fill="#b89242" opacity="0.44" />
        <path d={`M ${width * 0.22} ${height * 0.22} l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 Z`} fill="#c49845" opacity="0.56" />
        <path d={`M ${width * 0.79} ${height * 0.21} l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 Z`} fill="#c49845" opacity="0.56" />
      </svg>

      {/* Calm Sanctuary Serif Masthead */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: isStory ? '14px' : '6px',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: isStory ? '22px' : '16px',
            fontWeight: 700,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: theme.darkBand,
          }}
        >
          {eventTitle}
        </div>
        <div style={{ display: 'flex', width: isStory ? '110px' : '80px', height: '2px', background: theme.secondaryAccent }} />
        <div
          style={{
            display: 'flex',
            fontFamily: displayFont,
            fontSize: isStory ? '68px' : '48px',
            fontWeight: 700,
            lineHeight: 1.0,
            color: theme.accent,
          }}
        >
          {kickerLabel.toUpperCase()}
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: isStory ? '22px' : '16px',
            fontWeight: 500,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            color: '#6b604e',
          }}
        >
          {congrats}
        </div>
      </div>

      {/* Upright 3-Column Polaroid Gallery + Summary Tally */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          gap: isStory ? '30px' : '14px',
        }}
      >
        {renderGallery()}

        {tallyLine && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              fontSize: isStory ? '20px' : '15px',
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: theme.accent,
            }}
          >
            <div style={{ display: 'flex', width: '7px', height: '7px', background: theme.secondaryAccent, transform: 'rotate(45deg)' }} />
            <div style={{ display: 'flex', whiteSpace: 'nowrap' }}>{tallyLine}</div>
            <div style={{ display: 'flex', width: '7px', height: '7px', background: theme.secondaryAccent, transform: 'rotate(45deg)' }} />
          </div>
        )}
      </div>

      <VerifiedResultsFooter
        qr={qr}
        resultsNote={resultsNote}
        displayRoute={displayRoute}
        bg="#ffffff"
        ink={theme.darkBand}
        isLight
        isStory={isStory}
      />
    </div>
  );
}

/**
 * Pure Satori template for Official Winner Announcement Posters (Story 1080x1920 & Square 1080x1080).
 * Dispatches 4 distinct, reference-inspired architectures across all 7 event themes.
 * Supports single champion, tied co-winners, and top-3 podium showcase.
 */
export function renderWinnerPosterElement(input: WinnerPosterInput): ReactElement {
  const ctx = buildWinnerContext(input);

  switch (ctx.theme.winnerLayoutStyle) {
    case 'polaroid-podium':
      return renderPolaroidPodiumWinner(input, ctx);
    case 'ribbon-crest':
      return renderRibbonCrestWinner(input, ctx);
    case 'sunburst-gallery':
      return renderSunburstGalleryWinner(input, ctx);
    case 'gala-spiral':
    default:
      return renderGalaSpiralWinner(input, ctx);
  }
}
