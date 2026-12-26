import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import {
  POSTER_THEMES,
  safeDownloadFilename,
  toPosterPhotoUrl,
  type PosterFormat,
  type PosterMotif,
} from '@/lib/promo/poster-themes';
import { buildQrSvgData } from '@/lib/promo/qr-svg';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';
import {
  getPublicActiveData,
  getPublicEventBySlug,
} from '@/lib/services/public-data';
import { formatContestantNumber } from '@/lib/utils/ranking';

export const runtime = 'nodejs';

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

function displayHost(origin: string): string {
  try {
    return new URL(origin).host;
  } catch {
    return 'voteznow.vercel.app';
  }
}

function nameFontSize(name: string, format: PosterFormat): number {
  const len = name.trim().length;
  if (format === 'story') {
    if (len <= 14) return 78;
    if (len <= 20) return 64;
    if (len <= 28) return 52;
    return 44;
  }
  if (len <= 14) return 56;
  if (len <= 22) return 46;
  return 38;
}

function PosterBackgroundMotif({
  motif,
  color,
  width,
  height,
}: {
  motif: PosterMotif;
  color: string;
  width: number;
  height: number;
}) {
  if (motif === 'arch' || motif === 'sanctuary') {
    const cx = width / 2;
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path
          d={`M ${cx - 460} ${height} L ${cx - 460} 520 A 460 460 0 0 1 ${cx + 460} 520 L ${cx + 460} ${height}`}
          fill="none"
          stroke={color}
          strokeWidth="2"
        />
        <path
          d={`M ${cx - 400} ${height} L ${cx - 400} 540 A 400 400 0 0 1 ${cx + 400} 540 L ${cx + 400} ${height}`}
          fill="none"
          stroke={color}
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  if (motif === 'rings') {
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <circle cx={width * 0.5} cy={height * 0.34} r="360" fill="none" stroke={color} strokeWidth="1.8" />
        <circle cx={width * 0.5} cy={height * 0.34} r="490" fill="none" stroke={color} strokeWidth="1.2" />
        <circle cx={width * 0.5} cy={height * 0.34} r="620" fill="none" stroke={color} strokeWidth="0.9" />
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
        <line x1="-100" y1={height * 0.35} x2={width + 100} y2={height * 0.12} stroke={color} strokeWidth="2" />
        <line x1="-100" y1={height * 0.42} x2={width + 100} y2={height * 0.19} stroke={color} strokeWidth="1.2" />
        <line x1="-100" y1={height * 0.78} x2={width + 100} y2={height * 0.55} stroke={color} strokeWidth="2" />
      </svg>
    );
  }

  if (motif === 'kente') {
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <rect x="36" y="36" width={width - 72} height={height - 72} fill="none" stroke={color} strokeWidth="2" />
        <rect x="50" y="50" width={width - 100} height={height - 100} fill="none" stroke={color} strokeWidth="1" />
        <path
          d={`M ${width / 2} 22 L ${width / 2 + 16} 38 L ${width / 2} 54 L ${width / 2 - 16} 38 Z`}
          fill={color}
        />
        <path
          d={`M ${width / 2} ${height - 54} L ${width / 2 + 16} ${height - 38} L ${width / 2} ${height - 22} L ${width / 2 - 16} ${height - 38} Z`}
          fill={color}
        />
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
        <line x1="44" y1="116" x2="116" y2="44" stroke={color} strokeWidth="1.4" />
        <line x1={width - 116} y1="44" x2={width - 44} y2="116" stroke={color} strokeWidth="1.4" />
        <line x1="44" y1={height - 116} x2="116" y2={height - 44} stroke={color} strokeWidth="1.4" />
        <line x1={width - 116} y1={height - 44} x2={width - 44} y2={height - 116} stroke={color} strokeWidth="1.4" />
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
      <line x1={width * 0.25} y1="0" x2={width * 0.25} y2={height} stroke={color} strokeWidth="1" />
      <line x1={width * 0.75} y1="0" x2={width * 0.75} y2={height} stroke={color} strokeWidth="1" />
      <line x1="0" y1={height * 0.2} x2={width} y2={height * 0.2} stroke={color} strokeWidth="1" />
      <line x1="0" y1={height * 0.76} x2={width} y2={height * 0.76} stroke={color} strokeWidth="1" />
    </svg>
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ contestantId: string }> },
) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`promo-poster:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many poster requests. Please wait a moment.',
    );
  }

  const { contestantId } = await context.params;
  const sp = request.nextUrl.searchParams;
  const format: PosterFormat = sp.get('format') === 'square' ? 'square' : 'story';
  const eventSlug = sp.get('eventSlug')?.trim() || '';
  const shouldDownload = sp.get('download') === '1';

  const data = eventSlug
    ? await getPublicEventBySlug(eventSlug)
    : await getPublicActiveData();
  const event = data.event;
  const contestant = data.contestants.find((c) => c.id === contestantId) ?? null;

  if (!event || !contestant) {
    return new Response('Contestant poster not found.', { status: 404 });
  }

  const langParam = sp.get('lang');
  const locale: 'en' | 'fr' =
    langParam === 'fr' || langParam === 'en'
      ? langParam
      : event.defaultLanguage === 'fr'
        ? 'fr'
        : 'en';

  const theme = POSTER_THEMES[event.template] ?? POSTER_THEMES.royal;
  const width = 1080;
  const height = format === 'story' ? 1920 : 1080;
  const numberLabel = formatContestantNumber(contestant.number, locale);
  const baseOrigin = (
    process.env.NEXT_PUBLIC_APP_URL ||
    request.nextUrl.origin ||
    'https://voteznow.vercel.app'
  ).replace(/\/+$/, '');
  const voteUrl = `${baseOrigin}/vote/${encodeURIComponent(contestant.id)}`;
  const shortHost = displayHost(baseOrigin);
  const qr = buildQrSvgData(voteUrl);
  const initials = initialsOf(contestant.name);
  const photoUrl =
    format === 'story'
      ? toPosterPhotoUrl(contestant.photoUrl, 660, 780)
      : toPosterPhotoUrl(contestant.photoUrl, 520, 680);

  const voteCta = locale === 'fr' ? 'VOTEZ POUR MOI' : 'VOTE FOR ME';
  const scanLabel = locale === 'fr' ? 'Scannez pour voter' : 'Scan to vote';
  const rateText =
    locale === 'fr'
      ? `${event.pricePerVoteFcfa.toLocaleString('fr-FR')} FCFA / vote · MTN MoMo · Orange Money`
      : `${event.pricePerVoteFcfa.toLocaleString('en-US')} FCFA / vote · MTN MoMo · Orange Money`;
  const subParts = [contestant.category?.trim(), contestant.city?.trim()].filter(Boolean);
  const subtitle = subParts.join(' · ');

  const filename = safeDownloadFilename(contestant.number, contestant.name, format, locale);
  const headers: Record<string, string> = {
    'Cache-Control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600',
    'X-Content-Type-Options': 'nosniff',
  };
  if (shouldDownload) {
    headers['Content-Disposition'] = `attachment; filename="${filename}"`;
  }

  try {
    const image =
      format === 'story' ? (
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
            fontFamily: 'sans-serif',
            padding: '112px 76px 124px',
            position: 'relative',
          }}
        >
          <PosterBackgroundMotif
            motif={theme.motif}
            color={theme.subtleLine}
            width={width}
            height={height}
          />

          {/* Top Editorial Masthead */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              width: '100%',
              gap: '18px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: '26px',
                fontWeight: 700,
                letterSpacing: '0.22em',
                textTransform: 'uppercase',
                color: theme.accent,
              }}
            >
              {event.title}
            </div>
            <div
              style={{
                display: 'flex',
                width: '120px',
                height: '2px',
                background: theme.accent,
                opacity: 0.7,
              }}
            />
          </div>

          {/* Center Portrait + Name + Number */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '100%',
              gap: '42px',
            }}
          >
            <div
              style={{
                display: 'flex',
                position: 'relative',
                width: '610px',
                height: '720px',
                borderRadius: theme.frameRadius,
                border: `4px solid ${theme.frameBorder}`,
                background: theme.frameBg,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 32px 80px rgba(0,0,0,0.42)',
              }}
            >
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl}
                  alt={contestant.name}
                  width={610}
                  height={720}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div
                  style={{
                    display: 'flex',
                    fontSize: '180px',
                    fontWeight: 800,
                    color: theme.accent,
                    letterSpacing: '-6px',
                  }}
                >
                  {initials}
                </div>
              )}

              <div
                style={{
                  position: 'absolute',
                  bottom: '28px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  display: 'flex',
                  background: theme.accent,
                  color: theme.accentInk,
                  padding: '12px 30px',
                  borderRadius: '999px',
                  fontSize: '30px',
                  fontWeight: 900,
                  letterSpacing: '0.06em',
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
                textAlign: 'center',
                gap: '16px',
                maxWidth: '900px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  fontSize: `${nameFontSize(contestant.name, 'story')}px`,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  letterSpacing: '-0.03em',
                  color: theme.ink,
                }}
              >
                {contestant.name}
              </div>
              {subtitle && (
                <div
                  style={{
                    display: 'flex',
                    fontSize: '30px',
                    fontWeight: 500,
                    letterSpacing: '0.08em',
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
                  marginTop: '10px',
                  padding: '18px 46px',
                  borderRadius: '14px',
                  border: `2px solid ${theme.accent}`,
                  color: theme.accent,
                  fontSize: '30px',
                  fontWeight: 900,
                  letterSpacing: '0.18em',
                }}
              >
                {voteCta}
              </div>
            </div>
          </div>

          {/* Crisp Footer QR Action Card */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              background: theme.qrBg,
              color: theme.qrInk,
              borderRadius: '28px',
              padding: '28px 34px',
              boxShadow: '0 24px 60px rgba(0,0,0,0.3)',
              gap: '32px',
            }}
          >
            <div style={{ display: 'flex', width: '196px', height: '196px', flexShrink: 0 }}>
              <svg
                viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
                width={196}
                height={196}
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
                gap: '10px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  fontSize: '40px',
                  fontWeight: 900,
                  letterSpacing: '-0.02em',
                  color: theme.qrInk,
                }}
              >
                {scanLabel}
              </div>
              <div
                style={{
                  display: 'flex',
                  fontSize: '23px',
                  fontWeight: 600,
                  color: '#475569',
                  lineHeight: 1.35,
                }}
              >
                {rateText}
              </div>
              <div
                style={{
                  display: 'flex',
                  fontSize: '20px',
                  fontWeight: 700,
                  color: '#64748b',
                  letterSpacing: '0.04em',
                  marginTop: '6px',
                }}
              >
                {`${shortHost} · VotezNow`}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Square 1080x1080 Editorial Two-Column Layout */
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
            fontFamily: 'sans-serif',
            padding: '74px 72px',
            gap: '54px',
            position: 'relative',
          }}
        >
          <PosterBackgroundMotif
            motif={theme.motif}
            color={theme.subtleLine}
            width={width}
            height={height}
          />

          {/* Left Framed Portrait */}
          <div
            style={{
              display: 'flex',
              position: 'relative',
              width: '440px',
              height: '860px',
              borderRadius: theme.frameRadius,
              border: `4px solid ${theme.frameBorder}`,
              background: theme.frameBg,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 24px 60px rgba(0,0,0,0.4)',
            }}
          >
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt={contestant.name}
                width={440}
                height={860}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  fontSize: '140px',
                  fontWeight: 800,
                  color: theme.accent,
                }}
              >
                {initials}
              </div>
            )}
            <div
              style={{
                position: 'absolute',
                bottom: '24px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                background: theme.accent,
                color: theme.accentInk,
                padding: '10px 26px',
                borderRadius: '999px',
                fontSize: '26px',
                fontWeight: 900,
                letterSpacing: '0.06em',
              }}
            >
              {numberLabel}
            </div>
          </div>

          {/* Right Editorial Column */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              flex: 1,
              height: '860px',
              paddingTop: '18px',
              paddingBottom: '10px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  display: 'flex',
                  fontSize: '20px',
                  fontWeight: 700,
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  color: theme.accent,
                }}
              >
                {event.title}
              </div>
              <div
                style={{
                  display: 'flex',
                  width: '84px',
                  height: '2px',
                  background: theme.accent,
                  opacity: 0.7,
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div
                style={{
                  display: 'flex',
                  fontSize: `${nameFontSize(contestant.name, 'square')}px`,
                  fontWeight: 900,
                  lineHeight: 1.06,
                  letterSpacing: '-0.03em',
                  color: theme.ink,
                }}
              >
                {contestant.name}
              </div>
              {subtitle && (
                <div
                  style={{
                    display: 'flex',
                    fontSize: '22px',
                    fontWeight: 600,
                    letterSpacing: '0.08em',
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
                  marginTop: '6px',
                  padding: '13px 30px',
                  borderRadius: '10px',
                  border: `2px solid ${theme.accent}`,
                  color: theme.accent,
                  fontSize: '22px',
                  fontWeight: 900,
                  letterSpacing: '0.16em',
                }}
              >
                {voteCta}
              </div>
            </div>

            {/* Compact QR Box */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '22px',
                background: theme.qrBg,
                color: theme.qrInk,
                borderRadius: '22px',
                padding: '20px 22px',
                boxShadow: '0 18px 44px rgba(0,0,0,0.28)',
              }}
            >
              <div style={{ display: 'flex', width: '138px', height: '138px', flexShrink: 0 }}>
                <svg
                  viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
                  width={138}
                  height={138}
                >
                  <rect x="0" y="0" width={qr.viewBoxSize} height={qr.viewBoxSize} fill={theme.qrBg} />
                  <path d={qr.path} fill={theme.qrInk} />
                </svg>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                <div style={{ display: 'flex', fontSize: '26px', fontWeight: 900, color: theme.qrInk }}>
                  {scanLabel}
                </div>
                <div style={{ display: 'flex', fontSize: '16px', fontWeight: 600, color: '#475569' }}>
                  {`${event.pricePerVoteFcfa} FCFA · MoMo / OM`}
                </div>
                <div style={{ display: 'flex', fontSize: '15px', fontWeight: 700, color: '#64748b' }}>
                  {shortHost}
                </div>
              </div>
            </div>
          </div>
        </div>
      );

    return new ImageResponse(image, { width, height, headers });
  } catch (error) {
    console.error('Failed to render contestant promo poster:', error);
    return new Response('Unable to generate poster right now.', { status: 500 });
  }
}
