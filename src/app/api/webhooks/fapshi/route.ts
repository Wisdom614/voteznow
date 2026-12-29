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
import { getClientIp } from '@/lib/security/rate-limit';
import { recordSecurityEvent } from '@/lib/services/activity';
import {
  failVoteTransaction,
  findTransactionById,
  findTransactionIdByProviderRef,
  fulfillVoteTransaction,
} from '@/lib/services/voting';

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = extractFapshiWebhookSecret(request.headers);
  const ip = getClientIp(request.headers);

  if (!verifyFapshiWebhookSignature(rawBody, signature)) {
    recordSecurityEvent({
      action: 'security.webhook_invalid_signature',
      actorUid: 'anonymous',
      targetType: 'webhook',
      targetId: ip,
      severity: 'critical',
      details: { ip },
      dedupeKey: `webhook-sig:${ip}`,
    });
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
      const storedPayout = await findPayoutById(payoutId);
      if (
        storedPayout?.providerTransId &&
        payload.transId &&
        payload.transId !== storedPayout.providerTransId
      ) {
        console.warn(
          'SECURITY: Fapshi payout webhook transId mismatch for payout:',
          payoutId,
          payload.transId,
        );
        recordSecurityEvent({
          action: 'security.trans_id_mismatch',
          actorUid: 'webhook',
          targetType: 'payout',
          targetId: payoutId,
          severity: 'critical',
          details: { ip },
          dedupeKey: `payout-tid:${payoutId}:${ip}`,
        });
        return NextResponse.json(
          { error: 'Provider transaction reference mismatch.' },
          { status: 409 },
        );
      }
      const providerRef = storedPayout?.providerTransId || payload.transId || null;
      let verifiedStatus = normalizedStatus;
      let financialRef = payload.financialTransId ?? providerRef ?? null;
      let reason = payload.reason ?? null;

      if (isFapshiPayoutConfigured()) {
        if (!providerRef) {
          return NextResponse.json(
            { error: 'Missing provider transaction reference.' },
            { status: 400 },
          );
        }
        try {
          const remote = await getFapshiPayoutStatus(providerRef);
          verifiedStatus = remote.status;
          financialRef = remote.financialTransId ?? financialRef;
          reason = remote.reason ?? reason;
        } catch (verifyErr) {
          console.warn('Fapshi payout webhook status check failed:', verifyErr);
          return NextResponse.json(
            { error: 'Could not verify payout status with payment provider.' },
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

    if (
      normalizedStatus === 'SUCCESSFUL' ||
      normalizedStatus === 'FAILED' ||
      normalizedStatus === 'EXPIRED'
    ) {
      const txRecord = await findTransactionById(transactionId);
      if (!txRecord) {
        return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
      }
      if (
        txRecord.providerRef &&
        payload.transId &&
        payload.transId !== txRecord.providerRef
      ) {
        console.warn(
          'SECURITY: Fapshi webhook transId mismatch for tx:',
          transactionId,
          payload.transId,
        );
        recordSecurityEvent({
          action: 'security.trans_id_mismatch',
          actorUid: 'webhook',
          targetType: 'transaction',
          targetId: transactionId,
          severity: 'critical',
          details: { ip },
          dedupeKey: `tx-tid:${transactionId}:${ip}`,
        });
        return NextResponse.json(
          { error: 'Provider transaction reference mismatch.' },
          { status: 409 },
        );
      }
      const providerRef = txRecord.providerRef || payload.transId || null;

      // Defense-in-depth: unconditionally verify status and paid amount with Fapshi.
      let verifiedStatus = normalizedStatus;
      let verifiedPaidAmount: number | null = null;
      let verifiedRef = payload.financialTransId ?? providerRef ?? null;
      let verifiedReason = payload.reason ?? normalizedStatus;

      if (isFapshiConfigured()) {
        if (!providerRef) {
          return NextResponse.json(
            { error: 'Missing provider transaction reference.' },
            { status: 400 },
          );
        }
        try {
          const remote = await getFapshiPaymentStatus(providerRef);
          if (remote.externalId && remote.externalId !== transactionId) {
            console.warn(
              'SECURITY: Fapshi webhook remote externalId mismatch:',
              transactionId,
              remote.externalId,
            );
            recordSecurityEvent({
              action: 'security.trans_id_mismatch',
              actorUid: 'webhook',
              targetType: 'transaction',
              targetId: transactionId,
              severity: 'critical',
              details: { ip, reason: 'external_id_mismatch' },
              dedupeKey: `tx-ext:${transactionId}:${ip}`,
            });
            return NextResponse.json(
              { error: 'Transaction external ID mismatch.' },
              { status: 409 },
            );
          }
          verifiedStatus = remote.status;
          verifiedPaidAmount = remote.amount;
          verifiedRef = remote.financialTransId ?? remote.transId ?? verifiedRef;
          verifiedReason = remote.reason ?? verifiedReason;
        } catch (verifyErr) {
          console.warn('Fapshi webhook remote status check failed:', verifyErr);
          return NextResponse.json(
            { error: 'Could not verify transaction status with payment provider.' },
            { status: 502 },
          );
        }
      }

      if (normalizedStatus === 'SUCCESSFUL') {
        if (verifiedStatus !== 'SUCCESSFUL') {
          return NextResponse.json(
            { ok: true, ignored: true, remoteStatus: verifiedStatus },
            { status: 202 },
          );
        }
        if (
          isFapshiConfigured() &&
          (typeof verifiedPaidAmount !== 'number' || !Number.isFinite(verifiedPaidAmount))
        ) {
          return NextResponse.json(
            { error: 'Unable to verify paid amount from payment provider.' },
            { status: 502 },
          );
        }

        const result = await fulfillVoteTransaction(
          transactionId,
          verifiedRef,
          verifiedPaidAmount,
        );
        return NextResponse.json({
          ok: true,
          transactionId: result.transaction.id,
          status: 'fulfilled',
          alreadyFulfilled: result.alreadyFulfilled,
        });
      }

      // FAILED / EXPIRED transitions must also match remote status when Fapshi is configured.
      if (verifiedStatus !== 'FAILED' && verifiedStatus !== 'EXPIRED') {
        return NextResponse.json(
          { ok: true, ignored: true, remoteStatus: verifiedStatus },
          { status: 202 },
        );
      }

      await failVoteTransaction(transactionId, verifiedReason);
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
      recordSecurityEvent({
        action: 'security.payment_mismatch',
        actorUid: 'webhook',
        targetType: 'transaction',
        targetId: transactionId ?? 'unknown',
        severity: 'critical',
        details: { ip },
        dedupeKey: `tx-amt:${transactionId ?? 'unknown'}`,
      });
      return NextResponse.json({ error: 'Payment amount mismatch.' }, { status: 400 });
    }
    if (error instanceof Error && error.message === 'TRANSACTION_NOT_FOUND') {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    }
    console.error('Fapshi webhook processing failed', error);
    return NextResponse.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
