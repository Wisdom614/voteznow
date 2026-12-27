import { FieldValue } from 'firebase-admin/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from '@/lib/security/rate-limit';
import { revalidateAdminOverviewCache } from '@/lib/services/public-cache';
import { contactInquirySchema } from '@/validations/schemas';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`contact:${ip}`, 5, 15 * 60_000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      'Too many messages sent. Please wait a few minutes and try again.',
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = contactInquirySchema.safeParse(body);

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Please check the form fields.';
    return NextResponse.json(
      { error: firstIssue, issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const db = getFirebaseAdminFirestore();
    const ref = await db.collection('inquiries').add({
      ...parsed.data,
      phone: parsed.data.phone || null,
      eventDate: parsed.data.eventDate || null,
      status: 'new',
      createdAt: FieldValue.serverTimestamp(),
    });

    revalidateAdminOverviewCache();
    return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
  } catch (error) {
    console.error('Failed to save contact inquiry:', error);
    return NextResponse.json(
      { error: 'Unable to send your message right now. Please try again shortly.' },
      { status: 500 },
    );
  }
}
