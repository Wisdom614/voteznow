import type { ReactElement } from 'react';
import {
  POSTER_THEMES,
  type PosterDisplayFont,
  type PosterFormat,
  type PosterMotif,
  type PosterThemeSpec,
} from '@/lib/promo/poster-themes';
import { KrenuxPromoCredit } from '@/lib/promo/krenux-badge';
import { buildQrSvgData } from '@/lib/promo/qr-svg';
import { formatContestantNumber } from '@/lib/utils/ranking';
import type { EventTemplateKey } from '@/types/domain';

export interface ContestantPosterInput {
  template: EventTemplateKey;
  format: PosterFormat;
  locale: 'en' | 'fr';
  eventTitle: string;
  contestantName: string;
  contestantNumber: string;
  category?: string | null;
  city?: string | null;
  pricePerVoteFcfa: number;
  photoUrl?: string | null;
  voteUrl: string;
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

function scaledNameSize(
  name: string,
  base: number,
  displayFont: PosterDisplayFont,
): number {
  const len = name.trim().length;
  const boost = displayFont === 'Barlow Condensed' ? 1.12 : 1;
  if (len <= 13) return Math.round(base * boost);
  if (len <= 19) return Math.round(base * 0.86 * boost);
  if (len <= 26) return Math.round(base * 0.72 * boost);
  return Math.round(base * 0.62 * boost);
}

/** 20-point jagged starburst SVG path (inspired by modern editorial voting flyers). */
function buildStarburstPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 20,
): string {
  const pts: string[] = [];
  const total = points * 2;
  for (let i = 0; i < total; i += 1) {
    const angle = (Math.PI * 2 * i) / total - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(
      `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(angle) * r).toFixed(1)} ${(cy + Math.sin(angle) * r).toFixed(1)}`,
    );
  }
  return `${pts.join(' ')} Z`;
}

export function PosterBackgroundMotif({
  motif,
  color,
  accent,
  width,
  height,
}: {
  motif: PosterMotif;
  color: string;
  accent: string;
  width: number;
  height: number;
}) {
  const cx = width / 2;

  if (motif === 'arch') {
    const rOuter = width > height ? 460 : 468;
    const rInner = rOuter - 52;
    const archTop = height === 1920 ? 500 : 300;
    const starY = archTop - rOuter - 12;
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path
          d={`M ${cx - rOuter} ${height} L ${cx - rOuter} ${archTop} A ${rOuter} ${rOuter} 0 0 1 ${cx + rOuter} ${archTop} L ${cx + rOuter} ${height}`}
          fill="none"
          stroke={color}
          strokeWidth="2"
        />
        <path
          d={`M ${cx - rInner} ${height} L ${cx - rInner} ${archTop + 20} A ${rInner} ${rInner} 0 0 1 ${cx + rInner} ${archTop + 20} L ${cx + rInner} ${height}`}
          fill="none"
          stroke={color}
          strokeWidth="1.2"
        />
        {height === 1920 && starY > 40 && (
          <path
            d={`M ${cx} ${starY - 14} L ${cx + 4} ${starY - 4} L ${cx + 14} ${starY} L ${cx + 4} ${starY + 4} L ${cx} ${starY + 14} L ${cx - 4} ${starY + 4} L ${cx - 14} ${starY} L ${cx - 4} ${starY - 4} Z`}
            fill={accent}
            opacity="0.85"
          />
        )}
      </svg>
    );
  }

  if (motif === 'sanctuary') {
    const rOuter = height === 1920 ? 464 : 440;
    const rInner = rOuter - 54;
    const archTop = height === 1920 ? 530 : 310;
    const crossY = 92;
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path
          d={`M ${cx - rOuter} ${height} L ${cx - rOuter} ${archTop} A ${rOuter} ${rOuter} 0 0 1 ${cx + rOuter} ${archTop} L ${cx + rOuter} ${height}`}
          fill="none"
          stroke={color}
          strokeWidth="1.8"
        />
        <path
          d={`M ${cx - rInner} ${height} L ${cx - rInner} ${archTop + 24} A ${rInner} ${rInner} 0 0 1 ${cx + rInner} ${archTop + 24} L ${cx + rInner} ${height}`}
          fill="none"
          stroke={color}
          strokeWidth="1.2"
        />
        {height === 1920 && (
          <g opacity="0.72">
            <line x1={cx} y1={crossY - 18} x2={cx} y2={crossY + 18} stroke={accent} strokeWidth="2.2" />
            <line x1={cx - 12} y1={crossY - 5} x2={cx + 12} y2={crossY - 5} stroke={accent} strokeWidth="2.2" />
            <circle cx={cx} cy={crossY} r="28" fill="none" stroke={color} strokeWidth="1" />
          </g>
        )}
      </svg>
    );
  }

  if (motif === 'kente') {
    const padOuter = 38;
    const padInner = 54;
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <rect x={padOuter} y={padOuter} width={width - padOuter * 2} height={height - padOuter * 2} fill="none" stroke={color} strokeWidth="2" />
        <rect x={padInner} y={padInner} width={width - padInner * 2} height={height - padInner * 2} fill="none" stroke={color} strokeWidth="1" />
        <path d={`M ${padOuter - 8} ${padOuter + 44} L ${padOuter - 8} ${padOuter - 8} L ${padOuter + 44} ${padOuter - 8}`} fill="none" stroke={accent} strokeWidth="3" />
        <path d={`M ${width - padOuter - 44} ${padOuter - 8} L ${width - padOuter + 8} ${padOuter - 8} L ${width - padOuter + 8} ${padOuter + 44}`} fill="none" stroke={accent} strokeWidth="3" />
        <path d={`M ${padOuter - 8} ${height - padOuter - 44} L ${padOuter - 8} ${height - padOuter + 8} L ${padOuter + 44} ${height - padOuter + 8}`} fill="none" stroke={accent} strokeWidth="3" />
        <path d={`M ${width - padOuter - 44} ${height - padOuter + 8} L ${width - padOuter + 8} ${height - padOuter + 8} L ${width - padOuter + 8} ${height - padOuter - 44}`} fill="none" stroke={accent} strokeWidth="3" />
        <path d={`M ${cx} 22 L ${cx + 16} 38 L ${cx} 54 L ${cx - 16} 38 Z`} fill={accent} opacity="0.88" />
        <path d={`M ${cx - 48} 38 L ${cx - 32} 28 L ${cx - 26} 38 L ${cx - 32} 48 Z`} fill={color} />
        <path d={`M ${cx + 48} 38 L ${cx + 32} 28 L ${cx + 26} 38 L ${cx + 32} 48 Z`} fill={color} />
        <path d={`M ${cx} ${height - 54} L ${cx + 16} ${height - 38} L ${cx} ${height - 22} L ${cx - 16} ${height - 38} Z`} fill={accent} opacity="0.88" />
        <path d={`M ${cx - 48} ${height - 38} L ${cx - 32} ${height - 48} L ${cx - 26} ${height - 38} L ${cx - 32} ${height - 28} Z`} fill={color} />
        <path d={`M ${cx + 48} ${height - 38} L ${cx + 32} ${height - 48} L ${cx + 26} ${height - 38} L ${cx + 32} ${height - 28} Z`} fill={color} />
      </svg>
    );
  }

  if (motif === 'rings') {
    const cy = height === 1920 ? height * 0.4 : height * 0.5;
    const rx = height === 1920 ? cx : width * 0.28;
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <circle cx={rx} cy={cy} r="360" fill="none" stroke={color} strokeWidth="1.8" />
        <circle cx={rx} cy={cy} r="490" fill="none" stroke={color} strokeWidth="1.2" />
        <circle cx={rx} cy={cy} r="630" fill="none" stroke={color} strokeWidth="0.9" />
      </svg>
    );
  }

  if (motif === 'lanes') {
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <line x1="-100" y1={height * 0.34} x2={width + 100} y2={height * 0.12} stroke={color} strokeWidth="2.2" />
        <line x1="-100" y1={height * 0.39} x2={width + 100} y2={height * 0.17} stroke={color} strokeWidth="1.1" />
        <line x1="-100" y1={height * 0.78} x2={width + 100} y2={height * 0.56} stroke={color} strokeWidth="2.2" />
      </svg>
    );
  }

  if (motif === 'deco') {
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <rect x="44" y="44" width={width - 88} height={height - 88} fill="none" stroke={color} strokeWidth="1.6" />
        <rect x="62" y="62" width={width - 124} height={height - 124} fill="none" stroke={color} strokeWidth="0.9" />
        <line x1="44" y1="126" x2="126" y2="44" stroke={accent} strokeWidth="1.8" opacity="0.7" />
        <line x1={width - 126} y1="44" x2={width - 44} y2="126" stroke={accent} strokeWidth="1.8" opacity="0.7" />
        <line x1="44" y1={height - 126} x2="126" y2={height - 44} stroke={accent} strokeWidth="1.8" opacity="0.7" />
        <line x1={width - 126} y1={height - 44} x2={width - 44} y2={height - 126} stroke={accent} strokeWidth="1.8" opacity="0.7" />
      </svg>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      style={{ position: 'absolute', top: 0, left: 0 }}
    >
      <rect x="42" y="42" width={width - 84} height={height - 84} fill="none" stroke={color} strokeWidth="1.5" />
      <line x1={width * 0.25} y1="42" x2={width * 0.25} y2={height - 42} stroke={color} strokeWidth="0.8" opacity="0.5" />
      <line x1={width * 0.75} y1="42" x2={width * 0.75} y2={height - 42} stroke={color} strokeWidth="0.8" opacity="0.5" />
    </svg>
  );
}

/* ---------- Shared Reference-Inspired Pure SVG Primitives ---------- */

function StarburstBadge({
  label,
  locale,
  fill,
  textColor,
  size = 186,
}: {
  label: string;
  locale: 'en' | 'fr';
  fill: string;
  textColor: string;
  size?: number;
}) {
  const path = buildStarburstPath(100, 100, 94, 72, 20);
  const parts = label.split(/\s+/);
  const prefix = parts[0] || (locale === 'fr' ? 'N°' : 'NO.');
  const num = parts.slice(1).join(' ') || label;

  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width: `${size}px`,
        height: `${size}px`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path d={path} fill={fill} />
      </svg>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          color: textColor,
          lineHeight: 1.0,
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: `${Math.round(size * 0.14)}px`,
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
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
            letterSpacing: '0.02em',
            marginTop: '2px',
          }}
        >
          {num}
        </div>
      </div>
    </div>
  );
}

/** Flat-vector hand inserting a checked ballot into a ballot box (Marisa Smith & Emma Smith ref). */
function BallotBoxHandSvg({
  boxMain,
  boxTop,
  sleeve,
  hand,
  size = 148,
}: {
  boxMain: string;
  boxTop: string;
  sleeve: string;
  hand: string;
  size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 180 180">
      {/* Ground shadow flaps */}
      <polygon points="10,174 34,142 34,174" fill={boxMain} opacity="0.28" />
      <polygon points="170,174 146,142 146,174" fill={boxMain} opacity="0.28" />
      {/* Ballot box body */}
      <rect x="30" y="114" width="120" height="60" rx="6" fill={boxMain} />
      <path d="M 38 96 L 142 96 L 150 114 L 30 114 Z" fill={boxTop} />
      {/* Slot */}
      <rect x="58" y="103" width="64" height="5" rx="2.5" fill="#1e130b" opacity="0.6" />
      {/* Handle bar */}
      <rect x="74" y="128" width="32" height="9" rx="4.5" fill="#1e130b" opacity="0.35" />
      {/* Checked ballot paper */}
      <rect x="66" y="48" width="46" height="58" rx="3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <circle cx="78" cy="68" r="6" fill="none" stroke={boxMain} strokeWidth="1.8" />
      <path d="M 75 68 L 77.5 70.5 L 82 65.5" fill="none" stroke={boxMain} strokeWidth="2" strokeLinecap="round" />
      <line x1="89" y1="68" x2="104" y2="68" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="78" cy="85" r="5" fill="none" stroke="#cbd5e1" strokeWidth="1.6" />
      <line x1="89" y1="85" x2="104" y2="85" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
      {/* Hand + sleeve */}
      <path d="M 100 58 C 110 48, 128 46, 134 56 L 114 74 C 107 79, 98 76, 98 69 Z" fill={hand} />
      <polygon points="122,42 152,24 166,46 135,64" fill={sleeve} />
    </svg>
  );
}

/** Crisp horizontal divider with centered mini ballot-drop icon (Emma Smith ref). */
function MiniBallotDivider({
  lineColor,
  iconColor,
  width = 420,
}: {
  lineColor: string;
  iconColor: string;
  width?: number;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: `${width}px`,
        gap: '18px',
      }}
    >
      <div style={{ display: 'flex', flex: 1, height: '2.5px', background: lineColor }} />
      <svg width="46" height="46" viewBox="0 0 64 64">
        <path d="M 14 42 L 50 42 L 54 54 L 10 54 Z" fill="none" stroke={iconColor} strokeWidth="3" strokeLinejoin="round" />
        <line x1="22" y1="42" x2="42" y2="42" stroke={iconColor} strokeWidth="4" />
        <rect x="25" y="18" width="16" height="22" rx="2" fill={iconColor} opacity="0.92" />
        <path d="M 38 14 L 50 8 L 54 16 L 42 24 Z" fill={lineColor} />
      </svg>
      <div style={{ display: 'flex', flex: 1, height: '2.5px', background: lineColor }} />
    </div>
  );
}

/** Open-top bracketed "┌ VOTE ┐" header frame (Emma Smith ref). */
function BracketedVoteHeader({
  voteWord,
  name,
  subtitle,
  bracketColor,
  voteColor,
  nameColor,
  subColor,
  displayFont,
  width = 680,
  compact = false,
}: {
  voteWord: string;
  name: string;
  subtitle?: string;
  bracketColor: string;
  voteColor: string;
  nameColor: string;
  subColor: string;
  displayFont: PosterDisplayFont;
  width?: number;
  compact?: boolean;
}) {
  const fontStack = displayFontStack(displayFont);
  const voteSize = compact ? 92 : 112;
  const nSize = scaledNameSize(name, compact ? 54 : 66, displayFont);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
        width: `${width}px`,
        paddingTop: compact ? '0px' : '4px',
      }}
    >
      {/* Top row: flanking bracket shoulders around VOTE */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flex: 1,
            height: '4px',
            background: bracketColor,
            marginTop: '14px',
          }}
        />
        <div
          style={{
            display: 'flex',
            fontFamily: fontStack,
            fontSize: `${voteSize}px`,
            fontWeight: 700,
            lineHeight: 0.92,
            letterSpacing: displayFont === 'Barlow Condensed' ? '0.06em' : '0.02em',
            color: voteColor,
          }}
        >
          {voteWord}
        </div>
        <div
          style={{
            display: 'flex',
            flex: 1,
            height: '4px',
            background: bracketColor,
            marginTop: '14px',
          }}
        />
      </div>

      {/* Bracket sides + bottom framing the name & category */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          borderLeft: `4px solid ${bracketColor}`,
          borderRight: `4px solid ${bracketColor}`,
          borderBottom: `4px solid ${bracketColor}`,
          marginTop: compact ? '-22px' : '-28px',
          paddingTop: compact ? '34px' : '44px',
          paddingBottom: compact ? '22px' : '28px',
          paddingLeft: '24px',
          paddingRight: '24px',
          gap: '10px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontFamily: fontStack,
            fontSize: `${nSize}px`,
            fontWeight: 700,
            lineHeight: 1.04,
            letterSpacing: displayFont === 'Barlow Condensed' ? '0.02em' : '-0.02em',
            textTransform: displayFont === 'Barlow Condensed' ? 'uppercase' : 'none',
            color: nameColor,
            textAlign: 'center',
          }}
        >
          {name}
        </div>
        {subtitle && (
          <div
            style={{
              display: 'flex',
              fontSize: compact ? '19px' : '24px',
              fontWeight: 700,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: bracketColor,
              textAlign: 'center',
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}

function CircularPortrait({
  photoUrl,
  initials,
  name,
  size,
  ringColor,
  ringWidth,
  innerBg,
  initialsColor,
  displayFont,
}: {
  photoUrl?: string | null;
  initials: string;
  name: string;
  size: number;
  ringColor: string;
  ringWidth: number;
  innerBg: string;
  initialsColor: string;
  displayFont: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '999px',
        border: `${ringWidth}px solid ${ringColor}`,
        background: innerBg,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 24px 58px rgba(0,0,0,0.28)',
        flexShrink: 0,
      }}
    >
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl}
          alt={name}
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
            color: initialsColor,
          }}
        >
          {initials}
        </div>
      )}
    </div>
  );
}

function CompactQrCard({
  qr,
  scanLabel,
  rateText,
  shortHost,
  bg,
  ink,
  qrSize,
  radius = '24px',
  border,
}: {
  qr: ReturnType<typeof buildQrSvgData>;
  scanLabel: string;
  rateText: string;
  shortHost: string;
  bg: string;
  ink: string;
  qrSize: number;
  radius?: string;
  border?: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: bg,
        color: ink,
        borderRadius: radius,
        border: border ?? 'none',
        padding: qrSize >= 150 ? '22px 28px' : '16px 20px',
        gap: qrSize >= 150 ? '26px' : '18px',
        boxShadow: '0 18px 46px rgba(0,0,0,0.2)',
        width: '100%',
      }}
    >
      <div
        style={{
          display: 'flex',
          width: `${qrSize}px`,
          height: `${qrSize}px`,
          padding: '8px',
          borderRadius: '14px',
          background: '#ffffff',
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg
          viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
          width={qrSize - 16}
          height={qrSize - 16}
        >
          <rect x="0" y="0" width={qr.viewBoxSize} height={qr.viewBoxSize} fill="#ffffff" />
          <path d={qr.path} fill={ink} />
        </svg>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
        <div
          style={{
            display: 'flex',
            fontSize: qrSize >= 150 ? '34px' : '25px',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            color: ink,
          }}
        >
          {scanLabel}
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: qrSize >= 150 ? '20px' : '15px',
            fontWeight: 500,
            color: '#475569',
            lineHeight: 1.3,
          }}
        >
          {rateText}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            marginTop: '2px',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: qrSize >= 150 ? '18px' : '14px',
              fontWeight: 700,
              color: '#64748b',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
          >
            {shortHost}
          </div>
          <KrenuxPromoCredit
            size={qrSize >= 150 ? 19 : 15}
            variant="light"
            label="krenux.com"
            color="#64748b"
            fontSize={qrSize >= 150 ? 15 : 12}
            clipId="krenux-cand-qr"
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * ARCHITECTURE A — SPLIT-HORIZON BALLOT (campus, traditional Story)
 * Inspired by Marisa Smith Ref 1 + Olivia Smith starburst badge
 * ============================================================================ */
function renderSplitBallotStory(
  theme: PosterThemeSpec,
  input: ContestantPosterInput,
  qr: ReturnType<typeof buildQrSvgData>,
): ReactElement {
  const { locale, eventTitle, contestantName, contestantNumber, category, city, pricePerVoteFcfa, photoUrl, shortHost } = input;
  const displayFont = displayFontStack(theme.displayFont);
  const numLabel = formatContestantNumber(contestantNumber, locale);
  const initials = initialsOf(contestantName);
  const voteForLabel = locale === 'fr' ? 'VOTEZ POUR' : 'VOTE FOR';
  const scanLabel = locale === 'fr' ? 'Scannez pour voter' : 'Scan to vote';
  const rateText =
    locale === 'fr'
      ? `${pricePerVoteFcfa.toLocaleString('fr-FR')} FCFA / vote · MTN MoMo · Orange Money`
      : `${pricePerVoteFcfa.toLocaleString('en-US')} FCFA / vote · MTN MoMo · Orange Money`;
  const subtitle = [category?.trim(), city?.trim()].filter(Boolean).join(' · ');

  const bars = [120, 168, 138, 194, 152, 118];

  return (
    <div
      style={{
        width: '1080px',
        height: '1920px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        background: theme.lightSurface,
        color: theme.darkBand,
        fontFamily: SANS_FONT,
        position: 'relative',
      }}
    >
      {/* Top Dark Header Band */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '1080px',
          height: '530px',
          background: theme.darkBand,
          display: 'flex',
        }}
      />

      {/* Hanging rhythmic vertical accent bars (left & right corners) */}
      <svg
        width="1080"
        height="280"
        viewBox="0 0 1080 280"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {bars.map((h, i) => (
          <rect
            key={`l-${i}`}
            x={38 + i * 32}
            y={-20}
            width={18}
            height={h}
            rx={9}
            fill={theme.accent}
            opacity="0.9"
          />
        ))}
        {bars.map((h, i) => (
          <rect
            key={`r-${i}`}
            x={1042 - 18 - i * 32}
            y={-20}
            width={18}
            height={h}
            rx={9}
            fill={theme.accent}
            opacity="0.9"
          />
        ))}
      </svg>

      {/* Crisp White Horizon Divider Stripe */}
      <div
        style={{
          position: 'absolute',
          top: '518px',
          left: 0,
          width: '1080px',
          height: '28px',
          background: '#ffffff',
          display: 'flex',
        }}
      />

      {/* Top Event Title (Safe Zone Clear) */}
      <div
        style={{
          position: 'absolute',
          top: '188px',
          left: '80px',
          right: '80px',
          display: 'flex',
          justifyContent: 'center',
          textAlign: 'center',
          fontSize: '24px',
          fontWeight: 700,
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color: theme.accent,
        }}
      >
        {eventTitle}
      </div>

      {/* Circular Portrait Bridging the Dark/Light Horizon Seam */}
      <div
        style={{
          position: 'absolute',
          top: '296px',
          left: '315px',
          display: 'flex',
          width: '450px',
          height: '450px',
        }}
      >
        <CircularPortrait
          photoUrl={photoUrl}
          initials={initials}
          name={contestantName}
          size={450}
          ringColor="#ffffff"
          ringWidth={14}
          innerBg={theme.frameBg}
          initialsColor={theme.accent}
          displayFont={displayFont}
        />
        {/* Overlapping 20-Point Starburst Number Badge painted LAST on top */}
        <div
          style={{
            position: 'absolute',
            bottom: '-10px',
            left: '-52px',
            display: 'flex',
          }}
        >
          <StarburstBadge
            label={numLabel}
            locale={locale}
            fill={theme.accent}
            textColor={theme.darkBand}
            size={188}
          />
        </div>
      </div>

      {/* Lower Body Stack (VOTE FOR Band → Name → Ballot Illustration → QR Card) */}
      <div
        style={{
          position: 'absolute',
          top: '808px',
          left: 0,
          right: 0,
          bottom: '138px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Full-Width White Band Breaking Around VOTE FOR */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            gap: '22px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              width: '100%',
              gap: '28px',
            }}
          >
            <div style={{ display: 'flex', flex: 1, height: '42px', background: '#ffffff' }} />
            <div
              style={{
                display: 'flex',
                fontSize: '34px',
                fontWeight: 700,
                letterSpacing: '0.24em',
                color: theme.darkBand,
                whiteSpace: 'nowrap',
              }}
            >
              {voteForLabel}
            </div>
            <div style={{ display: 'flex', flex: 1, height: '42px', background: '#ffffff' }} />
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              padding: '0 70px',
              gap: '12px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontFamily: displayFont,
                fontSize: `${scaledNameSize(contestantName, 82, theme.displayFont)}px`,
                fontWeight: 700,
                lineHeight: 1.02,
                letterSpacing: theme.displayFont === 'Barlow Condensed' ? '0.02em' : '-0.02em',
                textTransform: theme.displayFont === 'Barlow Condensed' ? 'uppercase' : 'none',
                color: theme.darkBand,
              }}
            >
              {contestantName}
            </div>
            {subtitle && (
              <div
                style={{
                  display: 'flex',
                  fontSize: '26px',
                  fontWeight: 700,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: theme.darkBand,
                  opacity: 0.72,
                }}
              >
                {subtitle}
              </div>
            )}
          </div>
        </div>

        {/* Storytelling Vector Ballot-Box Illustration */}
        <BallotBoxHandSvg
          boxMain={theme.darkBand}
          boxTop={theme.accent}
          sleeve={theme.accent}
          hand="#8c5429"
          size={172}
        />

        {/* Crisp Footer QR Action Card */}
        <div style={{ display: 'flex', width: '936px' }}>
          <CompactQrCard
            qr={qr}
            scanLabel={scanLabel}
            rateText={rateText}
            shortHost={shortHost}
            bg="#ffffff"
            ink={theme.darkBand}
            qrSize={164}
            border={`1.5px solid rgba(0,0,0,0.08)`}
          />
        </div>
      </div>

      {/* Crisp bottom white strip */}
      <div
        style={{
          position: 'absolute',
          bottom: '44px',
          left: 0,
          width: '1080px',
          height: '28px',
          background: '#ffffff',
          display: 'flex',
        }}
      />
    </div>
  );
}

/* ============================================================================
 * ARCHITECTURE B — FLOWING S-RIBBON & BRACKETED ┌ VOTE ┐
 * Inspired by Emma Smith Ref 5 (royal, prestige Story + luxury Square)
 * ============================================================================ */
function renderRibbonBracketStory(
  theme: PosterThemeSpec,
  input: ContestantPosterInput,
  qr: ReturnType<typeof buildQrSvgData>,
): ReactElement {
  const { locale, eventTitle, contestantName, contestantNumber, category, city, pricePerVoteFcfa, photoUrl, shortHost } = input;
  const displayFont = displayFontStack(theme.displayFont);
  const numLabel = formatContestantNumber(contestantNumber, locale);
  const initials = initialsOf(contestantName);
  const voteWord = locale === 'fr' ? 'VOTEZ' : 'VOTE';
  const scanLabel = locale === 'fr' ? 'Scannez pour voter' : 'Scan to vote';
  const rateText =
    locale === 'fr'
      ? `${pricePerVoteFcfa.toLocaleString('fr-FR')} FCFA / vote · MTN MoMo · Orange Money`
      : `${pricePerVoteFcfa.toLocaleString('en-US')} FCFA / vote · MTN MoMo · Orange Money`;
  const subtitle = [category?.trim(), city?.trim()].filter(Boolean).join(' · ');

  return (
    <div
      style={{
        width: '1080px',
        height: '1920px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: theme.bg,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: '140px 72px 152px',
        position: 'relative',
      }}
    >
      {/* Sweeping dual-tone S-curve ribbon behind circular portrait */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path
          d="M 1140 580 C 860 560, 740 700, 620 820 C 420 1020, 220 1060, -60 1240"
          fill="none"
          stroke={theme.ribbonSoft}
          strokeWidth="62"
          opacity="0.9"
        />
        <path
          d="M 1140 650 C 900 720, 820 960, 640 1120 C 430 1300, 180 1260, -60 1440"
          fill="none"
          stroke={theme.accent}
          strokeWidth="54"
          opacity="0.92"
        />
      </svg>

      {/* Top Event Title + Bracketed ┌ VOTE ┐ Frame */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '24px',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: '22px',
            fontWeight: 700,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: theme.muted,
            textAlign: 'center',
          }}
        >
          {eventTitle}
        </div>
        <BracketedVoteHeader
          voteWord={voteWord}
          name={contestantName}
          subtitle={subtitle}
          bracketColor={theme.accent}
          voteColor={theme.ink}
          nameColor={theme.ink}
          subColor={theme.accent}
          displayFont={theme.displayFont}
          width={860}
        />
      </div>

      {/* Circular Portrait Cradled by the Dual S-Ribbons */}
      <div
        style={{
          display: 'flex',
          position: 'relative',
          width: '496px',
          height: '496px',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularPortrait
          photoUrl={photoUrl}
          initials={initials}
          name={contestantName}
          size={496}
          ringColor={theme.ribbonSoft}
          ringWidth={14}
          innerBg={theme.frameBg}
          initialsColor={theme.accent}
          displayFont={displayFont}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-8px',
            left: '-56px',
            display: 'flex',
          }}
        >
          <StarburstBadge
            label={numLabel}
            locale={locale}
            fill={theme.accent}
            textColor={theme.accentInk}
            size={188}
          />
        </div>
      </div>

      {/* Mini Ballot Divider + Floating White QR Card */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          gap: '32px',
        }}
      >
        <MiniBallotDivider
          lineColor={theme.accent}
          iconColor={theme.ribbonSoft}
          width={540}
        />
        <CompactQrCard
          qr={qr}
          scanLabel={scanLabel}
          rateText={rateText}
          shortHost={shortHost}
          bg="#ffffff"
          ink={theme.qrInk}
          qrSize={164}
        />
      </div>
    </div>
  );
}

/** Asymmetric Square layout (Emma Smith Ref 5) used for ribbon-bracket & split-ballot themes on 1:1 feeds. */
function renderRibbonBracketSquare(
  theme: PosterThemeSpec,
  input: ContestantPosterInput,
  qr: ReturnType<typeof buildQrSvgData>,
): ReactElement {
  const { locale, eventTitle, contestantName, contestantNumber, category, city, pricePerVoteFcfa, photoUrl, shortHost } = input;
  const displayFont = displayFontStack(theme.displayFont);
  const numLabel = formatContestantNumber(contestantNumber, locale);
  const initials = initialsOf(contestantName);
  const voteWord = locale === 'fr' ? 'VOTEZ' : 'VOTE';
  const scanLabel = locale === 'fr' ? 'Scannez pour voter' : 'Scan to vote';
  const rateText = `${pricePerVoteFcfa} FCFA · MoMo / OM`;
  const subtitle = [category?.trim(), city?.trim()].filter(Boolean).join(' · ');

  return (
    <div
      style={{
        width: '1080px',
        height: '1080px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: theme.bg,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: '62px 58px',
        position: 'relative',
      }}
    >
      {/* Flowing dual-tone S-curve wrapping right portrait */}
      <svg
        width="1080"
        height="1080"
        viewBox="0 0 1080 1080"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path
          d="M 1110 120 C 900 220, 740 160, 620 340 C 500 520, 560 760, 440 1120"
          fill="none"
          stroke={theme.ribbonSoft}
          strokeWidth="58"
          opacity="0.92"
        />
        <path
          d="M 1110 380 C 1020 580, 900 720, 740 780 C 590 835, 530 960, 490 1120"
          fill="none"
          stroke={theme.accent}
          strokeWidth="50"
          opacity="0.92"
        />
      </svg>

      {/* Left Column: Event Title + Bracketed ┌ VOTE ┐ + Mini Ballot Divider + QR */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '490px',
          height: '920px',
          paddingTop: '14px',
          paddingBottom: '6px',
        }}
      >
        <div style={{ display: 'flex', fontSize: '18px', fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: theme.accent }}>
          {eventTitle}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', alignItems: 'center' }}>
          <BracketedVoteHeader
            voteWord={voteWord}
            name={contestantName}
            subtitle={subtitle}
            bracketColor={theme.accent}
            voteColor={theme.ink}
            nameColor={theme.ink}
            subColor={theme.accent}
            displayFont={theme.displayFont}
            width={490}
            compact
          />
          <MiniBallotDivider
            lineColor={theme.accent}
            iconColor={theme.ribbonSoft}
            width={420}
          />
        </div>

        <CompactQrCard
          qr={qr}
          scanLabel={scanLabel}
          rateText={rateText}
          shortHost={shortHost}
          bg="#ffffff"
          ink={theme.qrInk}
          qrSize={122}
          radius="20px"
        />
      </div>

      {/* Right Circular Portrait Cradled by S-Ribbons */}
      <div
        style={{
          display: 'flex',
          position: 'relative',
          width: '420px',
          height: '420px',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: '8px',
        }}
      >
        <CircularPortrait
          photoUrl={photoUrl}
          initials={initials}
          name={contestantName}
          size={420}
          ringColor={theme.ribbonSoft}
          ringWidth={12}
          innerBg={theme.frameBg}
          initialsColor={theme.accent}
          displayFont={displayFont}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-18px',
            left: '-38px',
            display: 'flex',
          }}
        >
          <StarburstBadge
            label={numLabel}
            locale={locale}
            fill={theme.accent}
            textColor={theme.accentInk}
            size={156}
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * ARCHITECTURE C — MODERN POP STARBURST & DOT-MATRIX (spotlight, champion)
 * Inspired by Olivia Smith Ref 2 & Emma Smith Teardrop Ref 6
 * ============================================================================ */
function renderPopStarburstStory(
  theme: PosterThemeSpec,
  input: ContestantPosterInput,
  qr: ReturnType<typeof buildQrSvgData>,
): ReactElement {
  const { locale, eventTitle, contestantName, contestantNumber, category, city, pricePerVoteFcfa, photoUrl, shortHost } = input;
  const displayFont = displayFontStack(theme.displayFont);
  const numLabel = formatContestantNumber(contestantNumber, locale);
  const initials = initialsOf(contestantName);
  const voteWord = locale === 'fr' ? 'VOTEZ' : 'VOTE';
  const scanLabel = locale === 'fr' ? 'Scannez pour voter' : 'Scan to vote';
  const rateText =
    locale === 'fr'
      ? `${pricePerVoteFcfa.toLocaleString('fr-FR')} FCFA / vote · MTN MoMo · Orange Money`
      : `${pricePerVoteFcfa.toLocaleString('en-US')} FCFA / vote · MTN MoMo · Orange Money`;
  const subtitle = [category?.trim(), city?.trim()].filter(Boolean).join(' · ');

  const dotCoords: Array<{ cx: number; cy: number }> = [];
  for (let r = 0; r < 6; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      dotCoords.push({ cx: 952 + c * 28, cy: 360 + r * 28 });
    }
  }
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 6; c += 1) {
      dotCoords.push({ cx: 78 + c * 28, cy: 1742 + r * 28 });
    }
  }

  return (
    <div
      style={{
        width: '1080px',
        height: '1920px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: theme.bg,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: '138px 72px 156px',
        position: 'relative',
      }}
    >
      {/* Quarter concentric arcs + Dot-matrix grids + Line arches + Sparkles */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {/* Top-left concentric quarter arcs */}
        <circle cx="0" cy="0" r="140" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" />
        <circle cx="0" cy="0" r="210" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="2" />
        <circle cx="0" cy="0" r="280" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
        {/* Lower-right delicate arches */}
        <path d="M 790 1920 L 790 1240 A 130 130 0 0 1 1050 1240 L 1050 1920" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="2" />
        <path d="M 920 1920 L 920 1310 A 110 110 0 0 1 1140 1310" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.8" />
        {/* Crisp dot-matrix grids */}
        {dotCoords.map((d, idx) => (
          <circle key={idx} cx={d.cx} cy={d.cy} r="5.5" fill="rgba(255,255,255,0.6)" />
        ))}
        {/* Pop 4-point sparkles */}
        <path d="M 104 680 L 114 710 L 144 720 L 114 730 L 104 760 L 94 730 L 64 720 L 94 710 Z" fill={theme.secondaryAccent} />
        <path d="M 964 1060 L 972 1084 L 996 1092 L 972 1100 L 964 1124 L 956 1100 L 932 1092 L 956 1084 Z" fill="#ffffff" opacity="0.82" />
        <path d="M 884 1390 L 892 1412 L 914 1420 L 892 1428 L 884 1450 L 876 1428 L 854 1420 L 876 1412 Z" fill={theme.accent} />
      </svg>

      {/* Top GIANT VOTE Header */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '8px',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: '21px',
            fontWeight: 700,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: theme.secondaryAccent,
          }}
        >
          {eventTitle}
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: "'Barlow Condensed', sans-serif",
            fontSize: '158px',
            fontWeight: 700,
            lineHeight: 0.88,
            letterSpacing: '0.04em',
            color: theme.qrBg,
          }}
        >
          {voteWord}
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: displayFont,
            fontSize: `${scaledNameSize(contestantName, 74, theme.displayFont)}px`,
            fontWeight: 700,
            lineHeight: 1.0,
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
            color: theme.accent,
          }}
        >
          {contestantName}
        </div>
        {subtitle && (
          <div
            style={{
              display: 'flex',
              fontSize: '22px',
              fontWeight: 500,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: theme.muted,
              marginTop: '4px',
            }}
          >
            {subtitle}
          </div>
        )}
      </div>

      {/* Circular Portrait + Bold Overlapping 20-Point Starburst */}
      <div
        style={{
          display: 'flex',
          position: 'relative',
          width: '500px',
          height: '500px',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularPortrait
          photoUrl={photoUrl}
          initials={initials}
          name={contestantName}
          size={500}
          ringColor="#ffffff"
          ringWidth={12}
          innerBg={theme.frameBg}
          initialsColor={theme.accent}
          displayFont={displayFont}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '12px',
            left: '-82px',
            display: 'flex',
          }}
        >
          <StarburstBadge
            label={numLabel}
            locale={locale}
            fill={theme.secondaryAccent}
            textColor={theme.accentInk}
            size={212}
          />
        </div>
      </div>

      {/* Asymmetric Diagonal-Rounded Action Banner (Olivia Smith Ref 2) */}
      <div style={{ display: 'flex', width: '100%' }}>
        <CompactQrCard
          qr={qr}
          scanLabel={scanLabel}
          rateText={rateText}
          shortHost={shortHost}
          bg={theme.qrBg}
          ink={theme.qrInk}
          qrSize={164}
          radius="64px 16px 64px 16px"
        />
      </div>
    </div>
  );
}

/** Diagonal teardrop comet sweep layout for pop-starburst Square feeds (Emma Smith Ref 6). */
function renderPopStarburstSquare(
  theme: PosterThemeSpec,
  input: ContestantPosterInput,
  qr: ReturnType<typeof buildQrSvgData>,
): ReactElement {
  const { locale, eventTitle, contestantName, contestantNumber, category, city, pricePerVoteFcfa, photoUrl, shortHost } = input;
  const displayFont = displayFontStack(theme.displayFont);
  const numLabel = formatContestantNumber(contestantNumber, locale);
  const initials = initialsOf(contestantName);
  const voteWord = locale === 'fr' ? 'VOTEZ' : 'VOTE';
  const scanLabel = locale === 'fr' ? 'Scannez pour voter' : 'Scan to vote';
  const rateText = `${pricePerVoteFcfa} FCFA · MoMo / OM`;
  const subtitle = [category?.trim(), city?.trim()].filter(Boolean).join(' · ');

  return (
    <div
      style={{
        width: '1080px',
        height: '1080px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: theme.bg,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: '60px 60px',
        position: 'relative',
      }}
    >
      {/* Bold sweeping teardrop comet cradling the circular portrait */}
      <svg
        width="1080"
        height="1080"
        viewBox="0 0 1080 1080"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path
          d="M -120 1120 L -20 400 A 280 280 0 1 1 510 560 L 220 1120 Z"
          fill={theme.accent}
          opacity="0.96"
        />
      </svg>

      {/* Left Circular Portrait + Overlapping Starburst */}
      <div
        style={{
          display: 'flex',
          position: 'relative',
          width: '410px',
          height: '410px',
          alignItems: 'center',
          justifyContent: 'center',
          marginLeft: '8px',
        }}
      >
        <CircularPortrait
          photoUrl={photoUrl}
          initials={initials}
          name={contestantName}
          size={410}
          ringColor="#ffffff"
          ringWidth={10}
          innerBg={theme.frameBg}
          initialsColor={theme.accent}
          displayFont={displayFont}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-46px',
            right: '-18px',
            display: 'flex',
          }}
        >
          <StarburstBadge
            label={numLabel}
            locale={locale}
            fill={theme.secondaryAccent}
            textColor={theme.accentInk}
            size={154}
          />
        </div>
      </div>

      {/* Right Column */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '500px',
          height: '920px',
        }}
      >
        <div style={{ display: 'flex', fontSize: '18px', fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: theme.secondaryAccent }}>
          {eventTitle}
        </div>

        <BracketedVoteHeader
          voteWord={voteWord}
          name={contestantName}
          subtitle={subtitle}
          bracketColor={theme.accent}
          voteColor="#ffffff"
          nameColor={theme.ink}
          subColor={theme.secondaryAccent}
          displayFont={theme.displayFont}
          width={500}
          compact
        />

        <CompactQrCard
          qr={qr}
          scanLabel={scanLabel}
          rateText={rateText}
          shortHost={shortHost}
          bg={theme.qrBg}
          ink={theme.qrInk}
          qrSize={122}
          radius="38px 12px 38px 12px"
        />
      </div>
    </div>
  );
}

/* ============================================================================
 * ARCHITECTURE D — CURVED WAVE & LAUREL MEDALLION (church)
 * Inspired by Alica Silvia Ref 4
 * ============================================================================ */
function renderWaveMedallionStory(
  theme: PosterThemeSpec,
  input: ContestantPosterInput,
  qr: ReturnType<typeof buildQrSvgData>,
): ReactElement {
  const { locale, eventTitle, contestantName, contestantNumber, category, city, pricePerVoteFcfa, photoUrl, shortHost } = input;
  const displayFont = displayFontStack(theme.displayFont);
  const numLabel = formatContestantNumber(contestantNumber, locale);
  const initials = initialsOf(contestantName);
  const scanLabel = locale === 'fr' ? 'Scannez pour voter' : 'Scan to vote';
  const rateText =
    locale === 'fr'
      ? `${pricePerVoteFcfa.toLocaleString('fr-FR')} FCFA / vote · MTN MoMo · Orange Money`
      : `${pricePerVoteFcfa.toLocaleString('en-US')} FCFA / vote · MTN MoMo · Orange Money`;
  const subtitle = [category?.trim(), city?.trim()].filter(Boolean).join(' · ');

  return (
    <div
      style={{
        width: '1080px',
        height: '1920px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: theme.lightSurface,
        color: '#fffaf0',
        fontFamily: SANS_FONT,
        padding: '138px 72px 152px',
        position: 'relative',
      }}
    >
      {/* Graceful Curved Lower Sanctuary Wave + Concentric Laurel Ring + Flanking Stars */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path
          d="M 0 600 Q 140 560, 220 720 Q 340 990, 540 990 Q 740 990, 860 720 Q 940 560, 1080 600 L 1080 1920 L 0 1920 Z"
          fill={theme.darkBand}
        />
        {/* Double concentric medallion rings centered at (540, 680) */}
        <circle cx="540" cy="680" r="286" fill="none" stroke={theme.secondaryAccent} strokeWidth="3" opacity="0.72" />
        <circle cx="540" cy="680" r="268" fill="none" stroke={theme.secondaryAccent} strokeWidth="1.5" strokeDasharray="10 8" opacity="0.65" />
        <circle cx="540" cy="680" r="250" fill="none" stroke={theme.accent} strokeWidth="2.5" />
        {/* Delicate flanking stars */}
        <path d="M 192 520 l 5 14 l 14 5 l -14 5 l -5 14 l -5 -14 l -14 -5 l 14 -5 Z" fill={theme.secondaryAccent} opacity="0.76" />
        <path d="M 888 520 l 5 14 l 14 5 l -14 5 l -5 14 l -5 -14 l -14 -5 l 14 -5 Z" fill={theme.secondaryAccent} opacity="0.76" />
        <path d="M 244 432 l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 Z" fill={theme.accent} opacity="0.6" />
        <path d="M 836 432 l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 Z" fill={theme.accent} opacity="0.6" />
      </svg>

      {/* Upper Ivory Header */}
      <div
        style={{
          position: 'absolute',
          top: '138px',
          left: '72px',
          right: '72px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '14px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: '23px',
            fontWeight: 700,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: theme.darkBand,
          }}
        >
          {eventTitle}
        </div>
        <div style={{ display: 'flex', width: '96px', height: '2px', background: theme.secondaryAccent }} />
      </div>

      {/* Circular Portrait Mathematically Locked to Concentric Rings at (540, 680) */}
      <div
        style={{
          position: 'absolute',
          top: '456px',
          left: '316px',
          display: 'flex',
          width: '448px',
          height: '448px',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularPortrait
          photoUrl={photoUrl}
          initials={initials}
          name={contestantName}
          size={448}
          ringColor="#ffffff"
          ringWidth={12}
          innerBg="#efe6d6"
          initialsColor={theme.accent}
          displayFont={displayFont}
        />

        {/* Overlapping Circular Ivory & Gold "✓ No. XX" Medallion painted LAST on top */}
        <div
          style={{
            position: 'absolute',
            bottom: '-62px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: '148px',
            height: '148px',
            borderRadius: '999px',
            background: '#fffdf8',
            border: `6px solid ${theme.darkBand}`,
            boxShadow: '0 14px 30px rgba(0,0,0,0.34)',
            gap: '2px',
          }}
        >
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={theme.secondaryAccent} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <div
            style={{
              display: 'flex',
              fontSize: '20px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: theme.darkBand,
            }}
          >
            {numLabel}
          </div>
        </div>
      </div>

      {/* Rich Lower Sanctuary Wave Typography + QR Card */}
      <div
        style={{
          position: 'absolute',
          top: '1052px',
          left: '72px',
          right: '72px',
          bottom: '164px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '26px',
              fontWeight: 700,
              letterSpacing: '0.28em',
              textTransform: 'uppercase',
              color: theme.secondaryAccent,
            }}
          >
            {locale === 'fr' ? 'VOTEZ POUR' : 'VOTE FOR'}
          </div>
          <div
            style={{
              display: 'flex',
              fontFamily: displayFont,
              fontSize: `${scaledNameSize(contestantName, 92, theme.displayFont)}px`,
              fontWeight: 700,
              lineHeight: 1.02,
              color: '#fffaf0',
            }}
          >
            {contestantName}
          </div>
          {subtitle && (
            <div
              style={{
                display: 'flex',
                fontSize: '25px',
                fontWeight: 500,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: '#e6dcc8',
                marginTop: '4px',
              }}
            >
              {subtitle}
            </div>
          )}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '20px',
              marginTop: '20px',
            }}
          >
            <div style={{ display: 'flex', width: '92px', height: '1.5px', background: theme.secondaryAccent, opacity: 0.65 }} />
            <svg width="26" height="26" viewBox="0 0 24 24" fill={theme.secondaryAccent} opacity="0.88">
              <path d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z" />
            </svg>
            <div style={{ display: 'flex', width: '92px', height: '1.5px', background: theme.secondaryAccent, opacity: 0.65 }} />
          </div>
        </div>

        <CompactQrCard
          qr={qr}
          scanLabel={scanLabel}
          rateText={rateText}
          shortHost={shortHost}
          bg="#fffdf8"
          ink={theme.darkBand}
          qrSize={164}
        />
      </div>
    </div>
  );
}

/**
 * Main dispatcher rendering 4 genuinely distinct, reference-inspired poster architectures
 * across VotezNow's 7 event themes. Strictly uses font weights 500 & 700.
 */
export function renderContestantPosterElement(
  input: ContestantPosterInput,
): ReactElement {
  const theme = POSTER_THEMES[input.template] ?? POSTER_THEMES.royal;
  const qr = buildQrSvgData(input.voteUrl);

  if (input.format === 'square') {
    if (theme.layoutStyle === 'pop-starburst') {
      return renderPopStarburstSquare(theme, input, qr);
    }
    return renderRibbonBracketSquare(theme, input, qr);
  }

  switch (theme.layoutStyle) {
    case 'split-ballot':
      return renderSplitBallotStory(theme, input, qr);
    case 'pop-starburst':
      return renderPopStarburstStory(theme, input, qr);
    case 'wave-medallion':
      return renderWaveMedallionStory(theme, input, qr);
    case 'ribbon-bracket':
    default:
      return renderRibbonBracketStory(theme, input, qr);
  }
}
