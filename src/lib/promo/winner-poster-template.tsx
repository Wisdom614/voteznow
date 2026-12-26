import type { ReactElement } from 'react';
import { PosterBackgroundMotif } from '@/lib/promo/poster-template';
import {
  POSTER_THEMES,
  type PosterDisplayFont,
  type PosterFormat,
} from '@/lib/promo/poster-themes';
import { buildQrSvgData } from '@/lib/promo/qr-svg';
import { formatContestantNumber, formatOrdinalRank } from '@/lib/utils/ranking';
import type { EventTemplateKey, WinnerDisplayMode } from '@/types/domain';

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

function championNameSize(
  name: string,
  format: PosterFormat,
  isTie: boolean,
  displayFont: PosterDisplayFont,
): number {
  const len = name.trim().length;
  const condensed = displayFont === 'Barlow Condensed';
  if (isTie) {
    return format === 'story' ? (condensed ? 44 : 38) : condensed ? 34 : 30;
  }
  if (format === 'story') {
    if (len <= 14) return condensed ? 80 : 68;
    if (len <= 22) return condensed ? 68 : 58;
    return condensed ? 56 : 48;
  }
  if (len <= 16) return condensed ? 56 : 46;
  return condensed ? 46 : 38;
}

function GoldCrownLaurelSvg({
  accent,
  size = 116,
}: {
  accent: string;
  size?: number;
}) {
  return (
    <svg width={size} height={Math.round(size * 0.52)} viewBox="0 0 180 94">
      {/* Subtle left & right laurel sprigs flanking the crown */}
      <ellipse cx="26" cy="64" rx="14" ry="5.5" transform="rotate(-48 26 64)" fill={accent} opacity="0.62" />
      <ellipse cx="18" cy="46" rx="14" ry="5.5" transform="rotate(-18 18 46)" fill={accent} opacity="0.72" />
      <ellipse cx="24" cy="28" rx="12" ry="5" transform="rotate(20 24 28)" fill={accent} opacity="0.6" />
      <ellipse cx="154" cy="64" rx="14" ry="5.5" transform="rotate(48 154 64)" fill={accent} opacity="0.62" />
      <ellipse cx="162" cy="46" rx="14" ry="5.5" transform="rotate(18 162 46)" fill={accent} opacity="0.72" />
      <ellipse cx="156" cy="28" rx="12" ry="5" transform="rotate(-20 156 28)" fill={accent} opacity="0.6" />
      {/* Sculpted minimal royal crown */}
      <path
        d="M 48 66 L 42 30 L 68 48 L 90 18 L 112 48 L 138 30 L 132 66 Z"
        fill={accent}
        opacity="0.96"
      />
      <rect x="46" y="70" width="88" height="9" rx="4" fill={accent} opacity="0.96" />
      <circle cx="90" cy="14" r="5" fill={accent} />
      <circle cx="42" cy="25" r="4" fill={accent} />
      <circle cx="138" cy="25" r="4" fill={accent} />
    </svg>
  );
}

function AccentBrushUnderline({
  color,
  width = 270,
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
        opacity="0.88"
      />
      <path
        d="M 48 19 C 114 12, 196 11, 266 15 C 194 16, 120 19, 60 21 Z"
        fill={color}
        opacity="0.54"
      />
    </svg>
  );
}

function WinnerCelebrationOverlay({
  accent,
  width,
  height,
}: {
  accent: string;
  width: number;
  height: number;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: 'absolute', top: 0, left: 0 }}
    >
      {/* Soft bokeh light rings & glowing dust along outer margins */}
      <circle cx={width * 0.12} cy={height * 0.13} r="44" fill={accent} opacity="0.09" />
      <circle cx={width * 0.88} cy={height * 0.16} r="36" fill="none" stroke={accent} strokeWidth="2" opacity="0.22" />
      <circle cx={width * 0.1} cy={height * 0.72} r="28" fill="none" stroke={accent} strokeWidth="1.8" opacity="0.18" />
      <circle cx={width * 0.9} cy={height * 0.68} r="40" fill={accent} opacity="0.08" />

      {/* 4-point celebration sparkles */}
      <path d={`M ${width * 0.18} ${height * 0.18} l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 Z`} fill={accent} opacity="0.72" />
      <path d={`M ${width * 0.82} ${height * 0.11} l 5 12 l 12 5 l -12 5 l -5 12 l -5 -12 l -12 -5 l 12 -5 Z`} fill={accent} opacity="0.76" />
      <path d={`M ${width * 0.14} ${height * 0.56} l 3.5 9 l 9 3.5 l -9 3.5 l -3.5 9 l -3.5 -9 l -9 -3.5 l 9 -3.5 Z`} fill={accent} opacity="0.58" />
      <path d={`M ${width * 0.86} ${height * 0.52} l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 Z`} fill={accent} opacity="0.62" />

      {/* Sparse gold foil confetti flecks */}
      <rect x={width * 0.28} y={height * 0.05} width="14" height="6" rx="2" transform={`rotate(-22 ${width * 0.28} ${height * 0.05})`} fill={accent} opacity="0.55" />
      <rect x={width * 0.7} y={height * 0.07} width="16" height="6" rx="2" transform={`rotate(28 ${width * 0.7} ${height * 0.07})`} fill={accent} opacity="0.52" />
      <rect x={width * 0.08} y={height * 0.34} width="12" height="5" rx="2" transform={`rotate(36 ${width * 0.08} ${height * 0.34})`} fill={accent} opacity="0.46" />
      <rect x={width * 0.92} y={height * 0.36} width="14" height="6" rx="2" transform={`rotate(-32 ${width * 0.92} ${height * 0.36})`} fill={accent} opacity="0.48" />
      <circle cx={width * 0.24} cy={height * 0.27} r="4.5" fill={accent} opacity="0.55" />
      <circle cx={width * 0.78} cy={height * 0.26} r="4" fill={accent} opacity="0.5" />
    </svg>
  );
}

/**
 * Pure Satori template for Official Winner Announcement Posters (Story 1080x1920 & Square 1080x1080).
 * Supports single champion, tied co-winners, optional top-3 podium strip, and zero generic AI pills.
 */
export function renderWinnerPosterElement(input: WinnerPosterInput): ReactElement {
  const {
    template,
    format,
    locale,
    eventTitle,
    eventSlug,
    announcedDateLabel,
    displayMode,
    totalVotes,
    champions,
    runnersUp,
    eventUrl,
    shortHost,
  } = input;

  const theme = POSTER_THEMES[template] ?? POSTER_THEMES.royal;
  const isStory = format === 'story';
  const width = 1080;
  const height = isStory ? 1920 : 1080;
  const displayFont = displayFontStack(theme.displayFont);
  const qr = buildQrSvgData(eventUrl);
  const shownChampions = champions.slice(0, 2);
  const isTie = shownChampions.length > 1;
  const shownRunners = displayMode === 'podium' ? runnersUp.slice(0, 2) : [];

  const headline = isTie
    ? locale === 'fr'
      ? 'EX ÆQUO OFFICIELS'
      : 'OFFICIAL CO-WINNERS'
    : locale === 'fr'
      ? 'LAURÉAT OFFICIEL'
      : 'OFFICIAL WINNER';
  const resultsNote = announcedDateLabel
    ? locale === 'fr'
      ? `Résultats officiels vérifiés · ${announcedDateLabel}`
      : `Official verified results · ${announcedDateLabel}`
    : locale === 'fr'
      ? 'Résultats officiels vérifiés · VotezNow'
      : 'Official verified results · VotezNow';
  const displayRoute = `${shortHost}/events/${eventSlug}#winners`;
  const frameShadow = theme.isLight
    ? '0 24px 58px rgba(33,27,21,0.16)'
    : '0 32px 84px rgba(0,0,0,0.48)';

  const renderChampionPortrait = (
    member: WinnerPosterMember,
    w: number,
    h: number,
  ) => {
    const rankLabel = formatOrdinalRank(1, locale);
    const numLabel = formatContestantNumber(member.number, locale);
    const badgeText = `${rankLabel} · ${numLabel}`;
    const initials = initialsOf(member.name);

    return (
      <div
        key={member.id}
        style={{
          display: 'flex',
          padding: isStory ? '10px' : '7px',
          borderRadius: theme.frameRadius,
          border: `1.5px solid ${theme.frameOuterBorder}`,
          boxShadow: frameShadow,
        }}
      >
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
                  width: `${Math.round(w * 0.6)}px`,
                  height: `${Math.round(w * 0.6)}px`,
                  borderRadius: '999px',
                  border: `1.5px solid ${theme.frameOuterBorder}`,
                  display: 'flex',
                }}
              />
              <div
                style={{
                  display: 'flex',
                  fontFamily: displayFont,
                  fontSize: `${Math.round(w * 0.3)}px`,
                  fontWeight: 700,
                  color: theme.accent,
                  marginBottom: '26px',
                }}
              >
                {initials}
              </div>
            </div>
          )}

          {member.photoUrl && (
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
              bottom: isStory ? '22px' : '16px',
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: theme.accent,
              color: theme.accentInk,
              padding: isStory ? '9px 22px' : '6px 16px',
              borderRadius: '8px',
              fontSize: isTie ? (isStory ? '19px' : '15px') : isStory ? '23px' : '17px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              whiteSpace: 'nowrap',
              boxShadow: '0 8px 20px rgba(0,0,0,0.32)',
            }}
          >
            {badgeText}
          </div>
        </div>
      </div>
    );
  };

  const primaryChamp = shownChampions[0];
  const champVotes = primaryChamp?.votes ?? 0;
  const sharePct = totalVotes > 0 ? Math.round((champVotes / totalVotes) * 100) : 0;
  const tallyLine =
    totalVotes > 0
      ? locale === 'fr'
        ? `${champVotes.toLocaleString('fr-FR')} VOTES VÉRIFIÉS · ${sharePct} %`
        : `${champVotes.toLocaleString('en-US')} VERIFIED VOTES · ${sharePct}%`
      : null;

  const renderPodiumStrip = () => {
    if (shownRunners.length === 0) return null;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          borderTop: `1px solid ${theme.frameOuterBorder}`,
          borderBottom: `1px solid ${theme.frameOuterBorder}`,
          padding: isStory ? '22px 12px' : '14px 10px',
          gap: isStory ? '36px' : '28px',
        }}
      >
        {shownRunners.map((runner, idx) => {
          const rankLabel = formatOrdinalRank(runner.rank || idx + shownChampions.length + 1, locale);
          const numLabel = formatContestantNumber(runner.number, locale);
          const avatarSize = isStory ? 56 : 44;
          return (
            <div
              key={runner.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: isStory ? '14px' : '10px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  width: `${avatarSize}px`,
                  height: `${avatarSize}px`,
                  borderRadius: '999px',
                  border: `2px solid ${theme.frameOuterBorder}`,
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
                  <div
                    style={{
                      display: 'flex',
                      fontSize: isStory ? '20px' : '16px',
                      fontWeight: 700,
                      color: theme.accent,
                    }}
                  >
                    {initialsOf(runner.name)}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <div
                  style={{
                    display: 'flex',
                    fontSize: isStory ? '15px' : '13px',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    color: theme.accent,
                    textTransform: 'uppercase',
                  }}
                >
                  {`${rankLabel} · ${numLabel}`}
                </div>
                <div
                  style={{
                    display: 'flex',
                    fontSize: isStory ? '22px' : '18px',
                    fontWeight: 700,
                    color: theme.ink,
                  }}
                >
                  {runner.name}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  if (isStory) {
    const portraitW = isTie ? 320 : 456;
    const portraitH = isTie ? 386 : 540;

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
          padding: '138px 74px 146px',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '300px',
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
        <WinnerCelebrationOverlay accent={theme.accent} width={width} height={height} />

        {/* Crowning Masthead */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '14px',
            width: '100%',
          }}
        >
          <GoldCrownLaurelSvg accent={theme.accent} size={132} />
          <div
            style={{
              display: 'flex',
              fontSize: '21px',
              fontWeight: 700,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: theme.muted,
              maxWidth: '860px',
              textAlign: 'center',
            }}
          >
            {eventTitle}
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontFamily: displayFont,
                fontSize: isTie ? '58px' : '68px',
                fontWeight: 700,
                lineHeight: 1.0,
                letterSpacing: theme.displayFont === 'Barlow Condensed' ? '0.04em' : '-0.02em',
                color: theme.accent,
              }}
            >
              {headline}
            </div>
            <AccentBrushUnderline color={theme.accent} width={290} />
          </div>
        </div>

        {/* Champion Spotlight + Podium Strip */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            gap: '28px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '28px' }}>
            {shownChampions.map((champ) => renderChampionPortrait(champ, portraitW, portraitH))}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: '10px',
              maxWidth: '900px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontFamily: displayFont,
                fontSize: `${championNameSize(
                  shownChampions.map((c) => c.name).join(' & '),
                  'story',
                  isTie,
                  theme.displayFont,
                )}px`,
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: theme.displayFont === 'Barlow Condensed' ? '0.02em' : '-0.02em',
                textTransform: theme.displayFont === 'Barlow Condensed' ? 'uppercase' : 'none',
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
                  fontSize: '23px',
                  fontWeight: 500,
                  letterSpacing: '0.14em',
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
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '14px',
                  marginTop: '6px',
                  fontSize: '20px',
                  fontWeight: 700,
                  letterSpacing: '0.18em',
                  color: theme.accent,
                }}
              >
                <div style={{ width: '7px', height: '7px', background: theme.accent, transform: 'rotate(45deg)', display: 'flex' }} />
                <div style={{ display: 'flex', whiteSpace: 'nowrap' }}>{tallyLine}</div>
                <div style={{ width: '7px', height: '7px', background: theme.accent, transform: 'rotate(45deg)', display: 'flex' }} />
              </div>
            )}
          </div>

          {renderPodiumStrip()}
        </div>

        {/* Verified Results Footer */}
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
            padding: '20px 26px',
            gap: '24px',
            boxShadow: theme.isLight
              ? '0 18px 46px rgba(33,27,21,0.1)'
              : '0 22px 52px rgba(0,0,0,0.34)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
            <div style={{ display: 'flex', fontSize: '23px', fontWeight: 700, color: theme.qrInk }}>
              {resultsNote}
            </div>
            <div style={{ display: 'flex', fontSize: '18px', fontWeight: 500, color: '#64748b' }}>
              {displayRoute}
            </div>
          </div>
          <div style={{ display: 'flex', width: '112px', height: '112px', flexShrink: 0 }}>
            <svg viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`} width={112} height={112}>
              <rect x="0" y="0" width={qr.viewBoxSize} height={qr.viewBoxSize} fill={theme.qrBg} />
              <path d={qr.path} fill={theme.qrInk} />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  /* Square 1080x1080 Feed Winner Poster */
  const sqW = isTie ? 230 : 300;
  const sqH = isTie ? 276 : 360;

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
        padding: '48px 62px 46px',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '120px',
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
      <WinnerCelebrationOverlay accent={theme.accent} width={width} height={height} />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '6px',
        }}
      >
        <GoldCrownLaurelSvg accent={theme.accent} size={94} />
        <div
          style={{
            display: 'flex',
            fontSize: '16px',
            fontWeight: 700,
            letterSpacing: '0.2em',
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
            fontSize: isTie ? '42px' : '50px',
            fontWeight: 700,
            lineHeight: 1.02,
            color: theme.accent,
          }}
        >
          {headline}
        </div>
        <AccentBrushUnderline color={theme.accent} width={220} />
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '14px',
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
          {shownChampions.map((champ) => renderChampionPortrait(champ, sqW, sqH))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
          <div
            style={{
              display: 'flex',
              fontFamily: displayFont,
              fontSize: `${championNameSize(
                shownChampions.map((c) => c.name).join(' & '),
                'square',
                isTie,
                theme.displayFont,
              )}px`,
              fontWeight: 700,
              color: theme.ink,
              textAlign: 'center',
            }}
          >
            {shownChampions.map((c) => c.name).join(' & ')}
          </div>
          {tallyLine && (
            <div style={{ display: 'flex', fontSize: '15px', fontWeight: 700, letterSpacing: '0.16em', color: theme.accent }}>
              {tallyLine}
            </div>
          )}
        </div>

        {renderPodiumStrip()}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          background: theme.qrBg,
          color: theme.qrInk,
          borderRadius: '18px',
          padding: '14px 22px',
          gap: '18px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', flex: 1 }}>
          <div style={{ display: 'flex', fontSize: '18px', fontWeight: 700, color: theme.qrInk }}>
            {resultsNote}
          </div>
          <div style={{ display: 'flex', fontSize: '14px', fontWeight: 500, color: '#64748b' }}>
            {displayRoute}
          </div>
        </div>
        <div style={{ display: 'flex', width: '82px', height: '82px', flexShrink: 0 }}>
          <svg viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`} width={82} height={82}>
            <rect x="0" y="0" width={qr.viewBoxSize} height={qr.viewBoxSize} fill={theme.qrBg} />
            <path d={qr.path} fill={theme.qrInk} />
          </svg>
        </div>
      </div>
    </div>
  );
}
