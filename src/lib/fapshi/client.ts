import { createHmac, timingSafeEqual } from 'node:crypto';

const FAPSHI_BASE_URL = process.env.FAPSHI_BASE_URL || 'https://live.fapshi.com';

export function isFapshiConfigured(): boolean {
  return Boolean(process.env.FAPSHI_API_USER && process.env.FAPSHI_API_KEY);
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
  const apiUser = process.env.FAPSHI_API_USER;
  const apiKey = process.env.FAPSHI_API_KEY;
  if (!apiUser || !apiKey) {
    throw new Error('Fapshi API credentials are not configured.');
  }

  const response = await fetch(`${FAPSHI_BASE_URL}/direct-pay`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apiuser: apiUser,
      apikey: apiKey,
    },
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

export function verifyFapshiWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
): boolean {
  const secret = process.env.FAPSHI_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const provided = Buffer.from(signatureHeader.trim());

  // Support either HMAC-SHA256 hex digest or exact shared-secret header comparison.
  const expectedDigest = Buffer.from(
    createHmac('sha256', secret).update(rawBody).digest('hex'),
  );
  if (provided.length === expectedDigest.length && timingSafeEqual(provided, expectedDigest)) {
    return true;
  }

  const expectedSecret = Buffer.from(secret);
  if (provided.length === expectedSecret.length && timingSafeEqual(provided, expectedSecret)) {
    return true;
  }

  return false;
}
