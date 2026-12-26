import type { ReactElement } from 'react';
import {
  POSTER_THEMES,
  type PosterDisplayFont,
  type PosterFormat,
  type PosterMotif,
} from '@/lib/promo/poster-themes';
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
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'VZ'
  );
}

function nameFontSize(
  name: string,
  format: PosterFormat,
  displayFont: PosterDisplayFont,
): number {
  const len = name.trim().length;
  const isCondensed = displayFont === 'Barlow Condensed';
  if (format === 'story') {
    if (len <= 13) return isCondensed ? 96 : 86;
    if (len <= 18) return isCondensed ? 84 : 74;
    if (len <= 25) return isCondensed ? 70 : 62;
    return isCondensed ? 58 : 52;
  }
  if (len <= 13) return isCondensed ? 76 : 68;
  if (len <= 20) return isCondensed ? 64 : 56;
  return isCondensed ? 54 : 46;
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
        <rect
          x={padOuter}
          y={padOuter}
          width={width - padOuter * 2}
          height={height - padOuter * 2}
          fill="none"
          stroke={color}
          strokeWidth="2"
        />
        <rect
          x={padInner}
          y={padInner}
          width={width - padInner * 2}
          height={height - padInner * 2}
          fill="none"
          stroke={color}
          strokeWidth="1"
        />
        {/* Four heritage corner L-brackets */}
        <path d={`M ${padOuter - 8} ${padOuter + 44} L ${padOuter - 8} ${padOuter - 8} L ${padOuter + 44} ${padOuter - 8}`} fill="none" stroke={accent} strokeWidth="3" />
        <path d={`M ${width - padOuter - 44} ${padOuter - 8} L ${width - padOuter + 8} ${padOuter - 8} L ${width - padOuter + 8} ${padOuter + 44}`} fill="none" stroke={accent} strokeWidth="3" />
        <path d={`M ${padOuter - 8} ${height - padOuter - 44} L ${padOuter - 8} ${height - padOuter + 8} L ${padOuter + 44} ${height - padOuter + 8}`} fill="none" stroke={accent} strokeWidth="3" />
        <path d={`M ${width - padOuter - 44} ${height - padOuter + 8} L ${width - padOuter + 8} ${height - padOuter + 8} L ${width - padOuter + 8} ${height - padOuter - 44}`} fill="none" stroke={accent} strokeWidth="3" />
        {/* Top & bottom center geometric diamond-chevron medallions */}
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
        <circle cx={rx} cy={cy} r="770" fill="none" stroke={color} strokeWidth="0.7" />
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
        <line x1="-100" y1={height * 0.83} x2={width + 100} y2={height * 0.61} stroke={color} strokeWidth="1.1" />
        {/* Athletic corner crop ticks */}
        <path d="M 40 76 L 40 40 L 76 40" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.6" />
        <path d={`M ${width - 76} 40 L ${width - 40} 40 L ${width - 40} 76`} fill="none" stroke={accent} strokeWidth="2.5" opacity="0.6" />
        <path d={`M 40 ${height - 76} L 40 ${height - 40} L 76 ${height - 40}`} fill="none" stroke={accent} strokeWidth="2.5" opacity="0.6" />
        <path d={`M ${width - 76} ${height - 40} L ${width - 40} ${height - 40} L ${width - 40} ${height - 76}`} fill="none" stroke={accent} strokeWidth="2.5" opacity="0.6" />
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

  // campus grid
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
      <line x1="42" y1={height * 0.2} x2={width - 42} y2={height * 0.2} stroke={color} strokeWidth="0.8" opacity="0.5" />
      <line x1="42" y1={height * 0.78} x2={width - 42} y2={height * 0.78} stroke={color} strokeWidth="0.8" opacity="0.5" />
      {/* Corner registration ticks */}
      <path d="M 32 54 L 54 54 M 42 42 L 42 64" fill="none" stroke={accent} strokeWidth="2" opacity="0.75" />
      <path d={`M ${width - 54} 54 L ${width - 32} 54 M ${width - 42} 42 L ${width - 42} 64`} fill="none" stroke={accent} strokeWidth="2" opacity="0.75" />
    </svg>
  );
}

/**
 * Pure, server-safe JSX poster builder rendered through Next.js `ImageResponse` (Satori).
 * Strictly uses font weights 500 and 700 to match the bundled `.woff` assets.
 */
export function renderContestantPosterElement(
  input: ContestantPosterInput,
): ReactElement {
  const {
    template,
    format,
    locale,
    eventTitle,
    contestantName,
    contestantNumber,
    category,
    city,
    pricePerVoteFcfa,
    photoUrl,
    voteUrl,
    shortHost,
  } = input;

  const theme = POSTER_THEMES[template] ?? POSTER_THEMES.royal;
  const width = 1080;
  const height = format === 'story' ? 1920 : 1080;
  const numberLabel = formatContestantNumber(contestantNumber, locale);
  const qr = buildQrSvgData(voteUrl);
  const initials = initialsOf(contestantName);
  const displayFont = displayFontStack(theme.displayFont);

  const kicker = locale === 'fr' ? 'FINALISTE OFFICIEL' : 'OFFICIAL FINALIST';
  const voteCta = locale === 'fr' ? 'VOTEZ POUR MOI' : 'VOTE FOR ME';
  const scanLabel = locale === 'fr' ? 'Scannez pour voter' : 'Scan to vote';
  const rateText =
    locale === 'fr'
      ? `${pricePerVoteFcfa.toLocaleString('fr-FR')} FCFA / vote · MTN MoMo · Orange Money`
      : `${pricePerVoteFcfa.toLocaleString('en-US')} FCFA / vote · MTN MoMo · Orange Money`;
  const subtitle = [category?.trim(), city?.trim()].filter(Boolean).join(' · ');

  const cardShadow = theme.isLight
    ? '0 22px 54px rgba(33,27,21,0.12)'
    : '0 28px 68px rgba(0,0,0,0.38)';
  const frameShadow = theme.isLight
    ? '0 24px 60px rgba(33,27,21,0.16)'
    : '0 32px 84px rgba(0,0,0,0.46)';
  const ctaShadow = theme.isLight
    ? '0 10px 26px rgba(154,116,43,0.28)'
    : '0 14px 34px rgba(0,0,0,0.3)';

  const renderPortraitContent = (w: number, h: number, initialsSize: number, pillBottom: number, pillFont: number, pillPad: string) => (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width: `${w}px`,
        height: `${h}px`,
        borderRadius: theme.frameInnerRadius,
        border: `3px solid ${theme.frameBorder}`,
        background: theme.frameBg,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl}
          alt={contestantName}
          width={w}
          height={h}
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 18%' }}
        />
      ) : (
        <div
          style={{
            display: 'flex',
            position: 'relative',
            width: '100%',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundImage: theme.glow,
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: `${Math.round(w * 0.62)}px`,
              height: `${Math.round(w * 0.62)}px`,
              borderRadius: '999px',
              border: `1.5px solid ${theme.frameOuterBorder}`,
              display: 'flex',
            }}
          />
          <div
            style={{
              display: 'flex',
              fontFamily: displayFont,
              fontSize: `${initialsSize}px`,
              fontWeight: 700,
              color: theme.accent,
              letterSpacing: '-0.02em',
              marginBottom: '28px',
            }}
          >
            {initials}
          </div>
        </div>
      )}

      {/* Bottom studio scrim so the floating number pill is always crisp over any photo */}
      {photoUrl && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '44%',
            backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 0%, ${theme.scrimBottom} 100%)`,
            display: 'flex',
          }}
        />
      )}

      <div
        style={{
          position: 'absolute',
          bottom: `${pillBottom}px`,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: theme.accent,
          color: theme.accentInk,
          fontFamily: SANS_FONT,
          padding: pillPad,
          borderRadius: '999px',
          fontSize: `${pillFont}px`,
          fontWeight: 700,
          letterSpacing: '0.08em',
          boxShadow: '0 8px 24px rgba(0,0,0,0.34)',
        }}
      >
        {numberLabel}
      </div>
    </div>
  );

  if (format === 'story') {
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
          padding: '148px 76px 168px',
          position: 'relative',
        }}
      >
        {/* Atmospheric radial spotlight halo behind portrait */}
        <div
          style={{
            position: 'absolute',
            top: '260px',
            left: '60px',
            width: '960px',
            height: '960px',
            backgroundImage: theme.glow,
            display: 'flex',
          }}
        />

        <PosterBackgroundMotif
          motif={theme.motif}
          color={theme.subtleLine}
          accent={theme.accent}
          width={width}
          height={height}
        />

        {/* Top Editorial Masthead (clears IG Story / WhatsApp Status top UI) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            width: '100%',
            gap: '14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '20px',
            }}
          >
            <div style={{ display: 'flex', width: '56px', height: '1.5px', background: theme.accent, opacity: 0.7 }} />
            <div
              style={{
                display: 'flex',
                fontSize: '20px',
                fontWeight: 700,
                letterSpacing: '0.28em',
                color: theme.accent,
              }}
            >
              {kicker}
            </div>
            <div style={{ display: 'flex', width: '56px', height: '1.5px', background: theme.accent, opacity: 0.7 }} />
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '28px',
              fontWeight: 700,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: theme.ink,
              opacity: 0.94,
              maxWidth: '880px',
              textAlign: 'center',
            }}
          >
            {eventTitle}
          </div>
        </div>

        {/* Center Double-Matted Portrait + Editorial Name Stack */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            gap: '40px',
          }}
        >
          <div
            style={{
              display: 'flex',
              padding: '10px',
              borderRadius: theme.frameRadius,
              border: `1.5px solid ${theme.frameOuterBorder}`,
              boxShadow: frameShadow,
            }}
          >
            {renderPortraitContent(580, 680, 178, 28, 30, '12px 32px')}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: '14px',
              maxWidth: '900px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontFamily: displayFont,
                fontSize: `${nameFontSize(contestantName, 'story', theme.displayFont)}px`,
                fontWeight: 700,
                lineHeight: 1.03,
                letterSpacing: theme.displayFont === 'Barlow Condensed' ? '0.02em' : '-0.02em',
                textTransform: theme.displayFont === 'Barlow Condensed' ? 'uppercase' : 'none',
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
                  fontSize: '26px',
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
                marginTop: '14px',
                padding: '18px 50px',
                borderRadius: '999px',
                background: theme.accent,
                color: theme.accentInk,
                fontSize: '26px',
                fontWeight: 700,
                letterSpacing: '0.18em',
                boxShadow: ctaShadow,
              }}
            >
              {voteCta}
            </div>
          </div>
        </div>

        {/* Crisp Floating Footer QR Action Card (clears WhatsApp reply bar) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            background: theme.qrBg,
            color: theme.qrInk,
            borderRadius: '28px',
            border: theme.isLight ? '1px solid rgba(154,116,43,0.16)' : 'none',
            padding: '26px 32px',
            boxShadow: cardShadow,
            gap: '30px',
          }}
        >
          <div style={{ display: 'flex', width: '176px', height: '176px', flexShrink: 0 }}>
            <svg
              viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
              width={176}
              height={176}
            >
              <rect x="0" y="0" width={qr.viewBoxSize} height={qr.viewBoxSize} fill={theme.qrBg} />
              <path d={qr.path} fill={theme.qrInk} />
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
                fontSize: '38px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: theme.qrInk,
              }}
            >
              {scanLabel}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: '22px',
                fontWeight: 500,
                color: '#475569',
                lineHeight: 1.35,
              }}
            >
              {rateText}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: '19px',
                fontWeight: 700,
                color: '#64748b',
                letterSpacing: '0.04em',
                marginTop: '4px',
              }}
            >
              {`${shortHost} · VotezNow`}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Square 1080x1080 Editorial Two-Column Layout (balanced 468x780 portrait frame) */
  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: theme.bg,
        color: theme.ink,
        fontFamily: SANS_FONT,
        padding: '72px 70px',
        gap: '52px',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '80px',
          left: '-60px',
          width: '780px',
          height: '920px',
          backgroundImage: theme.glow,
          display: 'flex',
        }}
      />

      <PosterBackgroundMotif
        motif={theme.motif}
        color={theme.subtleLine}
        accent={theme.accent}
        width={width}
        height={height}
      />

      {/* Left Double-Matted Portrait Frame */}
      <div
        style={{
          display: 'flex',
          padding: '9px',
          borderRadius: theme.frameRadius,
          border: `1.5px solid ${theme.frameOuterBorder}`,
          flexShrink: 0,
          boxShadow: frameShadow,
        }}
      >
        {renderPortraitContent(448, 760, 140, 24, 26, '10px 26px')}
      </div>

      {/* Right Editorial Column */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flex: 1,
          height: '780px',
          paddingTop: '12px',
          paddingBottom: '6px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div
            style={{
              display: 'flex',
              fontSize: '15px',
              fontWeight: 700,
              letterSpacing: '0.26em',
              color: theme.accent,
            }}
          >
            {kicker}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '21px',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: theme.ink,
              opacity: 0.92,
              lineHeight: 1.25,
            }}
          >
            {eventTitle}
          </div>
          <div
            style={{
              display: 'flex',
              width: '72px',
              height: '2px',
              background: theme.accent,
              opacity: 0.75,
              marginTop: '4px',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              display: 'flex',
              fontFamily: displayFont,
              fontSize: `${nameFontSize(contestantName, 'square', theme.displayFont)}px`,
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: theme.displayFont === 'Barlow Condensed' ? '0.02em' : '-0.02em',
              textTransform: theme.displayFont === 'Barlow Condensed' ? 'uppercase' : 'none',
              color: theme.ink,
            }}
          >
            {contestantName}
          </div>
          {subtitle && (
            <div
              style={{
                display: 'flex',
                fontSize: '20px',
                fontWeight: 500,
                letterSpacing: '0.12em',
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
              alignSelf: 'flex-start',
              marginTop: '8px',
              padding: '13px 34px',
              borderRadius: '999px',
              background: theme.accent,
              color: theme.accentInk,
              fontSize: '19px',
              fontWeight: 700,
              letterSpacing: '0.16em',
              boxShadow: ctaShadow,
            }}
          >
            {voteCta}
          </div>
        </div>

        {/* Sleek White QR Card */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            background: theme.qrBg,
            color: theme.qrInk,
            borderRadius: '22px',
            border: theme.isLight ? '1px solid rgba(154,116,43,0.16)' : 'none',
            padding: '18px 20px',
            boxShadow: cardShadow,
          }}
        >
          <div style={{ display: 'flex', width: '134px', height: '134px', flexShrink: 0 }}>
            <svg
              viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
              width={134}
              height={134}
            >
              <rect x="0" y="0" width={qr.viewBoxSize} height={qr.viewBoxSize} fill={theme.qrBg} />
              <path d={qr.path} fill={theme.qrInk} />
            </svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', flex: 1 }}>
            <div style={{ display: 'flex', fontSize: '25px', fontWeight: 700, color: theme.qrInk }}>
              {scanLabel}
            </div>
            <div style={{ display: 'flex', fontSize: '16px', fontWeight: 500, color: '#475569' }}>
              {`${pricePerVoteFcfa} FCFA · MoMo / OM`}
            </div>
            <div style={{ display: 'flex', fontSize: '14px', fontWeight: 700, color: '#64748b' }}>
              {shortHost}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
