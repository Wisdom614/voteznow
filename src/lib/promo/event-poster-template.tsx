import React, { type ReactElement } from 'react';
import {
  getPosterTheme,
  type PosterDisplayFont,
  type PosterFormat,
  type PosterThemeSpec,
} from '@/lib/promo/poster-themes';
import { KrenuxPromoCredit, renderKrenuxMarkSvg } from '@/lib/promo/krenux-badge';
import { buildQrSvgData } from '@/lib/promo/qr-svg';
import { formatContestantNumber } from '@/lib/utils/ranking';
import type { EventColorPalette, EventTemplateKey } from '@/types/domain';

export interface EventPosterContestant {
  name: string;
  number: string;
  photoUrl?: string | null;
}

export interface EventPosterInput {
  template: EventTemplateKey;
  colorPalette?: EventColorPalette | null;
  format: PosterFormat;
  locale: 'en' | 'fr';
  eventTitle: string;
  eventSlug: string;
  organizerName?: string | null;
  logoUrl?: string | null;
  logoLetters?: string | null;
  pricePerVoteFcfa: number;
  closesAtLabel?: string | null;
  contestants: EventPosterContestant[];
  totalContestants: number;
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

function eventTitleFontSize(
  title: string,
  format: PosterFormat,
  displayFont: PosterDisplayFont,
): number {
  const len = title.trim().length;
  const condensed = displayFont === 'Barlow Condensed';
  if (format === 'story') {
    if (len <= 16) return condensed ? 84 : 68;
    if (len <= 26) return condensed ? 70 : 58;
    if (len <= 36) return condensed ? 58 : 48;
    return condensed ? 50 : 42;
  }
  if (len <= 18) return condensed ? 60 : 50;
  if (len <= 28) return condensed ? 50 : 42;
  return condensed ? 42 : 34;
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

function AccentBrushUnderline({
  color,
  width = 280,
}: {
  color: string;
  width?: number;
}) {
  const h = Math.round(width * 0.075);
  return (
    <svg width={width} height={h} viewBox="0 0 290 22">
      <path
        d="M 10 15 C 66 5, 164 4, 280 11 C 216 12, 118 15, 22 19 Z"
        fill={color}
        opacity="0.86"
      />
      <path
        d="M 48 19 C 114 12, 196 11, 266 15 C 194 16, 120 19, 60 21 Z"
        fill={color}
        opacity="0.54"
      />
    </svg>
  );
}

function PriceStarburstBadge({
  pricePerVoteFcfa,
  locale,
  fill,
  textColor,
  size = 166,
}: {
  pricePerVoteFcfa: number;
  locale: 'en' | 'fr';
  fill: string;
  textColor: string;
  size?: number;
}) {
  const fmt = locale === 'fr' ? 'fr-FR' : 'en-US';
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
            fontFamily: "'Barlow Condensed', sans-serif",
            fontSize: `${Math.round(size * 0.28)}px`,
            fontWeight: 700,
            color: textColor,
            lineHeight: 0.92,
          }}
        >
          {pricePerVoteFcfa.toLocaleString(fmt)}
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: `${Math.round(size * 0.11)}px`,
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: textColor,
          }}
        >
          FCFA
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: `${Math.round(size * 0.088)}px`,
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: textColor,
            opacity: 0.85,
          }}
        >
          {locale === 'fr' ? '/ VOTE' : '/ VOTE'}
        </div>
      </div>
    </div>
  );
}

function LaurelCrestSvg({
  accent,
  subtle,
  monogram,
  displayFont,
  ink,
  size = 330,
}: {
  accent: string;
  subtle: string;
  monogram: string;
  displayFont: string;
  ink: string;
  size?: number;
}) {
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
        viewBox="0 0 320 320"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <circle cx="160" cy="160" r="142" fill="none" stroke={subtle} strokeWidth="2" />
        <circle
          cx="160"
          cy="160"
          r="122"
          fill="none"
          stroke={accent}
          strokeWidth="1.8"
          strokeDasharray="6 6"
          opacity="0.72"
        />
        <circle cx="160" cy="160" r="98" fill="none" stroke={accent} strokeWidth="2.4" opacity="0.88" />
        <ellipse cx="48" cy="212" rx="22" ry="9" transform="rotate(-48 48 212)" fill={accent} opacity="0.65" />
        <ellipse cx="36" cy="176" rx="22" ry="9" transform="rotate(-24 36 176)" fill={accent} opacity="0.75" />
        <ellipse cx="40" cy="138" rx="20" ry="8" transform="rotate(6 40 138)" fill={accent} opacity="0.68" />
        <ellipse cx="58" cy="104" rx="18" ry="8" transform="rotate(34 58 104)" fill={accent} opacity="0.58" />
        <ellipse cx="272" cy="212" rx="22" ry="9" transform="rotate(48 272 212)" fill={accent} opacity="0.65" />
        <ellipse cx="284" cy="176" rx="22" ry="9" transform="rotate(24 284 176)" fill={accent} opacity="0.75" />
        <ellipse cx="280" cy="138" rx="20" ry="8" transform="rotate(-6 280 138)" fill={accent} opacity="0.68" />
        <ellipse cx="262" cy="104" rx="18" ry="8" transform="rotate(-34 262 104)" fill={accent} opacity="0.58" />
        <path d="M 160 6 L 170 18 L 160 30 L 150 18 Z" fill={accent} opacity="0.9" />
      </svg>
      <div
        style={{
          display: 'flex',
          fontFamily: displayFont,
          fontSize: `${Math.round(size * 0.28)}px`,
          fontWeight: 700,
          letterSpacing: '-0.02em',
          color: ink,
        }}
      >
        {monogram}
      </div>
    </div>
  );
}

function EnsemblePortraitCard({
  contestant,
  width,
  height,
  accent,
  ink,
  frameBg,
  border,
  scrimBottom,
  locale,
  displayFont,
  featured = false,
  tiltDeg = 0,
  polaroid = false,
}: {
  contestant: EventPosterContestant;
  width: number;
  height: number;
  accent: string;
  ink: string;
  frameBg: string;
  border: string;
  scrimBottom: string;
  locale: 'en' | 'fr';
  displayFont: string;
  featured?: boolean;
  tiltDeg?: number;
  polaroid?: boolean;
}) {
  const numLabel = formatContestantNumber(contestant.number, locale);
  const initials = initialsOf(contestant.name);
  const shadow = featured
    ? '0 28px 64px rgba(0,0,0,0.48)'
    : '0 18px 40px rgba(0,0,0,0.34)';

  if (polaroid) {
    const pad = featured ? 12 : 10;
    const innerW = width - pad * 2;
    const innerH = height - pad * 2 - 44;
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: `${width}px`,
          height: `${height}px`,
          background: '#ffffff',
          borderRadius: featured ? '22px' : '18px',
          border: featured ? `3px solid ${accent}` : '1.5px solid rgba(15,23,42,0.12)',
          padding: `${pad}px ${pad}px 12px`,
          boxShadow: shadow,
          ...(tiltDeg !== 0 ? { transform: `rotate(${tiltDeg}deg)` } : {}),
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            width: `${innerW}px`,
            height: `${innerH}px`,
            borderRadius: featured ? '14px' : '10px',
            background: frameBg,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {contestant.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={contestant.photoUrl}
              alt={contestant.name}
              width={innerW}
              height={innerH}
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
                fontSize: `${Math.round(innerW * 0.34)}px`,
                fontWeight: 700,
                color: accent,
              }}
            >
              {initials}
            </div>
          )}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '38px',
            fontSize: `${featured ? 18 : 15}px`,
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: '#0f172a',
          }}
        >
          {numLabel}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: featured ? '28px' : '22px',
        border: `${featured ? 3.5 : 2}px solid ${featured ? accent : border}`,
        background: frameBg,
        overflow: 'hidden',
        boxShadow: shadow,
        ...(tiltDeg !== 0 ? { transform: `rotate(${tiltDeg}deg)` } : {}),
        flexShrink: 0,
        justifyContent: 'center',
      }}
    >
      {contestant.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={contestant.photoUrl}
          alt={contestant.name}
          width={width}
          height={height}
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
            fontSize: `${Math.round(width * 0.34)}px`,
            fontWeight: 700,
            color: accent,
            marginBottom: '26px',
          }}
        >
          {initials}
        </div>
      )}

      {contestant.photoUrl && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '44%',
            backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 0%, ${scrimBottom} 100%)`,
            display: 'flex',
          }}
        />
      )}

      <div
        style={{
          position: 'absolute',
          bottom: featured ? '18px' : '14px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: featured ? accent : ink,
          color: featured ? '#180d07' : '#fffdf8',
          border: featured ? 'none' : `1.5px solid ${accent}`,
          padding: featured ? '7px 18px' : '5px 14px',
          borderRadius: '8px',
          fontSize: featured ? '20px' : '16px',
          fontWeight: 700,
          letterSpacing: '0.08em',
          whiteSpace: 'nowrap',
        }}
      >
        {numLabel}
      </div>
    </div>
  );
}

function LaunchLogoMark({
  logoUrl,
  eventTitle,
  monogram,
  accent,
  frameBg,
  displayFont,
  size,
}: {
  logoUrl?: string | null;
  eventTitle: string;
  monogram: string;
  accent: string;
  frameBg: string;
  displayFont: string;
  size: number;
}) {
  if (logoUrl) {
    return (
      <div
        style={{
          display: 'flex',
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '999px',
          border: `2.5px solid ${accent}`,
          overflow: 'hidden',
          background: frameBg,
          flexShrink: 0,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl}
          alt={eventTitle}
          width={size}
          height={size}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>
    );
  }
  return (
    <div
      style={{
        display: 'flex',
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '999px',
        border: `2px solid ${accent}`,
        background: frameBg,
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: displayFont,
        fontSize: `${Math.round(size * 0.36)}px`,
        fontWeight: 700,
        color: accent,
        flexShrink: 0,
      }}
    >
      {monogram}
    </div>
  );
}

function LaunchQrCard({
  qr,
  scanHeadline,
  rateLine,
  displayRoute,
  bg,
  ink,
  isStory,
  radius,
  shadow,
  border,
}: {
  qr: ReturnType<typeof buildQrSvgData>;
  scanHeadline: string;
  rateLine: string;
  displayRoute: string;
  bg: string;
  ink: string;
  isStory: boolean;
  radius?: string;
  shadow?: string;
  border?: string;
}) {
  const qrSize = isStory ? 160 : 118;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        background: bg,
        color: ink,
        borderRadius: radius ?? (isStory ? '26px' : '22px'),
        border: border ?? 'none',
        padding: isStory ? '24px 30px' : '16px 24px',
        boxShadow: shadow ?? '0 24px 58px rgba(0,0,0,0.34)',
        gap: isStory ? '26px' : '22px',
      }}
    >
      <div
        style={{
          display: 'flex',
          width: `${qrSize}px`,
          height: `${qrSize}px`,
          borderRadius: '14px',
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: isStory ? '7px' : '4px', flex: 1 }}>
        <div style={{ display: 'flex', fontSize: isStory ? '34px' : '26px', fontWeight: 700, letterSpacing: '-0.02em', color: ink }}>
          {scanHeadline}
        </div>
        <div style={{ display: 'flex', fontSize: isStory ? '19px' : '16px', fontWeight: 500, color: '#475569', lineHeight: 1.3 }}>
          {rateLine}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginTop: '2px',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: isStory ? '17px' : '15px',
              fontWeight: 700,
              color: '#64748b',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
          >
            {displayRoute}
          </div>
          <KrenuxPromoCredit
            size={isStory ? 20 : 16}
            variant="light"
            label="krenux.com"
            color="#64748b"
            fontSize={isStory ? 16 : 13}
            clipId="krenux-launch-qr"
          />
        </div>
      </div>
    </div>
  );
}

function renderEnsembleGroup({
  contestants,
  theme,
  locale,
  displayFont,
  monogram,
  crestInk,
  isStory,
  polaroid = false,
}: {
  contestants: EventPosterContestant[];
  theme: PosterThemeSpec;
  locale: 'en' | 'fr';
  displayFont: string;
  monogram: string;
  crestInk: string;
  isStory: boolean;
  polaroid?: boolean;
}) {
  const count = Math.min(3, contestants.length);
  const inkBadge = theme.isLight ? '#211b15' : '#0b1814';

  if (count === 0) {
    return (
      <LaurelCrestSvg
        accent={theme.accent}
        subtle={theme.frameOuterBorder}
        monogram={monogram}
        displayFont={displayFont}
        ink={crestInk}
        size={isStory ? 350 : 240}
      />
    );
  }
  if (count === 1) {
    return (
      <EnsemblePortraitCard
        contestant={contestants[0]}
        width={isStory ? 360 : 254}
        height={isStory ? 440 : 304}
        accent={theme.accent}
        ink={inkBadge}
        frameBg={theme.frameBg}
        border={theme.frameOuterBorder}
        scrimBottom={theme.scrimBottom}
        locale={locale}
        displayFont={displayFont}
        featured
        polaroid={polaroid}
      />
    );
  }
  if (count === 2) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: isStory ? '28px' : '22px' }}>
        <EnsemblePortraitCard
          contestant={contestants[0]}
          width={isStory ? 296 : 220}
          height={isStory ? 370 : 272}
          accent={theme.accent}
          ink={inkBadge}
          frameBg={theme.frameBg}
          border={theme.frameOuterBorder}
          scrimBottom={theme.scrimBottom}
          locale={locale}
          displayFont={displayFont}
          tiltDeg={polaroid ? -3 : 0}
          featured
          polaroid={polaroid}
        />
        <EnsemblePortraitCard
          contestant={contestants[1]}
          width={isStory ? 296 : 220}
          height={isStory ? 370 : 272}
          accent={theme.accent}
          ink={inkBadge}
          frameBg={theme.frameBg}
          border={theme.frameOuterBorder}
          scrimBottom={theme.scrimBottom}
          locale={locale}
          displayFont={displayFont}
          tiltDeg={polaroid ? 3 : 0}
          featured
          polaroid={polaroid}
        />
      </div>
    );
  }

  // Staggered 3-finalist triptych — side cards painted first, center hero painted LAST on top
  const sideW = isStory ? 248 : 204;
  const sideH = isStory ? 314 : 248;
  const centerW = isStory ? 318 : 254;
  const centerH = isStory ? 396 : 306;
  const boxW = isStory ? 840 : 696;
  const boxH = centerH + (isStory ? 44 : 28);

  return (
    <div style={{ display: 'flex', position: 'relative', width: `${boxW}px`, height: `${boxH}px`, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', left: isStory ? '44px' : '28px', top: isStory ? '68px' : '42px', display: 'flex' }}>
        <EnsemblePortraitCard
          contestant={contestants[1]}
          width={sideW}
          height={sideH}
          accent={theme.accent}
          ink={inkBadge}
          frameBg={theme.frameBg}
          border={theme.frameOuterBorder}
          scrimBottom={theme.scrimBottom}
          locale={locale}
          displayFont={displayFont}
          tiltDeg={polaroid ? -5 : 0}
          polaroid={polaroid}
        />
      </div>
      <div style={{ position: 'absolute', right: isStory ? '44px' : '28px', top: isStory ? '68px' : '42px', display: 'flex' }}>
        <EnsemblePortraitCard
          contestant={contestants[2]}
          width={sideW}
          height={sideH}
          accent={theme.accent}
          ink={inkBadge}
          frameBg={theme.frameBg}
          border={theme.frameOuterBorder}
          scrimBottom={theme.scrimBottom}
          locale={locale}
          displayFont={displayFont}
          tiltDeg={polaroid ? 5 : 0}
          polaroid={polaroid}
        />
      </div>
      <div style={{ position: 'relative', display: 'flex', marginBottom: isStory ? '22px' : '12px' }}>
        <EnsemblePortraitCard
          contestant={contestants[0]}
          width={centerW}
          height={centerH}
          accent={theme.accent}
          ink={inkBadge}
          frameBg={theme.frameBg}
          border={theme.frameBorder}
          scrimBottom={theme.scrimBottom}
          locale={locale}
          displayFont={displayFont}
          featured
          polaroid={polaroid}
        />
      </div>
    </div>
  );
}

interface LaunchCopy {
  theme: PosterThemeSpec;
  displayFont: string;
  qr: ReturnType<typeof buildQrSvgData>;
  monogram: string;
  presentsLine: string;
  openStatus: string;
  scanHeadline: string;
  rateLine: string;
  closesText: string | null;
  featuringLine: string;
  displayRoute: string;
  isStory: boolean;
  width: number;
  height: number;
}

function buildLaunchCopy(input: EventPosterInput): LaunchCopy {
  const theme = getPosterTheme(input.template, input.colorPalette);
  const isStory = input.format === 'story';
  const fmt = input.locale === 'fr' ? 'fr-FR' : 'en-US';
  const host = input.organizerName?.trim() || 'VotezNow';
  const n = input.totalContestants;

  return {
    theme,
    displayFont: displayFontStack(theme.displayFont),
    qr: buildQrSvgData(input.eventUrl),
    monogram: (input.logoLetters?.trim() || initialsOf(input.eventTitle)).slice(0, 3).toUpperCase(),
    presentsLine: input.locale === 'fr' ? `${host} PRÉSENTE` : `${host} PRESENTS`,
    openStatus: input.locale === 'fr' ? 'LES VOTES SONT OUVERTS' : 'VOTING IS NOW OPEN',
    scanHeadline: input.locale === 'fr' ? 'Scannez pour voter' : 'Scan to vote now',
    rateLine: `${input.pricePerVoteFcfa.toLocaleString(fmt)} FCFA / vote · MTN MoMo · Orange Money`,
    closesText: input.closesAtLabel
      ? input.locale === 'fr'
        ? `Clôture : ${input.closesAtLabel}`
        : `Closes ${input.closesAtLabel}`
      : null,
    featuringLine:
      n > 0
        ? input.locale === 'fr'
          ? `AVEC ${n} FINALISTE${n === 1 ? '' : 'S'} OFFICIEL${n === 1 ? '' : 'S'}`
          : `FEATURING ${n} OFFICIAL FINALIST${n === 1 ? '' : 'S'}`
        : input.locale === 'fr'
          ? 'COMPÉTITION OFFICIELLE'
          : 'OFFICIAL COMPETITION',
    displayRoute: `${input.shortHost}/events/${input.eventSlug}`,
    isStory,
    width: 1080,
    height: isStory ? 1920 : 1080,
  };
}

/* ============================================================================
 * ARCHITECTURE 1 — SPLIT-HORIZON BALLOT LAUNCH (campus, traditional)
 * ============================================================================ */
function renderSplitBallotLaunch(input: EventPosterInput, c: LaunchCopy): ReactElement {
  const { theme, displayFont, qr, monogram, presentsLine, openStatus, scanHeadline, rateLine, closesText, featuringLine, displayRoute, isStory, width, height } = c;
  const bandH = isStory ? 620 : 340;
  const bars = isStory ? [116, 162, 134, 186, 148, 112] : [64, 92, 76, 104, 82, 62];

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: theme.lightSurface,
        color: theme.darkBand,
        fontFamily: SANS_FONT,
        padding: isStory ? '138px 72px 146px' : '46px 60px 44px',
        position: 'relative',
      }}
    >
      {/* Top dark band */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '1080px', height: `${bandH}px`, background: theme.darkBand, display: 'flex' }} />
      {/* Hanging rhythmic accent bars */}
      <svg width="1080" height="220" viewBox="0 0 1080 220" style={{ position: 'absolute', top: 0, left: 0 }}>
        {bars.map((h, i) => (
          <rect key={`l-${i}`} x={38 + i * 30} y={-16} width={16} height={h} rx={8} fill={theme.accent} opacity="0.9" />
        ))}
        {bars.map((h, i) => (
          <rect key={`r-${i}`} x={1042 - 16 - i * 30} y={-16} width={16} height={h} rx={8} fill={theme.accent} opacity="0.9" />
        ))}
      </svg>
      {/* Crisp white horizon divider */}
      <div style={{ position: 'absolute', top: `${bandH - 12}px`, left: 0, width: '1080px', height: '24px', background: '#ffffff', display: 'flex' }} />

      {/* Header on dark band */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: isStory ? '14px' : '8px', width: '100%' }}>
        <LaunchLogoMark
          logoUrl={input.logoUrl}
          eventTitle={input.eventTitle}
          monogram={monogram}
          accent={theme.accent}
          frameBg={theme.frameBg}
          displayFont={displayFont}
          size={isStory ? 76 : 58}
        />
        <div style={{ display: 'flex', fontSize: isStory ? '19px' : '15px', fontWeight: 700, letterSpacing: '0.24em', textTransform: 'uppercase', color: theme.accent }}>
          {presentsLine}
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: displayFont,
            fontSize: `${eventTitleFontSize(input.eventTitle, input.format, theme.displayFont)}px`,
            fontWeight: 700,
            lineHeight: 1.04,
            color: '#fffaf0',
            textAlign: 'center',
            maxWidth: '900px',
          }}
        >
          {input.eventTitle}
        </div>
      </div>

      {/* Bridging showcase + white horizon break strip */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: isStory ? '28px' : '14px' }}>
        {renderEnsembleGroup({
          contestants: input.contestants,
          theme,
          locale: input.locale,
          displayFont,
          monogram,
          crestInk: theme.darkBand,
          isStory,
        })}

        <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '22px' }}>
          <div style={{ display: 'flex', flex: 1, height: isStory ? '26px' : '18px', background: '#ffffff' }} />
          <div style={{ display: 'flex', fontSize: isStory ? '26px' : '20px', fontWeight: 700, letterSpacing: '0.2em', color: theme.darkBand, whiteSpace: 'nowrap' }}>
            {openStatus}
          </div>
          <div style={{ display: 'flex', flex: 1, height: isStory ? '26px' : '18px', background: '#ffffff' }} />
        </div>

        <div style={{ display: 'flex', fontSize: isStory ? '20px' : '16px', fontWeight: 700, letterSpacing: '0.16em', color: theme.darkBand, opacity: 0.78 }}>
          {closesText ? `${featuringLine} · ${closesText}` : featuringLine}
        </div>
      </div>

      <LaunchQrCard
        qr={qr}
        scanHeadline={scanHeadline}
        rateLine={rateLine}
        displayRoute={displayRoute}
        bg="#ffffff"
        ink={theme.darkBand}
        isStory={isStory}
        shadow="0 18px 46px rgba(15,23,42,0.12)"
      />
    </div>
  );
}

/* ============================================================================
 * ARCHITECTURE 2 — POP-STARBURST LAUNCH (spotlight, champion)
 * ============================================================================ */
function renderPopStarburstLaunch(input: EventPosterInput, c: LaunchCopy): ReactElement {
  const { theme, displayFont, qr, monogram, presentsLine, openStatus, scanHeadline, rateLine, closesText, featuringLine, displayRoute, isStory, width, height } = c;
  const heroWord = input.locale === 'fr' ? 'VOTEZ' : 'VOTE NOW';
  const dots: Array<{ x: number; y: number }> = [];
  for (let r = 0; r < 3; r += 1) {
    for (let col = 0; col < 4; col += 1) {
      dots.push({ x: 54 + col * 18, y: (isStory ? 440 : 210) + r * 18 });
      dots.push({ x: width - 110 + col * 18, y: (isStory ? 1160 : 620) + r * 18 });
    }
  }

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
        padding: isStory ? '136px 72px 146px' : '46px 60px 44px',
        position: 'relative',
      }}
    >
      <div style={{ position: 'absolute', top: isStory ? '260px' : '90px', left: '120px', width: '840px', height: '840px', backgroundImage: theme.glow, display: 'flex' }} />
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', top: 0, left: 0 }}>
        <circle cx="0" cy="0" r="170" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="2.2" />
        <circle cx="0" cy="0" r="245" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" />
        <circle cx={width} cy={height * 0.72} r="160" fill="none" stroke={theme.accent} strokeWidth="2" opacity="0.24" />
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r="3.8" fill="#ffffff" opacity="0.45" />
        ))}
        <path d={`M ${width * 0.14} ${height * 0.24} l 5 13 l 13 5 l -13 5 l -5 13 l -5 -13 l -13 -5 l 13 -5 Z`} fill={theme.secondaryAccent} />
        <path d={`M ${width * 0.87} ${height * 0.18} l 4 11 l 11 4 l -11 4 l -4 11 l -4 -11 l -11 -4 l 11 -4 Z`} fill={theme.accent} />
      </svg>

      {/* Bold Pop Headline */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: isStory ? '8px' : '4px', width: '100%' }}>
        <div style={{ display: 'flex', fontSize: isStory ? '19px' : '15px', fontWeight: 700, letterSpacing: '0.24em', textTransform: 'uppercase', color: theme.secondaryAccent }}>
          {presentsLine}
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: "'Barlow Condensed', sans-serif",
            fontSize: isStory ? '138px' : '92px',
            fontWeight: 700,
            lineHeight: 0.88,
            letterSpacing: '0.04em',
            color: theme.accent,
            textShadow: '0 8px 0 rgba(0,0,0,0.34)',
          }}
        >
          {heroWord}
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: displayFont,
            fontSize: `${eventTitleFontSize(input.eventTitle, input.format, theme.displayFont)}px`,
            fontWeight: 700,
            lineHeight: 1.02,
            color: theme.ink,
            textAlign: 'center',
            maxWidth: '900px',
          }}
        >
          {input.eventTitle}
        </div>
        <div style={{ display: 'flex', fontSize: isStory ? '19px' : '15px', fontWeight: 700, letterSpacing: '0.18em', color: theme.muted, marginTop: '2px' }}>
          {closesText ? `${openStatus} · ${closesText}` : openStatus}
        </div>
      </div>

      {/* Fanned Polaroid Ensemble + Overlapping Price Starburst */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', gap: isStory ? '22px' : '10px' }}>
        <div style={{ display: 'flex', position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
          {renderEnsembleGroup({
            contestants: input.contestants,
            theme,
            locale: input.locale,
            displayFont,
            monogram,
            crestInk: theme.ink,
            isStory,
            polaroid: true,
          })}
          <div style={{ position: 'absolute', bottom: isStory ? '0px' : '-8px', left: isStory ? '-24px' : '-38px', display: 'flex' }}>
            <PriceStarburstBadge
              pricePerVoteFcfa={input.pricePerVoteFcfa}
              locale={input.locale}
              fill={theme.secondaryAccent}
              textColor={theme.accentInk}
              size={isStory ? 166 : 126}
            />
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: isStory ? '20px' : '15px', fontWeight: 700, letterSpacing: '0.18em', color: theme.accent }}>
          {featuringLine}
        </div>
      </div>

      <LaunchQrCard
        qr={qr}
        scanHeadline={scanHeadline}
        rateLine={rateLine}
        displayRoute={displayRoute}
        bg={theme.qrBg}
        ink={theme.qrInk}
        isStory={isStory}
        radius={isStory ? '54px 14px 54px 14px' : '38px 12px 38px 12px'}
      />
    </div>
  );
}

/* ============================================================================
 * ARCHITECTURE 3 — WAVE-MEDALLION LAUNCH (church)
 * ============================================================================ */
function renderWaveMedallionLaunch(input: EventPosterInput, c: LaunchCopy): ReactElement {
  const { theme, displayFont, qr, monogram, presentsLine, openStatus, scanHeadline, rateLine, closesText, featuringLine, displayRoute, isStory, width, height } = c;
  const hasEnsemble = input.contestants.length > 0;
  const ringY = isStory ? 680 : 380;

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: theme.lightSurface,
        color: '#fffaf0',
        fontFamily: SANS_FONT,
        padding: isStory ? '138px 72px 148px' : '46px 60px 44px',
        position: 'relative',
      }}
    >
      {/* Graceful ivory-to-espresso wave + concentric gold medallion rings */}
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', top: 0, left: 0 }}>
        <path
          d={
            isStory
              ? 'M 0 600 Q 140 560, 220 720 Q 340 990, 540 990 Q 740 990, 860 720 Q 940 560, 1080 600 L 1080 1920 L 0 1920 Z'
              : 'M 0 320 Q 150 290, 240 430 Q 360 580, 540 580 Q 720 580, 840 430 Q 930 290, 1080 320 L 1080 1080 L 0 1080 Z'
          }
          fill={theme.darkBand}
        />
        {!hasEnsemble && (
          <circle cx="540" cy={ringY} r={isStory ? 246 : 168} fill="none" stroke={theme.secondaryAccent} strokeWidth="2.8" opacity="0.72" />
        )}
        {!hasEnsemble && (
          <circle cx="540" cy={ringY} r={isStory ? 228 : 154} fill="none" stroke={theme.secondaryAccent} strokeWidth="1.5" strokeDasharray="10 8" opacity="0.65" />
        )}
        <path d={`M 180 ${ringY - 120} l 5 14 l 14 5 l -14 5 l -5 14 l -5 -14 l -14 -5 l 14 -5 Z`} fill={theme.secondaryAccent} opacity="0.76" />
        <path d={`M 900 ${ringY - 120} l 5 14 l 14 5 l -14 5 l -5 14 l -5 -14 l -14 -5 l 14 -5 Z`} fill={theme.secondaryAccent} opacity="0.76" />
      </svg>

      {/* Upper Ivory Header */}
      <div
        style={{
          position: 'absolute',
          top: isStory ? '138px' : '46px',
          left: '72px',
          right: '72px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: isStory ? '12px' : '6px',
        }}
      >
        <LaunchLogoMark
          logoUrl={input.logoUrl}
          eventTitle={input.eventTitle}
          monogram={monogram}
          accent={theme.secondaryAccent}
          frameBg="#efe6d6"
          displayFont={displayFont}
          size={isStory ? 74 : 56}
        />
        <div style={{ display: 'flex', fontSize: isStory ? '19px' : '15px', fontWeight: 700, letterSpacing: '0.24em', textTransform: 'uppercase', color: theme.darkBand }}>
          {presentsLine}
        </div>
        <div style={{ display: 'flex', width: '96px', height: '2px', background: theme.secondaryAccent }} />
      </div>

      {/* Center Medallion / Ensemble — mathematically locked to concentric gold rings when monogram mode */}
      {hasEnsemble ? (
        <div
          style={{
            position: 'absolute',
            top: isStory ? '460px' : '220px',
            left: '72px',
            right: '72px',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          {renderEnsembleGroup({
            contestants: input.contestants,
            theme,
            locale: input.locale,
            displayFont,
            monogram,
            crestInk: theme.darkBand,
            isStory,
          })}
        </div>
      ) : (
        <div
          style={{
            position: 'absolute',
            top: `${isStory ? 485 : 248}px`,
            left: `${isStory ? 345 : 408}px`,
            display: 'flex',
            width: `${isStory ? 390 : 264}px`,
            height: `${isStory ? 390 : 264}px`,
            borderRadius: '999px',
            background: '#efe6d6',
            border: '10px solid #ffffff',
            boxShadow: '0 22px 54px rgba(33,27,21,0.18)',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: displayFont,
            fontSize: `${isStory ? 136 : 92}px`,
            fontWeight: 700,
            color: theme.accent,
          }}
        >
          {monogram}
        </div>
      )}

      {/* Lower Sanctuary Wave Title + QR Footer */}
      <div
        style={{
          position: 'absolute',
          top: isStory ? '1048px' : '580px',
          left: '72px',
          right: '72px',
          bottom: isStory ? '148px' : '44px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: isStory ? '14px' : '6px' }}>
          <div style={{ display: 'flex', fontSize: isStory ? '22px' : '16px', fontWeight: 700, letterSpacing: '0.24em', color: theme.secondaryAccent }}>
            {openStatus}
          </div>
          <div
            style={{
              display: 'flex',
              fontFamily: displayFont,
              fontSize: `${eventTitleFontSize(input.eventTitle, input.format, theme.displayFont)}px`,
              fontWeight: 700,
              lineHeight: 1.04,
              color: '#fffaf0',
              textAlign: 'center',
              maxWidth: '900px',
            }}
          >
            {input.eventTitle}
          </div>
          <div style={{ display: 'flex', fontSize: isStory ? '20px' : '15px', fontWeight: 500, letterSpacing: '0.16em', color: '#e6dcc8' }}>
            {closesText ? `${featuringLine} · ${closesText}` : featuringLine}
          </div>
        </div>

        <LaunchQrCard
          qr={qr}
          scanHeadline={scanHeadline}
          rateLine={rateLine}
          displayRoute={displayRoute}
          bg="#fffdf8"
          ink={theme.darkBand}
          isStory={isStory}
        />
      </div>
    </div>
  );
}

/* ============================================================================
 * ARCHITECTURE 4 — RIBBON-BRACKET LAUNCH (royal, prestige)
 * ============================================================================ */
function renderRibbonBracketLaunch(input: EventPosterInput, c: LaunchCopy): ReactElement {
  const { theme, displayFont, qr, monogram, presentsLine, openStatus, scanHeadline, rateLine, closesText, featuringLine, displayRoute, isStory, width, height } = c;
  const bracketLabel = input.locale === 'fr' ? 'VOTES OUVERTS' : 'VOTING OPEN';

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
        padding: isStory ? '138px 72px 148px' : '46px 60px 44px',
        position: 'relative',
      }}
    >
      <div style={{ position: 'absolute', top: isStory ? '280px' : '90px', left: '60px', width: '960px', height: '960px', backgroundImage: theme.glow, display: 'flex' }} />
      {/* Sweeping dual luxury ribbons behind the ensemble */}
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', top: 0, left: 0 }}>
        <path
          d={`M -60 ${height * 0.56} C ${width * 0.25} ${height * 0.44}, ${width * 0.75} ${height * 0.68}, ${width + 60} ${height * 0.5} L ${width + 60} ${height * 0.56} C ${width * 0.75} ${height * 0.74}, ${width * 0.25} ${height * 0.5}, -60 ${height * 0.62} Z`}
          fill={theme.accent}
          opacity="0.22"
        />
        <path
          d={`M -60 ${height * 0.62} C ${width * 0.28} ${height * 0.52}, ${width * 0.72} ${height * 0.75}, ${width + 60} ${height * 0.58}`}
          fill="none"
          stroke={theme.accent}
          strokeWidth="2.5"
          opacity="0.48"
        />
        <circle cx={width * 0.14} cy={height * 0.18} r="4" fill={theme.accent} opacity="0.55" />
        <circle cx={width * 0.86} cy={height * 0.22} r="4" fill={theme.accent} opacity="0.55" />
      </svg>

      {/* Architectural Bracketed Billing Header */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: isStory ? '14px' : '6px', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <LaunchLogoMark
            logoUrl={input.logoUrl}
            eventTitle={input.eventTitle}
            monogram={monogram}
            accent={theme.accent}
            frameBg={theme.frameBg}
            displayFont={displayFont}
            size={isStory ? 66 : 50}
          />
          <div style={{ display: 'flex', fontSize: isStory ? '19px' : '15px', fontWeight: 700, letterSpacing: '0.24em', textTransform: 'uppercase', color: theme.muted }}>
            {presentsLine}
          </div>
        </div>

        {/* ┌ VOTING OPEN ┐ bracket box */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            borderLeft: `3px solid ${theme.accent}`,
            borderRight: `3px solid ${theme.accent}`,
            borderBottom: `3px solid ${theme.accent}`,
            padding: isStory ? '8px 42px 24px' : '6px 32px 16px',
            marginTop: '6px',
            maxWidth: '920px',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', fontSize: isStory ? '22px' : '17px', fontWeight: 700, letterSpacing: '0.28em', color: theme.accent, marginBottom: isStory ? '8px' : '4px' }}>
            {bracketLabel}
          </div>
          <div
            style={{
              display: 'flex',
              fontFamily: displayFont,
              fontSize: `${eventTitleFontSize(input.eventTitle, input.format, theme.displayFont)}px`,
              fontWeight: 700,
              lineHeight: 1.04,
              color: theme.ink,
              textAlign: 'center',
            }}
          >
            {input.eventTitle}
          </div>
        </div>
      </div>

      {/* Ensemble Showcase */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: isStory ? '24px' : '12px' }}>
        {renderEnsembleGroup({
          contestants: input.contestants,
          theme,
          locale: input.locale,
          displayFont,
          monogram,
          crestInk: theme.ink,
          isStory,
        })}
        <div style={{ display: 'flex', fontSize: isStory ? '20px' : '15px', fontWeight: 700, letterSpacing: '0.2em', color: theme.accent }}>
          {closesText ? `${openStatus} · ${closesText}` : `${featuringLine}`}
        </div>
      </div>

      <LaunchQrCard
        qr={qr}
        scanHeadline={scanHeadline}
        rateLine={rateLine}
        displayRoute={displayRoute}
        bg={theme.qrBg}
        ink={theme.qrInk}
        isStory={isStory}
      />
    </div>
  );
}

/**
 * Pure Satori template for Organizer Event Launch Posters (Story 1080x1920 & Square 1080x1080).
 * Upgraded to 4 genuinely distinct, theme-matched architectures across all 7 event themes.
 */
export function renderEventLaunchPosterElement(input: EventPosterInput): ReactElement {
  const copy = buildLaunchCopy(input);

  switch (copy.theme.layoutStyle) {
    case 'split-ballot':
      return renderSplitBallotLaunch(input, copy);
    case 'pop-starburst':
      return renderPopStarburstLaunch(input, copy);
    case 'wave-medallion':
      return renderWaveMedallionLaunch(input, copy);
    case 'ribbon-bracket':
    default:
      return renderRibbonBracketLaunch(input, copy);
  }
}

/**
 * Pure Satori template for the Ink-Friendly Printable A4 Venue & Table QR Poster (1240x1754 @ 150 DPI).
 * Pure white canvas behind giant pure-black QR inside gold camera viewfinder brackets
 * so any laser/inkjet office print scans instantly from 1-3 meters away.
 */
export function renderVenueA4PosterElement(input: EventPosterInput): ReactElement {
  const {
    locale,
    eventTitle,
    eventSlug,
    organizerName,
    logoUrl,
    logoLetters,
    pricePerVoteFcfa,
    closesAtLabel,
    eventUrl,
    shortHost,
  } = input;

  const width = 1240;
  const height = 1754;
  const emerald = '#0b3529';
  const sage = '#4f6b60';
  const gold = '#cc8b25';
  const goldSoft = 'rgba(204,139,37,0.28)';
  const qr = buildQrSvgData(eventUrl);
  const monogram = (logoLetters?.trim() || initialsOf(eventTitle)).slice(0, 3).toUpperCase();
  const host = organizerName?.trim() || 'VotezNow';

  const headline = locale === 'fr' ? 'SCANNEZ POUR VOTER' : 'SCAN TO VOTE';
  const subRate =
    locale === 'fr'
      ? `${pricePerVoteFcfa.toLocaleString('fr-FR')} FCFA / vote · MTN MoMo & Orange Money`
      : `${pricePerVoteFcfa.toLocaleString('en-US')} FCFA / vote · MTN MoMo & Orange Money`;
  const closesText = closesAtLabel
    ? locale === 'fr'
      ? `Clôture des votes : ${closesAtLabel}`
      : `Voting closes ${closesAtLabel}`
    : null;
  const steps =
    locale === 'fr'
      ? [
          { num: '01', label: 'Ouvrez la caméra' },
          { num: '02', label: 'Choisissez un finaliste' },
          { num: '03', label: 'Validez par MoMo / OM' },
        ]
      : [
          { num: '01', label: 'Point phone camera' },
          { num: '02', label: 'Pick your finalist' },
          { num: '03', label: 'Pay via MoMo / OM' },
        ];
  const footerText =
    locale === 'fr'
      ? 'Vote officiel · Propulsé par Krenux · 100 % vérifié Mobile Money'
      : 'Official voting · Powered by Krenux · 100% verified Mobile Money votes';
  const fallbackUrl = `${shortHost}/events/${eventSlug}`;

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: '#fffdf8',
        color: emerald,
        fontFamily: SANS_FONT,
        padding: '92px 88px 80px',
        position: 'relative',
      }}
    >
      {/* Ink-Friendly Double Hairline Print Frame + Gold Corner L-Brackets */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <rect x="38" y="38" width={width - 76} height={height - 76} fill="none" stroke="rgba(11,53,41,0.16)" strokeWidth="2" />
        <rect x="52" y="52" width={width - 104} height={height - 104} fill="none" stroke={goldSoft} strokeWidth="1.5" />
        <path d="M 30 98 L 30 30 L 98 30" fill="none" stroke={gold} strokeWidth="5" />
        <path d={`M ${width - 98} 30 L ${width - 30} 30 L ${width - 30} 98`} fill="none" stroke={gold} strokeWidth="5" />
        <path d={`M 30 ${height - 98} L 30 ${height - 30} L 98 ${height - 30}`} fill="none" stroke={gold} strokeWidth="5" />
        <path d={`M ${width - 98} ${height - 30} L ${width - 30} ${height - 30} L ${width - 30} ${height - 98}`} fill="none" stroke={gold} strokeWidth="5" />
      </svg>

      {/* Top Masthead */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '16px',
          width: '100%',
        }}
      >
        {logoUrl ? (
          <div
            style={{
              display: 'flex',
              width: '96px',
              height: '96px',
              borderRadius: '999px',
              border: `2.5px solid ${gold}`,
              overflow: 'hidden',
              background: '#f5efe2',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt={eventTitle}
              width={96}
              height={96}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              width: '96px',
              height: '96px',
              borderRadius: '999px',
              border: `2.5px solid ${gold}`,
              background: '#f7f1e3',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: "'Playfair Display', serif",
              fontSize: '36px',
              fontWeight: 700,
              color: emerald,
            }}
          >
            {monogram}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            fontSize: '20px',
            fontWeight: 700,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: sage,
          }}
        >
          {host}
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
            marginTop: '6px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontFamily: "'Playfair Display', serif",
              fontSize: locale === 'fr' ? '68px' : '78px',
              fontWeight: 700,
              lineHeight: 1.0,
              letterSpacing: '-0.02em',
              color: emerald,
            }}
          >
            {headline}
          </div>
          <AccentBrushUnderline color={gold} width={360} />
        </div>

        <div
          style={{
            display: 'flex',
            fontSize: '34px',
            fontWeight: 700,
            letterSpacing: '0.02em',
            color: emerald,
            marginTop: '8px',
            maxWidth: '960px',
            textAlign: 'center',
          }}
        >
          {eventTitle}
        </div>

        <div
          style={{
            display: 'flex',
            fontSize: '24px',
            fontWeight: 500,
            color: sage,
          }}
        >
          {subRate}
        </div>
      </div>

      {/* Giant Pure-Black QR Code Inside Gold Camera Viewfinder Brackets */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '30px',
        }}
      >
        <div
          style={{
            display: 'flex',
            position: 'relative',
            width: '560px',
            height: '560px',
            background: '#ffffff',
            border: '2px solid rgba(11,53,41,0.1)',
            borderRadius: '28px',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 22px 60px rgba(11,53,41,0.08)',
          }}
        >
          <svg
            viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
            width={452}
            height={452}
          >
            <rect x="0" y="0" width={qr.viewBoxSize} height={qr.viewBoxSize} fill="#ffffff" />
            <path d={qr.path} fill="#000000" />
          </svg>

          {/* Viewfinder corner brackets rendered last so they sit crisply over the white card edges */}
          <svg
            width="560"
            height="560"
            viewBox="0 0 560 560"
            style={{ position: 'absolute', top: 0, left: 0 }}
          >
            <path d="M 18 82 L 18 28 Q 18 18 28 18 L 82 18" fill="none" stroke={gold} strokeWidth="8" strokeLinecap="round" />
            <path d="M 478 18 L 532 18 Q 542 18 542 28 L 542 82" fill="none" stroke={gold} strokeWidth="8" strokeLinecap="round" />
            <path d="M 18 478 L 18 532 Q 18 542 28 542 L 82 542" fill="none" stroke={gold} strokeWidth="8" strokeLinecap="round" />
            <path d="M 478 542 L 532 542 Q 542 542 542 532 L 542 478" fill="none" stroke={gold} strokeWidth="8" strokeLinecap="round" />
          </svg>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              display: 'flex',
              fontSize: '28px',
              fontWeight: 700,
              color: emerald,
              letterSpacing: '0.02em',
            }}
          >
            {fallbackUrl}
          </div>
          {closesText && (
            <div style={{ display: 'flex', fontSize: '21px', fontWeight: 500, color: sage }}>
              {closesText}
            </div>
          )}
        </div>
      </div>

      {/* 3-Step Visual "How to Vote" Strip + Footer */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          gap: '34px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            gap: '24px',
            borderTop: '1.5px solid rgba(11,53,41,0.12)',
            paddingTop: '34px',
          }}
        >
          {steps.map((step, idx) => (
            <div
              key={step.num}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                flex: 1,
                gap: '10px',
              }}
            >
              <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke={emerald} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                {idx === 0 && (
                  <g>
                    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                    <circle cx="12" cy="13" r="3" />
                  </g>
                )}
                {idx === 1 && (
                  <g>
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <polyline points="16 11 18 13 22 9" />
                  </g>
                )}
                {idx === 2 && (
                  <g>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <polyline points="9 12 11 14 15 10" />
                  </g>
                )}
              </svg>
              <div
                style={{
                  display: 'flex',
                  fontSize: '20px',
                  fontWeight: 700,
                  letterSpacing: '0.16em',
                  color: gold,
                }}
              >
                {step.num}
              </div>
              <div
                style={{
                  display: 'flex',
                  fontSize: '22px',
                  fontWeight: 700,
                  color: emerald,
                  lineHeight: 1.25,
                }}
              >
                {step.label}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            width: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            borderTop: '1px solid rgba(11,53,41,0.1)',
            paddingTop: '22px',
            fontSize: '19px',
            fontWeight: 500,
            color: sage,
            letterSpacing: '0.02em',
          }}
        >
          {renderKrenuxMarkSvg({ size: 22, variant: 'light', clipId: 'krenux-venue-a4' })}
          <div style={{ display: 'flex' }}>{footerText}</div>
        </div>
      </div>
    </div>
  );
}
