import type { EventTemplateKey } from '@/types/domain';
import { formatContestantNumber } from '@/lib/utils/ranking';

export type PosterFormat = 'story' | 'square';
export type EventPosterVariant = 'launch' | 'venue-a4' | 'winner';
export type PosterMotif = 'arch' | 'rings' | 'lanes' | 'grid' | 'deco' | 'kente' | 'sanctuary';
export type PosterDisplayFont = 'Playfair Display' | 'Barlow Condensed';

export interface PosterThemeSpec {
  bg: string;
  glow: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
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
  isLight?: boolean;
}

export const POSTER_THEMES: Record<EventTemplateKey, PosterThemeSpec> = {
  royal: {
    bg: 'linear-gradient(160deg, #160510 0%, #310a22 50%, #521338 100%)',
    glow: 'radial-gradient(circle, rgba(232,190,108,0.24) 0%, rgba(232,190,108,0.06) 44%, rgba(0,0,0,0) 72%)',
    ink: '#fdf8f2',
    muted: '#e9cfdd',
    accent: '#e8be6c',
    accentInk: '#210717',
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
  },
  spotlight: {
    bg: 'linear-gradient(160deg, #060310 0%, #140833 52%, #2c1061 100%)',
    glow: 'radial-gradient(circle, rgba(232,121,249,0.24) 0%, rgba(168,85,247,0.08) 44%, rgba(0,0,0,0) 72%)',
    ink: '#faf7ff',
    muted: '#d5caf7',
    accent: '#e879f9',
    accentInk: '#120521',
    frameBorder: 'rgba(232,121,249,0.85)',
    frameOuterBorder: 'rgba(192,132,252,0.38)',
    frameRadius: '30px',
    frameInnerRadius: '20px',
    frameBg: '#12082a',
    scrimBottom: 'rgba(9,4,22,0.82)',
    qrBg: '#ffffff',
    qrInk: '#0d0620',
    subtleLine: 'rgba(192,132,252,0.24)',
    motif: 'rings',
    displayFont: 'Barlow Condensed',
  },
  champion: {
    bg: 'linear-gradient(160deg, #03100a 0%, #062516 54%, #0b3d25 100%)',
    glow: 'radial-gradient(circle, rgba(250,204,21,0.18) 0%, rgba(16,185,129,0.1) 46%, rgba(0,0,0,0) 72%)',
    ink: '#f8fffb',
    muted: '#bcead3',
    accent: '#facc15',
    accentInk: '#04120c',
    frameBorder: '#facc15',
    frameOuterBorder: 'rgba(250,204,21,0.38)',
    frameRadius: '24px',
    frameInnerRadius: '14px',
    frameBg: '#061d12',
    scrimBottom: 'rgba(3,16,10,0.84)',
    qrBg: '#ffffff',
    qrInk: '#04120c',
    subtleLine: 'rgba(250,204,21,0.2)',
    motif: 'lanes',
    displayFont: 'Barlow Condensed',
  },
  campus: {
    bg: 'linear-gradient(160deg, #0e2564 0%, #1d3ca6 56%, #1e4ed8 100%)',
    glow: 'radial-gradient(circle, rgba(251,191,36,0.2) 0%, rgba(96,165,250,0.12) 45%, rgba(0,0,0,0) 72%)',
    ink: '#ffffff',
    muted: '#dbe8ff',
    accent: '#fbbf24',
    accentInk: '#0f172a',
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
  },
  prestige: {
    bg: 'linear-gradient(160deg, #07090e 0%, #10141e 56%, #1d1912 100%)',
    glow: 'radial-gradient(circle, rgba(212,175,100,0.22) 0%, rgba(212,175,100,0.05) 45%, rgba(0,0,0,0) 72%)',
    ink: '#faf7f0',
    muted: '#cec8bc',
    accent: '#d4af64',
    accentInk: '#090b10',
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
  },
  traditional: {
    bg: 'linear-gradient(160deg, #140804 0%, #361008 54%, #5e170e 100%)',
    glow: 'radial-gradient(circle, rgba(244,185,66,0.24) 0%, rgba(217,119,6,0.08) 46%, rgba(0,0,0,0) 72%)',
    ink: '#fff8ec',
    muted: '#f3dcbe',
    accent: '#f4b942',
    accentInk: '#1b0c06',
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
  },
  church: {
    bg: 'linear-gradient(160deg, #faf7f1 0%, #f1ebdf 58%, #e6dccb 100%)',
    glow: 'radial-gradient(circle, rgba(184,146,66,0.2) 0%, rgba(255,250,240,0.45) 45%, rgba(255,250,240,0) 72%)',
    ink: '#211b15',
    muted: '#5e5648',
    accent: '#9a742b',
    accentInk: '#fffaf0',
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
    isLight: true,
  },
};

export function toPosterPhotoUrl(
  url: string | null | undefined,
  width: number,
  height: number,
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.includes('res.cloudinary.com') && trimmed.includes('/upload/')) {
    const marker = '/upload/';
    const idx = trimmed.indexOf(marker);
    const remainder = trimmed.slice(idx + marker.length);
    const firstSeg = remainder.split('/')[0] ?? '';
    const alreadyTransformed =
      Boolean(firstSeg) &&
      !/^v\d+$/.test(firstSeg) &&
      (firstSeg.includes(',') || /^(f|q|w|h|c|g|ar|dpr)_/.test(firstSeg));
    if (alreadyTransformed) return trimmed;
    return `${trimmed.slice(0, idx + marker.length)}f_jpg,w_${width},h_${height},c_fill,g_face,q_88/${remainder}`;
  }
  return trimmed;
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
  return `voteznow-${safeSlug}-launch-${format}.png`;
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
