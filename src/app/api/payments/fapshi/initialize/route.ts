import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth/session';
import { initializeVoteTransaction } from '@/lib/services/voting';
import { initializeVoteSchema } from '@/validations/schemas';

export async function POST(request: NextRequest) {
  const parsed = initializeVoteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ?? 'Check your vote count and Mobile Money number.';
    return NextResponse.json(
      { error: firstIssue, issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const session = await getServerSession().catch(() => null);
    const { transaction, providerMessage } = await initializeVoteTransaction(
      parsed.data,
      session?.uid ?? null,
    );

    return NextResponse.json({
      transactionId: transaction.id,
      status: transaction.status,
      mode: transaction.mode,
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
    }
    console.error('Failed to initialize vote transaction', error);
    return NextResponse.json({ error: 'Unable to start your vote right now.' }, { status: 500 });
  }
}
