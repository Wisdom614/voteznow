import { createHmac, timingSafeEqual } from 'node:crypto';

export const FAPSHI_MIN_AMOUNT_FCFA = 100;
export const FAPSHI_PAYOUT_MIN_AMOUNT_FCFA = 1000;
export const FAPSHI_PAYOUT_MAX_AMOUNT_FCFA = 500000;

export type FapshiRemoteStatus =
  | 'CREATED'
  | 'PENDING'
  | 'SUCCESSFUL'
  | 'FAILED'
  | 'EXPIRED';

function getFapshiBaseUrl(): string {
  return (process.env.FAPSHI_BASE_URL || 'https://live.fapshi.com').replace(/\/+$/, '');
}

function getFapshiHeaders(): Record<string, string> {
  const apiUser = process.env.FAPSHI_API_USER;
  const apiKey = process.env.FAPSHI_API_KEY;
  if (!apiUser || !apiKey) {
    throw new Error('Fapshi API credentials are not configured.');
  }
  return {
    'Content-Type': 'application/json',
    apiuser: apiUser,
    apikey: apiKey,
  };
}

function normalizeRemoteStatus(raw?: string | null): FapshiRemoteStatus {
  const upper = String(raw ?? '').toUpperCase();
  if (
    upper === 'CREATED' ||
    upper === 'PENDING' ||
    upper === 'SUCCESSFUL' ||
    upper === 'FAILED' ||
    upper === 'EXPIRED'
  ) {
    return upper;
  }
  return 'PENDING';
}

export function isFapshiConfigured(): boolean {
  return Boolean(process.env.FAPSHI_API_USER && process.env.FAPSHI_API_KEY);
}

function getFapshiPayoutBaseUrl(): string {
  return (
    process.env.FAPSHI_PAYOUT_BASE_URL ||
    process.env.FAPSHI_BASE_URL ||
    'https://live.fapshi.com'
  ).replace(/\/+$/, '');
}

function getFapshiPayoutHeaders(): Record<string, string> {
  const apiUser = process.env.FAPSHI_PAYOUT_API_USER;
  const apiKey = process.env.FAPSHI_PAYOUT_API_KEY;
  if (!apiUser || !apiKey) {
    throw new Error('Fapshi Payout API credentials are not configured.');
  }
  return {
    'Content-Type': 'application/json',
    apiuser: apiUser,
    apikey: apiKey,
  };
}

export function isFapshiPayoutConfigured(): boolean {
  return Boolean(process.env.FAPSHI_PAYOUT_API_USER && process.env.FAPSHI_PAYOUT_API_KEY);
}

export class FapshiPayoutError extends Error {
  readonly statusCode: number;
  readonly definiteFailure: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'FapshiPayoutError';
    this.statusCode = statusCode;
    // Only 4xx client rejections are guaranteed not to have created a disbursement.
    this.definiteFailure = statusCode >= 400 && statusCode < 500;
  }
}

export async function getFapshiPayoutBalance(): Promise<{
  balanceFcfa: number;
  service: string | null;
}> {
  const response = await fetch(`${getFapshiPayoutBaseUrl()}/balance`, {
    method: 'GET',
    headers: getFapshiPayoutHeaders(),
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    balance?: number;
    service?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message ?? 'Unable to fetch Fapshi payout balance.');
  }

  return {
    balanceFcfa: Number.isFinite(Number(payload.balance)) ? Number(payload.balance) : 0,
    service: typeof payload.service === 'string' ? payload.service : null,
  };
}

export async function initiateFapshiPayout(input: {
  amountFcfa: number;
  phoneNumber: string;
  medium: 'mobile money' | 'orange money';
  name?: string | null;
  email?: string | null;
  userId: string;
  externalId: string;
  message?: string;
}): Promise<{ transId: string; message: string }> {
  const response = await fetch(`${getFapshiPayoutBaseUrl()}/payout`, {
    method: 'POST',
    headers: getFapshiPayoutHeaders(),
    signal: AbortSignal.timeout(25_000),
    body: JSON.stringify({
      amount: input.amountFcfa,
      phone: input.phoneNumber,
      medium: input.medium,
      name: input.name ?? undefined,
      email: input.email ?? undefined,
      userId: input.userId,
      externalId: input.externalId,
      message: input.message ?? undefined,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    transId?: string;
    message?: string;
  };

  if (!response.ok || !payload.transId) {
    throw new FapshiPayoutError(
      payload.message ?? 'Fapshi payout initiation failed.',
      response.status || 502,
    );
  }

  return {
    transId: payload.transId,
    message: payload.message ?? 'Payout submitted to payment gateway.',
  };
}

export async function getFapshiPayoutStatus(transId: string): Promise<{
  transId: string;
  status: FapshiRemoteStatus;
  amount: number | null;
  medium: string | null;
  externalId: string | null;
  financialTransId: string | null;
  reason: string | null;
}> {
  const response = await fetch(
    `${getFapshiPayoutBaseUrl()}/payment-status/${encodeURIComponent(transId)}`,
    {
      method: 'GET',
      headers: getFapshiPayoutHeaders(),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    transId?: string;
    status?: string;
    amount?: number;
    medium?: string;
    externalId?: string;
    financialTransId?: string;
    reason?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message ?? 'Unable to fetch Fapshi payout status.');
  }

  return {
    transId: payload.transId ?? transId,
    status: normalizeRemoteStatus(payload.status),
    amount: Number.isFinite(Number(payload.amount)) ? Number(payload.amount) : null,
    medium: payload.medium ?? null,
    externalId: payload.externalId ?? null,
    financialTransId: payload.financialTransId ?? null,
    reason: payload.reason ?? null,
  };
}

/**
 * Local sandbox vote confirmation is allowed ONLY when Fapshi is not configured
 * AND the server is not running in production mode.
 */
export function isSandboxVotingAllowed(): boolean {
  return !isFapshiConfigured() && process.env.NODE_ENV !== 'production';
}

export async function initiateFapshiDirectPay(input: {
  amountFcfa: number;
  phoneNumber: string;
  medium: 'mobile money' | 'orange money';
  externalId: string;
  userId?: string | null;
  name?: string | null;
  message: string;
}): Promise<{ transId: string; message: string }> {
  const response = await fetch(`${getFapshiBaseUrl()}/direct-pay`, {
    method: 'POST',
    headers: getFapshiHeaders(),
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({
      amount: input.amountFcfa,
      phone: input.phoneNumber,
      medium: input.medium,
      externalId: input.externalId,
      userId: input.userId ?? undefined,
      name: input.name ?? undefined,
      message: input.message,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    transId?: string;
    message?: string;
  };

  if (!response.ok || !payload.transId) {
    throw new Error(payload.message ?? 'Fapshi direct pay initiation failed.');
  }

  return {
    transId: payload.transId,
    message: payload.message ?? 'Confirm the payment prompt on your phone.',
  };
}

export async function initiateFapshiHostedCheckout(input: {
  amountFcfa: number;
  email: string;
  redirectUrl: string;
  externalId: string;
  userId?: string | null;
  message: string;
}): Promise<{ transId: string; link: string; message: string }> {
  const response = await fetch(`${getFapshiBaseUrl()}/initiate-pay`, {
    method: 'POST',
    headers: getFapshiHeaders(),
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({
      amount: input.amountFcfa,
      email: input.email,
      redirectUrl: input.redirectUrl,
      externalId: input.externalId,
      userId: input.userId ?? undefined,
      message: input.message,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    transId?: string;
    link?: string;
    message?: string;
  };

  if (!response.ok || !payload.transId || !payload.link) {
    throw new Error(payload.message ?? 'Fapshi hosted checkout initiation failed.');
  }

  return {
    transId: payload.transId,
    link: payload.link,
    message: payload.message ?? 'Complete your payment on Secure Checkout.',
  };
}

export async function getFapshiPaymentStatus(transId: string): Promise<{
  transId: string;
  status: FapshiRemoteStatus;
  amount: number | null;
  medium: string | null;
  externalId: string | null;
  financialTransId: string | null;
  reason: string | null;
}> {
  const response = await fetch(
    `${getFapshiBaseUrl()}/payment-status/${encodeURIComponent(transId)}`,
    {
      method: 'GET',
      headers: getFapshiHeaders(),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    transId?: string;
    status?: string;
    amount?: number;
    medium?: string;
    externalId?: string;
    financialTransId?: string;
    reason?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message ?? 'Unable to fetch Fapshi payment status.');
  }

  return {
    transId: payload.transId ?? transId,
    status: normalizeRemoteStatus(payload.status),
    amount: Number.isFinite(Number(payload.amount)) ? Number(payload.amount) : null,
    medium: payload.medium ?? null,
    externalId: payload.externalId ?? null,
    financialTransId: payload.financialTransId ?? null,
    reason: payload.reason ?? null,
  };
}

export function extractFapshiWebhookSecret(headers: Headers): string | null {
  return (
    headers.get('x-wh-secret') ??
    headers.get('x-fapshi-signature') ??
    headers.get('x-webhook-signature')
  );
}

export function verifyFapshiWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
): boolean {
  const secret = process.env.FAPSHI_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const provided = Buffer.from(signatureHeader.trim());

  // Official Fapshi webhook sends exact shared secret via `x-wh-secret`.
  const expectedSecret = Buffer.from(secret);
  if (provided.length === expectedSecret.length && timingSafeEqual(provided, expectedSecret)) {
    return true;
  }

  // Also allow HMAC-SHA256 hex digest for backward compatibility / proxies.
  const expectedDigest = Buffer.from(
    createHmac('sha256', secret).update(rawBody).digest('hex'),
  );
  if (provided.length === expectedDigest.length && timingSafeEqual(provided, expectedDigest)) {
    return true;
  }

  return false;
}
