import type { AppLocale } from '@/lib/i18n/locale';
import { formatContestantNumber } from '@/lib/utils/ranking';

export type PromoCaptionKey = 'launch' | 'rally' | 'final';

/**
 * Generates 3 crisp, authentic bilingual social/WhatsApp captions for a contestant
 * (Launch, Mid-Campaign Rally, Final Hours) using unambiguous No./N° numbering.
 */
export function buildContestantCaptions({
  locale,
  name,
  number,
  eventTitle,
  pricePerVoteFcfa,
  url,
  term,
}: {
  locale: AppLocale;
  name: string;
  number: string;
  eventTitle: string;
  pricePerVoteFcfa?: number | null;
  url: string;
  term?: string | null;
}): Record<PromoCaptionKey, string> {
  const formattedNum = formatContestantNumber(number, locale);
  const priceText =
    pricePerVoteFcfa && Number.isFinite(pricePerVoteFcfa)
      ? `${Math.round(pricePerVoteFcfa)} FCFA`
      : null;
  const roleLabel = term?.trim();

  if (locale === 'fr') {
    return {
      launch: [
        `Je suis officiellement en compétition dans ${eventTitle} (${roleLabel ? `${roleLabel} ` : ''}${formattedNum}) !`,
        `Soutenez ${name} dès aujourd'hui via MTN MoMo ou Orange Money : ${url}`,
      ].join('\n'),
      rally: [
        `Chaque vote compte pour ${name} (${formattedNum}) dans ${eventTitle}.`,
        `${priceText ? `${priceText} le vote — ` : ''}Paiement rapide par MTN MoMo ou Orange Money : ${url}`,
      ].join('\n'),
      final: [
        `Dernière ligne droite pour ${eventTitle} !`,
        `Aidez ${name} (${formattedNum}) à monter sur le podium avant la clôture : ${url}`,
      ].join('\n'),
    };
  }

  return {
    launch: [
      `Officially competing in ${eventTitle} as ${roleLabel ? `${roleLabel} ` : ''}${formattedNum}!`,
      `Support ${name} today with MTN MoMo or Orange Money: ${url}`,
    ].join('\n'),
    rally: [
      `Every single vote helps push ${name} (${formattedNum}) forward in ${eventTitle}.`,
      `${priceText ? `${priceText} per vote — ` : ''}Quick payment via MTN MoMo or Orange Money: ${url}`,
    ].join('\n'),
    final: [
      `Final stretch for ${eventTitle}!`,
      `Help ${name} (${formattedNum}) reach the top before voting closes: ${url}`,
    ].join('\n'),
  };
}

/**
 * Ready-to-send WhatsApp message allowing organizers to send a contestant
 * their direct voting link and printable/shareable poster link in one tap.
 */
export function buildOrganizerSendKitWhatsappMessage({
  locale,
  contestantName,
  contestantNumber,
  eventTitle,
  voteUrl,
  posterUrl,
}: {
  locale: AppLocale;
  contestantName: string;
  contestantNumber: string;
  eventTitle: string;
  voteUrl: string;
  posterUrl: string;
}): string {
  const formattedNum = formatContestantNumber(contestantNumber, locale);
  if (locale === 'fr') {
    return [
      `Bonjour ${contestantName} (${formattedNum}) !`,
      `Voici votre kit de promotion officiel pour ${eventTitle} :`,
      `• Lien de vote direct : ${voteUrl}`,
      `• Affiche WhatsApp Status (à publier) : ${posterUrl}`,
    ].join('\n');
  }

  return [
    `Hello ${contestantName} (${formattedNum})!`,
    `Here is your official campaign promo kit for ${eventTitle}:`,
    `• Direct voting link: ${voteUrl}`,
    `• WhatsApp Status poster (ready to share): ${posterUrl}`,
  ].join('\n');
}
