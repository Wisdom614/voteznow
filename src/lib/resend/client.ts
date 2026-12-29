const RESEND_API_URL = 'https://api.resend.com/emails';
const DEFAULT_EMAIL_FROM = 'VotezNow <vote@krenux.com>';
const DEFAULT_REPLY_TO = 'vote@krenux.com';
const DEFAULT_ADMIN_ALERT_EMAIL = 'vote@krenux.com';

export interface EmailTag {
  name: string;
  value: string;
}

export interface SendTransactionalEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  from?: string;
  replyTo?: string;
  tags?: EmailTag[];
}

export interface SendTransactionalEmailResult {
  id: string;
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function getEmailFrom(): string {
  return process.env.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM;
}

export function getReplyToEmail(): string {
  return process.env.EMAIL_REPLY_TO?.trim() || DEFAULT_REPLY_TO;
}

export function getAdminAlertEmail(): string {
  return process.env.ADMIN_ALERT_EMAIL?.trim() || DEFAULT_ADMIN_ALERT_EMAIL;
}

/**
 * Zero-dependency transactional email sender using the Resend HTTPS API.
 * Always includes both HTML and plain-text bodies to maximize inbox placement.
 */
export async function sendTransactionalEmail(
  input: SendTransactionalEmailInput,
): Promise<SendTransactionalEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Transactional email service is not configured.');
  }

  const response = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: input.from || getEmailFrom(),
      to: Array.isArray(input.to) ? input.to : [input.to],
      reply_to: input.replyTo || getReplyToEmail(),
      subject: input.subject,
      html: input.html,
      text: input.text,
      ...(input.tags && input.tags.length > 0 ? { tags: input.tags } : {}),
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    id?: string;
    message?: string;
  };

  if (!response.ok || !payload.id) {
    throw new Error(payload.message || `Email delivery failed with status ${response.status}.`);
  }

  return { id: payload.id };
}
