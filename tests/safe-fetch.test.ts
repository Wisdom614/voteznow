import { describe, expect, it, vi } from 'vitest';
import {
  EMPTY_ORGANIZER_FINANCE,
  EMPTY_PLATFORM_ANALYTICS,
  EMPTY_PLATFORM_FINANCE,
  safeFetch,
} from '../src/lib/utils/safe-fetch';

describe('safeFetch', () => {
  it('returns the resolved value when the promise succeeds', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const result = await safeFetch(Promise.resolve({ ok: true, count: 42 }), { ok: false, count: 0 }, 'test.ok');
      expect(result).toEqual({ ok: true, count: 42 });
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it('returns the fallback and logs the label when the promise rejects', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const err = new Error('RESOURCE_EXHAUSTED: Quota exceeded');
    try {
      const result = await safeFetch(Promise.reject(err), EMPTY_PLATFORM_FINANCE, 'admin.finance.summary');
      expect(result).toBe(EMPTY_PLATFORM_FINANCE);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('[safeFetch] admin.finance.summary:', err);
    } finally {
      spy.mockRestore();
    }
  });

  it('provides zeroed finance and analytics fallback shapes', () => {
    expect(EMPTY_PLATFORM_FINANCE.availablePayoutPoolFcfa).toBe(0);
    expect(EMPTY_ORGANIZER_FINANCE.availableBalanceFcfa).toBe(0);
    expect(EMPTY_PLATFORM_ANALYTICS.totalVotes).toBe(0);
    expect(EMPTY_PLATFORM_ANALYTICS.dailyBuckets).toEqual([]);
  });
});
