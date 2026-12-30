import { describe, expect, it } from 'vitest';
import {
  APP_TIMEZONE,
  formatDateTime,
  formatShortDate,
  isoToWatDatetimeLocal,
  watDatetimeLocalToIso,
} from '../src/lib/i18n/locale';
import { daysUntilClose } from '../src/lib/services/public-data';

describe('Cameroon WAT (Africa/Douala) timezone helpers', () => {
  it('uses Africa/Douala as canonical app timezone', () => {
    expect(APP_TIMEZONE).toBe('Africa/Douala');
  });

  it('converts datetime-local inputs as WAT (UTC+01:00) into UTC ISO strings', () => {
    expect(watDatetimeLocalToIso('2027-01-01T23:59')).toBe('2027-01-01T22:59:00.000Z');
    expect(watDatetimeLocalToIso('2027-01-01T11:59')).toBe('2027-01-01T10:59:00.000Z');
    expect(watDatetimeLocalToIso('2027-01-01T00:00')).toBe('2026-12-31T23:00:00.000Z');
    expect(watDatetimeLocalToIso('')).toBeNull();
    expect(watDatetimeLocalToIso('not-a-date')).toBeNull();
  });

  it('converts UTC ISO strings back to WAT datetime-local values', () => {
    expect(isoToWatDatetimeLocal('2027-01-01T22:59:00.000Z')).toBe('2027-01-01T23:59');
    expect(isoToWatDatetimeLocal('2027-01-01T10:59:00.000Z')).toBe('2027-01-01T11:59');
    expect(isoToWatDatetimeLocal('2026-12-31T23:00:00.000Z')).toBe('2027-01-01T00:00');
    expect(isoToWatDatetimeLocal(null)).toBe('');
    expect(isoToWatDatetimeLocal('invalid')).toBe('');
  });

  it('formats date-times explicitly in WAT without losing the +1 hour offset', () => {
    const lateNight = formatDateTime('2027-01-01T22:59:00.000Z', 'en');
    expect(lateNight).toContain('23:59');
    expect(lateNight).toContain('WAT');
    expect(lateNight).not.toContain('22:59');

    const morning = formatDateTime('2027-01-01T10:59:00.000Z', 'en');
    expect(morning).toContain('11:59');
    expect(morning).toContain('WAT');
    expect(morning).not.toContain('10:59');

    const midnight = formatDateTime('2026-12-31T23:00:00.000Z', 'en');
    expect(midnight).toContain('00:00');
    expect(midnight).toContain('1 Jan 2027');
  });

  it('formats short dates on the WAT calendar day', () => {
    expect(formatShortDate('2026-12-31T23:30:00.000Z', 'en')).toBe('1 Jan 2027');
  });

  it('computes daysUntilClose with Math.floor to match the live countdown timer', () => {
    const now = Date.parse('2026-12-30T09:41:00.000Z');
    const target15d13h = new Date(now + (15 * 24 + 13) * 3_600_000 + 18 * 60_000).toISOString();
    expect(daysUntilClose(target15d13h, now)).toBe('15');

    const target5h = new Date(now + 5 * 3_600_000).toISOString();
    expect(daysUntilClose(target5h, now)).toBe('00');

    const past = new Date(now - 3_600_000).toISOString();
    expect(daysUntilClose(past, now)).toBe('00');
    expect(daysUntilClose(null, now)).toBe('—');
  });
});
