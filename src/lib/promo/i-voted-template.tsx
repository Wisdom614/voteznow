import type { ReactElement } from 'react';
import { sanitizeVoterDisplayName } from '@/lib/promo/captions';
import { PosterBackgroundMotif } from '@/lib/promo/poster-template';
import { POSTER_THEMES, type PosterDisplayFont } from '@/lib/promo/poster-themes';
import { buildQrSvgData } from '@/lib/promo/qr-svg';
import { formatContestantNumber } from '@/lib/utils/ranking';
import type { EventTemplateKey } from '@/types/domain';

export interface IVotedCardInput {
  template: EventTemplateKey;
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

function voterNameFontSize(name: string, displayFont: PosterDisplayFont): number {
  const len = name.trim().length;
  const isCondensed = displayFont === 'Barlow Condensed';
  if (len <= 14) return isCondensed ? 78 : 68;
  if (len <= 21) return isCondensed ? 66 : 58;
  if (len <= 29) return isCondensed ? 56 : 48;
  return isCondensed ? 48 : 42;
}

function contestantNameFontSize(name: string, displayFont: PosterDisplayFont): number {
  const len = name.trim().length;
  const isCondensed = displayFont === 'Barlow Condensed';
  if (len <= 14) return isCondensed ? 68 : 60;
  if (len <= 22) return isCondensed ? 56 : 50;
  return isCondensed ? 48 : 42;
}

/**
 * Pure server-safe JSX template for the viral 1080x1920 "I Voted" Story PNG badge.
 * Never displays sensitive voter data (phone, email, or amount paid in FCFA).
 * Strictly uses font weights 500 and 700 matching bundled SIL-OFL WOFF fonts.
 */
export function renderIVotedCardElement(input: IVotedCardInput): ReactElement {
  const {
    template,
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

  const theme = POSTER_THEMES[template] ?? POSTER_THEMES.royal;
  const width = 1080;
  const height = 1920;
  const displayFont = displayFontStack(theme.displayFont);
  const numberLabel = formatContestantNumber(contestantNumber, locale);
  const initials = initialsOf(contestantName);
  const qr = buildQrSvgData(voteUrl);

  const safeVoter = sanitizeVoterDisplayName(voterName);
  const displayVoterName =
    safeVoter || (locale === 'fr' ? 'Électeur Officiel' : 'Official Voter');
  const firstName = contestantName.split(' ')[0] || contestantName;
  const hasVoteCount = showVotes && Number.isFinite(votes) && votes > 0;
  const voteCount = hasVoteCount ? Math.round(votes) : 0;

  const sealText =
    locale === 'fr'
      ? hasVoteCount
        ? `J'AI VOTÉ · +${voteCount} ${voteCount === 1 ? 'VOTE' : 'VOTES'}`
        : "VOTE VÉRIFIÉ · J'AI VOTÉ"
      : hasVoteCount
        ? `I VOTED · +${voteCount} ${voteCount === 1 ? 'VOTE' : 'VOTES'}`
        : 'VERIFIED VOTE · I VOTED';

  const bridgeText = locale === 'fr' ? 'VIENT DE VOTER POUR' : 'JUST VOTED FOR';
  const scanHeadline =
    locale === 'fr' ? 'À ton tour — scanne pour voter' : 'Your turn — scan to vote';
  const scanSub =
    locale === 'fr'
      ? `Soutiens ${firstName} · MTN MoMo · Orange Money`
      : `Support ${firstName} · MTN MoMo · Orange Money`;
  const subtitle = [category?.trim(), city?.trim()].filter(Boolean).join(' · ');

  const cardShadow = theme.isLight
    ? '0 22px 54px rgba(33,27,21,0.12)'
    : '0 28px 68px rgba(0,0,0,0.38)';
  const frameShadow = theme.isLight
    ? '0 22px 56px rgba(33,27,21,0.16)'
    : '0 30px 76px rgba(0,0,0,0.46)';
  const sealShadow = theme.isLight
    ? '0 10px 26px rgba(154,116,43,0.22)'
    : '0 12px 30px rgba(0,0,0,0.3)';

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
      {/* Atmospheric spotlight halo */}
      <div
        style={{
          position: 'absolute',
          top: '360px',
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

      {/* Top Verified Seal & Event Title */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          width: '100%',
          gap: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            background: theme.accent,
            color: theme.accentInk,
            padding: '14px 34px',
            borderRadius: '999px',
            fontSize: '23px',
            fontWeight: 700,
            letterSpacing: '0.16em',
            boxShadow: sealShadow,
          }}
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke={theme.accentInk}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <div style={{ display: 'flex' }}>{sealText}</div>
        </div>

        <div
          style={{
            display: 'flex',
            fontSize: '25px',
            fontWeight: 700,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: theme.ink,
            opacity: 0.9,
            maxWidth: '880px',
            textAlign: 'center',
          }}
        >
          {eventTitle}
        </div>
      </div>

      {/* Hero Voter Name + Bridge + Fitted Contestant Spotlight */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          gap: '28px',
        }}
      >
        {/* Voter Identity Block */}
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
              fontSize: `${voterNameFontSize(displayVoterName, theme.displayFont)}px`,
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: theme.displayFont === 'Barlow Condensed' ? '0.02em' : '-0.02em',
              textTransform: theme.displayFont === 'Barlow Condensed' ? 'uppercase' : 'none',
              color: theme.ink,
              textAlign: 'center',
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
              gap: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexShrink: 0,
                width: '52px',
                height: '2px',
                background: theme.accent,
                opacity: 0.72,
              }}
            />
            <div
              style={{
                display: 'flex',
                flexShrink: 0,
                fontSize: '20px',
                fontWeight: 700,
                letterSpacing: '0.26em',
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
                width: '52px',
                height: '2px',
                background: theme.accent,
                opacity: 0.72,
              }}
            />
          </div>
        </div>

        {/* Double-Matted Contestant Portrait Frame (470x540) */}
        <div
          style={{
            display: 'flex',
            padding: '9px',
            borderRadius: theme.frameRadius,
            border: `1.5px solid ${theme.frameOuterBorder}`,
            boxShadow: frameShadow,
          }}
        >
          <div
            style={{
              display: 'flex',
              position: 'relative',
              width: '470px',
              height: '540px',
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
                width={470}
                height={540}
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
                    width: '292px',
                    height: '292px',
                    borderRadius: '999px',
                    border: `1.5px solid ${theme.frameOuterBorder}`,
                    display: 'flex',
                  }}
                />
                <div
                  style={{
                    display: 'flex',
                    fontFamily: displayFont,
                    fontSize: '146px',
                    fontWeight: 700,
                    color: theme.accent,
                    letterSpacing: '-0.02em',
                    marginBottom: '26px',
                  }}
                >
                  {initials}
                </div>
              </div>
            )}

            {/* Photo-only bottom legibility scrim so monogram fallbacks stay radiant */}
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
                bottom: '22px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: theme.accent,
                color: theme.accentInk,
                fontFamily: SANS_FONT,
                padding: '10px 28px',
                borderRadius: '999px',
                fontSize: '26px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                boxShadow: '0 8px 22px rgba(0,0,0,0.3)',
              }}
            >
              {numberLabel}
            </div>
          </div>
        </div>

        {/* Contestant Name & Subtitle */}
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
              fontSize: `${contestantNameFontSize(contestantName, theme.displayFont)}px`,
              fontWeight: 700,
              lineHeight: 1.05,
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
                fontSize: '24px',
                fontWeight: 500,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: theme.muted,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      </div>

      {/* Viral Footer QR Action Card */}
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
          gap: '28px',
        }}
      >
        <div style={{ display: 'flex', width: '172px', height: '172px', flexShrink: 0 }}>
          <svg
            viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
            width={172}
            height={172}
          >
            <rect
              x="0"
              y="0"
              width={qr.viewBoxSize}
              height={qr.viewBoxSize}
              fill={theme.qrBg}
            />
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
              fontSize: '33px',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.12,
              color: theme.qrInk,
            }}
          >
            {scanHeadline}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '21px',
              fontWeight: 500,
              color: '#475569',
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
