import { NextRequest, NextResponse } from 'next/server';
import {
  extractFapshiWebhookSecret,
  getFapshiPaymentStatus,
  getFapshiPayoutStatus,
  isFapshiConfigured,
  isFapshiPayoutConfigured,
  verifyFapshiWebhookSignature,
} from '@/lib/fapshi/client';
import {
  findPayoutById,
  findPayoutIdByProviderRef,
  syncPayoutFromWebhook,
} from '@/lib/services/payouts';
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

  // Check if this webhook belongs to a vote collection transaction first.
  let transactionId = payload.transId
    ? await findTransactionIdByProviderRef(payload.transId)
    : null;
  let payoutId = payload.transId
    ? await findPayoutIdByProviderRef(payload.transId)
    : null;

  if (!transactionId && !payoutId && payload.externalId) {
    const matchedPayout = await findPayoutById(payload.externalId);
    if (matchedPayout) {
      payoutId = matchedPayout.id;
    } else {
      transactionId = payload.externalId;
    }
  }

  try {
    // Handle payout disbursement webhook
    if (payoutId) {
      let verifiedStatus = normalizedStatus;
      let financialRef = payload.financialTransId ?? payload.transId ?? null;
      let reason = payload.reason ?? null;

      if (isFapshiPayoutConfigured() && payload.transId) {
        try {
          const remote = await getFapshiPayoutStatus(payload.transId);
          verifiedStatus = remote.status;
          financialRef = remote.financialTransId ?? financialRef;
          reason = remote.reason ?? reason;
        } catch (verifyErr) {
          console.warn('Fapshi payout webhook status check failed:', verifyErr);
          return NextResponse.json(
            { error: 'Could not verify payout status with Fapshi.' },
            { status: 502 },
          );
        }
      }

      const updated = await syncPayoutFromWebhook(payoutId, verifiedStatus, financialRef, reason);
      return NextResponse.json({
        ok: true,
        payoutId: updated.id,
        status: updated.status,
      });
    }

    if (!transactionId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    if (normalizedStatus === 'SUCCESSFUL') {
      // Defense-in-depth: re-verify live payment status and amount with Fapshi before crediting votes.
      let verifiedPaidAmount: number | null = null;
      if (isFapshiConfigured() && payload.transId) {
        try {
          const remote = await getFapshiPaymentStatus(payload.transId);
          if (remote.status !== 'SUCCESSFUL') {
            return NextResponse.json(
              { ok: true, ignored: true, remoteStatus: remote.status },
              { status: 202 },
            );
          }
          verifiedPaidAmount = remote.amount;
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
        verifiedPaidAmount,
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
    if (error instanceof Error && error.message === 'PAYMENT_AMOUNT_MISMATCH') {
      console.warn('SECURITY: Fapshi webhook paid amount mismatch for tx:', transactionId);
      return NextResponse.json({ error: 'Payment amount mismatch.' }, { status: 400 });
    }
    if (error instanceof Error && error.message === 'TRANSACTION_NOT_FOUND') {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    }
    console.error('Fapshi webhook processing failed', error);
    return NextResponse.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
