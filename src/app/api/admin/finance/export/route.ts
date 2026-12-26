import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { csvCell } from '@/lib/security/csv';
import { listCommissionLedger } from '@/lib/services/voting';

export async function GET() {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  try {
    const rows = await listCommissionLedger(500);
    const header = [
      'Date',
      'Transaction ID',
      'Event ID',
      'Organizer ID',
      'Channel',
      'Gross FCFA',
      'Commission Rate',
      'Platform Fee FCFA',
      'Organizer Net FCFA',
    ].join(',');

    const lines = rows.map((row) =>
      [
        row.createdAt ?? '',
        row.id,
        row.eventId,
        row.organizerId,
        row.paymentMethod === 'orange' ? 'Orange Money' : 'MTN MoMo',
        row.grossAmountFcfa,
        `${Math.round(row.commissionRate * 100)}%`,
        row.platformFeeFcfa,
        row.organizerNetFcfa,
      ]
        .map(csvCell)
        .join(','),
    );

    const csv = [header, ...lines].join('\n');

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="voteznow-commission-ledger.csv"',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Failed to export commission ledger CSV', error);
    return NextResponse.json({ error: 'Unable to export ledger.' }, { status: 500 });
  }
}
