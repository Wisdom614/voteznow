import { ImageResponse } from 'next/og';
import { describe, expect, it } from 'vitest';
import { renderIVotedCardElement } from '@/lib/promo/i-voted-template';
import {
  buildContestantCaptions,
  buildEventBroadcastCaptions,
  buildIVotedShareMessage,
  buildOrganizerSendKitWhatsappMessage,
  sanitizeVoterDisplayName,
} from '@/lib/promo/captions';
import { renderEventLaunchPosterElement } from '@/lib/promo/event-poster-template';
import {
  computeCountdownUrgency,
  renderRushPosterElement,
} from '@/lib/promo/rush-poster-template';
import {
  OG_SIZE,
  renderContestantOgCard,
  renderEventOgCard,
  renderFallbackOgCard,
} from '@/lib/promo/og-card-template';
import { IVOTED_SIGNATURE_THEME } from '@/lib/promo/i-voted-themes';
import { loadPosterFonts } from '@/lib/promo/poster-fonts';
import {
  POSTER_THEMES,
  safeDownloadFilename,
  safeEventPosterFilename,
  safeIVotedFilename,
  toPosterPhotoUrl,
} from '@/lib/promo/poster-themes';
import { buildQrSvgData } from '@/lib/promo/qr-svg';
import type { EventTemplateKey } from '@/types/domain';

describe('promo kit QR and caption helpers', () => {
  it('generates valid SVG path data with quiet zone', () => {
    const qr = buildQrSvgData('https://voteznow.vercel.app/vote/c05');
    expect(qr.size).toBeGreaterThanOrEqual(21);
    expect(qr.viewBoxSize).toBe(qr.size + 4);
    expect(qr.path.startsWith('M')).toBe(true);
    expect(qr.path).toContain('h1v1h-1z');
  });

  it('builds 3 concise bilingual captions without # ambiguity', () => {
    const en = buildContestantCaptions({
      locale: 'en',
      name: 'Amara Ngono',
      number: '05',
      eventTitle: 'Miss Campus',
      pricePerVoteFcfa: 100,
      url: 'https://voteznow.vercel.app/vote/c05',
      term: 'Finalist',
    });
    expect(en.launch).toContain('No. 05');
    expect(en.rally).toContain('100 FCFA');
    expect(en.final).toContain('https://voteznow.vercel.app/vote/c05');
    expect(en.launch).not.toContain('#05');
    expect(en.rally).not.toContain('#05');
    expect(en.final).not.toContain('#05');

    const fr = buildContestantCaptions({
      locale: 'fr',
      name: 'Amara Ngono',
      number: '05',
      eventTitle: 'Miss Campus',
      pricePerVoteFcfa: 100,
      url: 'https://voteznow.vercel.app/vote/c05',
      term: 'Finaliste',
    });
    expect(fr.launch).toContain('N° 05');
    expect(fr.rally).toContain('100 FCFA');
    expect(fr.final).toContain('Miss Campus');
    expect(fr.launch).not.toContain('#05');
  });

  it('formats organizer send-kit WhatsApp messages and safe poster filenames', () => {
    const msg = buildOrganizerSendKitWhatsappMessage({
      locale: 'fr',
      contestantName: 'Brice Tchoupo',
      contestantNumber: '03',
      eventTitle: 'Talent Show',
      voteUrl: 'https://voteznow.vercel.app/vote/c03',
      posterUrl: 'https://voteznow.vercel.app/api/promo/contestant/c03?format=story',
    });
    expect(msg).toContain('N° 03');
    expect(msg).toContain('posterUrl'.replace('posterUrl', 'format=story'));

    expect(safeDownloadFilename('05', 'Élodie Mbia!', 'story', 'en')).toBe(
      'voteznow-no-05-elodie-mbia-story.png',
    );
    expect(
      toPosterPhotoUrl(
        'https://res.cloudinary.com/demo/image/upload/v1/sample.png',
        620,
        740,
      ),
    ).toContain('/upload/f_jpg,w_620,h_740,c_fill,g_face,q_88/');
  });

  it('defines complete editorial tokens for all 7 templates and loads bundled WOFF fonts', async () => {
    const keys: EventTemplateKey[] = [
      'royal',
      'spotlight',
      'champion',
      'campus',
      'prestige',
      'traditional',
      'church',
    ];
    for (const key of keys) {
      const theme = POSTER_THEMES[key];
      expect(theme.displayFont === 'Playfair Display' || theme.displayFont === 'Barlow Condensed').toBe(true);
      expect(theme.glow).toContain('radial-gradient');
      expect(theme.frameOuterBorder.length).toBeGreaterThan(0);
      expect(theme.scrimBottom.length).toBeGreaterThan(0);
      expect(
        ['split-ballot', 'ribbon-bracket', 'pop-starburst', 'wave-medallion'].includes(
          theme.layoutStyle,
        ),
      ).toBe(true);
      expect(
        ['gala-spiral', 'polaroid-podium', 'ribbon-crest', 'sunburst-gallery'].includes(
          theme.winnerLayoutStyle,
        ),
      ).toBe(true);
    }
    const distinctLayouts = new Set(keys.map((k) => POSTER_THEMES[k].layoutStyle));
    expect(distinctLayouts.size).toBe(4);
    const distinctWinnerLayouts = new Set(
      keys.map((k) => POSTER_THEMES[k].winnerLayoutStyle),
    );
    expect(distinctWinnerLayouts.size).toBe(4);

    const fonts = await loadPosterFonts();
    expect(fonts).toHaveLength(4);
    expect(fonts.map((f) => `${f.name}:${f.weight}`)).toEqual([
      'Playfair Display:700',
      'Barlow Condensed:700',
      'DM Sans:500',
      'DM Sans:700',
    ]);
    for (const font of fonts) {
      expect(font.data.byteLength).toBeGreaterThan(10_000);
    }
  });

  it('sanitizes voter names, builds viral I Voted share text, and guards Cloudinary transforms', () => {
    expect(sanitizeVoterDisplayName('  Besong\n\tWisdom  ')).toBe('Besong Wisdom');
    expect(sanitizeVoterDisplayName('A'.repeat(60))).toHaveLength(36);
    expect(sanitizeVoterDisplayName(null)).toBe('');

    expect(safeIVotedFilename('05', 'Amara Ngono!', 'en')).toBe(
      'voteznow-i-voted-no-05-amara-ngono.png',
    );
    expect(safeIVotedFilename('05', 'Élodie Mbia', 'fr')).toBe(
      'voteznow-i-voted-n-05-elodie-mbia.png',
    );

    const enWithCount = buildIVotedShareMessage({
      locale: 'en',
      voterName: 'Besong Wisdom',
      contestantName: 'Amara Ngono',
      contestantNumber: '05',
      eventTitle: 'Miss Fonakeukeu',
      votes: 10,
      showVotes: true,
      url: 'https://voteznow.vercel.app/vote/c05',
    });
    expect(enWithCount).toContain('Besong Wisdom just voted (10 votes)');
    expect(enWithCount).toContain('No. 05');
    expect(enWithCount).not.toContain('#05');

    const frPrivate = buildIVotedShareMessage({
      locale: 'fr',
      voterName: 'Jean-Baptiste Nkoumba',
      contestantName: 'Amara Ngono',
      contestantNumber: '05',
      eventTitle: 'Miss Fonakeukeu',
      votes: 10,
      showVotes: false,
      url: 'https://voteznow.vercel.app/vote/c05',
    });
    expect(frPrivate).toContain('Jean-Baptiste Nkoumba vient de voter pour Amara Ngono (N° 05)');
    expect(frPrivate).not.toContain('10 votes');
    expect(frPrivate).not.toContain('#05');

    const alreadyTransformed =
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_640/v1/sample.jpg';
    const prevCloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = 'demo';
    try {
      expect(toPosterPhotoUrl(alreadyTransformed, 520, 600)).toBe(
        'https://res.cloudinary.com/demo/image/upload/f_jpg,q_auto,w_640/v1/sample.jpg',
      );
      expect(toPosterPhotoUrl('http://169.254.169.254/latest/meta-data/', 520, 600)).toBeNull();
      expect(toPosterPhotoUrl('https://evil.example/image.jpg', 520, 600)).toBeNull();
    } finally {
      process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = prevCloud;
    }
  });

  it('defines the single signature champagne-emerald celebration theme', () => {
    expect(IVOTED_SIGNATURE_THEME.backdrop).toContain('linear-gradient');
    expect(IVOTED_SIGNATURE_THEME.ink).toBe('#0b3529');
    expect(IVOTED_SIGNATURE_THEME.gold.startsWith('#')).toBe(true);
    expect(IVOTED_SIGNATURE_THEME.coral.startsWith('#')).toBe(true);
    expect(IVOTED_SIGNATURE_THEME.notchColor.startsWith('#')).toBe(true);
  });

  it('formats event launch & A4 filenames and bilingual broadcast captions', () => {
    expect(safeEventPosterFilename('Miss Fonakeukeu!', 'launch', 'story')).toBe(
      'voteznow-miss-fonakeukeu-launch-story.png',
    );
    expect(safeEventPosterFilename('Miss Fonakeukeu!', 'launch', 'square')).toBe(
      'voteznow-miss-fonakeukeu-launch-square.png',
    );
    expect(safeEventPosterFilename('Miss Fonakeukeu!', 'venue-a4')).toBe(
      'voteznow-miss-fonakeukeu-venue-a4.png',
    );
    expect(safeEventPosterFilename('Miss Fonakeukeu!', 'winner', 'story')).toBe(
      'voteznow-miss-fonakeukeu-winner-story.png',
    );
    expect(safeEventPosterFilename('Miss Fonakeukeu!', 'winner', 'square')).toBe(
      'voteznow-miss-fonakeukeu-winner-square.png',
    );

    const en = buildEventBroadcastCaptions({
      locale: 'en',
      eventTitle: 'Miss & Master Fonakeukeu',
      organizerName: 'Fonakeukeu Committee',
      pricePerVoteFcfa: 100,
      contestantCount: 12,
      closesAtLabel: 'Dec 31, 2026',
      url: 'https://voteznow.vercel.app/events/fon',
    });
    expect(en.launch).toContain('12 official finalists');
    expect(en.launch).toContain('100 FCFA');
    expect(en.final).toContain('Dec 31, 2026');
    expect(en.midway).toContain('https://voteznow.vercel.app/events/fon');

    const fr = buildEventBroadcastCaptions({
      locale: 'fr',
      eventTitle: 'Miss & Master Fonakeukeu',
      organizerName: 'Comité Fonakeukeu',
      pricePerVoteFcfa: 100,
      contestantCount: 12,
      closesAtLabel: '31 déc. 2026',
      url: 'https://voteznow.vercel.app/events/fon',
    });
    expect(fr.launch).toContain('12 finalistes officiels');
    expect(fr.final).toContain('31 déc. 2026');
  });

  it('builds 1200x630 OpenGraph card elements for contestant, live event, winners, and fallback', () => {
    expect(OG_SIZE).toEqual({ width: 1200, height: 630 });

    const contestantEl = renderContestantOgCard({
      template: 'royal',
      locale: 'en',
      eventTitle: 'Miss & Master Fonakeukeu',
      contestantName: 'Amara Ngono',
      contestantNumber: '05',
      category: 'Miss Finalist',
      city: 'Douala',
      pricePerVoteFcfa: 100,
      resultsVisible: true,
      votes: 1420,
      rank: 1,
      leaderVotes: 1420,
      phase: 'open',
      isOfficialWinner: false,
      mode: 'vote',
    });
    expect(contestantEl).toBeTruthy();

    const liveEventEl = renderEventOgCard({
      template: 'traditional',
      locale: 'fr',
      eventTitle: 'Miss & Master Fonakeukeu',
      organizerName: 'Comité Fonakeukeu',
      logoLetters: 'MM',
      pricePerVoteFcfa: 100,
      totalContestants: 12,
      phase: 'open',
      displayMode: 'podium',
      contestants: [{ name: 'Amara Ngono', number: '05' }],
    });
    expect(liveEventEl).toBeTruthy();

    const winnersEventEl = renderEventOgCard({
      template: 'church',
      locale: 'en',
      eventTitle: 'Grace Choir Awards',
      pricePerVoteFcfa: 100,
      totalContestants: 8,
      phase: 'announced',
      displayMode: 'podium',
      totalVotes: 1180,
      contestants: [],
      champions: [{ name: 'Nadine Eko', number: '03', votes: 540 }],
      runnersUp: [{ name: 'David Tchoupo', number: '08', rank: 2, votes: 380 }],
    });
    expect(winnersEventEl).toBeTruthy();

    expect(renderFallbackOgCard()).toBeTruthy();
  });

  it('supports countdown & standings filenames, urgency calculations, and 4-architecture launch/rush templates', () => {
    expect(safeEventPosterFilename('Miss Fonakeukeu!', 'countdown', 'story')).toBe(
      'voteznow-miss-fonakeukeu-countdown-story.png',
    );
    expect(safeEventPosterFilename('Miss Fonakeukeu!', 'standings', 'square')).toBe(
      'voteznow-miss-fonakeukeu-standings-square.png',
    );

    const now = Date.parse('2026-12-26T12:00:00.000Z');
    expect(computeCountdownUrgency(null, 'en', now).heroNumber).toBe('SOON');
    expect(computeCountdownUrgency(null, 'fr', now).heroNumber).toBe('BIENTÔT');
    expect(computeCountdownUrgency('2026-12-26T11:00:00.000Z', 'en', now).heroNumber).toBe('00');
    expect(computeCountdownUrgency('2026-12-26T12:35:00.000Z', 'en', now)).toMatchObject({
      heroNumber: '35',
      heroUnit: 'MINUTES LEFT',
      isUrgent: true,
    });
    expect(computeCountdownUrgency('2026-12-27T12:00:00.000Z', 'fr', now)).toMatchObject({
      heroNumber: '24',
      heroUnit: 'HEURES RESTANTES',
      isUrgent: true,
    });
    expect(computeCountdownUrgency('2026-12-31T12:00:00.000Z', 'en', now)).toMatchObject({
      heroNumber: '5',
      heroUnit: 'DAYS LEFT',
      isUrgent: false,
    });

    for (const template of ['campus', 'royal', 'spotlight', 'church'] as const) {
      expect(
        renderEventLaunchPosterElement({
          template,
          format: 'story',
          locale: 'en',
          eventTitle: 'Sample Event',
          eventSlug: 'sample-event',
          pricePerVoteFcfa: 100,
          contestants: [{ name: 'Amara Ngono', number: '05' }],
          totalContestants: 1,
          eventUrl: 'https://voteznow.vercel.app/events/sample-event',
          shortHost: 'voteznow.vercel.app',
        }),
      ).toBeTruthy();
    }

    expect(
      renderRushPosterElement({
        mode: 'countdown',
        template: 'traditional',
        format: 'story',
        locale: 'fr',
        eventTitle: 'Miss Fonakeukeu',
        eventSlug: 'fon',
        pricePerVoteFcfa: 100,
        closesAtIso: '2026-12-27T12:00:00.000Z',
        resultsVisible: false,
        totalVotes: 0,
        leaders: [{ name: 'Amara Ngono', number: '05', votes: 0, rank: 1 }],
        eventUrl: 'https://voteznow.vercel.app/events/fon',
        shortHost: 'voteznow.vercel.app',
        nowMs: now,
      }),
    ).toBeTruthy();

    expect(
      renderRushPosterElement({
        mode: 'standings',
        template: 'champion',
        format: 'story',
        locale: 'en',
        eventTitle: 'Youth Cup',
        eventSlug: 'youth-cup',
        pricePerVoteFcfa: 100,
        closesAtIso: '2026-12-27T12:00:00.000Z',
        resultsVisible: true,
        totalVotes: 1000,
        leaders: [
          { name: 'Amara Ngono', number: '05', votes: 500, rank: 1 },
          { name: 'Brice Tchoupo', number: '02', votes: 320, rank: 2 },
        ],
        eventUrl: 'https://voteznow.vercel.app/events/youth-cup',
        shortHost: 'voteznow.vercel.app',
        nowMs: now,
      }),
    ).toBeTruthy();
  });

  it('renders a valid 1080x1920 I Voted PNG via ImageResponse (Satori)', async () => {
    const fonts = await loadPosterFonts();
    const element = renderIVotedCardElement({
      locale: 'en',
      eventTitle: 'Miss & Master Fonakeukeu',
      voterName: 'Besong Wisdom',
      contestantName: 'Emeric Laport',
      contestantNumber: '06',
      category: 'Master Fonakeukeu',
      city: 'Douala',
      votes: 2,
      showVotes: true,
      photoUrl: null,
      voteUrl: 'https://vote.krenux.com/vote/tE123456',
      shortHost: 'vote.krenux.com',
    });

    const response = new ImageResponse(element, {
      width: 1080,
      height: 1920,
      fonts: fonts.length > 0 ? fonts : undefined,
    });
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(bytes.byteLength).toBeGreaterThan(10_000);
    // PNG magic bytes: 0x89 0x50 0x4E 0x47
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
  }, 45_000);
});
