import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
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
  const rawLimit = Number(searchParams.get('limit') ?? '80');
  const limit = Number.isFinite(rawLimit) ? Math.min(250, Math.max(1, Math.round(rawLimit))) : 80;

  try {
    const result = await queryActivityLogs({
      category,
      severity,
      query,
      fromIso,
      toIso,
      limit,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to query activity logs:', error);
    return NextResponse.json(
      { error: 'Unable to load activity logs right now.' },
      { status: 500 },
    );
  }
}
