import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiRole } from '@/lib/auth/session';
import { updateInquiryStatus } from '@/lib/services/inquiries';

const bodySchema = z.object({
  status: z.enum(['new', 'reviewed', 'resolved']),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ inquiryId: string }> },
) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const { inquiryId } = await context.params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid status value.' }, { status: 400 });
  }

  try {
    const inquiry = await updateInquiryStatus(inquiryId, parsed.data.status, auth.session);
    return NextResponse.json({ inquiry });
  } catch (error) {
    if (error instanceof Error && error.message === 'INQUIRY_NOT_FOUND') {
      return NextResponse.json({ error: 'Inquiry not found.' }, { status: 404 });
    }
    console.error('Failed to update inquiry status:', error);
    return NextResponse.json({ error: 'Unable to update inquiry.' }, { status: 500 });
  }
}
