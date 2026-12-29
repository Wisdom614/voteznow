import { NextResponse } from 'next/server';

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 2000;
const buckets = new Map<string, RateLimitBucket>();

function pruneBuckets(now: number): void {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
  while (buckets.size > MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey === undefined) break;
    buckets.delete(oldestKey);
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  pruneBuckets(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function getClientIp(headers: Headers): string {
  // Prefer single-value proxy headers set by Vercel / Cloudflare / reverse proxies.
  const trusted =
    headers.get('x-vercel-forwarded-for') ||
    headers.get('cf-connecting-ip') ||
    headers.get('x-real-ip');
  if (trusted) {
    const ip = trusted.split(',')[0]?.trim();
    if (ip) return ip;
  }

  // Fallback to the rightmost proxy-appended entry in X-Forwarded-For to resist leftmost spoofing.
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    const rightmost = parts[parts.length - 1];
    if (rightmost) return rightmost;
  }

  return 'unknown';
}

export function rateLimitResponse(
  retryAfterSeconds: number,
  message = 'Too many requests. Please wait a moment and try again.',
  auditScope?: string,
): NextResponse {
  if (auditScope) {
    void import('@/lib/services/activity')
      .then(({ recordSecurityEvent }) => {
        recordSecurityEvent({
          action: 'security.rate_limited',
          actorUid: 'anonymous',
          targetType: 'rate_limit',
          targetId: auditScope,
          severity: 'warn',
          details: { retryAfterSeconds },
          dedupeKey: `rl:${auditScope}`,
        });
      })
      .catch(() => {});
  }
  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: {
        'Retry-After': String(Math.max(1, retryAfterSeconds)),
        'Cache-Control': 'no-store',
      },
    },
  );
}
