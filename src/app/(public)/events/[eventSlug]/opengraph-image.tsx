import { ImageResponse } from 'next/og';
import {
  OG_SIZE,
  renderEventOgCard,
  renderFallbackOgCard,
} from '@/lib/promo/og-card-template';
import { loadPosterFonts } from '@/lib/promo/poster-fonts';
import { getPublicEventBySlug } from '@/lib/services/public-data';
import {
  getEventVotingPhase,
  resolveOfficialWinners,
} from '@/lib/utils/event-lifecycle';

export const runtime = 'nodejs';
export const contentType = 'image/png';
export const size = OG_SIZE;
export const alt = 'VotezNow — Official Competition';

export default async function EventOpenGraphImage({
  params,
}: {
  params: Promise<{ eventSlug: string }>;
}) {
  const fonts = await loadPosterFonts().catch(() => []);
  try {
    const { eventSlug } = await params;
    const { event, contestants } = await getPublicEventBySlug(eventSlug);

    if (!event) {
      return new ImageResponse(renderFallbackOgCard(), {
        ...OG_SIZE,
        fonts: fonts.length > 0 ? fonts : undefined,
      });
    }

    const phase = getEventVotingPhase(event);
    const locale: 'en' | 'fr' = event.defaultLanguage === 'fr' ? 'fr' : 'en';

    const rankable = contestants.map((c) => ({
      ...c,
      votes: c.votes ?? 0,
    }));

    let champions: Array<{
      name: string;
      number: string;
      photoUrl?: string | null;
      votes: number;
    }> = [];
    let runnersUp: Array<{
      name: string;
      number: string;
      photoUrl?: string | null;
      rank: number;
      votes: number;
    }> = [];

    if (phase === 'announced') {
      const resolved = resolveOfficialWinners(rankable, event.announcedWinnerIds);
      champions = resolved.champions.map((c) => ({
        name: c.name,
        number: c.number,
        photoUrl: c.photoUrl,
        votes: c.votes,
      }));
      runnersUp = resolved.runnersUp.map((r, i) => ({
        name: r.name,
        number: r.number,
        photoUrl: r.photoUrl,
        rank: r.rank ?? i + champions.length + 1,
        votes: r.votes,
      }));
    }

    return new ImageResponse(
      renderEventOgCard({
        template: event.template,
        locale,
        eventTitle: event.title,
        organizerName: event.organizer,
        logoUrl: event.logoMode === 'image' ? event.logoUrl : null,
        logoLetters: event.logoLetters,
        pricePerVoteFcfa: event.pricePerVoteFcfa,
        totalContestants: event.contestants || contestants.length,
        phase,
        displayMode: event.winnerDisplayMode,
        contestants: contestants.slice(0, 3).map((c) => ({
          name: c.name,
          number: c.number,
          photoUrl: c.photoUrl,
          votes: c.votes ?? undefined,
          rank: c.rank ?? undefined,
        })),
        champions,
        runnersUp,
        totalVotes: event.totalVotes,
      }),
      {
        ...OG_SIZE,
        fonts: fonts.length > 0 ? fonts : undefined,
      },
    );
  } catch {
    return new ImageResponse(renderFallbackOgCard('Official Competition Voting'), {
      ...OG_SIZE,
      fonts: fonts.length > 0 ? fonts : undefined,
    });
  }
}
