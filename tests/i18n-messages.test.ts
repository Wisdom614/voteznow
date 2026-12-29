import { describe, expect, it } from 'vitest';
import en from '../messages/en.json';
import fr from '../messages/fr.json';

function collectKeysAndEmpty(
  obj: Record<string, unknown>,
  prefix = '',
): { keys: string[]; empty: string[] } {
  const keys: string[] = [];
  const empty: string[] = [];

  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const nested = collectKeysAndEmpty(value as Record<string, unknown>, path);
      keys.push(...nested.keys);
      empty.push(...nested.empty);
    } else {
      keys.push(path);
      if (typeof value !== 'string') {
        empty.push(`${path} (non-string)`);
      } else if (value.trim().length === 0 && path !== 'nav.voteExtra') {
        empty.push(path);
      }
    }
  }

  return { keys: keys.sort(), empty };
}

describe('i18n message dictionaries', () => {
  it('en.json and fr.json have identical key sets and no unexpected empty values', () => {
    const enResult = collectKeysAndEmpty(en as Record<string, unknown>);
    const frResult = collectKeysAndEmpty(fr as Record<string, unknown>);

    const missingInFr = enResult.keys.filter((k) => !frResult.keys.includes(k));
    const missingInEn = frResult.keys.filter((k) => !enResult.keys.includes(k));

    expect(missingInFr).toEqual([]);
    expect(missingInEn).toEqual([]);
    expect(enResult.empty).toEqual([]);
    expect(frResult.empty).toEqual([]);
  });

  it('never leaks internal infrastructure or vendor names in user-facing copy', () => {
    const leaked: string[] = [];
    const vendorPattern = /\b(firebase|firestore|cloudinary|fapshi|vercel|next\.?js)\b/i;

    const scan = (obj: Record<string, unknown>, lang: string, prefix = '') => {
      for (const [key, value] of Object.entries(obj)) {
        const path = prefix ? `${prefix}.${key}` : key;
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          scan(value as Record<string, unknown>, lang, path);
        } else if (typeof value === 'string' && vendorPattern.test(value)) {
          leaked.push(`${lang}:${path} -> ${value}`);
        }
      }
    };

    scan(en as Record<string, unknown>, 'en');
    scan(fr as Record<string, unknown>, 'fr');

    expect(leaked).toEqual([]);
  });
});
