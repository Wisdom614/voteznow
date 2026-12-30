import type { AppLocale } from '@/lib/i18n/locale';

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const SUPPORT_EMAIL = 'vote@krenux.com';
const KRENUX_URL = 'https://krenux.com';
const FONT_STACK =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHref(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return escapeHtml(parsed.toString());
    }
  } catch {
    // Fall through to safe default
  }
  return 'https://vote.krenux.com';
}

function renderEmailShell({
  lang,
  preheader,
  eyebrow,
  heading,
  bodyHtml,
  ctaLabel,
  ctaUrl,
  fallbackUrl,
  footnote,
}: {
  lang: AppLocale;
  preheader: string;
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  fallbackUrl?: string;
  footnote?: string;
}): string {
  const safeCtaUrl = ctaUrl ? safeHref(ctaUrl) : null;
  const safeFallbackUrl = fallbackUrl ? safeHref(fallbackUrl) : null;
  const poweredLine = lang === 'fr' ? 'Propulsé par Krenux' : 'Powered by Krenux';

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light only" />
  <meta name="supported-color-schemes" content="light only" />
  <title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;color:#111827;font-family:${FONT_STACK};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e2e8f0;border-top:3px solid #0e8a73;border-radius:10px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 0;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="width:28px;height:28px;background-color:#101827;border-radius:7px 7px 7px 2px;text-align:center;vertical-align:middle;font-family:Georgia,serif;font-weight:700;font-size:16px;color:#34d399;">V</td>
                  <td style="padding-left:10px;font-size:16px;font-weight:700;letter-spacing:-0.02em;color:#101827;">VotezNow</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 32px 30px;">
              <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#0e8a73;">${escapeHtml(eyebrow)}</p>
              <h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;color:#101827;">${escapeHtml(heading)}</h1>
              <div style="font-size:14.5px;line-height:1.62;color:#334155;">${bodyHtml}</div>
              ${
                ctaLabel && safeCtaUrl
                  ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 0;">
                      <tr>
                        <td style="border-radius:7px;background-color:#101827;">
                          <a href="${safeCtaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 22px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:7px;">${escapeHtml(ctaLabel)}</a>
                        </td>
                      </tr>
                    </table>`
                  : ''
              }
              ${
                safeFallbackUrl
                  ? `<div style="margin:24px 0 0;padding:12px 14px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;">
                      <p style="margin:0 0 6px;font-size:11.5px;font-weight:600;color:#64748b;">${lang === 'fr' ? 'Ou copiez ce lien dans votre navigateur :' : 'Or copy and paste this link into your browser:'}</p>
                      <p style="margin:0;font-size:12px;line-height:1.45;word-break:break-all;"><a href="${safeFallbackUrl}" style="color:#0e8a73;text-decoration:none;">${safeFallbackUrl}</a></p>
                    </div>`
                  : ''
              }
              ${
                footnote
                  ? `<p style="margin:20px 0 0;font-size:12.5px;line-height:1.55;color:#64748b;">${escapeHtml(footnote)}</p>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;">
              <p style="margin:0;font-size:11.5px;line-height:1.6;color:#64748b;">
                VotezNow &middot; <a href="${KRENUX_URL}" style="color:#475569;text-decoration:none;font-weight:600;"><img src="https://vote.krenux.com/brand/krenux-symbol-light-512.png" alt="Krenux" width="14" height="14" style="display:inline-block;vertical-align:-2px;margin-right:5px;border:0;" />${poweredLine} (krenux.com)</a> &middot; <a href="mailto:${SUPPORT_EMAIL}" style="color:#475569;text-decoration:none;">${SUPPORT_EMAIL}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildVerifyEmailTemplate({
  name,
  verifyUrl,
  locale = 'en',
}: {
  name?: string | null;
  verifyUrl: string;
  locale?: AppLocale;
}): RenderedEmail {
  const safeName = name?.trim();
  const isFr = locale === 'fr';
  const greeting = safeName
    ? isFr
      ? `Bonjour ${escapeHtml(safeName)},`
      : `Hello ${escapeHtml(safeName)},`
    : isFr
      ? 'Bonjour,'
      : 'Hello,';

  const subject = isFr
    ? 'Confirmez votre adresse e-mail — VotezNow'
    : 'Confirm your email address — VotezNow';

  const bodyHtml = isFr
    ? `<p style="margin:0 0 12px;">${greeting}</p>
       <p style="margin:0;">Merci d'avoir créé votre compte sur VotezNow. Cliquez sur le bouton ci-dessous pour confirmer votre adresse e-mail et activer votre accès.</p>`
    : `<p style="margin:0 0 12px;">${greeting}</p>
       <p style="margin:0;">Thanks for creating your VotezNow account. Select the button below to confirm your email address and activate your access.</p>`;

  const footnote = isFr
    ? "Si vous n'êtes pas à l'origine de cette inscription, vous pouvez ignorer cet e-mail en toute sécurité."
    : "If you didn't create a VotezNow account, you can safely ignore this email.";

  const html = renderEmailShell({
    lang: locale,
    preheader: isFr
      ? 'Confirmez votre adresse e-mail pour activer votre compte VotezNow.'
      : 'Confirm your email address to activate your VotezNow account.',
    eyebrow: isFr ? 'Vérification du compte' : 'Account Verification',
    heading: isFr ? 'Confirmez votre e-mail' : 'Confirm your email address',
    bodyHtml,
    ctaLabel: isFr ? 'Confirmer mon adresse' : 'Confirm email address',
    ctaUrl: verifyUrl,
    fallbackUrl: verifyUrl,
    footnote,
  });

  const text = isFr
    ? `${safeName ? `Bonjour ${safeName},` : 'Bonjour,'}\n\nMerci d'avoir créé votre compte sur VotezNow. Confirmez votre adresse e-mail avec ce lien :\n${verifyUrl}\n\n${footnote}\n\nVotezNow · Propulsé par Krenux · ${SUPPORT_EMAIL}`
    : `${safeName ? `Hello ${safeName},` : 'Hello,'}\n\nThanks for creating your VotezNow account. Confirm your email address using this link:\n${verifyUrl}\n\n${footnote}\n\nVotezNow · Powered by Krenux · ${SUPPORT_EMAIL}`;

  return { subject, html, text };
}

export function buildPasswordResetTemplate({
  resetUrl,
  locale = 'en',
}: {
  resetUrl: string;
  locale?: AppLocale;
}): RenderedEmail {
  const isFr = locale === 'fr';
  const subject = isFr
    ? 'Réinitialisation de votre mot de passe — VotezNow'
    : 'Reset your password — VotezNow';

  const bodyHtml = isFr
    ? `<p style="margin:0 0 12px;">Bonjour,</p>
       <p style="margin:0;">Nous avons reçu une demande de réinitialisation du mot de passe de votre compte VotezNow. Utilisez le bouton ci-dessous pour choisir un nouveau mot de passe.</p>`
    : `<p style="margin:0 0 12px;">Hello,</p>
       <p style="margin:0;">We received a request to reset the password for your VotezNow account. Use the button below to choose a new password.</p>`;

  const footnote = isFr
    ? "Ce lien expirera automatiquement. Si vous n'avez pas fait cette demande, aucune action n'est requise."
    : "This link will expire automatically. If you didn't request a password reset, no action is needed.";

  const html = renderEmailShell({
    lang: locale,
    preheader: isFr
      ? 'Choisissez un nouveau mot de passe pour votre compte VotezNow.'
      : 'Choose a new password for your VotezNow account.',
    eyebrow: isFr ? 'Sécurité du compte' : 'Account Security',
    heading: isFr ? 'Réinitialiser votre mot de passe' : 'Reset your password',
    bodyHtml,
    ctaLabel: isFr ? 'Choisir un nouveau mot de passe' : 'Set a new password',
    ctaUrl: resetUrl,
    fallbackUrl: resetUrl,
    footnote,
  });

  const text = isFr
    ? `Bonjour,\n\nRéinitialisez le mot de passe de votre compte VotezNow avec ce lien :\n${resetUrl}\n\n${footnote}\n\nVotezNow · Propulsé par Krenux · ${SUPPORT_EMAIL}`
    : `Hello,\n\nReset your VotezNow account password using this link:\n${resetUrl}\n\n${footnote}\n\nVotezNow · Powered by Krenux · ${SUPPORT_EMAIL}`;

  return { subject, html, text };
}

export function buildContactConfirmationTemplate({
  name,
  inquiryId,
  topic,
  locale = 'en',
}: {
  name: string;
  inquiryId: string;
  topic: string;
  locale?: AppLocale;
}): RenderedEmail {
  const isFr = locale === 'fr';
  const subject = isFr
    ? `Nous avons bien reçu votre message (${inquiryId.slice(0, 8)}) — VotezNow`
    : `We received your message (${inquiryId.slice(0, 8)}) — VotezNow`;

  const bodyHtml = isFr
    ? `<p style="margin:0 0 12px;">Bonjour ${escapeHtml(name)},</p>
       <p style="margin:0 0 16px;">Merci de nous avoir contactés. Notre équipe a bien reçu votre demande et vous répondra rapidement.</p>
       <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;">
         <tr>
           <td style="padding:12px 14px;font-size:12.5px;color:#475569;">
             <strong style="color:#101827;">Référence :</strong> ${escapeHtml(inquiryId)}<br />
             <strong style="color:#101827;">Sujet :</strong> ${escapeHtml(topic)}
           </td>
         </tr>
       </table>`
    : `<p style="margin:0 0 12px;">Hello ${escapeHtml(name)},</p>
       <p style="margin:0 0 16px;">Thanks for reaching out. Our team has received your inquiry and will reply shortly.</p>
       <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;">
         <tr>
           <td style="padding:12px 14px;font-size:12.5px;color:#475569;">
             <strong style="color:#101827;">Reference:</strong> ${escapeHtml(inquiryId)}<br />
             <strong style="color:#101827;">Topic:</strong> ${escapeHtml(topic)}
           </td>
         </tr>
       </table>`;

  const footnote = isFr
    ? `Vous pouvez répondre directement à cet e-mail ou écrire à ${SUPPORT_EMAIL} si vous souhaitez ajouter des détails.`
    : `Reply directly to this email or write to ${SUPPORT_EMAIL} if you have additional details to share.`;

  const html = renderEmailShell({
    lang: locale,
    preheader: isFr
      ? `Votre demande ${inquiryId} a bien été enregistrée.`
      : `Your inquiry ${inquiryId} has been received.`,
    eyebrow: isFr ? 'Confirmation de contact' : 'Inquiry Received',
    heading: isFr ? 'Message bien reçu' : 'We received your message',
    bodyHtml,
    footnote,
  });

  const text = isFr
    ? `Bonjour ${name},\n\nMerci de nous avoir contactés. Notre équipe vous répondra rapidement.\n\nRéférence : ${inquiryId}\nSujet : ${topic}\n\n${footnote}\n\nVotezNow · Propulsé par Krenux · ${SUPPORT_EMAIL}`
    : `Hello ${name},\n\nThanks for reaching out. Our team will reply shortly.\n\nReference: ${inquiryId}\nTopic: ${topic}\n\n${footnote}\n\nVotezNow · Powered by Krenux · ${SUPPORT_EMAIL}`;

  return { subject, html, text };
}

export function buildContactAdminAlertTemplate({
  inquiryId,
  name,
  email,
  phone,
  topic,
  eventDate,
  message,
}: {
  inquiryId: string;
  name: string;
  email: string;
  phone?: string | null;
  topic: string;
  eventDate?: string | null;
  message: string;
}): RenderedEmail {
  const subject = `[VotezNow Inquiry] ${topic} — ${name}`;
  const formattedMessage = escapeHtml(message).replace(/\n/g, '<br />');

  const bodyHtml = `
    <p style="margin:0 0 14px;">A new contact inquiry was submitted on VotezNow.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;margin-bottom:16px;">
      <tr>
        <td style="padding:14px 16px;font-size:13px;line-height:1.65;color:#334155;">
          <strong style="color:#101827;">Reference:</strong> ${escapeHtml(inquiryId)}<br />
          <strong style="color:#101827;">Name:</strong> ${escapeHtml(name)}<br />
          <strong style="color:#101827;">Email:</strong> <a href="mailto:${escapeHtml(email)}" style="color:#0e8a73;text-decoration:none;">${escapeHtml(email)}</a><br />
          ${phone ? `<strong style="color:#101827;">Phone:</strong> ${escapeHtml(phone)}<br />` : ''}
          <strong style="color:#101827;">Topic:</strong> ${escapeHtml(topic)}<br />
          ${eventDate ? `<strong style="color:#101827;">Target date:</strong> ${escapeHtml(eventDate)}` : ''}
        </td>
      </tr>
    </table>
    <div style="padding:14px 16px;border-left:3px solid #0e8a73;background-color:#ffffff;font-size:13.5px;line-height:1.6;color:#1e293b;">
      ${formattedMessage}
    </div>`;

  const html = renderEmailShell({
    lang: 'en',
    preheader: `New ${topic} inquiry from ${name} (${email})`,
    eyebrow: 'New Contact Inquiry',
    heading: `${name} sent a message`,
    bodyHtml,
    footnote: 'Reply directly to this email to respond to the sender.',
  });

  const text = `New VotezNow Inquiry\n\nReference: ${inquiryId}\nName: ${name}\nEmail: ${email}${
    phone ? `\nPhone: ${phone}` : ''
  }\nTopic: ${topic}${eventDate ? `\nTarget date: ${eventDate}` : ''}\n\n${message}\n\nVotezNow · Powered by Krenux · ${SUPPORT_EMAIL}`;

  return { subject, html, text };
}
