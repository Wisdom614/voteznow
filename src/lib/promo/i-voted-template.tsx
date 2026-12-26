import type { ReactElement } from 'react';
import { sanitizeVoterDisplayName } from '@/lib/promo/captions';
import {
  IVOTED_THEMES,
  parseIVotedStyle,
  type IVotedIllustrationKind,
  type IVotedStyleKey,
} from '@/lib/promo/i-voted-themes';
import { buildQrSvgData } from '@/lib/promo/qr-svg';
import { formatContestantNumber } from '@/lib/utils/ranking';
import type { EventTemplateKey } from '@/types/domain';

export interface IVotedCardInput {
  template: EventTemplateKey;
  styleKey?: IVotedStyleKey;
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
  if (len <= 14) return 64;
  if (len <= 21) return 56;
  if (len <= 29) return 48;
  return 42;
}

function contestantNameFontSize(name: string): number {
  const len = name.trim().length;
  if (len <= 14) return 52;
  if (len <= 22) return 44;
  return 38;
}

/** Mathematically symmetrical 16-lobe scalloped rosette seal path. */
function buildScallopPath(cx: number, cy: number, outerR: number, innerR: number, lobes = 16): string {
  const points: string[] = [];
  const total = lobes * 2;
  for (let i = 0; i < total; i += 1) {
    const angle = (Math.PI * 2 * i) / total - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = (cx + Math.cos(angle) * r).toFixed(1);
    const y = (cy + Math.sin(angle) * r).toFixed(1);
    points.push(`${i === 0 ? 'M' : 'L'}${x} ${y}`);
  }
  return `${points.join(' ')} Z`;
}

function RosetteSealSvg({
  fill,
  innerStroke,
  ink,
  size = 108,
}: {
  fill: string;
  innerStroke: string;
  ink: string;
  size?: number;
}) {
  const scallop = buildScallopPath(56, 48, 42, 35, 16);
  return (
    <svg width={size} height={Math.round(size * 1.12)} viewBox="0 0 112 126">
      {/* Twin V-cut award ribbon tails */}
      <path d="M 38 74 L 22 120 L 42 110 L 52 122 L 56 80 Z" fill={fill} opacity="0.82" />
      <path d="M 74 74 L 90 120 L 70 110 L 60 122 L 56 80 Z" fill={fill} opacity="0.92" />
      {/* Scalloped die-cut seal */}
      <path d={scallop} fill={fill} />
      <circle
        cx="56"
        cy="48"
        r="27"
        fill="none"
        stroke={innerStroke}
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <path
        d="M 43 49 L 52 58 L 70 39"
        fill="none"
        stroke={ink}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IVotedSoftIllustration({
  kind,
  primary,
  secondary,
  sparkle,
}: {
  kind: IVotedIllustrationKind;
  primary: string;
  secondary: string;
  sparkle: string;
}) {
  return (
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      style={{ position: 'absolute', top: 0, left: 0 }}
    >
      {/* Top-left delicate botanical sprig */}
      <path
        d="M -20 260 C 40 200, 120 120, 210 24"
        fill="none"
        stroke={primary}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <ellipse cx="48" cy="182" rx="44" ry="20" transform="rotate(-52 48 182)" fill={primary} />
      <ellipse cx="106" cy="158" rx="40" ry="18" transform="rotate(14 106 158)" fill={secondary} />
      <ellipse cx="118" cy="96" rx="42" ry="18" transform="rotate(-58 118 96)" fill={secondary} />
      <ellipse cx="176" cy="76" rx="34" ry="15" transform="rotate(12 176 76)" fill={primary} />
      <ellipse cx="22" cy="112" rx="32" ry="14" transform="rotate(-24 22 112)" fill={secondary} />

      {/* Top-right curling ribbon + floating petals */}
      <path
        d="M 1100 180 C 990 150, 920 240, 975 310 C 1020 365, 1080 340, 1098 300"
        fill="none"
        stroke={primary}
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.72"
      />
      <ellipse cx="950" cy="118" rx="34" ry="15" transform="rotate(34 950 118)" fill={secondary} />
      <ellipse cx="1012" cy="84" rx="28" ry="12" transform="rotate(-20 1012 84)" fill={primary} />

      {/* Bottom-right botanical sprig mirror */}
      <path
        d="M 1100 1640 C 1030 1710, 945 1790, 860 1898"
        fill="none"
        stroke={secondary}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <ellipse cx="1028" cy="1712" rx="46" ry="20" transform="rotate(128 1028 1712)" fill={secondary} />
      <ellipse cx="964" cy="1742" rx="42" ry="18" transform="rotate(-168 964 1742)" fill={primary} />
      <ellipse cx="946" cy="1804" rx="42" ry="18" transform="rotate(122 946 1804)" fill={primary} />
      <ellipse cx="892" cy="1834" rx="36" ry="15" transform="rotate(-172 892 1834)" fill={secondary} />

      {/* Bottom-left soft ribbon curl + leaf */}
      <path
        d="M -20 1740 C 90 1720, 155 1620, 92 1560 C 48 1520, 4 1555, -18 1595"
        fill="none"
        stroke={primary}
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.7"
      />
      <ellipse cx="122" cy="1826" rx="38" ry="16" transform="rotate(-28 122 1826)" fill={primary} />
      <ellipse cx="64" cy="1862" rx="30" ry="13" transform="rotate(18 64 1862)" fill={secondary} />

      {/* Distinct subtle skin flourish */}
      {kind === 'sunlit' && (
        <g opacity="0.45">
          <line x1="540" y1="22" x2="540" y2="96" stroke={sparkle} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="472" y1="36" x2="498" y2="98" stroke={sparkle} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="608" y1="36" x2="582" y2="98" stroke={sparkle} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {kind === 'laurel' && (
        <g opacity="0.42">
          <ellipse cx="38" cy="960" rx="28" ry="12" transform="rotate(-48 38 960)" fill={secondary} />
          <ellipse cx="42" cy="1018" rx="26" ry="11" transform="rotate(24 42 1018)" fill={primary} />
          <ellipse cx="1042" cy="960" rx="28" ry="12" transform="rotate(48 1042 960)" fill={secondary} />
          <ellipse cx="1038" cy="1018" rx="26" ry="11" transform="rotate(-24 1038 1018)" fill={primary} />
        </g>
      )}
      {kind === 'aurora' && (
        <g opacity="0.48">
          <circle cx="88" cy="540" r="14" fill={sparkle} />
          <circle cx="1008" cy="1380" r="12" fill={primary} />
          <path d="M 992 520 Q 1020 490 1054 510" fill="none" stroke={sparkle} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* Gentle 4-point celebration sparkles & confetti dots in outer margins */}
      <path d="M 272 86 L 278 104 L 296 110 L 278 116 L 272 134 L 266 116 L 248 110 L 266 104 Z" fill={sparkle} opacity="0.82" />
      <path d="M 852 198 L 857 212 L 871 217 L 857 222 L 852 236 L 847 222 L 833 217 L 847 212 Z" fill={sparkle} opacity="0.72" />
      <path d="M 218 1786 L 224 1802 L 240 1808 L 224 1814 L 218 1830 L 212 1814 L 196 1808 L 212 1802 Z" fill={sparkle} opacity="0.78" />
      <path d="M 810 1812 L 814 1824 L 826 1828 L 814 1832 L 810 1844 L 806 1832 L 794 1828 L 806 1824 Z" fill={sparkle} opacity="0.68" />
      <circle cx="1028" cy="640" r="7" fill={sparkle} opacity="0.55" />
      <circle cx="52" cy="1280" r="8" fill={sparkle} opacity="0.5" />
      <circle cx="384" cy="72" r="5" fill={primary} opacity="0.7" />
      <circle cx="718" cy="1842" r="6" fill={secondary} opacity="0.7" />
      <circle cx="62" cy="410" r="6" fill={secondary} opacity="0.62" />
      <circle cx="1018" cy="1180" r="5" fill={primary} opacity="0.6" />
    </svg>
  );
}

/**
 * Pure server-safe JSX template for the joyful 1080x1920 "I Voted" Keepsake Ticket PNG.
 * Never exposes sensitive voter data (phone, email, or amount paid in FCFA).
 * Strictly uses font weights 500 and 700 matching bundled SIL-OFL WOFF fonts.
 */
export function renderIVotedCardElement(input: IVotedCardInput): ReactElement {
  const {
    template,
    styleKey,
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

  const resolvedStyle = parseIVotedStyle(styleKey, template);
  const theme = IVOTED_THEMES[resolvedStyle];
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

  const sealPillText =
    locale === 'fr'
      ? hasVoteCount
        ? `J'AI VOTÉ · +${voteCount} ${voteCount === 1 ? 'VOTE' : 'VOTES'}`
        : "VOTE VÉRIFIÉ · J'AI VOTÉ"
      : hasVoteCount
        ? `I VOTED · +${voteCount} ${voteCount === 1 ? 'VOTE' : 'VOTES'}`
        : 'VERIFIED VOTE · I VOTED';

  const bridgeText = locale === 'fr' ? 'vient de voter pour' : 'just voted for';
  const scanHeadline =
    locale === 'fr' ? 'À ton tour — scanne pour voter' : 'Your turn — scan to vote';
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
        padding: '152px 92px 168px',
        position: 'relative',
      }}
    >
      {/* Soft watercolor ambient orbs */}
      <div
        style={{
          position: 'absolute',
          top: '-140px',
          left: '-140px',
          width: '760px',
          height: '760px',
          backgroundImage: theme.orbA,
          display: 'flex',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-160px',
          right: '-140px',
          width: '820px',
          height: '820px',
          backgroundImage: theme.orbB,
          display: 'flex',
        }}
      />

      {/* Code-drawn botanical sprigs, ribbons, and sparkle flourishes */}
      <IVotedSoftIllustration
        kind={theme.illustrationKind}
        primary={theme.botanicalPrimary}
        secondary={theme.botanicalSecondary}
        sparkle={theme.sparkleColor}
      />

      {/* Floating Perforated Collector's Keepsake Ticket */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '896px',
          background: theme.ticketBg,
          borderRadius: '40px',
          border: `2px solid ${theme.ticketBorder}`,
          boxShadow: '0 34px 80px rgba(34,20,30,0.13), 0 8px 24px rgba(34,20,30,0.06)',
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
            padding: '44px 48px 36px',
            gap: '24px',
          }}
        >
          {/* Die-Cut Scalloped Rosette Award Seal */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <RosetteSealSvg
              fill={theme.sealFill}
              innerStroke={theme.sealInner}
              ink={theme.sealInk}
              size={104}
            />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: theme.accentSoft,
                color: theme.accent,
                padding: '10px 26px',
                borderRadius: '999px',
                fontSize: '21px',
                fontWeight: 700,
                letterSpacing: '0.14em',
              }}
            >
              <div style={{ display: 'flex' }}>{sealPillText}</div>
            </div>

            <div
              style={{
                display: 'flex',
                fontSize: '20px',
                fontWeight: 700,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: theme.muted,
                textAlign: 'center',
                maxWidth: '760px',
              }}
            >
              {eventTitle}
            </div>
          </div>

          {/* Warm Editorial Voter Name */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '100%',
              gap: '12px',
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
                gap: '18px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexShrink: 0,
                  width: '46px',
                  height: '2px',
                  background: theme.accent,
                  opacity: 0.45,
                }}
              />
              <div
                style={{
                  display: 'flex',
                  flexShrink: 0,
                  fontSize: '19px',
                  fontWeight: 700,
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  color: theme.accent,
                  whiteSpace: 'nowrap',
                }}
              >
                {bridgeText}
              </div>
              <div
                style={{
                  display: 'flex',
                  flexShrink: 0,
                  width: '46px',
                  height: '2px',
                  background: theme.accent,
                  opacity: 0.45,
                }}
              />
            </div>
          </div>

          {/* Polaroid / Editorial Portrait Mat Showcase */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              background: theme.portraitFrameBg,
              border: `1.5px solid ${theme.portraitBorder}`,
              borderRadius: '30px',
              padding: '14px 14px 20px',
              boxShadow: '0 14px 36px rgba(34,20,30,0.08)',
              gap: '14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                position: 'relative',
                width: '416px',
                height: '466px',
                borderRadius: '20px',
                overflow: 'hidden',
                background: theme.accentSoft,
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
                  height={466}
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
                    width: '220px',
                    height: '220px',
                    borderRadius: '999px',
                    background: '#ffffff',
                    border: `2px solid ${theme.portraitBorder}`,
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: DISPLAY_FONT,
                    fontSize: '96px',
                    fontWeight: 700,
                    color: theme.accent,
                    marginBottom: '22px',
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

              <div
                style={{
                  position: 'absolute',
                  bottom: '18px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: theme.accent,
                  color: theme.accentInk,
                  padding: '8px 24px',
                  borderRadius: '999px',
                  fontSize: '23px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  boxShadow: '0 6px 18px rgba(0,0,0,0.2)',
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
                    fontSize: '19px',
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
          </div>
        </div>

        {/* Tactile Perforated Tear Line with Side Punch-Out Notches */}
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

        {/* Lower Ticket Stub — Crisp Vector QR Action Row */}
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
              width: '164px',
              height: '164px',
              padding: '10px',
              borderRadius: '20px',
              background: '#ffffff',
              border: `1.5px solid ${theme.portraitBorder}`,
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg
              viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
              width={144}
              height={144}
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
                fontSize: '32px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                lineHeight: 1.12,
                color: theme.ink,
              }}
            >
              {scanHeadline}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: '20px',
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
                fontSize: '18px',
                fontWeight: 700,
                color: theme.accent,
                letterSpacing: '0.04em',
                marginTop: '4px',
              }}
            >
              {`${shortHost} · VotezNow`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
