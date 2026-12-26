import { NextRequest, NextResponse } from 'next/server';
import {
  extractFapshiWebhookSecret,
  getFapshiPaymentStatus,
  isFapshiConfigured,
  verifyFapshiWebhookSignature,
} from '@/lib/fapshi/client';
import {
  failVoteTransaction,
  findTransactionIdByProviderRef,
  fulfillVoteTransaction,
} from '@/lib/services/voting';

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = extractFapshiWebhookSecret(request.headers);

  if (!verifyFapshiWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
  }

  let payload: {
    status?: string;
    externalId?: string;
    transId?: string;
    financialTransId?: string;
    amount?: number;
    reason?: string;
  };
  try {
    payload = JSON.parse(rawBody) as typeof payload;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const normalizedStatus = String(payload.status ?? '').toUpperCase();
  const transactionId =
    payload.externalId ||
    (payload.transId ? await findTransactionIdByProviderRef(payload.transId) : null);

  if (!transactionId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    if (normalizedStatus === 'SUCCESSFUL') {
      // Defense-in-depth: re-verify live payment status with Fapshi before crediting votes.
      if (isFapshiConfigured() && payload.transId) {
        try {
          const remote = await getFapshiPaymentStatus(payload.transId);
          if (remote.status !== 'SUCCESSFUL') {
            return NextResponse.json(
              { ok: true, ignored: true, remoteStatus: remote.status },
              { status: 202 },
            );
          }
        } catch (verifyErr) {
          console.warn('Fapshi webhook remote status check failed:', verifyErr);
          return NextResponse.json(
            { error: 'Could not verify transaction status with Fapshi.' },
            { status: 502 },
          );
        }
      }

      const result = await fulfillVoteTransaction(
        transactionId,
        payload.financialTransId ?? payload.transId ?? null,
      );
      return NextResponse.json({
        ok: true,
        transactionId: result.transaction.id,
        status: 'fulfilled',
        alreadyFulfilled: result.alreadyFulfilled,
      });
    }

    if (normalizedStatus === 'FAILED' || normalizedStatus === 'EXPIRED') {
      await failVoteTransaction(transactionId, payload.reason ?? normalizedStatus);
      return NextResponse.json({
        ok: true,
        transactionId,
        status: 'failed',
      });
    }

    return NextResponse.json({ ok: true, ignored: true, status: normalizedStatus });
  } catch (error) {
    if (error instanceof Error && error.message === 'TRANSACTION_NOT_FOUND') {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    }
    console.error('Fapshi webhook fulfillment failed', error);
    return NextResponse.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
