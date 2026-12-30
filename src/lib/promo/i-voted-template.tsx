import React, { type ReactElement } from 'react';
import { sanitizeVoterDisplayName } from '@/lib/promo/captions';
import { IVOTED_SIGNATURE_THEME } from '@/lib/promo/i-voted-themes';
import { KrenuxPromoCredit } from '@/lib/promo/krenux-badge';
import { buildQrSvgData } from '@/lib/promo/qr-svg';
import { formatContestantNumber } from '@/lib/utils/ranking';

export interface IVotedCardInput {
  locale: 'en' | 'fr';
  eventTitle: string;
  voterName?: string | null;
  contestantName: string;
  contestantNumber: string;
  category?: string | null;
  city?: string | null;
  votes: number;
  showVotes?: boolean;
  photoUrl?: string | null;
  voteUrl: string;
  shortHost: string;
}

const SANS_FONT = "'DM Sans', sans-serif";
const DISPLAY_FONT = "'Playfair Display', serif";

function initialsOf(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'VZ'
  );
}

function voterNameFontSize(name: string): number {
  const len = name.trim().length;
  if (len <= 14) return 56;
  if (len <= 21) return 48;
  if (len <= 29) return 42;
  return 38;
}

function contestantNameFontSize(name: string): number {
  const len = name.trim().length;
  if (len <= 14) return 48;
  if (len <= 22) return 42;
  return 36;
}

/** Symmetrical scalloped gold foil seal path. */
function buildScallopPath(cx: number, cy: number, outerR: number, innerR: number, lobes = 18): string {
  const pts: string[] = [];
  const total = lobes * 2;
  for (let i = 0; i < total; i += 1) {
    const angle = (Math.PI * 2 * i) / total - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${i === 0 ? 'M' : 'L'}${(cx + Math.cos(angle) * r).toFixed(1)} ${(cy + Math.sin(angle) * r).toFixed(1)}`);
  }
  return `${pts.join(' ')} Z`;
}

const CORNER_SEAL_PATH = buildScallopPath(46, 46, 42, 36, 18);

function GoldStampSealSvg() {
  const theme = IVOTED_SIGNATURE_THEME;
  return (
    <svg width="92" height="92" viewBox="0 0 92 92">
      <path d={CORNER_SEAL_PATH} fill={theme.gold} />
      <circle
        cx="46"
        cy="46"
        r="30"
        fill="none"
        stroke="rgba(255,253,248,0.68)"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <path
        d="M 33 47 L 42 56 L 60 37"
        fill="none"
        stroke="#fffdf8"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BrushUnderlineSvg() {
  const theme = IVOTED_SIGNATURE_THEME;
  return (
    <svg width="290" height="22" viewBox="0 0 290 22">
      <path
        d="M 10 15 C 66 5, 164 4, 280 11 C 216 12, 118 15, 22 19 Z"
        fill={theme.goldBright}
        opacity="0.82"
      />
      <path
        d="M 44 19 C 110 12, 194 11, 266 15 C 194 16, 120 19, 58 21 Z"
        fill={theme.gold}
        opacity="0.65"
      />
    </svg>
  );
}

function renderStarburst({
  keyPrefix,
  cx,
  cy,
  outerR,
  innerR,
  rays,
  color,
  opacity = 0.72,
}: {
  keyPrefix: string;
  cx: number;
  cy: number;
  outerR: number;
  innerR: number;
  rays: number;
  color: string;
  opacity?: number;
}): ReactElement {
  const elements: ReactElement[] = [];
  for (let i = 0; i < rays; i += 1) {
    const angle = (Math.PI * 2 * i) / rays;
    const x1 = cx + Math.cos(angle) * innerR;
    const y1 = cy + Math.sin(angle) * innerR;
    const x2 = cx + Math.cos(angle) * outerR;
    const y2 = cy + Math.sin(angle) * outerR;
    elements.push(
      <line
        key={`${keyPrefix}-l-${i}`}
        x1={x1.toFixed(1)}
        y1={y1.toFixed(1)}
        x2={x2.toFixed(1)}
        y2={y2.toFixed(1)}
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity={opacity}
      />,
    );
    if (i % 2 === 0) {
      const dx = cx + Math.cos(angle) * (outerR + 10);
      const dy = cy + Math.sin(angle) * (outerR + 10);
      elements.push(
        <circle
          key={`${keyPrefix}-d-${i}`}
          cx={dx.toFixed(1)}
          cy={dy.toFixed(1)}
          r="3.2"
          fill={color}
          opacity={opacity * 0.85}
        />,
      );
    }
  }
  return <g key={keyPrefix}>{elements}</g>;
}

function CelebrationCanvasIllustration() {
  const theme = IVOTED_SIGNATURE_THEME;
  return (
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      style={{ position: 'absolute', top: 0, left: 0 }}
    >
      {/* Sweeping organic watercolor brush strokes behind top-left and bottom-right */}
      <path
        d="M -40 210 C 88 92, 238 40, 388 18 C 306 94, 152 178, -22 308 Z"
        fill={theme.goldBright}
        opacity="0.22"
      />
      <path
        d="M -20 340 C 110 232, 224 176, 326 146 C 240 218, 126 300, -14 408 Z"
        fill={theme.emeraldAccent}
        opacity="0.09"
      />
      <path
        d="M 1110 1630 C 986 1742, 822 1824, 678 1872 C 770 1790, 926 1692, 1094 1546 Z"
        fill={theme.goldBright}
        opacity="0.2"
      />
      <path
        d="M 1104 1744 C 984 1826, 868 1876, 756 1906 C 858 1838, 974 1762, 1098 1664 Z"
        fill={theme.coral}
        opacity="0.11"
      />

      {/* Luminous bokeh light rings & soft circles */}
      <circle cx="118" cy="158" r="56" fill="#fffdf8" opacity="0.26" />
      <circle cx="962" cy="240" r="46" fill="#fffdf8" opacity="0.22" />
      <circle cx="932" cy="142" r="24" fill="none" stroke={theme.goldBright} strokeWidth="2.5" opacity="0.34" />
      <circle cx="88" cy="1760" r="52" fill="#fffdf8" opacity="0.24" />
      <circle cx="176" cy="1832" r="22" fill="none" stroke={theme.emeraldAccent} strokeWidth="2" opacity="0.2" />
      <circle cx="972" cy="1712" r="40" fill="#fffdf8" opacity="0.24" />
      <circle cx="1028" cy="760" r="18" fill={theme.goldBright} opacity="0.22" />
      <circle cx="48" cy="1120" r="22" fill={theme.coral} opacity="0.14" />
      <circle cx="1018" cy="1210" r="30" fill="none" stroke={theme.gold} strokeWidth="2" opacity="0.22" />
      <circle cx="62" cy="560" r="15" fill="none" stroke={theme.emeraldAccent} strokeWidth="2" opacity="0.18" />

      {/* Celebratory firework starbursts (intrinsic SVG elements only for Satori) */}
      {renderStarburst({ keyPrefix: 'sb1', cx: 148, cy: 136, outerR: 44, innerR: 18, rays: 10, color: theme.gold, opacity: 0.62 })}
      {renderStarburst({ keyPrefix: 'sb2', cx: 948, cy: 176, outerR: 36, innerR: 14, rays: 8, color: theme.coral, opacity: 0.56 })}
      {renderStarburst({ keyPrefix: 'sb3', cx: 928, cy: 1778, outerR: 44, innerR: 18, rays: 10, color: theme.gold, opacity: 0.6 })}
      {renderStarburst({ keyPrefix: 'sb4', cx: 126, cy: 1794, outerR: 30, innerR: 12, rays: 8, color: theme.emeraldAccent, opacity: 0.44 })}

      {/* Curving festive confetti streamers */}
      <path
        d="M 284 72 C 306 96, 336 86, 356 108"
        fill="none"
        stroke={theme.coral}
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.58"
      />
      <path
        d="M 738 96 C 756 70, 792 80, 816 58"
        fill="none"
        stroke={theme.emeraldAccent}
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.46"
      />
      <path
        d="M 286 1848 C 314 1824, 344 1842, 372 1816"
        fill="none"
        stroke={theme.gold}
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.62"
      />
      <path
        d="M 702 1834 C 734 1812, 760 1836, 788 1806"
        fill="none"
        stroke={theme.coral}
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.54"
      />

      {/* Crisp floating foil confetti rectangles & tilted dashes */}
      <rect x="444" y="64" width="22" height="9" rx="3" transform="rotate(-24 444 64)" fill={theme.gold} opacity="0.66" />
      <rect x="598" y="82" width="18" height="8" rx="3" transform="rotate(32 598 82)" fill={theme.coral} opacity="0.58" />
      <rect x="668" y="54" width="14" height="7" rx="2" transform="rotate(-14 668 54)" fill={theme.emeraldAccent} opacity="0.44" />
      <rect x="492" y="1836" width="20" height="8" rx="3" transform="rotate(18 492 1836)" fill={theme.emeraldAccent} opacity="0.48" />
      <rect x="606" y="1848" width="22" height="8" rx="3" transform="rotate(-28 606 1848)" fill={theme.gold} opacity="0.66" />
      <rect x="40" y="790" width="16" height="7" rx="2" transform="rotate(42 40 790)" fill={theme.gold} opacity="0.55" />
      <rect x="1024" y="990" width="16" height="7" rx="2" transform="rotate(-38 1024 990)" fill={theme.coral} opacity="0.5" />

      {/* Delicate 4-point sparkles */}
      <path d="M 380 116 L 385 130 L 399 135 L 385 140 L 380 154 L 375 140 L 361 135 L 375 130 Z" fill={theme.gold} opacity="0.72" />
      <path d="M 862 114 L 866 125 L 877 129 L 866 133 L 862 144 L 858 133 L 847 129 L 858 125 Z" fill={theme.goldBright} opacity="0.78" />
      <path d="M 222 1826 L 227 1840 L 241 1845 L 227 1850 L 222 1864 L 217 1850 L 203 1845 L 217 1840 Z" fill={theme.coral} opacity="0.64" />
      <path d="M 818 1826 L 823 1840 L 837 1845 L 823 1850 L 818 1864 L 813 1850 L 799 1845 L 813 1840 Z" fill={theme.gold} opacity="0.7" />
    </svg>
  );
}

/**
 * Single iconic, handcrafted 1080x1920 "I Voted" Keepsake Ticket PNG.
 * Zero generic top pills — celebrates voters with sweeping brush strokes, glowing bokeh,
 * starburst fireworks, confetti streamers, and an overlapping gold corner stamp seal.
 * Never displays sensitive voter data (phone, email, or amount paid in FCFA).
 */
export function renderIVotedCardElement(input: IVotedCardInput): ReactElement {
  const {
    locale,
    eventTitle,
    voterName,
    contestantName,
    contestantNumber,
    category,
    city,
    votes,
    showVotes = true,
    photoUrl,
    voteUrl,
    shortHost,
  } = input;

  const theme = IVOTED_SIGNATURE_THEME;
  const width = 1080;
  const height = 1920;
  const numberLabel = formatContestantNumber(contestantNumber, locale);
  const initials = initialsOf(contestantName);
  const qr = buildQrSvgData(voteUrl);

  const safeVoter = sanitizeVoterDisplayName(voterName);
  const displayVoterName =
    safeVoter || (locale === 'fr' ? 'Électeur Officiel' : 'Official Voter');
  const firstName = contestantName.split(' ')[0] || contestantName;
  const hasVoteCount = showVotes && Number.isFinite(votes) && votes > 0;
  const voteCount = hasVoteCount ? Math.round(votes) : 0;

  const heroTitle = locale === 'fr' ? "J'ai voté !" : 'I Voted!';
  const verifiedStamp =
    locale === 'fr'
      ? hasVoteCount
        ? `+${voteCount} ${voteCount === 1 ? 'VOTE VÉRIFIÉ' : 'VOTES VÉRIFIÉS'}`
        : 'VOTE VÉRIFIÉ'
      : hasVoteCount
        ? `+${voteCount} VERIFIED ${voteCount === 1 ? 'VOTE' : 'VOTES'}`
        : 'VERIFIED VOTE';
  const bridgeText = locale === 'fr' ? 'a soutenu' : 'supported';
  const scanHeadline =
    locale === 'fr'
      ? 'Chaque vote compte — ajoute le tien !'
      : 'Every vote counts — add yours!';
  const scanSub =
    locale === 'fr'
      ? `Soutiens ${firstName} · MTN MoMo · Orange Money`
      : `Support ${firstName} · MTN MoMo · Orange Money`;
  const subtitle = [category?.trim(), city?.trim()].filter(Boolean).join(' · ');

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: theme.backdrop,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: '150px 92px 166px',
        position: 'relative',
      }}
    >
      {/* Layered soft glowing bokeh orbs */}
      <div
        style={{
          position: 'absolute',
          top: '-120px',
          left: '-110px',
          width: '720px',
          height: '720px',
          backgroundImage: theme.bokehGold,
          display: 'flex',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: '360px',
          right: '-180px',
          width: '680px',
          height: '680px',
          backgroundImage: theme.bokehEmerald,
          display: 'flex',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-140px',
          left: '160px',
          width: '760px',
          height: '760px',
          backgroundImage: theme.bokehCoral,
          display: 'flex',
        }}
      />

      <CelebrationCanvasIllustration />

      {/* Floating Perforated Collector's Ticket */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '896px',
          background: theme.ticketBg,
          borderRadius: '38px',
          border: `2px solid ${theme.ticketBorder}`,
          boxShadow: '0 36px 84px rgba(11,53,41,0.14), 0 8px 24px rgba(11,53,41,0.06)',
          position: 'relative',
          overflow: 'visible',
        }}
      >
        {/* Top Keepsake Body */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '50px 48px 36px',
            gap: '24px',
          }}
        >
          {/* Editorial Celebration Masthead — ZERO Pills! */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: '19px',
                fontWeight: 700,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: theme.muted,
                textAlign: 'center',
                maxWidth: '760px',
              }}
            >
              {eventTitle}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  fontFamily: DISPLAY_FONT,
                  fontSize: '82px',
                  fontWeight: 700,
                  lineHeight: 1.0,
                  letterSpacing: '-0.03em',
                  color: theme.ink,
                }}
              >
                {heroTitle}
              </div>
              <BrushUnderlineSvg />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginTop: '6px',
                fontSize: '18px',
                fontWeight: 700,
                letterSpacing: '0.2em',
                color: theme.gold,
              }}
            >
              <div
                style={{
                  width: '7px',
                  height: '7px',
                  background: theme.gold,
                  transform: 'rotate(45deg)',
                  display: 'flex',
                }}
              />
              <div style={{ display: 'flex' }}>{verifiedStamp}</div>
              <div
                style={{
                  width: '7px',
                  height: '7px',
                  background: theme.gold,
                  transform: 'rotate(45deg)',
                  display: 'flex',
                }}
              />
            </div>
          </div>

          {/* Voter Name & Human Bridge */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '100%',
              gap: '10px',
              marginTop: '2px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontFamily: DISPLAY_FONT,
                fontSize: `${voterNameFontSize(displayVoterName)}px`,
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: '-0.02em',
                color: theme.ink,
                textAlign: 'center',
                maxWidth: '790px',
              }}
            >
              {displayVoterName}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                gap: '16px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexShrink: 0,
                  width: '42px',
                  height: '2px',
                  background: theme.gold,
                  opacity: 0.45,
                }}
              />
              <div
                style={{
                  display: 'flex',
                  flexShrink: 0,
                  fontSize: '18px',
                  fontWeight: 700,
                  letterSpacing: '0.22em',
                  textTransform: 'uppercase',
                  color: theme.muted,
                  whiteSpace: 'nowrap',
                }}
              >
                {bridgeText}
              </div>
              <div
                style={{
                  display: 'flex',
                  flexShrink: 0,
                  width: '42px',
                  height: '2px',
                  background: theme.gold,
                  opacity: 0.45,
                }}
              />
            </div>
          </div>

            {/* Gallery-Matted Portrait Frame + Overlapping Gold Starburst Checkmark Seal */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              background: theme.portraitFrameBg,
              border: `1.5px solid ${theme.portraitBorder}`,
              borderRadius: '28px',
              padding: '14px 14px 20px',
              boxShadow: '0 16px 38px rgba(11,53,41,0.1)',
              gap: '14px',
              position: 'relative',
              marginTop: '6px',
            }}
          >
            <div
              style={{
                display: 'flex',
                position: 'relative',
                width: '416px',
                height: '462px',
                borderRadius: '18px',
                overflow: 'hidden',
                background: '#ede4d2',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl}
                  alt={contestantName}
                  width={416}
                  height={462}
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
                    width: '216px',
                    height: '216px',
                    borderRadius: '999px',
                    background: '#fffdf8',
                    border: `2px solid ${theme.portraitBorder}`,
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: DISPLAY_FONT,
                    fontSize: '92px',
                    fontWeight: 700,
                    color: theme.ink,
                    marginBottom: '20px',
                  }}
                >
                  {initials}
                </div>
              )}

              {photoUrl && (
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

              {/* Crisp editorial soft-cornered contestant number tag */}
              <div
                style={{
                  position: 'absolute',
                  bottom: '18px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: theme.ink,
                  color: '#fffdf8',
                  border: `1.5px solid ${theme.goldBright}`,
                  padding: '8px 22px',
                  borderRadius: '10px',
                  fontSize: '22px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.28)',
                }}
              >
                {numberLabel}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px',
                padding: '0 14px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  fontFamily: DISPLAY_FONT,
                  fontSize: `${contestantNameFontSize(contestantName)}px`,
                  fontWeight: 700,
                  lineHeight: 1.06,
                  letterSpacing: '-0.02em',
                  color: theme.ink,
                  textAlign: 'center',
                }}
              >
                {contestantName}
              </div>
              {subtitle && (
                <div
                  style={{
                    display: 'flex',
                    fontSize: '18px',
                    fontWeight: 500,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: theme.muted,
                  }}
                >
                  {subtitle}
                </div>
              )}
            </div>

            {/* Overlapping gold foil starburst seal (rendered last so Satori paints it on top) */}
            <div
              style={{
                position: 'absolute',
                top: '-30px',
                right: '-30px',
                display: 'flex',
              }}
            >
              <GoldStampSealSvg />
            </div>
          </div>
        </div>

        {/* Tactile Perforated Tear Line */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            position: 'relative',
            width: '100%',
            height: '52px',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '-26px',
              top: '0px',
              width: '52px',
              height: '52px',
              borderRadius: '999px',
              background: theme.notchColor,
              border: `2px solid ${theme.ticketBorder}`,
              display: 'flex',
            }}
          />
          <div
            style={{
              width: '100%',
              margin: '0 34px',
              borderTop: `3px dashed ${theme.ticketDivider}`,
              display: 'flex',
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: '-26px',
              top: '0px',
              width: '52px',
              height: '52px',
              borderRadius: '999px',
              background: theme.notchColor,
              border: `2px solid ${theme.ticketBorder}`,
              display: 'flex',
            }}
          />
        </div>

        {/* Encouraging Viral QR Ticket Stub */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 46px 40px',
            gap: '28px',
          }}
        >
          <div
            style={{
              display: 'flex',
              width: '160px',
              height: '160px',
              padding: '10px',
              borderRadius: '18px',
              background: '#ffffff',
              border: `1.5px solid ${theme.portraitBorder}`,
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg
              viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
              width={140}
              height={140}
            >
              <rect
                x="0"
                y="0"
                width={qr.viewBoxSize}
                height={qr.viewBoxSize}
                fill="#ffffff"
              />
              <path d={qr.path} fill={theme.ink} />
            </svg>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              flex: 1,
              gap: '8px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: '30px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                lineHeight: 1.15,
                color: theme.ink,
              }}
            >
              {scanHeadline}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: '19px',
                fontWeight: 500,
                color: theme.muted,
                lineHeight: 1.32,
              }}
            >
              {scanSub}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                marginTop: '4px',
                width: '100%',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  fontSize: '18px',
                  fontWeight: 700,
                  color: theme.gold,
                  letterSpacing: '0.04em',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                }}
              >
                {`${shortHost} · VotezNow`}
              </div>
              <KrenuxPromoCredit
                size={18}
                variant="light"
                label="krenux.com"
                color={theme.muted}
                fontSize={15}
                clipId="krenux-ivoted"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
