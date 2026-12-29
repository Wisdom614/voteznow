export interface EventJsonLdInput {
  slug: string;
  title: string;
  description: string;
  organizer: string;
  pricePerVoteFcfa: number;
  closesAt?: string | null;
  votingStartsAt?: string | null;
  votingPaused?: boolean;
  coverImageUrl?: string | null;
}

export interface ContestantJsonLdInput {
  slug: string;
  name: string;
  bio?: string | null;
  tagline?: string | null;
  photoUrl?: string | null;
  city?: string | null;
  category?: string | null;
}

/**
 * Safely serializes JSON-LD payloads for embedding inside `<script type="application/ld+json">`.
 * Escapes `<` so embedded user content can never break out of the script tag.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function buildOrganizationAndWebsiteJsonLd(origin: string) {
  const base = origin.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${base}/#organization`,
        name: 'VotezNow',
        url: base,
        logo: `${base}/icon.svg`,
        parentOrganization: {
          '@type': 'Organization',
          name: 'Krenux',
          url: 'https://krenux.com',
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${base}/#website`,
        name: 'VotezNow',
        url: base,
        inLanguage: ['en', 'fr'],
        publisher: {
          '@id': `${base}/#organization`,
        },
      },
    ],
  };
}

export function buildEventJsonLd(origin: string, event: EventJsonLdInput) {
  const base = origin.replace(/\/+$/, '');
  const eventUrl = `${base}/events/${encodeURIComponent(event.slug)}`;
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: event.description,
    url: eventUrl,
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    eventStatus: event.votingPaused
      ? 'https://schema.org/EventPostponed'
      : 'https://schema.org/EventScheduled',
    location: {
      '@type': 'VirtualLocation',
      url: eventUrl,
    },
    organizer: {
      '@type': 'Organization',
      name: event.organizer,
      url: eventUrl,
    },
    offers: {
      '@type': 'Offer',
      url: eventUrl,
      price: event.pricePerVoteFcfa,
      priceCurrency: 'XAF',
      availability: event.votingPaused
        ? 'https://schema.org/PreOrder'
        : 'https://schema.org/InStock',
    },
  };

  if (event.votingStartsAt) {
    schema.startDate = event.votingStartsAt;
  }
  if (event.closesAt) {
    schema.endDate = event.closesAt;
  }
  if (event.coverImageUrl) {
    schema.image = [event.coverImageUrl];
  }

  return schema;
}

export function buildContestantJsonLd(
  origin: string,
  event: { slug: string; title: string },
  contestant: ContestantJsonLdInput,
) {
  const base = origin.replace(/\/+$/, '');
  const eventUrl = `${base}/events/${encodeURIComponent(event.slug)}`;
  const contestantsUrl = `${eventUrl}/contestants`;
  const profileUrl = `${contestantsUrl}/${encodeURIComponent(contestant.slug)}`;

  const person: Record<string, unknown> = {
    '@type': 'Person',
    name: contestant.name,
    url: profileUrl,
    description: contestant.tagline?.trim() || contestant.bio?.trim() || undefined,
    image: contestant.photoUrl || undefined,
  };

  if (contestant.city?.trim()) {
    person.homeLocation = {
      '@type': 'Place',
      name: contestant.city.trim(),
    };
  }
  if (contestant.category?.trim()) {
    person.jobTitle = contestant.category.trim();
  }

  const breadcrumbs = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: base,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: event.title,
        item: eventUrl,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: 'Contestants',
        item: contestantsUrl,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: contestant.name,
        item: profileUrl,
      },
    ],
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [person, breadcrumbs],
  };
}
