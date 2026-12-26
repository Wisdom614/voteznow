import type { ReactElement } from 'react';
import { PosterBackgroundMotif } from '@/lib/promo/poster-template';
import {
  POSTER_THEMES,
  type PosterDisplayFont,
  type PosterFormat,
} from '@/lib/promo/poster-themes';
import { buildQrSvgData } from '@/lib/promo/qr-svg';
import { formatContestantNumber } from '@/lib/utils/ranking';
import type { EventTemplateKey } from '@/types/domain';

export interface EventPosterContestant {
  name: string;
  number: string;
  photoUrl?: string | null;
}

export interface EventPosterInput {
  template: EventTemplateKey;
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
    if (len <= 16) return condensed ? 88 : 74;
    if (len <= 26) return condensed ? 74 : 62;
    if (len <= 36) return condensed ? 62 : 52;
    return condensed ? 54 : 44;
  }
  if (len <= 18) return condensed ? 64 : 54;
  if (len <= 28) return condensed ? 54 : 46;
  return condensed ? 46 : 38;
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
        {/* Delicate left & right laurel leaves */}
        <ellipse cx="48" cy="212" rx="22" ry="9" transform="rotate(-48 48 212)" fill={accent} opacity="0.65" />
        <ellipse cx="36" cy="176" rx="22" ry="9" transform="rotate(-24 36 176)" fill={accent} opacity="0.75" />
        <ellipse cx="40" cy="138" rx="20" ry="8" transform="rotate(6 40 138)" fill={accent} opacity="0.68" />
        <ellipse cx="58" cy="104" rx="18" ry="8" transform="rotate(34 58 104)" fill={accent} opacity="0.58" />
        <ellipse cx="272" cy="212" rx="22" ry="9" transform="rotate(48 272 212)" fill={accent} opacity="0.65" />
        <ellipse cx="284" cy="176" rx="22" ry="9" transform="rotate(24 284 176)" fill={accent} opacity="0.75" />
        <ellipse cx="280" cy="138" rx="20" ry="8" transform="rotate(-6 280 138)" fill={accent} opacity="0.68" />
        <ellipse cx="262" cy="104" rx="18" ry="8" transform="rotate(-34 262 104)" fill={accent} opacity="0.58" />
        {/* Top crown diamond */}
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
  offsetTop = 0,
  marginLeft = 0,
  marginRight = 0,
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
  offsetTop?: number;
  marginLeft?: number;
  marginRight?: number;
}) {
  const numLabel = formatContestantNumber(contestant.number, locale);
  const initials = initialsOf(contestant.name);
  const shadow = featured
    ? '0 28px 64px rgba(0,0,0,0.48)'
    : '0 18px 40px rgba(0,0,0,0.34)';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
        width: `${width}px`,
        height: `${height}px`,
        marginTop: `${offsetTop}px`,
        marginLeft: `${marginLeft}px`,
        marginRight: `${marginRight}px`,
        borderRadius: featured ? '28px' : '22px',
        border: `${featured ? 3.5 : 2}px solid ${featured ? accent : border}`,
        background: frameBg,
        overflow: 'hidden',
        boxShadow: shadow,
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

/**
 * Pure Satori template for Organizer Event Launch Posters (Story 1080x1920 & Square 1080x1080).
 * Uses theme-matched ensemble triptych (or laurel monogram crest when 0 finalists),
 * hand-drawn brush stroke underline, zero generic AI pills, and crisp vector QR hub card.
 */
export function renderEventLaunchPosterElement(input: EventPosterInput): ReactElement {
  const {
    template,
    format,
    locale,
    eventTitle,
    eventSlug,
    organizerName,
    logoUrl,
    logoLetters,
    pricePerVoteFcfa,
    closesAtLabel,
    contestants,
    totalContestants,
    eventUrl,
    shortHost,
  } = input;

  const theme = POSTER_THEMES[template] ?? POSTER_THEMES.royal;
  const width = 1080;
  const height = format === 'story' ? 1920 : 1080;
  const displayFont = displayFontStack(theme.displayFont);
  const qr = buildQrSvgData(eventUrl);
  const monogram = (logoLetters?.trim() || initialsOf(eventTitle)).slice(0, 3).toUpperCase();
  const host = organizerName?.trim() || 'VotezNow';

  const presentsLine =
    locale === 'fr' ? `${host} PRÉSENTE` : `${host} PRESENTS`;
  const openStatus =
    locale === 'fr' ? 'LES VOTES SONT OUVERTS' : 'VOTING IS NOW OPEN';
  const scanHeadline =
    locale === 'fr' ? 'Scannez pour voter' : 'Scan to vote now';
  const rateLine =
    locale === 'fr'
      ? `${pricePerVoteFcfa.toLocaleString('fr-FR')} FCFA / vote · MTN MoMo · Orange Money`
      : `${pricePerVoteFcfa.toLocaleString('en-US')} FCFA / vote · MTN MoMo · Orange Money`;
  const closesText = closesAtLabel
    ? locale === 'fr'
      ? `Clôture : ${closesAtLabel}`
      : `Closes ${closesAtLabel}`
    : null;
  const featuringLine =
    totalContestants > 0
      ? locale === 'fr'
        ? `AVEC ${totalContestants} FINALISTE${totalContestants === 1 ? '' : 'S'} OFFICIEL${totalContestants === 1 ? '' : 'S'}`
        : `FEATURING ${totalContestants} OFFICIAL FINALIST${totalContestants === 1 ? '' : 'S'}`
      : locale === 'fr'
        ? 'COMPÉTITION OFFICIELLE'
        : 'OFFICIAL COMPETITION';
  const displayRoute = `${shortHost}/events/${eventSlug}`;

  const cardShadow = theme.isLight
    ? '0 22px 54px rgba(33,27,21,0.12)'
    : '0 28px 68px rgba(0,0,0,0.38)';

  const renderLogoMark = (size: number) =>
    logoUrl ? (
      <div
        style={{
          display: 'flex',
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '999px',
          border: `2.5px solid ${theme.accent}`,
          overflow: 'hidden',
          background: theme.frameBg,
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
    ) : (
      <div
        style={{
          display: 'flex',
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '999px',
          border: `2px solid ${theme.accent}`,
          background: theme.frameBg,
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: displayFont,
          fontSize: `${Math.round(size * 0.36)}px`,
          fontWeight: 700,
          color: theme.accent,
        }}
      >
        {monogram}
      </div>
    );

  const showcaseCount = Math.min(3, contestants.length);
  const renderEnsemble = (isStory: boolean) => {
    if (showcaseCount === 0) {
      return (
        <LaurelCrestSvg
          accent={theme.accent}
          subtle={theme.frameOuterBorder}
          monogram={monogram}
          displayFont={displayFont}
          ink={theme.ink}
          size={isStory ? 360 : 250}
        />
      );
    }

    if (showcaseCount === 1) {
      return (
        <EnsemblePortraitCard
          contestant={contestants[0]}
          width={isStory ? 370 : 260}
          height={isStory ? 450 : 316}
          accent={theme.accent}
          ink={theme.isLight ? '#211b15' : '#0b1814'}
          frameBg={theme.frameBg}
          border={theme.frameOuterBorder}
          scrimBottom={theme.scrimBottom}
          locale={locale}
          displayFont={displayFont}
          featured
        />
      );
    }

    if (showcaseCount === 2) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: isStory ? '28px' : '22px' }}>
          <EnsemblePortraitCard
            contestant={contestants[0]}
            width={isStory ? 300 : 230}
            height={isStory ? 374 : 284}
            accent={theme.accent}
            ink={theme.isLight ? '#211b15' : '#0b1814'}
            frameBg={theme.frameBg}
            border={theme.frameOuterBorder}
            scrimBottom={theme.scrimBottom}
            locale={locale}
            displayFont={displayFont}
            featured
          />
          <EnsemblePortraitCard
            contestant={contestants[1]}
            width={isStory ? 300 : 230}
            height={isStory ? 374 : 284}
            accent={theme.accent}
            ink={theme.isLight ? '#211b15' : '#0b1814'}
            frameBg={theme.frameBg}
            border={theme.frameOuterBorder}
            scrimBottom={theme.scrimBottom}
            locale={locale}
            displayFont={displayFont}
            featured
          />
        </div>
      );
    }

    // Staggered 3-finalist triptych — left & right behind, center showcase rendered last on top!
    const sideW = isStory ? 248 : 212;
    const sideH = isStory ? 314 : 254;
    const centerW = isStory ? 318 : 262;
    const centerH = isStory ? 398 : 316;
    const overlap = isStory ? -36 : -24;

    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          width: isStory ? '860px' : '740px',
          height: `${centerH + (isStory ? 44 : 18)}px`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: isStory ? '62px' : '46px',
            top: isStory ? '68px' : '40px',
            display: 'flex',
          }}
        >
          <EnsemblePortraitCard
            contestant={contestants[1]}
            width={sideW}
            height={sideH}
            accent={theme.accent}
            ink={theme.isLight ? '#211b15' : '#0b1814'}
            frameBg={theme.frameBg}
            border={theme.frameOuterBorder}
            scrimBottom={theme.scrimBottom}
            locale={locale}
            displayFont={displayFont}
            marginRight={overlap}
          />
        </div>
        <div
          style={{
            position: 'absolute',
            right: isStory ? '62px' : '46px',
            top: isStory ? '68px' : '40px',
            display: 'flex',
          }}
        >
          <EnsemblePortraitCard
            contestant={contestants[2]}
            width={sideW}
            height={sideH}
            accent={theme.accent}
            ink={theme.isLight ? '#211b15' : '#0b1814'}
            frameBg={theme.frameBg}
            border={theme.frameOuterBorder}
            scrimBottom={theme.scrimBottom}
            locale={locale}
            displayFont={displayFont}
            marginLeft={overlap}
          />
        </div>
        {/* Centerpiece rendered last so Satori paints it cleanly on top of side portraits */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            marginBottom: isStory ? '20px' : '10px',
          }}
        >
          <EnsemblePortraitCard
            contestant={contestants[0]}
            width={centerW}
            height={centerH}
            accent={theme.accent}
            ink={theme.isLight ? '#211b15' : '#0b1814'}
            frameBg={theme.frameBg}
            border={theme.frameBorder}
            scrimBottom={theme.scrimBottom}
            locale={locale}
            displayFont={displayFont}
            featured
          />
        </div>
      </div>
    );
  };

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
          padding: '144px 72px 164px',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '320px',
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

        {/* Top Billing Header */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '18px',
            width: '100%',
            textAlign: 'center',
          }}
        >
          {renderLogoMark(82)}
          <div
            style={{
              display: 'flex',
              fontSize: '20px',
              fontWeight: 700,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              color: theme.muted,
            }}
          >
            {presentsLine}
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
              maxWidth: '900px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontFamily: displayFont,
                fontSize: `${eventTitleFontSize(eventTitle, 'story', theme.displayFont)}px`,
                fontWeight: 700,
                lineHeight: 1.04,
                letterSpacing: theme.displayFont === 'Barlow Condensed' ? '0.02em' : '-0.02em',
                textTransform: theme.displayFont === 'Barlow Condensed' ? 'uppercase' : 'none',
                color: theme.ink,
                textAlign: 'center',
              }}
            >
              {eventTitle}
            </div>
            <AccentBrushUnderline color={theme.accent} width={280} />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              gap: '14px',
              fontSize: '21px',
              fontWeight: 700,
              letterSpacing: '0.22em',
              color: theme.accent,
              marginTop: '4px',
            }}
          >
            <div style={{ width: '8px', height: '8px', background: theme.accent, transform: 'rotate(45deg)', display: 'flex' }} />
            <div style={{ display: 'flex', whiteSpace: 'nowrap' }}>{openStatus}</div>
            <div style={{ width: '8px', height: '8px', background: theme.accent, transform: 'rotate(45deg)', display: 'flex' }} />
          </div>
        </div>

        {/* Center Ensemble Cast Showcase */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '26px',
            width: '100%',
          }}
        >
          {renderEnsemble(true)}

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: '22px',
                fontWeight: 700,
                letterSpacing: '0.2em',
                color: theme.accent,
                textTransform: 'uppercase',
              }}
            >
              {featuringLine}
            </div>
            {closesText && (
              <div
                style={{
                  display: 'flex',
                  fontSize: '22px',
                  fontWeight: 500,
                  color: theme.muted,
                  letterSpacing: '0.06em',
                }}
              >
                {closesText}
              </div>
            )}
          </div>
        </div>

        {/* High-Contrast Footer QR Action Card */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            background: theme.qrBg,
            color: theme.qrInk,
            borderRadius: '28px',
            border: theme.isLight ? '1px solid rgba(154,116,43,0.18)' : 'none',
            padding: '26px 32px',
            boxShadow: cardShadow,
            gap: '28px',
          }}
        >
          <div style={{ display: 'flex', width: '172px', height: '172px', flexShrink: 0 }}>
            <svg viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`} width={172} height={172}>
              <rect x="0" y="0" width={qr.viewBoxSize} height={qr.viewBoxSize} fill={theme.qrBg} />
              <path d={qr.path} fill={theme.qrInk} />
            </svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
            <div style={{ display: 'flex', fontSize: '36px', fontWeight: 700, letterSpacing: '-0.02em', color: theme.qrInk }}>
              {scanHeadline}
            </div>
            <div style={{ display: 'flex', fontSize: '20px', fontWeight: 500, color: '#475569', lineHeight: 1.3 }}>
              {rateLine}
            </div>
            <div style={{ display: 'flex', fontSize: '18px', fontWeight: 700, color: '#64748b', letterSpacing: '0.02em', marginTop: '4px' }}>
              {displayRoute}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Square 1080x1080 Feed Poster */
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
        padding: '62px 66px 58px',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '140px',
          left: '160px',
          width: '760px',
          height: '760px',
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

      {/* Compact Top Billing Header */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: '16px',
            fontWeight: 700,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: theme.muted,
          }}
        >
          {presentsLine}
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: displayFont,
            fontSize: `${eventTitleFontSize(eventTitle, 'square', theme.displayFont)}px`,
            fontWeight: 700,
            lineHeight: 1.04,
            letterSpacing: theme.displayFont === 'Barlow Condensed' ? '0.02em' : '-0.02em',
            textTransform: theme.displayFont === 'Barlow Condensed' ? 'uppercase' : 'none',
            color: theme.ink,
            textAlign: 'center',
            maxWidth: '900px',
          }}
        >
          {eventTitle}
        </div>
        <AccentBrushUnderline color={theme.accent} width={220} />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '16px',
            fontWeight: 700,
            letterSpacing: '0.2em',
            color: theme.accent,
            marginTop: '2px',
          }}
        >
          <div style={{ width: '6px', height: '6px', background: theme.accent, transform: 'rotate(45deg)', display: 'flex' }} />
          <div style={{ display: 'flex' }}>{openStatus}</div>
          <div style={{ width: '6px', height: '6px', background: theme.accent, transform: 'rotate(45deg)', display: 'flex' }} />
        </div>
      </div>

      {/* Ensemble Cast Strip */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
        {renderEnsemble(false)}
        <div style={{ display: 'flex', fontSize: '16px', fontWeight: 700, letterSpacing: '0.18em', color: theme.accent, textTransform: 'uppercase' }}>
          {featuringLine}
        </div>
      </div>

      {/* Sleek Bottom QR Action Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          background: theme.qrBg,
          color: theme.qrInk,
          borderRadius: '24px',
          border: theme.isLight ? '1px solid rgba(154,116,43,0.18)' : 'none',
          padding: '18px 26px',
          boxShadow: cardShadow,
          gap: '24px',
        }}
      >
        <div style={{ display: 'flex', width: '126px', height: '126px', flexShrink: 0 }}>
          <svg viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`} width={126} height={126}>
            <rect x="0" y="0" width={qr.viewBoxSize} height={qr.viewBoxSize} fill={theme.qrBg} />
            <path d={qr.path} fill={theme.qrInk} />
          </svg>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', flex: 1 }}>
          <div style={{ display: 'flex', fontSize: '28px', fontWeight: 700, color: theme.qrInk }}>
            {scanHeadline}
          </div>
          <div style={{ display: 'flex', fontSize: '17px', fontWeight: 500, color: '#475569' }}>
            {rateLine}
          </div>
          <div style={{ display: 'flex', fontSize: '16px', fontWeight: 700, color: '#64748b' }}>
            {displayRoute}
          </div>
        </div>
      </div>
    </div>
  );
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
      ? 'Vote officiel sécurisé par VotezNow · 100 % vérifié Mobile Money'
      : 'Official voting powered by VotezNow · 100% verified Mobile Money votes';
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
                  <>
                    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                    <circle cx="12" cy="13" r="3" />
                  </>
                )}
                {idx === 1 && (
                  <>
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <polyline points="16 11 18 13 22 9" />
                  </>
                )}
                {idx === 2 && (
                  <>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <polyline points="9 12 11 14 15 10" />
                  </>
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
            justifyContent: 'center',
            borderTop: '1px solid rgba(11,53,41,0.1)',
            paddingTop: '22px',
            fontSize: '19px',
            fontWeight: 500,
            color: sage,
            letterSpacing: '0.02em',
          }}
        >
          {footerText}
        </div>
      </div>
    </div>
  );
}
