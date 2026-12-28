import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PUBLIC_APP_HOST,
  DEFAULT_PUBLIC_APP_ORIGIN,
  displayPublicHost,
  isLocalOrigin,
  resolvePublicAppOrigin,
  resolveRequestOrigin,
} from '@/lib/app-origin';

describe('app-origin resolver', () => {
  it('uses https://vote.krenux.com as the default public origin and host', () => {
    expect(DEFAULT_PUBLIC_APP_ORIGIN).toBe('https://vote.krenux.com');
    expect(DEFAULT_PUBLIC_APP_HOST).toBe('vote.krenux.com');
  });

  it('detects localhost and loopback origins', () => {
    expect(isLocalOrigin('http://localhost:3000')).toBe(true);
    expect(isLocalOrigin('http://127.0.0.1:3000')).toBe(true);
    expect(isLocalOrigin('http://[::1]:3000')).toBe(true);
    expect(isLocalOrigin('http://0.0.0.0:3000')).toBe(true);
    expect(isLocalOrigin('http://app.localhost:3000')).toBe(true);
    expect(isLocalOrigin('https://vote.krenux.com')).toBe(false);
    expect(isLocalOrigin('https://voteznow.vercel.app')).toBe(false);
  });

  it('ignores localhost envUrl in production and falls back to forwarded request host', () => {
    const request = {
      url: 'http://localhost:3000/api/promo/event/abc',
      headers: new Headers({
        'x-forwarded-host': 'vote.krenux.com, proxy.internal',
        'x-forwarded-proto': 'https',
      }),
    };

    expect(
      resolvePublicAppOrigin({
        request,
        envUrl: 'http://localhost:3000',
        isProduction: true,
      }),
    ).toBe('https://vote.krenux.com');
  });

  it('falls back to DEFAULT_PUBLIC_APP_ORIGIN when both envUrl and requestOrigin are local in production', () => {
    expect(
      resolvePublicAppOrigin({
        envUrl: 'http://localhost:3000',
        requestOrigin: 'http://127.0.0.1:3000',
        isProduction: true,
      }),
    ).toBe('https://vote.krenux.com');
  });

  it('prefers the dynamic request origin over envUrl in production', () => {
    expect(
      resolvePublicAppOrigin({
        envUrl: 'https://vote.krenux.com/',
        requestOrigin: 'https://voteznow.vercel.app',
        isProduction: true,
      }),
    ).toBe('https://voteznow.vercel.app');
  });

  it('normalizes and uses envUrl when no request origin is provided in production', () => {
    expect(
      resolvePublicAppOrigin({
        envUrl: 'https://vote.krenux.com/',
        isProduction: true,
      }),
    ).toBe('https://vote.krenux.com');
  });

  it('preserves localhost envUrl in development', () => {
    expect(
      resolvePublicAppOrigin({
        envUrl: 'http://localhost:3000/',
        requestOrigin: 'http://localhost:3000',
        isProduction: false,
      }),
    ).toBe('http://localhost:3000');
  });

  it('resolves request origin from host header defaulting proto to https', () => {
    expect(
      resolveRequestOrigin({
        headers: new Headers({ host: 'vote.krenux.com' }),
      }),
    ).toBe('https://vote.krenux.com');
  });

  it('formats displayPublicHost cleanly and falls back on invalid URLs', () => {
    expect(displayPublicHost('https://vote.krenux.com')).toBe('vote.krenux.com');
    expect(displayPublicHost('https://voteznow.vercel.app/foo')).toBe('voteznow.vercel.app');
    expect(displayPublicHost('not-a-url')).toBe('vote.krenux.com');
  });
});
