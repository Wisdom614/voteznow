import type { AppLocale } from '@/lib/i18n/locale';
import { formatContestantNumber } from '@/lib/utils/ranking';

export type PromoCaptionKey = 'launch' | 'rally' | 'final';
export type EventBroadcastKey = 'launch' | 'midway' | 'final';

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

/**
 * Normalizes a voter display name for both the live "I Voted" card and the
 * rendered PNG Story badge (trims, collapses whitespace, strips control chars, caps length).
 */
export function sanitizeVoterDisplayName(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 36);
}

/**
 * Generates a warm, shareable WhatsApp/social message for voters after a verified vote,
 * using unambiguous No./N° numbering and optional vote count privacy.
 */
export function buildIVotedShareMessage({
  locale,
  voterName,
  contestantName,
  contestantNumber,
  eventTitle,
  votes,
  showVotes = true,
  url,
}: {
  locale: AppLocale;
  voterName?: string | null;
  contestantName: string;
  contestantNumber: string;
  eventTitle: string;
  votes?: number | null;
  showVotes?: boolean;
  url: string;
}): string {
  const formattedNum = formatContestantNumber(contestantNumber, locale);
  const safeName = sanitizeVoterDisplayName(voterName);
  const hasCount = showVotes && typeof votes === 'number' && Number.isFinite(votes) && votes > 0;
  const roundedVotes = hasCount ? Math.round(votes as number) : 0;

  if (locale === 'fr') {
    const countPart = hasCount
      ? ` (${roundedVotes} ${roundedVotes === 1 ? 'vote' : 'votes'})`
      : '';
    const lead = safeName
      ? `${safeName} vient de voter${countPart} pour ${contestantName} (${formattedNum}) dans ${eventTitle} !`
      : `Je viens de voter${countPart} pour ${contestantName} (${formattedNum}) dans ${eventTitle} !`;
    return `${lead} À ton tour de soutenir : ${url}`;
  }

  const countPart = hasCount
    ? ` (${roundedVotes} ${roundedVotes === 1 ? 'vote' : 'votes'})`
    : '';
  const lead = safeName
    ? `${safeName} just voted${countPart} for ${contestantName} (${formattedNum}) in ${eventTitle}!`
    : `I just voted${countPart} for ${contestantName} (${formattedNum}) in ${eventTitle}!`;
  return `${lead} Your turn to support: ${url}`;
}

/**
 * Generates 3 crisp, authentic bilingual WhatsApp Group / Status broadcast captions
 * for organizers launching and driving turnout to their official voting page.
 */
export function buildEventBroadcastCaptions({
  locale,
  eventTitle,
  organizerName,
  pricePerVoteFcfa,
  contestantCount,
  closesAtLabel,
  url,
}: {
  locale: AppLocale;
  eventTitle: string;
  organizerName?: string | null;
  pricePerVoteFcfa?: number | null;
  contestantCount?: number | null;
  closesAtLabel?: string | null;
  url: string;
}): Record<EventBroadcastKey, string> {
  const host = organizerName?.trim();
  const priceText =
    pricePerVoteFcfa && Number.isFinite(pricePerVoteFcfa)
      ? `${Math.round(pricePerVoteFcfa)} FCFA`
      : null;
  const hasFinalists =
    typeof contestantCount === 'number' && Number.isFinite(contestantCount) && contestantCount > 0;
  const closing = closesAtLabel?.trim();

  if (locale === 'fr') {
    return {
      launch: [
        `Les votes sont ouverts pour ${eventTitle}${host ? ` (${host})` : ''} !`,
        `${hasFinalists ? `Découvrez les ${contestantCount} finalistes officiels et votez` : 'Votez'} dès maintenant par MTN MoMo ou Orange Money${priceText ? ` (${priceText} / vote)` : ''} : ${url}`,
      ].join('\n'),
      midway: [
        `La course continue pour ${eventTitle} !`,
        `Chaque vote compte pour faire avancer votre favori${priceText ? ` — seulement ${priceText} le vote` : ''}. Votez ici : ${url}`,
      ].join('\n'),
      final: [
        `Dernière ligne droite pour ${eventTitle}${closing ? ` — clôture ${closing}` : ''} !`,
        `Soutenez vos finalistes avant la fermeture des votes : ${url}`,
      ].join('\n'),
    };
  }

  return {
    launch: [
      `Voting is officially open for ${eventTitle}${host ? ` (${host})` : ''}!`,
      `${hasFinalists ? `Meet the ${contestantCount} official finalists and cast your vote` : 'Cast your vote'} now with MTN MoMo or Orange Money${priceText ? ` (${priceText} / vote)` : ''}: ${url}`,
    ].join('\n'),
    midway: [
      `The race is heating up in ${eventTitle}!`,
      `Every single vote moves your favorite closer to the win${priceText ? ` — just ${priceText} per vote` : ''}. Vote here: ${url}`,
    ].join('\n'),
    final: [
      `Final hours to vote in ${eventTitle}${closing ? ` — closes ${closing}` : ''}!`,
      `Back your finalists before voting locks: ${url}`,
    ].join('\n'),
  };
}
