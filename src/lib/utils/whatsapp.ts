import type { AppLocale } from '@/lib/i18n/locale';
import { formatContestantNumber } from '@/lib/utils/ranking';

/**
 * Formats a phone number into digits-only international format for wa.me links.
 * Cameroon 9-digit local mobile numbers starting with 6 automatically get 237 prefixed.
 */
export function formatWhatsappNumber(
  rawPhone: string | null | undefined,
  defaultCountryCode = '237',
): string | null {
  if (!rawPhone) return null;
  let digits = rawPhone.replace(/\D+/g, '');
  if (!digits) return null;

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length === 9 && digits.startsWith('6')) {
    digits = `${defaultCountryCode}${digits}`;
  }

  if (digits.length < 8 || digits.length > 15) {
    return null;
  }
  return digits;
}

/**
 * Builds a clean wa.me click-to-chat URL with strictly encoded message text.
 */
export function buildWhatsappUrl(
  phone: string | null | undefined,
  message: string,
): string | null {
  const digits = formatWhatsappNumber(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message.trim())}`;
}

/**
 * Concise zero-placeholder prefilled WhatsApp message sent from an applicant
 * to the organizer immediately after submitting their application.
 */
export function buildApplicationWhatsappMessage({
  locale,
  eventTitle,
  applicantName,
  category,
  city,
  refCode,
  reviewUrl,
}: {
  locale: AppLocale;
  eventTitle: string;
  applicantName: string;
  category: string;
  city?: string | null;
  refCode: string;
  reviewUrl: string;
}): string {
  const cleanCity = city?.trim();
  const detailLine = cleanCity ? `${category} · ${cleanCity}` : category;

  if (locale === 'fr') {
    return [
      `Bonjour, je viens de soumettre ma candidature pour ${eventTitle}.`,
      `Nom : ${applicantName} (${detailLine})`,
      `Référence : ${refCode}`,
      `Examiner et valider : ${reviewUrl}`,
    ].join('\n');
  }

  return [
    `Hello, I just applied to compete in ${eventTitle}.`,
    `Name: ${applicantName} (${detailLine})`,
    `Reference: ${refCode}`,
    `Review & approve: ${reviewUrl}`,
  ].join('\n');
}

/**
 * Concise WhatsApp message the organizer can tap to notify an approved contestant
 * with their assigned number and live voting link.
 */
export function buildApprovalWhatsappMessage({
  locale,
  eventTitle,
  applicantName,
  assignedNumber,
  voteUrl,
}: {
  locale: AppLocale;
  eventTitle: string;
  applicantName: string;
  assignedNumber: string;
  voteUrl: string;
}): string {
  const formattedNumber = formatContestantNumber(assignedNumber, locale);
  if (locale === 'fr') {
    return [
      `Félicitations ${applicantName} ! Votre candidature pour ${eventTitle} a été approuvée.`,
      `Votre numéro officiel : ${formattedNumber}`,
      `Partagez votre lien de vote : ${voteUrl}`,
    ].join('\n');
  }

  return [
    `Congratulations ${applicantName}! Your application for ${eventTitle} has been approved.`,
    `Your official voting number: ${formattedNumber}`,
    `Share your voting link: ${voteUrl}`,
  ].join('\n');
}

/**
 * Concise WhatsApp share text for inviting contestants to apply.
 */
export function buildInviteToApplyMessage({
  locale,
  eventTitle,
  applyUrl,
}: {
  locale: AppLocale;
  eventTitle: string;
  applyUrl: string;
}): string {
  if (locale === 'fr') {
    return `Les candidatures sont ouvertes pour ${eventTitle} ! Envoyez votre profil en quelques minutes : ${applyUrl}`;
  }
  return `Applications are open for ${eventTitle}! Submit your profile in minutes: ${applyUrl}`;
}

/**
 * Concise WhatsApp share text for announcing official event winners (handles ties cleanly).
 */
export function buildWinnerAnnouncementWhatsappMessage({
  locale,
  eventTitle,
  winnerNames,
  note,
  eventUrl,
}: {
  locale: AppLocale;
  eventTitle: string;
  winnerNames: string[];
  note?: string | null;
  eventUrl: string;
}): string {
  const cleanNames = winnerNames.map((n) => n.trim()).filter(Boolean);
  const formattedNames =
    cleanNames.length <= 1
      ? cleanNames[0] ?? ''
      : cleanNames.length === 2
        ? locale === 'fr'
          ? `${cleanNames[0]} et ${cleanNames[1]}`
          : `${cleanNames[0]} & ${cleanNames[1]}`
        : `${cleanNames.slice(0, -1).join(', ')} ${locale === 'fr' ? 'et' : '&'} ${cleanNames[cleanNames.length - 1]}`;
  const isTie = cleanNames.length > 1;
  const cleanNote = note?.trim();

  if (locale === 'fr') {
    const lines = [
      `🏆 Résultats officiels — ${eventTitle}`,
      isTie
        ? `Félicitations aux co-vainqueurs : ${formattedNames} !`
        : `Félicitations à notre vainqueur officiel : ${formattedNames} !`,
    ];
    if (cleanNote) lines.push(`« ${cleanNote} »`);
    lines.push(`Voir le classement final : ${eventUrl}`);
    return lines.join('\n');
  }

  const lines = [
    `🏆 Official Results — ${eventTitle}`,
    isTie
      ? `Congratulations to our tied co-winners: ${formattedNames}!`
      : `Congratulations to our official winner: ${formattedNames}!`,
  ];
  if (cleanNote) lines.push(`"${cleanNote}"`);
  lines.push(`View the final standings: ${eventUrl}`);
  return lines.join('\n');
}
