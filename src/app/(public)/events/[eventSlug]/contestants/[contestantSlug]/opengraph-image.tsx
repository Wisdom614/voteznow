import { ImageResponse } from 'next/og';
import { getPublicEventBySlug } from '@/lib/services/public-data';
import { formatContestantNumber, formatOrdinalRank } from '@/lib/utils/ranking';
import type { EventTemplateKey } from '@/types/domain';

export const runtime = 'nodejs';
export const contentType = 'image/png';
export const size = {
  width: 1200,
  height: 630,
};
export const alt = 'VotezNow Contestant Card';

const THEME_PALETTES: Record<
  EventTemplateKey,
  { bg: string; ink?: string; accent: string; accentInk: string; muted: string; ring: string }
> = {
  royal: {
    bg: 'linear-gradient(135deg, #24091b 0%, #52143a 58%, #7a2650 100%)',
    accent: '#e8be6c',
    accentInk: '#2c0b20',
    muted: '#f2dde7',
    ring: 'rgba(232,190,108,0.65)',
  },
  spotlight: {
    bg: 'linear-gradient(135deg, #070410 0%, #1d0c46 58%, #4c1d95 100%)',
    accent: '#c084fc',
    accentInk: '#0d0620',
    muted: '#ddd6fe',
    ring: 'rgba(244,114,182,0.65)',
  },
  champion: {
    bg: 'linear-gradient(135deg, #04130c 0%, #093621 58%, #0f5c38 100%)',
    accent: '#facc15',
    accentInk: '#04130c',
    muted: '#d1fae5',
    ring: 'rgba(250,204,21,0.8)',
  },
  campus: {
    bg: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 60%, #2563eb 100%)',
    accent: '#fbbf24',
    accentInk: '#111111',
    muted: '#dbeafe',
    ring: '#111111',
  },
  prestige: {
    bg: 'linear-gradient(135deg, #090b10 0%, #161b26 58%, #272014 100%)',
    accent: '#c9a252',
    accentInk: '#0b0d12',
    muted: '#e5e7eb',
    ring: 'rgba(201,162,82,0.75)',
  },
  traditional: {
    bg: 'linear-gradient(135deg, #160b06 0%, #4e150c 58%, #8f1f14 100%)',
    accent: '#f4b942',
    accentInk: '#1b0c06',
    muted: '#f7e5cc',
    ring: 'rgba(244,185,66,0.85)',
  },
  church: {
    bg: 'linear-gradient(135deg, #f6f2ea 0%, #f1ebdd 58%, #e7dec8 100%)',
    ink: '#231d17',
    accent: '#231d17',
    accentInk: '#f3e4bc',
    muted: '#586051',
    ring: '#b89242',
  },
};

function toOgFriendlyImageUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    return url.replace('/upload/', '/upload/f_jpg,w_460,h_560,c_fill,g_face,q_85/');
  }
  return url;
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

export default async function ContestantOpenGraphImage({
  params,
}: {
  params: Promise<{ eventSlug: string; contestantSlug: string }>;
}) {
  try {
    const { eventSlug, contestantSlug } = await params;
    const { event, contestants } = await getPublicEventBySlug(eventSlug);
    const contestant = contestants.find((item) => item.slug === contestantSlug) ?? null;

    if (!event || !contestant) {
      return new ImageResponse(
        (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #101827 0%, #172a42 100%)',
              color: '#ffffff',
              fontFamily: 'sans-serif',
            }}
          >
            <div style={{ fontSize: 64, fontWeight: 800, letterSpacing: -2 }}>VotezNow</div>
            <div style={{ fontSize: 28, color: '#5eead4', marginTop: 14 }}>
              Official Competition Voting
            </div>
          </div>
        ),
        { ...size },
      );
    }

    const palette = THEME_PALETTES[event.template] ?? THEME_PALETTES.royal;
    const photoUrl = toOgFriendlyImageUrl(contestant.photoUrl);
    const initials = initialsOf(contestant.name);
    const leaderVotes = contestants[0]?.votes ?? 0;
    const votes = contestant.votes ?? 0;
    const behind = Math.max(0, leaderVotes - votes);

    const ogLocale = event.defaultLanguage === 'fr' ? 'fr' : 'en';
    let statusLine = `${event.pricePerVoteFcfa} FCFA / vote · MTN MoMo & Orange Money`;
    if (event.resultsVisible && contestant.rank === 1 && votes > 0) {
      statusLine =
        ogLocale === 'fr'
          ? `1er · ${votes.toLocaleString('fr-FR')} votes`
          : `1st place · ${votes.toLocaleString('en-US')} votes`;
    } else if (event.resultsVisible && contestant.rank !== null && leaderVotes > 0) {
      statusLine =
        ogLocale === 'fr'
          ? `${formatOrdinalRank(contestant.rank, 'fr')} · ${behind.toLocaleString('fr-FR')} votes derrière le 1er`
          : `${formatOrdinalRank(contestant.rank, 'en')} place · ${behind.toLocaleString('en-US')} votes behind 1st`;
    }

    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            background: palette.bg,
            color: palette.ink ?? '#ffffff',
            padding: '48px 56px',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontFamily: 'sans-serif',
          }}
        >
          {/* Left editorial column */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              width: 640,
              height: '100%',
              paddingRight: 36,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  background: palette.accent,
                  color: palette.accentInk,
                  fontSize: 20,
                  fontWeight: 800,
                  padding: '8px 16px',
                  borderRadius: 999,
                  letterSpacing: 1,
                  display: 'flex',
                }}
              >
                {formatContestantNumber(contestant.number, ogLocale)}
              </div>
              <div
                style={{
                  fontSize: 22,
                  color: palette.muted,
                  fontWeight: 600,
                  display: 'flex',
                  maxWidth: 460,
                }}
              >
                {event.title}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  fontSize: 64,
                  fontWeight: 800,
                  lineHeight: 1.02,
                  letterSpacing: -2,
                  color: palette.ink ?? '#ffffff',
                  display: 'flex',
                }}
              >
                {contestant.name}
              </div>
              <div
                style={{
                  fontSize: 25,
                  color: palette.muted,
                  display: 'flex',
                  fontWeight: 500,
                }}
              >
                {statusLine}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <div
                style={{
                  background: palette.accent,
                  color: palette.accentInk,
                  fontSize: 26,
                  fontWeight: 800,
                  padding: '16px 32px',
                  borderRadius: 12,
                  display: 'flex',
                }}
              >
                Vote now →
              </div>
              <div
                style={{
                  fontSize: 20,
                  color: palette.ink ? 'rgba(35,29,23,0.68)' : 'rgba(255,255,255,0.75)',
                  fontWeight: 700,
                  display: 'flex',
                }}
              >
                VotezNow
              </div>
            </div>
          </div>

          {/* Right portrait frame */}
          <div
            style={{
              width: 390,
              height: 490,
              borderRadius:
                event.template === 'royal' || event.template === 'church'
                  ? '195px 195px 20px 20px'
                  : '22px',
              border: `4px solid ${palette.ring}`,
              background: contestant.color || '#1f2937',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            }}
          >
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt={contestant.name}
                width={390}
                height={490}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div style={{ fontSize: 128, fontWeight: 800, color: 'rgba(255,255,255,0.85)' }}>
                {initials}
              </div>
            )}
          </div>
        </div>
      ),
      { ...size },
    );
  } catch {
    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #101827 0%, #172a42 100%)',
            color: '#ffffff',
            fontFamily: 'sans-serif',
          }}
        >
          <div style={{ fontSize: 64, fontWeight: 800 }}>VotezNow</div>
          <div style={{ fontSize: 26, color: '#5eead4', marginTop: 12 }}>
            Cast your vote online
          </div>
        </div>
      ),
      { ...size },
    );
  }
}
