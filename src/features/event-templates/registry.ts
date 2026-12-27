import type { EventTemplateKey } from '@/types/domain';

export interface EventTemplateSpec {
  id: EventTemplateKey;
  name: string;
  use: string;
  styleTag: string;
  description: string;
  swatch: string;
  emblem: string;
  defaultKicker: string;
  defaultCta: string;
  contestantTerm: string;
  heroScrim: string;
}

export const EVENT_TEMPLATE_REGISTRY: Record<EventTemplateKey, EventTemplateSpec> = {
  royal: {
    id: 'royal',
    name: 'Royal',
    use: 'Beauty & fashion',
    styleTag: 'Couture Editorial',
    description:
      'Velvet burgundy & champagne gold editorial with arched portrait mats, Cormorant serif, and animated celestial laurels.',
    swatch: 'linear-gradient(135deg, #2c0c20 0%, #6e1e48 62%, #d4a355 100%)',
    emblem: '♛',
    defaultKicker: 'THE CROWNING MOMENT',
    defaultCta: 'Meet the finalists',
    contestantTerm: 'Finalist',
    heroScrim:
      'linear-gradient(95deg, rgba(36,9,26,0.94) 0%, rgba(92,24,58,0.8) 55%, rgba(36,9,26,0.52) 100%)',
  },
  spotlight: {
    id: 'spotlight',
    name: 'Spotlight',
    use: 'Music & entertainment',
    styleTag: 'Dark Kinetic Stage',
    description:
      'Full dark concert stage with sweeping spotlight cones, animated audio equalizer, kinetic Syne type, and marquee ticker.',
    swatch: 'linear-gradient(135deg, #090614 0%, #4c1d95 55%, #be185d 100%)',
    emblem: '✦',
    defaultKicker: 'LIVE ON STAGE',
    defaultCta: 'Explore the lineup',
    contestantTerm: 'Artist',
    heroScrim:
      'linear-gradient(95deg, rgba(9,6,20,0.95) 0%, rgba(56,22,126,0.82) 55%, rgba(9,6,20,0.6) 100%)',
  },
  champion: {
    id: 'champion',
    name: 'Champion',
    use: 'Sports competitions',
    styleTag: 'Broadcast Scoreboard',
    description:
      'Stadium black-emerald broadcast look with volt-gold jersey tags, condensed athletic typography, telemetry radar, and live ticker.',
    swatch: 'linear-gradient(135deg, #061c12 0%, #0f5c38 68%, #facc15 100%)',
    emblem: '★',
    defaultKicker: 'CHAMPIONSHIP SEASON',
    defaultCta: 'Back your champion',
    contestantTerm: 'Athlete',
    heroScrim:
      'linear-gradient(95deg, rgba(6,28,18,0.95) 0%, rgba(15,82,50,0.82) 55%, rgba(6,28,18,0.58) 100%)',
  },
  campus: {
    id: 'campus',
    name: 'Campus',
    use: 'Student competitions',
    styleTag: 'Neo-Brutalist Zine',
    description:
      'Bold cobalt & marigold zine poster layout with crisp ink borders, hard offset shadows, halftone art, and tilted marquee tape.',
    swatch: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 58%, #fbbf24 100%)',
    emblem: '◈',
    defaultKicker: 'CAMPUS EDITION',
    defaultCta: 'Meet the candidates',
    contestantTerm: 'Candidate',
    heroScrim:
      'linear-gradient(95deg, rgba(17,46,136,0.94) 0%, rgba(29,78,216,0.82) 55%, rgba(17,46,136,0.55) 100%)',
  },
  prestige: {
    id: 'prestige',
    name: 'Prestige',
    use: 'Corporate & awards',
    styleTag: 'Architectural Gala',
    description:
      'Obsidian charcoal & brushed brass gallery aesthetic with Bodoni Moda Didone serif, counter-rotating astrolabe geometry, and sharp hairlines.',
    swatch: 'linear-gradient(135deg, #0b0d12 0%, #201c15 58%, #9a7328 100%)',
    emblem: '❖',
    defaultKicker: 'ANNUAL EXCELLENCE',
    defaultCta: 'View the nominees',
    contestantTerm: 'Nominee',
    heroScrim:
      'linear-gradient(95deg, rgba(11,13,18,0.96) 0%, rgba(30,27,22,0.84) 55%, rgba(11,13,18,0.58) 100%)',
  },
  traditional: {
    id: 'traditional',
    name: 'Traditional',
    use: 'Cultural & heritage festivals',
    styleTag: 'Toghu Royal Tapestry',
    description:
      'Ebony velvet & Toghu embroidery with Ndop resist-dyed geometry, crimson & gold woven borders, rotating ancestral sun medallion, and ceremonial Cinzel type.',
    swatch: 'linear-gradient(135deg, #1b0c06 0%, #8f1f14 55%, #f4b942 100%)',
    emblem: '◈',
    defaultKicker: 'CULTURAL HERITAGE FESTIVAL',
    defaultCta: 'Celebrate the nominees',
    contestantTerm: 'Nominee',
    heroScrim:
      'linear-gradient(95deg, rgba(22,10,6,0.95) 0%, rgba(110,28,16,0.8) 55%, rgba(22,10,6,0.58) 100%)',
  },
  church: {
    id: 'church',
    name: 'Church',
    use: 'Gospel, choirs & ministry',
    styleTag: 'Sanctuary Editorial',
    description:
      'Warm sanctuary linen, aged bronze & champagne gold with cathedral lancet arches, soft sunlit rays, minimal sacred cross, and olive-charcoal standings.',
    swatch: 'linear-gradient(135deg, #231d17 0%, #586051 54%, #c5a358 100%)',
    emblem: '✝',
    defaultKicker: 'SANCTUARY CELEBRATION',
    defaultCta: 'Support a ministry',
    contestantTerm: 'Participant',
    heroScrim:
      'linear-gradient(95deg, rgba(35,29,23,0.92) 0%, rgba(88,96,81,0.78) 55%, rgba(35,29,23,0.52) 100%)',
  },
  startup: {
    id: 'startup',
    name: 'Startup',
    use: 'Tech, startups & demo days',
    styleTag: 'Venture Demo Day',
    description:
      'Founder obsidian, blueprint grids & venture signal orange with Space Grotesk display, JetBrains Mono telemetry, live traction command deck, and pitch-first cards.',
    swatch: 'linear-gradient(135deg, #080b12 0%, #161d2e 58%, #ff5a1f 100%)',
    emblem: '▲',
    defaultKicker: 'DEMO DAY · BATCH 2026',
    defaultCta: 'Explore the startups',
    contestantTerm: 'Startup',
    heroScrim:
      'linear-gradient(95deg, rgba(8,11,18,0.96) 0%, rgba(16,22,36,0.86) 56%, rgba(8,11,18,0.62) 100%)',
  },
};

export const EVENT_TEMPLATE_LIST: EventTemplateSpec[] = [
  EVENT_TEMPLATE_REGISTRY.royal,
  EVENT_TEMPLATE_REGISTRY.spotlight,
  EVENT_TEMPLATE_REGISTRY.champion,
  EVENT_TEMPLATE_REGISTRY.campus,
  EVENT_TEMPLATE_REGISTRY.prestige,
  EVENT_TEMPLATE_REGISTRY.traditional,
  EVENT_TEMPLATE_REGISTRY.church,
  EVENT_TEMPLATE_REGISTRY.startup,
];

export function getEventTemplate(key?: EventTemplateKey | null): EventTemplateSpec {
  if (key && key in EVENT_TEMPLATE_REGISTRY) {
    return EVENT_TEMPLATE_REGISTRY[key];
  }
  return EVENT_TEMPLATE_REGISTRY.royal;
}

export function eventMonogram(title: string, customLetters?: string | null): string {
  const custom = customLetters?.trim();
  if (custom) return custom.toUpperCase().slice(0, 3);
  const words = title
    .replace(/&/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean);
  if (words.length === 0) return 'EV';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

