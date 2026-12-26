import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface PosterFontOption {
  name: string;
  data: ArrayBuffer;
  weight: 500 | 700;
  style: 'normal';
}

const FONT_SPECS: Array<{
  name: string;
  filename: string;
  weight: 500 | 700;
}> = [
  { name: 'Playfair Display', filename: 'playfair-display-700.woff', weight: 700 },
  { name: 'Barlow Condensed', filename: 'barlow-condensed-700.woff', weight: 700 },
  { name: 'DM Sans', filename: 'dm-sans-500.woff', weight: 500 },
  { name: 'DM Sans', filename: 'dm-sans-700.woff', weight: 700 },
];

let cachedFontsPromise: Promise<PosterFontOption[]> | null = null;

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;
}

/**
 * Loads bundled SIL-OFL WOFF fonts once per serverless container instance
 * for crisp Satori / ImageResponse rendering without external CDN dependencies.
 */
export function loadPosterFonts(): Promise<PosterFontOption[]> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = (async () => {
      try {
        const fontDir = join(process.cwd(), 'src', 'assets', 'fonts');
        const loaded = await Promise.all(
          FONT_SPECS.map(async (spec) => {
            const bytes = await readFile(join(fontDir, spec.filename));
            return {
              name: spec.name,
              data: toArrayBuffer(bytes),
              weight: spec.weight,
              style: 'normal' as const,
            };
          }),
        );
        return loaded;
      } catch (error) {
        console.error('Failed to load bundled poster fonts:', error);
        return [];
      }
    })();
  }
  return cachedFontsPromise;
}
