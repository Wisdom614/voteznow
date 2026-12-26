import { ImageResponse } from 'next/og';
import {
  OG_SIZE,
  renderContestantOgCard,
  renderFallbackOgCard,
} from '@/lib/promo/og-card-template';
import { loadPosterFonts } from '@/lib/promo/poster-fonts';
import { getPublicActiveData } from '@/lib/services/public-data';
import { getEventVotingPhase } from '@/lib/utils/event-lifecycle';

export const runtime = 'nodejs';
export const contentType = 'image/png';
export const size = OG_SIZE;
export const alt = 'VotezNow — Direct Vote';

export default async function VoteOpenGraphImage({
  params,
}: {
  params: Promise<{ contestantId: string }>;
}) {
  const fonts = await loadPosterFonts().catch(() => []);
  try {
    const { contestantId } = await params;
    const active = await getPublicActiveData();
    const event = active.event;
    const contestant = active.contestants.find((item) => item.id === contestantId) ?? null;

    if (!event || !contestant) {
      return new ImageResponse(renderFallbackOgCard(), {
        ...OG_SIZE,
        fonts: fonts.length > 0 ? fonts : undefined,
      });
    }

    const phase = getEventVotingPhase(event);
    const isOfficialWinner =
      phase === 'announced' &&
      Boolean(event.announcedWinnerIds.includes(contestant.id) || contestant.rank === 1);
    const leaderVotes = active.contestants[0]?.votes ?? 0;

    return new ImageResponse(
      renderContestantOgCard({
        template: event.template,
        locale: event.defaultLanguage === 'fr' ? 'fr' : 'en',
        eventTitle: event.title,
        contestantName: contestant.name,
        contestantNumber: contestant.number,
        category: contestant.category,
        city: contestant.city,
        photoUrl: contestant.photoUrl,
        pricePerVoteFcfa: event.pricePerVoteFcfa,
        resultsVisible: event.resultsVisible,
        votes: contestant.votes ?? 0,
        rank: contestant.rank,
        leaderVotes,
        phase,
        isOfficialWinner,
        mode: 'vote',
      }),
      {
        ...OG_SIZE,
        fonts: fonts.length > 0 ? fonts : undefined,
      },
    );
  } catch {
    return new ImageResponse(renderFallbackOgCard('Direct Voting'), {
      ...OG_SIZE,
      fonts: fonts.length > 0 ? fonts : undefined,
    });
  }
}
