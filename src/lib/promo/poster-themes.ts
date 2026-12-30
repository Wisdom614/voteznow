import type { EventColorPalette, EventTemplateKey } from '@/types/domain';
import { isAllowedCloudinaryImageUrl } from '@/lib/cloudinary/url';
import {
  computeResolvedPalette,
  hexToRgba,
  isValidHexColor,
} from '@/lib/theme/color-palette';
import { formatContestantNumber } from '@/lib/utils/ranking';

export type PosterFormat = 'story' | 'square';
export type EventPosterVariant =
  | 'launch'
  | 'venue-a4'
  | 'winner'
  | 'countdown'
  | 'standings';
export type PosterMotif = 'arch' | 'rings' | 'lanes' | 'grid' | 'deco' | 'kente' | 'sanctuary';
export type PosterDisplayFont = 'Playfair Display' | 'Barlow Condensed';
export type PosterLayoutStyle =
  | 'split-ballot'
  | 'ribbon-bracket'
  | 'pop-starburst'
  | 'wave-medallion';
export type WinnerLayoutStyle =
  | 'gala-spiral'
  | 'polaroid-podium'
  | 'ribbon-crest'
  | 'sunburst-gallery';

export interface PosterThemeSpec {
  bg: string;
  glow: string;
  ink: string;
  muted: string;
  accent: string;
  secondaryAccent: string;
  accentInk: string;
  darkBand: string;
  lightSurface: string;
  ribbonSoft: string;
  frameBorder: string;
  frameOuterBorder: string;
  frameRadius: string;
  frameInnerRadius: string;
  frameBg: string;
  scrimBottom: string;
  qrBg: string;
  qrInk: string;
  subtleLine: string;
  motif: PosterMotif;
  displayFont: PosterDisplayFont;
  layoutStyle: PosterLayoutStyle;
  winnerLayoutStyle: WinnerLayoutStyle;
  isLight?: boolean;
}

export const POSTER_THEMES: Record<EventTemplateKey, PosterThemeSpec> = {
  royal: {
    bg: 'linear-gradient(160deg, #160510 0%, #310a22 50%, #521338 100%)',
    glow: 'radial-gradient(circle, rgba(232,190,108,0.24) 0%, rgba(232,190,108,0.06) 44%, rgba(0,0,0,0) 72%)',
    ink: '#fdf8f2',
    muted: '#e9cfdd',
    accent: '#e8be6c',
    secondaryAccent: '#e8be6c',
    accentInk: '#210717',
    darkBand: '#240718',
    lightSurface: '#fdf4e7',
    ribbonSoft: '#f6e8d4',
    frameBorder: '#e8be6c',
    frameOuterBorder: 'rgba(232,190,108,0.42)',
    frameRadius: '296px 296px 32px 32px',
    frameInnerRadius: '286px 286px 22px 22px',
    frameBg: '#27091b',
    scrimBottom: 'rgba(20,5,14,0.82)',
    qrBg: '#ffffff',
    qrInk: '#210717',
    subtleLine: 'rgba(232,190,108,0.22)',
    motif: 'arch',
    displayFont: 'Playfair Display',
    layoutStyle: 'ribbon-bracket',
    winnerLayoutStyle: 'gala-spiral',
  },
  spotlight: {
    bg: 'linear-gradient(160deg, #0b061d 0%, #1c0f4d 52%, #3a1482 100%)',
    glow: 'radial-gradient(circle, rgba(232,121,249,0.26) 0%, rgba(168,85,247,0.1) 44%, rgba(0,0,0,0) 72%)',
    ink: '#faf7ff',
    muted: '#d5caf7',
    accent: '#e879f9',
    secondaryAccent: '#f9a8d4',
    accentInk: '#120521',
    darkBand: '#12082a',
    lightSurface: '#f7f2ff',
    ribbonSoft: '#fca5a5',
    frameBorder: 'rgba(232,121,249,0.85)',
    frameOuterBorder: 'rgba(192,132,252,0.38)',
    frameRadius: '30px',
    frameInnerRadius: '20px',
    frameBg: '#12082a',
    scrimBottom: 'rgba(9,4,22,0.82)',
    qrBg: '#fde8d8',
    qrInk: '#16092f',
    subtleLine: 'rgba(192,132,252,0.24)',
    motif: 'rings',
    displayFont: 'Barlow Condensed',
    layoutStyle: 'pop-starburst',
    winnerLayoutStyle: 'polaroid-podium',
  },
  champion: {
    bg: 'linear-gradient(160deg, #03130c 0%, #062b1a 54%, #0c472c 100%)',
    glow: 'radial-gradient(circle, rgba(250,204,21,0.18) 0%, rgba(16,185,129,0.1) 46%, rgba(0,0,0,0) 72%)',
    ink: '#f8fffb',
    muted: '#bcead3',
    accent: '#facc15',
    secondaryAccent: '#facc15',
    accentInk: '#04120c',
    darkBand: '#041910',
    lightSurface: '#f0fbf4',
    ribbonSoft: '#fde68a',
    frameBorder: '#facc15',
    frameOuterBorder: 'rgba(250,204,21,0.38)',
    frameRadius: '24px',
    frameInnerRadius: '14px',
    frameBg: '#061d12',
    scrimBottom: 'rgba(3,16,10,0.84)',
    qrBg: '#fff6cc',
    qrInk: '#04120c',
    subtleLine: 'rgba(250,204,21,0.2)',
    motif: 'lanes',
    displayFont: 'Barlow Condensed',
    layoutStyle: 'pop-starburst',
    winnerLayoutStyle: 'polaroid-podium',
  },
  campus: {
    bg: 'linear-gradient(160deg, #0e2564 0%, #1d3ca6 56%, #1e4ed8 100%)',
    glow: 'radial-gradient(circle, rgba(251,191,36,0.2) 0%, rgba(96,165,250,0.12) 45%, rgba(0,0,0,0) 72%)',
    ink: '#ffffff',
    muted: '#dbe8ff',
    accent: '#fbbf24',
    secondaryAccent: '#fbbf24',
    accentInk: '#0f172a',
    darkBand: '#102a71',
    lightSurface: '#eef3ff',
    ribbonSoft: '#fef3c7',
    frameBorder: '#fbbf24',
    frameOuterBorder: 'rgba(251,191,36,0.42)',
    frameRadius: '28px',
    frameInnerRadius: '18px',
    frameBg: '#132965',
    scrimBottom: 'rgba(11,26,72,0.82)',
    qrBg: '#ffffff',
    qrInk: '#0f172a',
    subtleLine: 'rgba(255,255,255,0.16)',
    motif: 'grid',
    displayFont: 'Barlow Condensed',
    layoutStyle: 'split-ballot',
    winnerLayoutStyle: 'ribbon-crest',
  },
  prestige: {
    bg: 'linear-gradient(160deg, #07090e 0%, #10141e 56%, #1d1912 100%)',
    glow: 'radial-gradient(circle, rgba(212,175,100,0.22) 0%, rgba(212,175,100,0.05) 45%, rgba(0,0,0,0) 72%)',
    ink: '#faf7f0',
    muted: '#cec8bc',
    accent: '#d4af64',
    secondaryAccent: '#d4af64',
    accentInk: '#090b10',
    darkBand: '#0c0f17',
    lightSurface: '#f6f3ec',
    ribbonSoft: '#efe7d6',
    frameBorder: '#d4af64',
    frameOuterBorder: 'rgba(212,175,100,0.36)',
    frameRadius: '12px',
    frameInnerRadius: '6px',
    frameBg: '#11141d',
    scrimBottom: 'rgba(7,9,14,0.84)',
    qrBg: '#ffffff',
    qrInk: '#090b10',
    subtleLine: 'rgba(212,175,100,0.24)',
    motif: 'deco',
    displayFont: 'Playfair Display',
    layoutStyle: 'ribbon-bracket',
    winnerLayoutStyle: 'gala-spiral',
  },
  traditional: {
    bg: 'linear-gradient(160deg, #1b0904 0%, #3d1208 54%, #66190f 100%)',
    glow: 'radial-gradient(circle, rgba(244,185,66,0.24) 0%, rgba(217,119,6,0.08) 46%, rgba(0,0,0,0) 72%)',
    ink: '#fff8ec',
    muted: '#f3dcbe',
    accent: '#f4b942',
    secondaryAccent: '#f4b942',
    accentInk: '#1b0c06',
    darkBand: '#3b1108',
    lightSurface: '#fcead1',
    ribbonSoft: '#f8e6c8',
    frameBorder: '#f4b942',
    frameOuterBorder: 'rgba(244,185,66,0.42)',
    frameRadius: '26px',
    frameInnerRadius: '16px',
    frameBg: '#260c06',
    scrimBottom: 'rgba(20,8,4,0.84)',
    qrBg: '#fffdf9',
    qrInk: '#1b0c06',
    subtleLine: 'rgba(244,185,66,0.24)',
    motif: 'kente',
    displayFont: 'Playfair Display',
    layoutStyle: 'split-ballot',
    winnerLayoutStyle: 'ribbon-crest',
  },
  church: {
    bg: 'linear-gradient(160deg, #faf7f1 0%, #f1ebdf 58%, #e6dccb 100%)',
    glow: 'radial-gradient(circle, rgba(184,146,66,0.2) 0%, rgba(255,250,240,0.45) 45%, rgba(255,250,240,0) 72%)',
    ink: '#211b15',
    muted: '#5e5648',
    accent: '#9a742b',
    secondaryAccent: '#c49845',
    accentInk: '#fffaf0',
    darkBand: '#2b2117',
    lightSurface: '#fbf7ef',
    ribbonSoft: '#efe3ca',
    frameBorder: '#b89242',
    frameOuterBorder: 'rgba(154,116,43,0.34)',
    frameRadius: '296px 296px 30px 30px',
    frameInnerRadius: '286px 286px 20px 20px',
    frameBg: '#dfd4bf',
    scrimBottom: 'rgba(33,27,21,0.58)',
    qrBg: '#ffffff',
    qrInk: '#211b15',
    subtleLine: 'rgba(154,116,43,0.22)',
    motif: 'sanctuary',
    displayFont: 'Playfair Display',
    layoutStyle: 'wave-medallion',
    winnerLayoutStyle: 'sunburst-gallery',
    isLight: true,
  },
  startup: {
    bg: 'linear-gradient(160deg, #07090f 0%, #0d1322 54%, #151c2e 100%)',
    glow: 'radial-gradient(circle, rgba(255,90,31,0.22) 0%, rgba(16,185,129,0.08) 46%, rgba(0,0,0,0) 72%)',
    ink: '#f8fafc',
    muted: '#cbd5e1',
    accent: '#ff5a1f',
    secondaryAccent: '#10b981',
    accentInk: '#ffffff',
    darkBand: '#0a0e18',
    lightSurface: '#f4f6fa',
    ribbonSoft: '#ffedd5',
    frameBorder: '#ff5a1f',
    frameOuterBorder: 'rgba(255,90,31,0.38)',
    frameRadius: '16px',
    frameInnerRadius: '10px',
    frameBg: '#0d1322',
    scrimBottom: 'rgba(7,9,15,0.86)',
    qrBg: '#ffffff',
    qrInk: '#080b12',
    subtleLine: 'rgba(255,255,255,0.14)',
    motif: 'grid',
    displayFont: 'Barlow Condensed',
    layoutStyle: 'split-ballot',
    winnerLayoutStyle: 'ribbon-crest',
  },
};

const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/;

/**
 * Applies an organiser's custom 2-color palette onto a poster theme spec while
 * preserving WCAG AA contrast for accent text, badges, and frames.
 */
export function applyCustomPaletteToPosterTheme(
  base: PosterThemeSpec,
  palette?: EventColorPalette | null,
): PosterThemeSpec {
  if (
    !palette ||
    palette.mode !== 'custom' ||
    !isValidHexColor(palette.primary) ||
    !isValidHexColor(palette.accent)
  ) {
    return base;
  }

  const resolved = computeResolvedPalette('royal', palette);
  return {
    ...base,
    bg: `linear-gradient(160deg, ${resolved.heroDeep} 0%, ${resolved.heroMid} 52%, ${resolved.heroLight} 100%)`,
    glow: `radial-gradient(circle, ${hexToRgba(resolved.accent, 0.22)} 0%, ${hexToRgba(resolved.accent, 0.06)} 44%, rgba(0,0,0,0) 72%)`,
    ink: '#fdfaf6',
    muted: resolved.cssVars['--tpl-hero-muted'] ?? '#e2e8f0',
    accent: resolved.accent,
    secondaryAccent: resolved.accent,
    accentInk: resolved.accentInk,
    darkBand: resolved.heroDeep,
    frameBorder: resolved.accent,
    frameOuterBorder: hexToRgba(resolved.accent, 0.42),
    frameBg: resolved.heroDeep,
    subtleLine: hexToRgba(resolved.accent, 0.24),
    qrInk: resolved.heroDeep,
    isLight: false,
  };
}

export function getPosterTheme(
  template: EventTemplateKey,
  palette?: EventColorPalette | null,
): PosterThemeSpec {
  const base = POSTER_THEMES[template] ?? POSTER_THEMES.royal;
  return applyCustomPaletteToPosterTheme(base, palette);
}

export function toPosterPhotoUrl(
  url: string | null | undefined,
  width: number,
  height: number,
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Permit strictly base64 raster data URIs used in offline previews (zero network fetch).
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }

  // Strictly block non-Cloudinary hosts, http://, internal IPs, and SVGs (SSRF guard for Satori).
  if (!isAllowedCloudinaryImageUrl(trimmed)) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const marker = '/image/upload/';
  const idx = parsed.pathname.indexOf(marker);
  if (idx === -1) return null;

  const remainder = parsed.pathname.slice(idx + marker.length);
  const firstSeg = remainder.split('/')[0] ?? '';
  const alreadyTransformed =
    Boolean(firstSeg) &&
    !/^v\d+$/.test(firstSeg) &&
    (firstSeg.includes(',') || /^(f|q|w|h|c|g|ar|dpr)_/.test(firstSeg));
  if (alreadyTransformed) {
    if (/(?:^|,)(?:f_auto|f_webp|f_avif)(?:,|$)/.test(firstSeg)) {
      const normalizedSeg = firstSeg.replace(/(^|,)(?:f_auto|f_webp|f_avif)(?=,|$)/g, '$1f_jpg');
      parsed.pathname = `${parsed.pathname.slice(0, idx + marker.length)}${normalizedSeg}/${remainder.slice(firstSeg.length + 1)}`;
    }
    return parsed.toString();
  }

  parsed.pathname = `${parsed.pathname.slice(0, idx + marker.length)}f_jpg,w_${width},h_${height},c_fill,g_face,q_88/${remainder}`;
  return parsed.toString();
}

export function safeDownloadFilename(
  number: string,
  name: string,
  format: PosterFormat,
  locale: 'en' | 'fr' = 'en',
): string {
  const numSlug = formatContestantNumber(number, locale)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const nameSlug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `voteznow-${numSlug || 'candidate'}-${nameSlug || 'poster'}-${format}.png`;
}

export function safeIVotedFilename(
  number: string,
  contestantName: string,
  locale: 'en' | 'fr' = 'en',
): string {
  const numSlug = formatContestantNumber(number, locale)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const nameSlug = contestantName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `voteznow-i-voted-${numSlug || 'candidate'}-${nameSlug || 'badge'}.png`;
}

export function safeEventPosterFilename(
  eventSlug: string,
  variant: EventPosterVariant,
  format: PosterFormat = 'story',
): string {
  const slug = eventSlug
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const safeSlug = slug || 'event';
  if (variant === 'venue-a4') {
    return `voteznow-${safeSlug}-venue-a4.png`;
  }
  if (variant === 'winner') {
    return `voteznow-${safeSlug}-winner-${format}.png`;
  }
  if (variant === 'countdown') {
    return `voteznow-${safeSlug}-countdown-${format}.png`;
  }
  if (variant === 'standings') {
    return `voteznow-${safeSlug}-standings-${format}.png`;
  }
  return `voteznow-${safeSlug}-launch-${format}.png`;
}
