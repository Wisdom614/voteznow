import { NextRequest, NextResponse } from 'next/server';
import { isSandboxVotingAllowed } from '@/lib/fapshi/client';
import { fulfillVoteTransaction } from '@/lib/services/voting';
import { confirmSandboxVoteSchema } from '@/validations/schemas';

export async function POST(request: NextRequest) {
  if (!isSandboxVotingAllowed()) {
    return NextResponse.json(
      { error: 'Sandbox vote confirmation is disabled.' },
      { status: 403 },
    );
  }

  const parsed = confirmSandboxVoteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'A valid transactionId is required.' }, { status: 400 });
  }

  try {
    const result = await fulfillVoteTransaction(parsed.data.transactionId, 'sandbox-confirmed');
    return NextResponse.json({
      ok: true,
      transactionId: result.transaction.id,
      votes: result.transaction.votes,
      amountFcfa: result.transaction.amountFcfa,
      contestantName: result.transaction.contestantName,
      newContestantVotes: result.newContestantVotes,
      alreadyFulfilled: result.alreadyFulfilled,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'TRANSACTION_NOT_FOUND') {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'EVENT_NOT_ACTIVE') {
      return NextResponse.json(
        { error: 'This competition is no longer active.' },
        { status: 409 },
      );
    }
    console.error('Failed to confirm sandbox vote', error);
    return NextResponse.json({ error: 'Unable to record your vote.' }, { status: 500 });
  }
}
