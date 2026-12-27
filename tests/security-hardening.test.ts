import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GET as getHealth } from '@/app/api/health/route';
import { sanitizeNextPath } from '@/lib/auth/authorization';
import { CLOUDINARY_ALLOWED_FORMATS, createSignedUploadParams } from '@/lib/cloudinary/client';
import { csvCell } from '@/lib/security/csv';
import { isTrustedSameOriginRequest } from '@/lib/security/origin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import {
  contestantSelfUpdateSchema,
  createContestantSchema,
  createPayoutRequestSchema,
  initializeVoteSchema,
  updateContestantSchema,
  updateEventSchema,
} from '@/validations/schemas';

describe('open redirect protection (sanitizeNextPath)', () => {
  it('allows safe relative application paths', () => {
    expect(sanitizeNextPath('/organizer/dashboard')).toBe('/organizer/dashboard');
    expect(sanitizeNextPath('/events/fon?tab=winners#top')).toBe('/events/fon?tab=winners#top');
  });

  it('blocks external, protocol-relative, backslash, and control-char URLs', () => {
    expect(sanitizeNextPath('//evil.com')).toBeNull();
    expect(sanitizeNextPath('/\\evil.com')).toBeNull();
    expect(sanitizeNextPath('/\tevil.com')).toBeNull();
    expect(sanitizeNextPath('https://evil.com')).toBeNull();
    expect(sanitizeNextPath('javascript:alert(1)')).toBeNull();
    expect(sanitizeNextPath('')).toBeNull();
    expect(sanitizeNextPath(null)).toBeNull();
  });
});

describe('CSV formula injection protection (csvCell)', () => {
  it('prefixes spreadsheet formula triggers with a single quote and quotes them', () => {
    expect(csvCell('=SUM(A1:A10)')).toBe('"\'=SUM(A1:A10)"');
    expect(csvCell('+cmd|"/C calc"!A0')).toBe('"\'+cmd|""/C calc""!A0"');
    expect(csvCell('-1+1')).toBe('"\'-1+1"');
    expect(csvCell('@SUM(1+1)')).toBe('"\'@SUM(1+1)"');
    expect(csvCell('\t=1+1')).toBe('"\'\t=1+1"');
  });

  it('keeps normal text and numbers clean while escaping commas/newlines', () => {
    expect(csvCell(1500)).toBe('1500');
    expect(csvCell(-250)).toBe('-250');
    expect(csvCell('MTN MoMo')).toBe('MTN MoMo');
    expect(csvCell('Douala, Cameroon')).toBe('"Douala, Cameroon"');
    expect(csvCell('line1\nline2')).toBe('"line1\nline2"');
  });
});

describe('CSRF same-origin validation', () => {
  it('allows safe methods unconditionally', () => {
    expect(
      isTrustedSameOriginRequest({
        method: 'GET',
        url: 'https://voteznow.vercel.app/api/health',
        headers: new Headers({ 'sec-fetch-site': 'cross-site', origin: 'https://evil.test' }),
      }),
    ).toBe(true);
  });

  it('allows same-origin mutating requests and blocks cross-site ones', () => {
    expect(
      isTrustedSameOriginRequest({
        method: 'POST',
        url: 'https://voteznow.vercel.app/api/payouts',
        headers: new Headers({
          origin: 'https://voteznow.vercel.app',
          'sec-fetch-site': 'same-origin',
        }),
      }),
    ).toBe(true);

    expect(
      isTrustedSameOriginRequest({
        method: 'POST',
        url: 'https://voteznow.vercel.app/api/payouts',
        headers: new Headers({ 'sec-fetch-site': 'cross-site' }),
      }),
    ).toBe(false);

    expect(
      isTrustedSameOriginRequest({
        method: 'PATCH',
        url: 'https://voteznow.vercel.app/api/events/e1',
        headers: new Headers({ origin: 'https://attacker.example' }),
      }),
    ).toBe(false);

    expect(
      isTrustedSameOriginRequest({
        method: 'DELETE',
        url: 'https://voteznow.vercel.app/api/events/e1',
        headers: new Headers({ referer: 'https://attacker.example/page' }),
      }),
    ).toBe(false);
  });

  it('blocks authenticated mutating requests that strip Origin and Referer without same-origin Fetch Metadata', () => {
    expect(
      isTrustedSameOriginRequest({
        method: 'POST',
        url: 'https://voteznow.vercel.app/api/admin/users/role',
        headers: new Headers({ cookie: '__session=fake-token' }),
      }),
    ).toBe(false);

    expect(
      isTrustedSameOriginRequest({
        method: 'POST',
        url: 'https://voteznow.vercel.app/api/admin/users/role',
        headers: new Headers({
          cookie: '__session=fake-token',
          'sec-fetch-site': 'same-origin',
        }),
      }),
    ).toBe(true);

    expect(
      isTrustedSameOriginRequest({
        method: 'POST',
        url: 'https://voteznow.vercel.app/api/webhooks/fapshi',
        headers: new Headers({ 'x-wh-secret': 'whsec' }),
      }),
    ).toBe(true);
  });
});

describe('rate limiter', () => {
  it('enforces window limits and resets after window expiration', () => {
    const key = `test-rl-${Date.now()}`;
    const start = 1_000_000;
    expect(checkRateLimit(key, 2, 10_000, start).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000, start + 100).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 10_000, start + 200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(checkRateLimit(key, 2, 10_000, start + 10_500).allowed).toBe(true);
  });
});

describe('Cloudinary signed upload hardening', () => {
  const prevCloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const prevKey = process.env.CLOUDINARY_API_KEY;
  const prevSecret = process.env.CLOUDINARY_API_SECRET;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = 'demo-cloud';
    process.env.CLOUDINARY_API_KEY = 'demo-key';
    process.env.CLOUDINARY_API_SECRET = 'demo-secret';
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = prevCloud;
    process.env.CLOUDINARY_API_KEY = prevKey;
    process.env.CLOUDINARY_API_SECRET = prevSecret;
  });

  it('sanitizes publicIdPrefix, signs allowed_formats, and always generates unique public_id', () => {
    const params = createSignedUploadParams('profiles', '../evil/user_1!');
    expect(params.allowedFormats).toBe(CLOUDINARY_ALLOWED_FORMATS);
    expect(params.publicId).toMatch(/^eviluser_1-\d+$/);

    const expectedSerialized = `allowed_formats=${CLOUDINARY_ALLOWED_FORMATS}&folder=voteznow/profiles&public_id=${params.publicId}&timestamp=${params.timestamp}`;
    const expectedSig = createHash('sha1')
      .update(`${expectedSerialized}demo-secret`)
      .digest('hex');
    expect(params.signature).toBe(expectedSig);

    const withoutPrefix = createSignedUploadParams('events');
    expect(withoutPrefix.publicId).toMatch(/^events-\d+-[a-f0-9]{8}$/);
  });
});

describe('getClientIp anti-spoofing', () => {
  it('prefers trusted single-IP headers and falls back to rightmost X-Forwarded-For entry', () => {
    expect(
      getClientIp(
        new Headers({
          'x-forwarded-for': '1.1.1.1, 203.0.113.9',
        }),
      ),
    ).toBe('203.0.113.9');

    expect(
      getClientIp(
        new Headers({
          'x-vercel-forwarded-for': '198.51.100.4',
          'x-forwarded-for': '1.1.1.1, 2.2.2.2',
        }),
      ),
    ).toBe('198.51.100.4');
  });
});

describe('schema hardening (idempotencyKey & payout carrier match)', () => {
  it('rejects path-injection slashes in idempotencyKey', () => {
    const bad = initializeVoteSchema.safeParse({
      eventId: 'evt-1',
      contestantId: 'c-1',
      voteCount: 2,
      phoneNumber: '670123456',
      idempotencyKey: 'abc/def/ghi123',
    });
    expect(bad.success).toBe(false);
  });

  it('strips privileged mass-assignment fields from contestant and event schemas', () => {
    const created = createContestantSchema.parse({
      name: 'Ada Ventures',
      slug: 'ada-ventures',
      number: '01',
      category: 'FinTech',
      bio: 'Building instant campus payments for students.',
      votes: 99999,
      userId: null,
      role: 'super_admin',
    });
    expect('votes' in created).toBe(false);
    expect('role' in created).toBe(false);

    const updatedContestant = updateContestantSchema.parse({
      bio: 'Updated pitch bio for Demo Day.',
      votes: 50000,
      eventId: 'other-event',
    });
    expect('votes' in updatedContestant).toBe(false);
    expect('eventId' in updatedContestant).toBe(false);

    const selfUpdated = contestantSelfUpdateSchema.parse({
      bio: 'Refined startup description here.',
      votes: 12345,
      number: '01',
      category: 'Hacked',
      userId: 'victim-uid',
    });
    expect('votes' in selfUpdated).toBe(false);
    expect('number' in selfUpdated).toBe(false);
    expect('category' in selfUpdated).toBe(false);
    expect('userId' in selfUpdated).toBe(false);

    const updatedEvent = updateEventSchema.parse({
      title: 'COT Best Startup Awards',
      totalVotes: 999999,
      totalRevenueFcfa: 99999999,
      status: 'active',
      organizerId: 'attacker-uid',
    });
    expect('totalVotes' in updatedEvent).toBe(false);
    expect('totalRevenueFcfa' in updatedEvent).toBe(false);
    expect('status' in updatedEvent).toBe(false);
    expect('organizerId' in updatedEvent).toBe(false);
  });

  it('rejects out-of-bounds vote counts and short idempotency keys', () => {
    const base = {
      eventId: 'evt-1',
      contestantId: 'c-1',
      phoneNumber: '670123456',
      idempotencyKey: 'valid-key-123456',
    };
    expect(initializeVoteSchema.safeParse({ ...base, voteCount: 0 }).success).toBe(false);
    expect(initializeVoteSchema.safeParse({ ...base, voteCount: -5 }).success).toBe(false);
    expect(initializeVoteSchema.safeParse({ ...base, voteCount: 1.5 }).success).toBe(false);
    expect(initializeVoteSchema.safeParse({ ...base, voteCount: 10001 }).success).toBe(false);
    expect(
      initializeVoteSchema.safeParse({ ...base, voteCount: 2, idempotencyKey: 'short' }).success,
    ).toBe(false);
  });

  it('rejects payout requests where channel does not match Cameroon carrier prefix', () => {
    const mismatch = createPayoutRequestSchema.safeParse({
      eventId: 'evt-1',
      amountFcfa: 5000,
      channel: 'orange',
      phoneNumber: '670123456', // MTN prefix
      idempotencyKey: 'payout-key-12345678',
      reauthIdToken: 'x'.repeat(30),
    });
    expect(mismatch.success).toBe(false);
  });
});

describe('readiness health check (/api/health)', () => {
  it('returns no-store 200 without exposing configuration checks publicly', async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = (await res.json()) as {
      status: string;
      timestamp: string;
      checks?: Record<string, unknown>;
    };
    expect(body.status).toBe('ok');
    expect(typeof body.timestamp).toBe('string');
    expect(body.checks).toBeUndefined();
  });
});
