import { FieldValue } from 'firebase-admin/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import type { AppLocale } from '@/lib/i18n/locale';
import {
  getAdminAlertEmail,
  isResendConfigured,
  sendTransactionalEmail,
} from '@/lib/resend/client';
import {
  buildContactAdminAlertTemplate,
  buildContactConfirmationTemplate,
} from '@/lib/resend/templates';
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
      `contact:${ip}`,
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

    if (isResendConfigured()) {
      const locale: AppLocale = request.cookies.get('NEXT_LOCALE')?.value === 'fr' ? 'fr' : 'en';
      const confirmation = buildContactConfirmationTemplate({
        name: parsed.data.name,
        inquiryId: ref.id,
        topic: parsed.data.topic,
        locale,
      });
      const adminAlert = buildContactAdminAlertTemplate({
        inquiryId: ref.id,
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone || null,
        topic: parsed.data.topic,
        eventDate: parsed.data.eventDate || null,
        message: parsed.data.message,
      });

      await Promise.allSettled([
        sendTransactionalEmail({
          to: parsed.data.email,
          subject: confirmation.subject,
          html: confirmation.html,
          text: confirmation.text,
          tags: [{ name: 'category', value: 'contact_confirmation' }],
        }),
        sendTransactionalEmail({
          to: getAdminAlertEmail(),
          replyTo: parsed.data.email,
          subject: adminAlert.subject,
          html: adminAlert.html,
          text: adminAlert.text,
          tags: [{ name: 'category', value: 'contact_admin_alert' }],
        }),
      ]);
    }

    return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
  } catch (error) {
    console.error('Failed to save contact inquiry:', error);
    return NextResponse.json(
      { error: 'Unable to send your message right now. Please try again shortly.' },
      { status: 500 },
    );
  }
}
