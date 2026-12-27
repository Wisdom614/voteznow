import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth/session';
import { FAPSHI_MIN_AMOUNT_FCFA } from '@/lib/fapshi/client';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';
import { initializeVoteTransaction } from '@/lib/services/voting';
import { initializeVoteSchema } from '@/validations/schemas';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const ipLimit = checkRateLimit(`vote-init:ip:${ip}`, 8, 60_000);
  if (!ipLimit.allowed) {
    return rateLimitResponse(
      ipLimit.retryAfterSeconds,
      'Too many vote requests. Please wait a minute and try again.',
    );
  }

  const parsed = initializeVoteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ?? 'Check your vote count and Mobile Money number.';
    return NextResponse.json(
      { error: firstIssue, issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const phoneDigits = parsed.data.phoneNumber.replace(/\D+/g, '').replace(/^237/, '');
  const phoneLimit = checkRateLimit(`vote-init:phone:${phoneDigits}`, 3, 60_000);
  if (!phoneLimit.allowed) {
    return rateLimitResponse(
      phoneLimit.retryAfterSeconds,
      'Too many payment prompts sent to this number. Please wait a minute.',
    );
  }
  const phoneBurstLimit = checkRateLimit(`vote-init:phone-15m:${phoneDigits}`, 10, 15 * 60_000);
  if (!phoneBurstLimit.allowed) {
    return rateLimitResponse(
      phoneBurstLimit.retryAfterSeconds,
      'Too many payment prompts sent to this number recently. Please try again later.',
    );
  }

  try {
    const session = await getServerSession().catch(() => null);
    const { transaction, providerMessage } = await initializeVoteTransaction(
      parsed.data,
      session?.uid ?? null,
      {
        voterEmail: session?.email ?? null,
        origin: request.nextUrl.origin,
      },
    );

    return NextResponse.json({
      transactionId: transaction.id,
      status: transaction.status,
      mode: transaction.mode,
      paymentFlow: transaction.paymentFlow ?? transaction.mode,
      checkoutUrl: transaction.checkoutUrl ?? null,
      amountFcfa: transaction.amountFcfa,
      unitPriceFcfa: transaction.unitPriceFcfa ?? null,
      votes: transaction.votes,
      paymentMethod: transaction.paymentMethod,
      packageName: transaction.packageName,
      contestantName: transaction.contestantName,
      providerRef: transaction.providerRef ?? null,
      providerMessage,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'UNSUPPORTED_CARRIER') {
        return NextResponse.json(
          {
            error:
              'Enter an MTN MoMo (67X, 650–654, 680–683) or Orange Money (69X, 655–659, 686–689) number.',
          },
          { status: 400 },
        );
      }
      if (error.message === 'IDEMPOTENCY_KEY_CONFLICT') {
        return NextResponse.json(
          {
            error:
              'This payment request key was already used for a different order. Please refresh and try again.',
          },
          { status: 409 },
        );
      }
      if (error.message === 'AMOUNT_BELOW_MINIMUM') {
        return NextResponse.json(
          { error: `Minimum Mobile Money payment is ${FAPSHI_MIN_AMOUNT_FCFA} FCFA.` },
          { status: 400 },
        );
      }
      if (error.message === 'VOTING_NOT_STARTED') {
        return NextResponse.json(
          {
            error:
              'Voting has not opened yet for this competition. Check back at the scheduled start time.',
          },
          { status: 409 },
        );
      }
      if (error.message === 'VOTING_CLOSED') {
        return NextResponse.json(
          { error: 'Voting has closed for this competition.' },
          { status: 409 },
        );
      }
      if (error.message === 'EVENT_NOT_FOUND' || error.message === 'EVENT_NOT_ACTIVE') {
        return NextResponse.json(
          { error: 'This competition is not currently accepting votes.' },
          { status: 409 },
        );
      }
      if (error.message === 'CONTESTANT_NOT_FOUND') {
        return NextResponse.json({ error: 'Contestant not found.' }, { status: 404 });
      }
      if (error.message === 'PAYMENTS_NOT_CONFIGURED') {
        return NextResponse.json(
          { error: 'Payment processing is not configured yet.' },
          { status: 503 },
        );
      }
      if (error.message === 'VOTING_PAUSED') {
        return NextResponse.json(
          { error: 'Voting is temporarily paused by platform administration.' },
          { status: 503 },
        );
      }
      if (error.message.startsWith('PAYMENT_PROVIDER_ERROR:')) {
        console.error('Fapshi payment initialize error:', error.message);
        return NextResponse.json(
          { error: 'Payment provider could not initialize this transaction. Please try again.' },
          { status: 502 },
        );
      }
    }
    console.error('Failed to initialize vote transaction', error);
    return NextResponse.json({ error: 'Unable to start your vote right now.' }, { status: 500 });
  }
}
