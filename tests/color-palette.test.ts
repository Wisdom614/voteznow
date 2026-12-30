import { describe, expect, it } from 'vitest';
import { POSTER_THEMES, applyCustomPaletteToPosterTheme } from '@/lib/promo/poster-themes';
import {
  CURATED_COLOR_PRESETS,
  buildCustomPaletteVars,
  computeResolvedPalette,
  contrastRatio,
  ensureContrast,
  pickReadableInk,
  relativeLuminance,
} from '@/lib/theme/color-palette';
import type { EventTemplateKey } from '@/types/domain';
import { eventColorPaletteSchema } from '@/validations/schemas';

const ALL_TEMPLATES: EventTemplateKey[] = [
  'royal',
  'spotlight',
  'champion',
  'campus',
  'prestige',
  'traditional',
  'church',
  'startup',
];

const EXTREME_PAIRS = [
  { name: 'yellow-on-white', primary: '#ffff00', accent: '#ffffff' },
  { name: 'black-on-near-black', primary: '#000000', accent: '#111111' },
  { name: 'neon-magenta-cyan', primary: '#ff00ff', accent: '#00ffff' },
  { name: 'pale-gray-pair', primary: '#f5f5f5', accent: '#eaeaea' },
  { name: 'pastel-sky-lemon', primary: '#bae6fd', accent: '#fef08a' },
  { name: 'ub-blue-gold', primary: '#123c8a', accent: '#eab308' },
];

describe('WCAG 2.1 color helpers', () => {
  it('computes exact relative luminance and contrast ratio for black and white', () => {
    expect(relativeLuminance('#000000')).toBeCloseTo(0, 5);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
  });

  it('picks readable dark or light ink automatically', () => {
    expect(pickReadableInk('#ffff00')).toBe('#0b111c');
    expect(pickReadableInk('#123c8a')).toBe('#ffffff');
    expect(pickReadableInk('#f5f5f5')).toBe('#0b111c');
  });

  it('adjusts low-contrast foreground colors to meet WCAG AA >= 4.5:1', () => {
    const fixedOnLight = ensureContrast('#ffff00', '#ffffff', 4.5);
    expect(contrastRatio(fixedOnLight, '#ffffff')).toBeGreaterThanOrEqual(4.5);

    const fixedOnDark = ensureContrast('#111111', '#0b111c', 4.5);
    expect(contrastRatio(fixedOnDark, '#0b111c')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('computeResolvedPalette adversarial WCAG AA matrix', () => {
  it('guarantees >= 4.5:1 contrast across all 48 extreme color x template combinations', () => {
    for (const template of ALL_TEMPLATES) {
      for (const pair of EXTREME_PAIRS) {
        const result = computeResolvedPalette(template, pair);
        expect(
          result.audit.allPassAA,
          `Failed WCAG AA for template=${template}, pair=${pair.name}, audit=${JSON.stringify(result.audit)}`,
        ).toBe(true);
        expect(result.audit.heroContrast).toBeGreaterThanOrEqual(4.5);
        expect(result.audit.buttonContrast).toBeGreaterThanOrEqual(4.5);
        expect(result.audit.accentContrast).toBeGreaterThanOrEqual(4.5);
        expect(result.audit.linkContrast).toBeGreaterThanOrEqual(4.5);
        expect(result.audit.kickerContrast).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('guarantees >= 4.5:1 contrast across all curated presets x all 8 templates', () => {
    for (const template of ALL_TEMPLATES) {
      for (const preset of CURATED_COLOR_PRESETS) {
        const result = computeResolvedPalette(template, preset);
        expect(
          result.audit.allPassAA,
          `Failed WCAG AA for template=${template}, preset=${preset.id}`,
        ).toBe(true);
      }
    }
  });

  it('preserves distinct organiser primary colors and flips ink dynamically for bright vs dark primaries', () => {
    const blue = computeResolvedPalette('royal', { primary: '#1d4ed8', accent: '#eab308' });
    const red = computeResolvedPalette('royal', { primary: '#b91c1c', accent: '#f5c451' });
    const green = computeResolvedPalette('royal', { primary: '#059669', accent: '#facc15' });
    const gold = computeResolvedPalette('royal', { primary: '#facc15', accent: '#0f172a' });

    expect(blue.heroMid).toBe('#1d4ed8');
    expect(red.heroMid).toBe('#b91c1c');
    expect(green.heroMid).toBe('#059669');
    expect(gold.heroMid).toBe('#facc15');

    expect(blue.cssVars['--tpl-hero-ink']).toBe('#ffffff');
    expect(gold.cssVars['--tpl-hero-ink']).toBe('#0b111c');
    expect(new Set([blue.heroMid, red.heroMid, green.heroMid, gold.heroMid]).size).toBe(4);
  });
});

describe('palette schema, CSS vars, and poster theme integration', () => {
  it('validates eventColorPaletteSchema strictly', () => {
    expect(
      eventColorPaletteSchema.safeParse({
        mode: 'custom',
        primary: '#123c8a',
        accent: '#eab308',
      }).success,
    ).toBe(true);

    expect(
      eventColorPaletteSchema.safeParse({
        mode: 'custom',
        primary: 'blue',
        accent: '#eab308',
      }).success,
    ).toBe(false);

    expect(
      eventColorPaletteSchema.safeParse({
        mode: 'custom',
        primary: '#123',
        accent: '#eab308',
      }).success,
    ).toBe(false);
  });

  it('returns undefined CSS vars for template mode or invalid hexes', () => {
    expect(buildCustomPaletteVars('royal', null)).toBeUndefined();
    expect(
      buildCustomPaletteVars('royal', {
        mode: 'template',
        primary: '#123c8a',
        accent: '#eab308',
      }),
    ).toBeUndefined();
    expect(
      buildCustomPaletteVars('royal', {
        mode: 'custom',
        primary: 'bad',
        accent: '#eab308',
      }),
    ).toBeUndefined();

    const vars = buildCustomPaletteVars('startup', {
      mode: 'custom',
      primary: '#123c8a',
      accent: '#eab308',
    });
    expect(vars).toBeDefined();
    expect(vars?.['--tpl-accent']).toBe('#eab308');
    expect(vars?.['--tpl-accent-ink']).toBe('#0b111c');
  });

  it('applies custom palette onto poster themes safely while preserving default', () => {
    const base = POSTER_THEMES.royal;
    expect(applyCustomPaletteToPosterTheme(base, null)).toBe(base);
    expect(
      applyCustomPaletteToPosterTheme(base, {
        mode: 'template',
        primary: '#123c8a',
        accent: '#eab308',
      }),
    ).toBe(base);

    const custom = applyCustomPaletteToPosterTheme(base, {
      mode: 'custom',
      primary: '#123c8a',
      accent: '#eab308',
    });
    expect(custom.accent).toBe('#eab308');
    expect(contrastRatio(custom.accentInk, custom.accent)).toBeGreaterThanOrEqual(4.5);
  });
});
