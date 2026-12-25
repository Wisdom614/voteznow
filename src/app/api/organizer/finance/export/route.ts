import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';

function csvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toIso(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return (value.toDate() as Date).toISOString();
  }
  return '';
}

export async function GET() {
  const auth = await requireApiRole(['organizer', 'super_admin']);
  if (auth.error) return auth.error;

  try {
    const db = getFirebaseAdminFirestore();
    let query: FirebaseFirestore.Query = db.collection('commissionLedger');
    if (auth.session.role !== 'super_admin') {
      query = query.where('organizerId', '==', auth.session.uid);
    }

    const snap = await query.limit(500).get();
    const rows = snap.docs
      .map((doc) => {
        const d = doc.data();
        return {
          id: doc.id,
          createdAt: toIso(d.createdAt),
          eventId: String(d.eventId ?? ''),
          paymentMethod: d.paymentMethod === 'orange' ? 'Orange Money' : 'MTN MoMo',
          grossAmountFcfa: Number(d.grossAmountFcfa ?? 0),
          commissionRate: Number(d.commissionRate ?? 0),
          platformFeeFcfa: Number(d.platformFeeFcfa ?? 0),
          organizerNetFcfa: Number(d.organizerNetFcfa ?? 0),
        };
      })
      .sort((a, b) => Date.parse(b.createdAt || '0') - Date.parse(a.createdAt || '0'));

    const header = [
      'Date',
      'Transaction ID',
      'Event ID',
      'Channel',
      'Gross FCFA',
      'Commission Rate',
      'Platform Fee FCFA',
      'Organizer Net FCFA',
    ].join(',');

    const lines = rows.map((row) =>
      [
        row.createdAt,
        row.id,
        row.eventId,
        row.paymentMethod,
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
        'Content-Disposition': 'attachment; filename="voteznow-organizer-ledger.csv"',
      },
    });
  } catch (error) {
    console.error('Failed to export organizer commission ledger CSV', error);
    return NextResponse.json({ error: 'Unable to export ledger.' }, { status: 500 });
  }
}
