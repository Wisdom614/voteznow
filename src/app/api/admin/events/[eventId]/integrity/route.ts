import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { verifyEventIntegrity } from '@/lib/services/disputes';

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{4,128}$/;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ eventId: string }> },
) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { eventId } = await context.params;
  if (!SAFE_ID_RE.test(eventId)) {
    return NextResponse.json({ error: 'Invalid event ID.' }, { status: 400 });
  }

  try {
    const report = await verifyEventIntegrity(eventId);
    return NextResponse.json({ report });
  } catch (error) {
    if (error instanceof Error && error.message === 'EVENT_NOT_FOUND') {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    console.error('Failed to verify event integrity:', error);
    return NextResponse.json(
      { error: 'Unable to verify event integrity right now.' },
      { status: 500 },
    );
  }
}
