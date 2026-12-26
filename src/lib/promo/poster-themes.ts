import type { EventTemplateKey } from '@/types/domain';
import { formatContestantNumber } from '@/lib/utils/ranking';

export type PosterFormat = 'story' | 'square';
export type PosterMotif = 'arch' | 'rings' | 'lanes' | 'grid' | 'deco' | 'kente' | 'sanctuary';

export interface PosterThemeSpec {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  frameBorder: string;
  frameRadius: string;
  frameBg: string;
  qrBg: string;
  qrInk: string;
  subtleLine: string;
  motif: PosterMotif;
}

export const POSTER_THEMES: Record<EventTemplateKey, PosterThemeSpec> = {
  royal: {
    bg: 'linear-gradient(160deg, #1b0714 0%, #3a0d29 52%, #59163e 100%)',
    ink: '#fdf7f0',
    muted: '#e7cbd9',
    accent: '#e8be6c',
    accentInk: '#24091b',
    frameBorder: '#e8be6c',
    frameRadius: '300px 300px 28px 28px',
    frameBg: '#2e0b20',
    qrBg: '#ffffff',
    qrInk: '#24091b',
    subtleLine: 'rgba(232,190,108,0.2)',
    motif: 'arch',
  },
  spotlight: {
    bg: 'linear-gradient(160deg, #070412 0%, #160a38 54%, #31126b 100%)',
    ink: '#faf7ff',
    muted: '#d2c6f7',
    accent: '#e879f9',
    accentInk: '#120521',
    frameBorder: 'rgba(232,121,249,0.75)',
    frameRadius: '28px',
    frameBg: '#12082a',
    qrBg: '#ffffff',
    qrInk: '#0d0620',
    subtleLine: 'rgba(192,132,252,0.22)',
    motif: 'rings',
  },
  champion: {
    bg: 'linear-gradient(160deg, #04120c 0%, #072919 56%, #0c4228 100%)',
    ink: '#f8fffb',
    muted: '#b7e7cf',
    accent: '#facc15',
    accentInk: '#04120c',
    frameBorder: '#facc15',
    frameRadius: '20px',
    frameBg: '#072215',
    qrBg: '#ffffff',
    qrInk: '#04120c',
    subtleLine: 'rgba(250,204,21,0.18)',
    motif: 'lanes',
  },
  campus: {
    bg: 'linear-gradient(160deg, #102a71 0%, #1e40af 58%, #1d4ed8 100%)',
    ink: '#ffffff',
    muted: '#d6e5ff',
    accent: '#fbbf24',
    accentInk: '#111827',
    frameBorder: '#fbbf24',
    frameRadius: '24px',
    frameBg: '#152d6e',
    qrBg: '#ffffff',
    qrInk: '#0f172a',
    subtleLine: 'rgba(255,255,255,0.14)',
    motif: 'grid',
  },
  prestige: {
    bg: 'linear-gradient(160deg, #080a0f 0%, #11151f 58%, #1f1b13 100%)',
    ink: '#f9f6ef',
    muted: '#cbc6bb',
    accent: '#d4af64',
    accentInk: '#090b10',
    frameBorder: '#d4af64',
    frameRadius: '8px',
    frameBg: '#12151e',
    qrBg: '#ffffff',
    qrInk: '#090b10',
    subtleLine: 'rgba(212,175,100,0.22)',
    motif: 'deco',
  },
  traditional: {
    bg: 'linear-gradient(160deg, #170a05 0%, #3d1209 55%, #661910 100%)',
    ink: '#fff7ea',
    muted: '#f2d9b8',
    accent: '#f4b942',
    accentInk: '#1b0c06',
    frameBorder: '#f4b942',
    frameRadius: '22px',
    frameBg: '#290d07',
    qrBg: '#fffdf9',
    qrInk: '#1b0c06',
    subtleLine: 'rgba(244,185,66,0.22)',
    motif: 'kente',
  },
  church: {
    bg: 'linear-gradient(160deg, #f8f5ee 0%, #f1ebdf 58%, #e8dfd0 100%)',
    ink: '#231d17',
    muted: '#5c5548',
    accent: '#9a742b',
    accentInk: '#fffaf0',
    frameBorder: '#b89242',
    frameRadius: '260px 260px 24px 24px',
    frameBg: '#dfd4bf',
    qrBg: '#ffffff',
    qrInk: '#231d17',
    subtleLine: 'rgba(154,116,43,0.2)',
    motif: 'sanctuary',
  },
};

export function toPosterPhotoUrl(
  url: string | null | undefined,
  width: number,
  height: number,
): string | null {
  if (!url) return null;
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    return url.replace(
      '/upload/',
      `/upload/f_jpg,w_${width},h_${height},c_fill,g_face,q_88/`,
    );
  }
  return url;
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
