import type { Metadata } from 'next';
import { PublicLayout } from '@/components/public/site-shell';
import { Breadcrumbs } from '@/components/public/page-parts';
import { VoteCheckout } from '@/components/public/interactions';
import { NoOngoingEvent } from '@/components/public/no-ongoing-event';
import { EventTakeoverLayout } from '@/features/event-templates/event-takeover-shell';
import { getEventTemplate } from '@/features/event-templates/registry';
import { isSandboxVotingAllowed } from '@/lib/fapshi/client';
import { getPublicContestantById } from '@/lib/services/public-data';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ contestantId: string }>;
}): Promise<Metadata> {
  const { contestantId } = await params;
  const { event, contestant } = await getPublicContestantById(contestantId);
  if (event && contestant) {
    const title = `Vote for ${contestant.name} (#${contestant.number}) — ${event.title}`;
    const description = `Support ${contestant.name} in ${event.title}. Vote securely with MTN MoMo or Orange Money.`;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        images: contestant.photoUrl
          ? [{ url: contestant.photoUrl, alt: contestant.name }]
          : undefined,
      },
      twitter: {
        card: contestant.photoUrl ? 'summary_large_image' : 'summary',
        title,
        description,
        images: contestant.photoUrl ? [contestant.photoUrl] : undefined,
      },
    };
  }
  return { title: 'Vote — VotezNow' };
}

export default async function VotePage({
  params,
}: {
  params: Promise<{ contestantId: string }>;
}) {
  const { contestantId } = await params;
  const { event, contestant } = await getPublicContestantById(contestantId);

  if (!event || !contestant) {
    return (
      <PublicLayout emptyState>
        <NoOngoingEvent
          compact
          kicker="VOTING CLOSED"
          heading="Voting is not"
          emphasis="open right now."
          message="There is no active competition accepting votes for this contestant at the moment."
        />
      </PublicLayout>
    );
  }

  const spec = getEventTemplate(event.template);
  const sandboxMode = isSandboxVotingAllowed();

  return (
    <EventTakeoverLayout event={event}>
      <Breadcrumbs items={[[event.title, `/events/${event.slug}`], ['Vote']]} />
      <main className="vote-page site-wrap">
        {/* Compact mobile-first contestant summary (becomes editorial left column on desktop) */}
        <section className="vote-summary">
          <p className="overline vote-desktop-only">{event.title.toUpperCase()}</p>
          <h1 className="vote-desktop-only">
            Vote for
            <br />
            <em>{contestant.name}.</em>
          </h1>
          <p className="vote-desktop-only">
            Enter how many votes you want to send to {spec.contestantTerm.toLowerCase()}{' '}
            {contestant.number}. Your total updates live and we automatically detect MTN MoMo or
            Orange Money from your number.
          </p>

          <div className="vote-person">
            <div style={{ background: contestant.color, overflow: 'hidden' }}>
              {contestant.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={contestant.photoUrl}
                  alt={contestant.name}
                  className="mini-avatar-img"
                />
              ) : (
                contestant.name
                  .split(' ')
                  .map((x) => x[0])
                  .join('')
              )}
            </div>
            <span>
              <b>{contestant.name}</b>
              <small>
                {spec.contestantTerm} #{contestant.number} · {event.title}
              </small>
            </span>
            <strong className="vote-price-pill">
              {event.pricePerVoteFcfa.toLocaleString()} <small>FCFA/vote</small>
            </strong>
          </div>

          {sandboxMode && (
            <p className="simulation-note vote-desktop-only">
              Sandbox mode is active: Fapshi API keys are not connected yet, so confirmed votes are
              recorded directly in Firestore for testing without charging money.
            </p>
          )}
        </section>

        <VoteCheckout
          eventId={event.id}
          eventSlug={event.slug}
          eventTitle={event.title}
          contestantId={contestant.id}
          contestantSlug={contestant.slug}
          contestantName={contestant.name}
          contestantNumber={contestant.number}
          pricePerVoteFcfa={event.pricePerVoteFcfa}
          sandboxMode={sandboxMode}
        />
      </main>
    </EventTakeoverLayout>
  );
}
