import type { EventTemplateKey } from '@/types/domain';

export type IVotedStyleKey = 'blossom' | 'sunlit' | 'emerald' | 'velvet';
export type IVotedIllustrationKind = 'botanical' | 'sunlit' | 'laurel' | 'aurora';

export const IVOTED_STYLE_KEYS: readonly IVotedStyleKey[] = [
  'blossom',
  'sunlit',
  'emerald',
  'velvet',
] as const;

export interface IVotedThemeSpec {
  key: IVotedStyleKey;
  swatch: string;
  backdrop: string;
  orbA: string;
  orbB: string;
  notchColor: string;
  botanicalPrimary: string;
  botanicalSecondary: string;
  sparkleColor: string;
  ticketBg: string;
  ticketBorder: string;
  ticketDivider: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  accentInk: string;
  sealFill: string;
  sealInner: string;
  sealInk: string;
  portraitFrameBg: string;
  portraitBorder: string;
  scrimBottom: string;
  illustrationKind: IVotedIllustrationKind;
}

export const IVOTED_THEMES: Record<IVotedStyleKey, IVotedThemeSpec> = {
  blossom: {
    key: 'blossom',
    swatch: 'linear-gradient(135deg, #f9d8e2 0%, #c2596b 100%)',
    backdrop: 'linear-gradient(160deg, #fdf1f4 0%, #f8e2e8 48%, #f1d9cb 100%)',
    orbA: 'radial-gradient(circle, rgba(255,214,226,0.9) 0%, rgba(255,214,226,0) 70%)',
    orbB: 'radial-gradient(circle, rgba(252,226,196,0.85) 0%, rgba(252,226,196,0) 70%)',
    notchColor: '#f4dde0',
    botanicalPrimary: 'rgba(182,110,126,0.34)',
    botanicalSecondary: 'rgba(130,152,130,0.32)',
    sparkleColor: '#d98996',
    ticketBg: '#fffdf9',
    ticketBorder: 'rgba(194,89,107,0.2)',
    ticketDivider: 'rgba(194,89,107,0.32)',
    ink: '#2a1520',
    muted: '#735360',
    accent: '#c2596b',
    accentSoft: '#fbe9ee',
    accentInk: '#ffffff',
    sealFill: '#c2596b',
    sealInner: 'rgba(255,255,255,0.52)',
    sealInk: '#ffffff',
    portraitFrameBg: '#f9f1f3',
    portraitBorder: 'rgba(194,89,107,0.28)',
    scrimBottom: 'rgba(42,21,32,0.58)',
    illustrationKind: 'botanical',
  },
  sunlit: {
    key: 'sunlit',
    swatch: 'linear-gradient(135deg, #ffe29f 0%, #d97724 100%)',
    backdrop: 'linear-gradient(160deg, #fff5dc 0%, #fce6c1 50%, #f7cfad 100%)',
    orbA: 'radial-gradient(circle, rgba(255,232,163,0.95) 0%, rgba(255,232,163,0) 70%)',
    orbB: 'radial-gradient(circle, rgba(250,196,158,0.85) 0%, rgba(250,196,158,0) 70%)',
    notchColor: '#f9dab5',
    botanicalPrimary: 'rgba(205,126,48,0.34)',
    botanicalSecondary: 'rgba(181,148,74,0.3)',
    sparkleColor: '#e08b32',
    ticketBg: '#fffcf5',
    ticketBorder: 'rgba(217,119,36,0.22)',
    ticketDivider: 'rgba(217,119,36,0.34)',
    ink: '#28150c',
    muted: '#755640',
    accent: '#d97724',
    accentSoft: '#fef0e0',
    accentInk: '#ffffff',
    sealFill: '#d97724',
    sealInner: 'rgba(255,255,255,0.54)',
    sealInk: '#ffffff',
    portraitFrameBg: '#fbf3e8',
    portraitBorder: 'rgba(217,119,36,0.3)',
    scrimBottom: 'rgba(40,21,12,0.6)',
    illustrationKind: 'sunlit',
  },
  emerald: {
    key: 'emerald',
    swatch: 'linear-gradient(135deg, #a7ebd0 0%, #0f7a53 100%)',
    backdrop: 'linear-gradient(160deg, #e7f7ef 0%, #d2efe2 50%, #e4eed8 100%)',
    orbA: 'radial-gradient(circle, rgba(167,235,208,0.8) 0%, rgba(167,235,208,0) 70%)',
    orbB: 'radial-gradient(circle, rgba(240,224,168,0.75) 0%, rgba(240,224,168,0) 70%)',
    notchColor: '#d9eee0',
    botanicalPrimary: 'rgba(15,122,83,0.3)',
    botanicalSecondary: 'rgba(166,142,72,0.3)',
    sparkleColor: '#1a9a6b',
    ticketBg: '#ffffff',
    ticketBorder: 'rgba(15,122,83,0.18)',
    ticketDivider: 'rgba(15,122,83,0.3)',
    ink: '#0d2a1d',
    muted: '#486958',
    accent: '#0f7a53',
    accentSoft: '#e5f5ee',
    accentInk: '#ffffff',
    sealFill: '#0f7a53',
    sealInner: 'rgba(255,255,255,0.52)',
    sealInk: '#ffffff',
    portraitFrameBg: '#eff7f3',
    portraitBorder: 'rgba(15,122,83,0.26)',
    scrimBottom: 'rgba(13,42,29,0.6)',
    illustrationKind: 'laurel',
  },
  velvet: {
    key: 'velvet',
    swatch: 'linear-gradient(135deg, #d8c8ff 0%, #6d4aff 100%)',
    backdrop: 'linear-gradient(160deg, #eee8ff 0%, #dfd5fc 50%, #f1dced 100%)',
    orbA: 'radial-gradient(circle, rgba(210,192,255,0.85) 0%, rgba(210,192,255,0) 70%)',
    orbB: 'radial-gradient(circle, rgba(246,198,228,0.8) 0%, rgba(246,198,228,0) 70%)',
    notchColor: '#e6d8f5',
    botanicalPrimary: 'rgba(109,74,255,0.28)',
    botanicalSecondary: 'rgba(196,104,168,0.28)',
    sparkleColor: '#7c5cff',
    ticketBg: '#faf8ff',
    ticketBorder: 'rgba(109,74,255,0.2)',
    ticketDivider: 'rgba(109,74,255,0.32)',
    ink: '#1a1333',
    muted: '#5c527a',
    accent: '#6d4aff',
    accentSoft: '#efeaff',
    accentInk: '#ffffff',
    sealFill: '#6d4aff',
    sealInner: 'rgba(255,255,255,0.55)',
    sealInk: '#ffffff',
    portraitFrameBg: '#f2eeff',
    portraitBorder: 'rgba(109,74,255,0.28)',
    scrimBottom: 'rgba(26,19,51,0.6)',
    illustrationKind: 'aurora',
  },
};

export function defaultIVotedStyleForTemplate(
  template?: EventTemplateKey | null,
): IVotedStyleKey {
  switch (template) {
    case 'traditional':
    case 'campus':
      return 'sunlit';
    case 'champion':
      return 'emerald';
    case 'spotlight':
    case 'prestige':
      return 'velvet';
    case 'royal':
    case 'church':
    default:
      return 'blossom';
  }
}

export function parseIVotedStyle(
  raw: string | null | undefined,
  fallbackTemplate?: EventTemplateKey | null,
): IVotedStyleKey {
  if (raw && (IVOTED_STYLE_KEYS as readonly string[]).includes(raw)) {
    return raw as IVotedStyleKey;
  }
  return defaultIVotedStyleForTemplate(fallbackTemplate);
}
