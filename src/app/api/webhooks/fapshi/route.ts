import { NextRequest, NextResponse } from 'next/server';
import { verifyFapshiWebhookSignature } from '@/lib/fapshi/client';
import { fulfillVoteTransaction } from '@/lib/services/voting';

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature =
    request.headers.get('x-fapshi-signature') ??
    request.headers.get('x-webhook-signature');

  if (!verifyFapshiWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
  }

  let payload: { status?: string; externalId?: string; transId?: string };
  try {
    payload = JSON.parse(rawBody) as { status?: string; externalId?: string; transId?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  if (payload.status !== 'SUCCESSFUL' || !payload.externalId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const result = await fulfillVoteTransaction(payload.externalId, payload.transId ?? null);
    return NextResponse.json({
      ok: true,
      transactionId: result.transaction.id,
      alreadyFulfilled: result.alreadyFulfilled,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'TRANSACTION_NOT_FOUND') {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    }
    console.error('Fapshi webhook fulfillment failed', error);
    return NextResponse.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
