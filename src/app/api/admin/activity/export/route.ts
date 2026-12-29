import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
  buildActivityCsv,
  queryActivityLogs,
  type AuditCategory,
  type AuditSeverity,
} from '@/lib/services/activity';

const VALID_CATEGORIES = new Set<AuditCategory>([
  'all',
  'security',
  'disputes',
  'votes',
  'payouts',
  'competitions',
  'governance',
]);

const VALID_SEVERITIES = new Set<'all' | AuditSeverity>(['all', 'info', 'warn', 'critical']);

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { searchParams } = request.nextUrl;
  const rawCategory = (searchParams.get('category') ?? 'all') as AuditCategory;
  const rawSeverity = (searchParams.get('severity') ?? 'all') as 'all' | AuditSeverity;
  const category: AuditCategory = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'all';
  const severity: 'all' | AuditSeverity = VALID_SEVERITIES.has(rawSeverity) ? rawSeverity : 'all';
  const query = searchParams.get('q') ?? '';
  const fromIso = searchParams.get('from') ?? undefined;
  const toIso = searchParams.get('to') ?? undefined;

  try {
    const { logs } = await queryActivityLogs({
      category,
      severity,
      query,
      fromIso,
      toIso,
      limit: 250,
    });
    const csv = buildActivityCsv(logs);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="voteznow-activity-audit.csv"',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Failed to export activity audit CSV:', error);
    return NextResponse.json(
      { error: 'Unable to export activity logs right now.' },
      { status: 500 },
    );
  }
}
