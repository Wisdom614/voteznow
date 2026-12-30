import type { EventColorPalette, EventTemplateKey } from '@/types/domain';

export type { EventColorPalette };

export interface ColorPreset {
  id: string;
  name: string;
  primary: string;
  accent: string;
}

export interface PaletteContrastAudit {
  heroContrast: number;
  buttonContrast: number;
  accentContrast: number;
  linkContrast: number;
  kickerContrast: number;
  minContrast: number;
  allPassAA: boolean;
}

export interface ResolvedPaletteResult {
  primary: string;
  accent: string;
  heroDeep: string;
  heroMid: string;
  heroLight: string;
  accentHover: string;
  accentInk: string;
  btnBg: string;
  btnInk: string;
  kickerInk: string;
  link: string;
  cssVars: Record<string, string>;
  audit: PaletteContrastAudit;
}

export const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export const CURATED_COLOR_PRESETS: ColorPreset[] = [
  { id: 'ub-royal', name: 'UB Royal Blue', primary: '#123c8a', accent: '#eab308' },
  { id: 'cameroon-emerald', name: 'Emerald Gold', primary: '#0b5d3b', accent: '#f5b82e' },
  { id: 'imperial-crimson', name: 'Imperial Crimson', primary: '#7a1632', accent: '#f0c46c' },
  { id: 'obsidian-brass', name: 'Obsidian Brass', primary: '#181c26', accent: '#d4a355' },
  { id: 'electric-violet', name: 'Electric Violet', primary: '#3b1c7a', accent: '#e879f9' },
  { id: 'terracotta-gold', name: 'Terracotta Gold', primary: '#7c2d12', accent: '#fbbf24' },
  { id: 'cobalt-cyan', name: 'Cobalt Signal', primary: '#0f2942', accent: '#22d3ee' },
  { id: 'forest-coral', name: 'Forest Coral', primary: '#133a2c', accent: '#ff6b4a' },
];

export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

export function normalizeHex(value: string): string {
  const trimmed = value.trim().toLowerCase();
  if (HEX_COLOR_RE.test(trimmed)) return trimmed;
  return '#123c8a';
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((channel) => channel.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;
  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) * 60;
        break;
      case gn:
        h = ((bn - rn) / delta + 2) * 60;
        break;
      default:
        h = ((rn - gn) / delta + 4) * 60;
        break;
    }
  }

  return { h, s: s * 100, l: l * 100 };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let rp = 0;
  let gp = 0;
  let bp = 0;

  if (hn < 60) {
    rp = c;
    gp = x;
  } else if (hn < 120) {
    rp = x;
    gp = c;
  } else if (hn < 180) {
    gp = c;
    bp = x;
  } else if (hn < 240) {
    gp = x;
    bp = c;
  } else if (hn < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: (rp + m) * 255,
    g: (gp + m) * 255,
    b: (bp + m) * 255,
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

/**
 * Exact W3C WCAG 2.1 relative luminance for a 6-digit hex color.
 */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (val: number) => {
    const s = val / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * Exact W3C WCAG 2.1 contrast ratio between two colors (range 1..21).
 */
export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Picks whichever ink color achieves higher WCAG contrast against bgHex.
 */
export function pickReadableInk(
  bgHex: string,
  darkInk = '#0b111c',
  lightInk = '#ffffff',
): string {
  return contrastRatio(darkInk, bgHex) >= contrastRatio(lightInk, bgHex)
    ? normalizeHex(darkInk)
    : normalizeHex(lightInk);
}

/**
 * Adjusts foreground lightness in small HSL steps until it satisfies minRatio
 * against bgHex, falling back to high-contrast dark/light ink if needed.
 */
export function ensureContrast(
  fgHex: string,
  bgHex: string,
  minRatio = 4.5,
): string {
  const fg = normalizeHex(fgHex);
  const bg = normalizeHex(bgHex);
  if (contrastRatio(fg, bg) >= minRatio) {
    return fg;
  }

  const { r, g, b } = hexToRgb(fg);
  const { h, s, l } = rgbToHsl(r, g, b);
  const bgDark = relativeLuminance(bg) < 0.22;
  const step = bgDark ? 2 : -2;

  let currentL = l;
  for (let i = 0; i < 60; i += 1) {
    currentL = Math.max(0, Math.min(100, currentL + step));
    const candidate = hslToHex(h, Math.min(s, bgDark ? 92 : 88), currentL);
    if (contrastRatio(candidate, bg) >= minRatio) {
      return candidate;
    }
    if (currentL === 0 || currentL === 100) break;
  }

  return pickReadableInk(bg);
}

function clampBetween(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function buildAudit(params: {
  heroInk: string;
  heroMid: string;
  btnInk: string;
  btnBg: string;
  accentInk: string;
  accent: string;
  link: string;
  cardBg: string;
  kickerInk: string;
}): PaletteContrastAudit {
  const heroContrast = Number(contrastRatio(params.heroInk, params.heroMid).toFixed(2));
  const buttonContrast = Number(contrastRatio(params.btnInk, params.btnBg).toFixed(2));
  const accentContrast = Number(contrastRatio(params.accentInk, params.accent).toFixed(2));
  const linkContrast = Number(contrastRatio(params.link, params.cardBg).toFixed(2));
  const kickerContrast = Number(contrastRatio(params.kickerInk, params.heroMid).toFixed(2));
  const minContrast = Math.min(
    heroContrast,
    buttonContrast,
    accentContrast,
    linkContrast,
    kickerContrast,
  );
  return {
    heroContrast,
    buttonContrast,
    accentContrast,
    linkContrast,
    kickerContrast,
    minContrast,
    allPassAA: minContrast >= 4.5,
  };
}

/**
 * Generates an entire editorial, WCAG AA-verified CSS variable palette from
 * just two organiser colors (primary + accent) tailored to the template surface profile.
 */
export function computeResolvedPalette(
  template: EventTemplateKey,
  palette: Pick<EventColorPalette, 'primary' | 'accent'>,
): ResolvedPaletteResult {
  const rawPrimary = normalizeHex(palette.primary);
  const rawAccent = normalizeHex(palette.accent);

  const pRgb = hexToRgb(rawPrimary);
  const pHsl = rgbToHsl(pRgb.r, pRgb.g, pRgb.b);
  const aRgb = hexToRgb(rawAccent);
  const aHsl = rgbToHsl(aRgb.r, aRgb.g, aRgb.b);

  const accent = rawAccent;
  const accentInk = pickReadableInk(accent);
  const accentHover = hslToHex(
    aHsl.h,
    clampBetween(aHsl.s, 20, 95),
    aHsl.l > 55 ? aHsl.l - 8 : aHsl.l + 8,
  );

  // Dark canvas theme (Spotlight)
  if (template === 'spotlight') {
    const heroDeep = hslToHex(pHsl.h, clampBetween(pHsl.s, 14, 62), 6);
    const heroMid = hslToHex(pHsl.h, clampBetween(pHsl.s, 16, 66), 12);
    const heroLight = hslToHex(pHsl.h, clampBetween(pHsl.s, 18, 68), 18);
    const pageBg = hslToHex(pHsl.h, clampBetween(pHsl.s, 12, 48), 6);
    const cardBg = hslToHex(pHsl.h, clampBetween(pHsl.s, 14, 48), 11);
    const sectionAlt = hslToHex(pHsl.h, clampBetween(pHsl.s, 14, 52), 9);
    const heroInk = '#f8fafc';
    const heroMuted = ensureContrast(hslToHex(pHsl.h, 24, 82), heroMid, 4.5);
    const btnBg = accent;
    const btnInk = pickReadableInk(btnBg);
    const kickerInk = ensureContrast(accent, heroMid, 4.5);
    const link = ensureContrast(accent, cardBg, 4.5);
    const border = hslToHex(pHsl.h, clampBetween(pHsl.s, 12, 40), 22);
    const statMuted = ensureContrast(hslToHex(pHsl.h, 18, 72), cardBg, 4.5);

    const cssVars: Record<string, string> = {
      '--tpl-hero-bg': `radial-gradient(circle at 78% 24%, ${hexToRgba(accent, 0.24)}, transparent 46%), linear-gradient(155deg, ${heroDeep} 0%, ${heroMid} 56%, ${heroLight} 100%)`,
      '--tpl-hero-ink': heroInk,
      '--tpl-hero-muted': heroMuted,
      '--tpl-accent': accent,
      '--tpl-accent-hover': accentHover,
      '--tpl-accent-ink': accentInk,
      '--tpl-link': link,
      '--tpl-soft': hslToHex(pHsl.h, clampBetween(pHsl.s, 14, 42), 16),
      '--tpl-border': border,
      '--tpl-card-bg': cardBg,
      '--tpl-card-ink': '#f8fafc',
      '--tpl-btn-bg': btnBg,
      '--tpl-btn-ink': btnInk,
      '--tpl-stat-bg': cardBg,
      '--tpl-stat-ink': '#f8fafc',
      '--tpl-stat-muted': statMuted,
      '--tpl-emblem-bg': `radial-gradient(circle at 30% 25%, ${accentHover}, ${accent})`,
      '--tpl-emblem-ring': hexToRgba(accent, 0.55),
      '--tpl-poster-bg': `linear-gradient(145deg, ${heroLight}, ${heroDeep})`,
      '--tpl-badge-bg': hexToRgba(heroDeep, 0.92),
      '--tpl-badge-ink': kickerInk,
      '--tpl-kicker-ink': kickerInk,
      '--tpl-page-bg': pageBg,
      '--tpl-page-ink': '#f8fafc',
      '--tpl-muted-ink': heroMuted,
      '--tpl-section-alt': sectionAlt,
      '--tpl-nav-bg': hexToRgba(heroDeep, 0.95),
      '--tpl-nav-border': hexToRgba(accent, 0.28),
      '--tpl-nav-ink': '#f8fafc',
      '--tpl-nav-muted': heroMuted,
      '--tpl-footer-bg': heroDeep,
      '--tpl-footer-border': hexToRgba(accent, 0.28),
    };

    return {
      primary: rawPrimary,
      accent,
      heroDeep,
      heroMid,
      heroLight,
      accentHover,
      accentInk,
      btnBg,
      btnInk,
      kickerInk,
      link,
      cssVars,
      audit: buildAudit({
        heroInk,
        heroMid,
        btnInk,
        btnBg,
        accentInk,
        accent,
        link,
        cardBg,
        kickerInk,
      }),
    };
  }

  // Light sunlit canvas theme (Church)
  if (template === 'church') {
    const heroLight = hslToHex(pHsl.h, clampBetween(pHsl.s, 8, 28), 96);
    const heroMid = hslToHex(pHsl.h, clampBetween(pHsl.s, 8, 24), 94);
    const heroDeep = hslToHex(pHsl.h, clampBetween(pHsl.s, 14, 48), 14);
    const pageBg = hslToHex(pHsl.h, clampBetween(pHsl.s, 8, 22), 95);
    const cardBg = '#fdfcf9';
    const heroInk = hslToHex(pHsl.h, clampBetween(pHsl.s, 12, 34), 12);
    const heroMuted = ensureContrast(hslToHex(pHsl.h, 14, 34), heroMid, 4.5);
    const btnBg = hslToHex(pHsl.h, clampBetween(pHsl.s, 16, 56), 17);
    const btnInk = pickReadableInk(btnBg);
    const kickerInk = ensureContrast(accent, heroMid, 4.5);
    const link = ensureContrast(rawPrimary, cardBg, 4.5);
    const border = hslToHex(pHsl.h, clampBetween(pHsl.s, 8, 26), 84);
    const soft = hslToHex(pHsl.h, clampBetween(pHsl.s, 8, 28), 92);

    const cssVars: Record<string, string> = {
      '--tpl-hero-bg': `radial-gradient(circle at 50% 8%, #ffffff 0%, ${hexToRgba(heroLight, 0)} 56%), linear-gradient(180deg, ${heroLight} 0%, ${heroMid} 100%)`,
      '--tpl-hero-ink': heroInk,
      '--tpl-hero-muted': heroMuted,
      '--tpl-hero-chip-bg': hexToRgba(heroInk, 0.05),
      '--tpl-hero-chip-border': hexToRgba(accent, 0.45),
      '--tpl-hero-line': hexToRgba(accent, 0.32),
      '--tpl-accent': accent,
      '--tpl-accent-hover': accentHover,
      '--tpl-accent-ink': accentInk,
      '--tpl-link': link,
      '--tpl-soft': soft,
      '--tpl-border': border,
      '--tpl-card-bg': cardBg,
      '--tpl-card-ink': heroInk,
      '--tpl-btn-bg': btnBg,
      '--tpl-btn-ink': btnInk,
      '--tpl-stat-bg': cardBg,
      '--tpl-stat-ink': heroInk,
      '--tpl-stat-muted': heroMuted,
      '--tpl-emblem-bg': `radial-gradient(circle at 30% 25%, ${accentHover}, ${accent})`,
      '--tpl-emblem-ring': hexToRgba(accent, 0.52),
      '--tpl-poster-bg': `linear-gradient(145deg, ${btnBg}, ${heroDeep})`,
      '--tpl-badge-bg': hexToRgba(heroDeep, 0.92),
      '--tpl-badge-ink': ensureContrast(accent, heroDeep, 4.5),
      '--tpl-kicker-ink': kickerInk,
      '--tpl-page-bg': pageBg,
      '--tpl-page-ink': heroInk,
      '--tpl-muted-ink': heroMuted,
      '--tpl-section-alt': heroDeep,
      '--tpl-nav-bg': hexToRgba(cardBg, 0.95),
      '--tpl-nav-border': hexToRgba(accent, 0.36),
      '--tpl-nav-ink': heroInk,
      '--tpl-nav-muted': heroMuted,
      '--tpl-footer-bg': heroDeep,
      '--tpl-footer-border': hexToRgba(accent, 0.4),
    };

    return {
      primary: rawPrimary,
      accent,
      heroDeep,
      heroMid,
      heroLight,
      accentHover,
      accentInk,
      btnBg,
      btnInk,
      kickerInk,
      link,
      cssVars,
      audit: buildAudit({
        heroInk,
        heroMid,
        btnInk,
        btnBg,
        accentInk,
        accent,
        link,
        cardBg,
        kickerInk,
      }),
    };
  }

  // Standard dark-hero + light-body themes (Royal, Champion, Campus, Prestige, Traditional, Startup)
  const heroDeep = hslToHex(pHsl.h, clampBetween(pHsl.s, 14, 68), 10);
  const heroMid = hslToHex(pHsl.h, clampBetween(pHsl.s, 16, 72), 18);
  const heroLight = hslToHex(pHsl.h, clampBetween(pHsl.s, 18, 72), 25);
  const pageBg = hslToHex(pHsl.h, clampBetween(pHsl.s, 8, 26), 96);
  const soft = hslToHex(pHsl.h, clampBetween(pHsl.s, 10, 32), 93);
  const border = hslToHex(pHsl.h, clampBetween(pHsl.s, 8, 26), 85);
  const sectionAlt = hslToHex(pHsl.h, clampBetween(pHsl.s, 8, 28), 92);
  const cardBg = '#ffffff';
  const cardInk = '#0f172a';
  const mutedInk = '#475569';
  const heroInk = '#ffffff';
  const heroMuted = ensureContrast(hslToHex(pHsl.h, 24, 86), heroMid, 4.5);
  const btnBg =
    template === 'startup'
      ? accent
      : hslToHex(pHsl.h, clampBetween(pHsl.s, 18, 70), clampBetween(pHsl.l, 18, 28));
  const btnInk = pickReadableInk(btnBg);
  const kickerInk = ensureContrast(accent, heroMid, 4.5);
  const link = ensureContrast(rawPrimary, cardBg, 4.5);
  const footerBg = hslToHex(pHsl.h, clampBetween(pHsl.s, 14, 60), 8);

  const cssVars: Record<string, string> = {
    '--tpl-hero-bg': `linear-gradient(145deg, ${heroDeep} 0%, ${heroMid} 56%, ${heroLight} 100%)`,
    '--tpl-hero-ink': heroInk,
    '--tpl-hero-muted': heroMuted,
    '--tpl-accent': accent,
    '--tpl-accent-hover': accentHover,
    '--tpl-accent-ink': accentInk,
    '--tpl-link': link,
    '--tpl-soft': soft,
    '--tpl-border': border,
    '--tpl-card-bg': cardBg,
    '--tpl-card-ink': cardInk,
    '--tpl-btn-bg': btnBg,
    '--tpl-btn-ink': btnInk,
    '--tpl-stat-bg': pageBg,
    '--tpl-stat-ink': cardInk,
    '--tpl-stat-muted': mutedInk,
    '--tpl-emblem-bg': `radial-gradient(circle at 30% 28%, ${accentHover}, ${accent})`,
    '--tpl-emblem-ring': hexToRgba(accent, 0.55),
    '--tpl-poster-bg': `linear-gradient(145deg, ${heroLight}, ${heroDeep})`,
    '--tpl-badge-bg': hexToRgba(heroDeep, 0.92),
    '--tpl-badge-ink': ensureContrast(accent, heroDeep, 4.5),
    '--tpl-kicker-ink': kickerInk,
    '--tpl-page-bg': pageBg,
    '--tpl-page-ink': cardInk,
    '--tpl-muted-ink': mutedInk,
    '--tpl-section-alt': sectionAlt,
    '--tpl-nav-bg': hexToRgba(heroDeep, 0.95),
    '--tpl-nav-border': hexToRgba(accent, 0.3),
    '--tpl-nav-ink': '#f8fafc',
    '--tpl-nav-muted': heroMuted,
    '--tpl-footer-bg': footerBg,
    '--tpl-footer-border': hexToRgba(accent, 0.25),
    '--tpl-band-bg': heroDeep,
    '--tpl-band-ink': '#f8fafc',
  };

  return {
    primary: rawPrimary,
    accent,
    heroDeep,
    heroMid,
    heroLight,
    accentHover,
    accentInk,
    btnBg,
    btnInk,
    kickerInk,
    link,
    cssVars,
    audit: buildAudit({
      heroInk,
      heroMid,
      btnInk,
      btnBg,
      accentInk,
      accent,
      link,
      cardBg,
      kickerInk,
    }),
  };
}

/**
 * Returns inline CSS variable overrides strictly when custom mode is enabled
 * with valid 6-digit hex colors. Returns undefined for default template mode.
 */
export function buildCustomPaletteVars(
  template: EventTemplateKey,
  palette?: EventColorPalette | null,
): Record<string, string> | undefined {
  if (!palette || palette.mode !== 'custom') return undefined;
  if (!isValidHexColor(palette.primary) || !isValidHexColor(palette.accent)) return undefined;
  return computeResolvedPalette(template, palette).cssVars;
}

export function getPaletteContrastAudit(
  template: EventTemplateKey,
  palette: Pick<EventColorPalette, 'primary' | 'accent'>,
): PaletteContrastAudit {
  return computeResolvedPalette(template, palette).audit;
}

export function normalizeColorPalette(raw: unknown): EventColorPalette | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const mode = obj.mode === 'custom' ? 'custom' : obj.mode === 'template' ? 'template' : null;
  if (!mode) return null;
  if (!isValidHexColor(obj.primary) || !isValidHexColor(obj.accent)) return null;
  return {
    mode,
    primary: normalizeHex(obj.primary),
    accent: normalizeHex(obj.accent),
  };
}
