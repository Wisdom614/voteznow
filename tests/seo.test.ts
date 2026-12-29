import { describe, expect, it } from 'vitest';
import manifest from '@/app/manifest';
import robots from '@/app/robots';
import {
  buildContestantJsonLd,
  buildEventJsonLd,
  buildFaqJsonLd,
  buildOrganizationAndWebsiteJsonLd,
  serializeJsonLd,
} from '@/lib/seo/json-ld';

describe('technical SEO modules', () => {
  it('escapes < characters in serialized JSON-LD to prevent script breakout XSS', () => {
    const serialized = serializeJsonLd({
      name: 'Evil </script><script>alert(1)</script>',
    });
    expect(serialized).not.toContain('</script>');
    expect(serialized).toContain('\\u003c/script>');
  });

  it('builds Organization and WebSite JSON-LD linked to Krenux', () => {
    const data = buildOrganizationAndWebsiteJsonLd('https://vote.krenux.com/');
    expect(data['@context']).toBe('https://schema.org');
    expect(data['@graph']).toHaveLength(3);
    expect(data['@graph'][0]).toMatchObject({
      '@type': 'Organization',
      name: 'VotezNow',
      url: 'https://vote.krenux.com',
      parentOrganization: {
        '@type': 'Organization',
        name: 'Krenux',
        url: 'https://krenux.com',
      },
    });
    expect(data['@graph'][1]).toMatchObject({
      '@type': 'WebSite',
      name: 'VotezNow',
      url: 'https://vote.krenux.com',
      inLanguage: ['en', 'fr'],
    });
    expect(data['@graph'][2]).toMatchObject({
      '@type': 'SoftwareApplication',
      name: 'VotezNow',
      areaServed: { '@type': 'Country', name: 'Cameroon' },
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'XAF' },
    });
  });

  it('builds valid FAQPage JSON-LD', () => {
    const data = buildFaqJsonLd([
      { question: 'How much does it cost?', answer: 'Setup is free.' },
    ]);
    expect(data['@context']).toBe('https://schema.org');
    expect(data['@type']).toBe('FAQPage');
    expect(data.mainEntity).toEqual([
      {
        '@type': 'Question',
        name: 'How much does it cost?',
        acceptedAnswer: { '@type': 'Answer', text: 'Setup is free.' },
      },
    ]);
  });

  it('builds Event JSON-LD with XAF offer and schedule dates', () => {
    const data = buildEventJsonLd('https://vote.krenux.com', {
      slug: 'cot-best-startup',
      title: 'COT Best Startup Awards',
      description: 'Vote for the best campus startup.',
      organizer: 'COT University of Buea',
      pricePerVoteFcfa: 100,
      votingStartsAt: '2027-01-01T10:00:00.000Z',
      closesAt: '2027-01-15T22:59:00.000Z',
      votingPaused: false,
      coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/cover.jpg',
    });

    expect(data['@type']).toBe('Event');
    expect(data.url).toBe('https://vote.krenux.com/events/cot-best-startup');
    expect(data.eventStatus).toBe('https://schema.org/EventScheduled');
    expect(data.startDate).toBe('2027-01-01T10:00:00.000Z');
    expect(data.endDate).toBe('2027-01-15T22:59:00.000Z');
    expect(data.image).toEqual(['https://res.cloudinary.com/demo/image/upload/cover.jpg']);
    expect(data.offers).toMatchObject({
      '@type': 'Offer',
      price: 100,
      priceCurrency: 'XAF',
      availability: 'https://schema.org/InStock',
    });
  });

  it('builds Contestant Person and BreadcrumbList JSON-LD', () => {
    const data = buildContestantJsonLd(
      'https://vote.krenux.com',
      { slug: 'cot-best-startup', title: 'COT Best Startup Awards' },
      {
        slug: 'besong-wisdom',
        name: 'Besong Wisdom',
        tagline: 'Building secure software',
        city: 'Buea',
        category: 'Cybersecurity',
        photoUrl: 'https://res.cloudinary.com/demo/image/upload/p.jpg',
      },
    );

    expect(data['@graph']).toHaveLength(2);
    expect(data['@graph'][0]).toMatchObject({
      '@type': 'Person',
      name: 'Besong Wisdom',
      url: 'https://vote.krenux.com/events/cot-best-startup/contestants/besong-wisdom',
      homeLocation: { '@type': 'Place', name: 'Buea' },
      jobTitle: 'Cybersecurity',
    });
    expect(data['@graph'][1]).toMatchObject({
      '@type': 'BreadcrumbList',
    });
    expect((data['@graph'][1] as { itemListElement: unknown[] }).itemListElement).toHaveLength(4);
  });

  it('returns valid robots rules protecting private portals and exposing sitemap', () => {
    const r = robots();
    expect(r.sitemap).toMatch(/\/sitemap\.xml$/);
    const rules = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rules.disallow).toEqual(
      expect.arrayContaining(['/admin/', '/organizer/', '/contestant/', '/api/', '/sign-in']),
    );
  });

  it('returns valid web app manifest metadata', () => {
    const m = manifest();
    expect(m.name).toBe('VotezNow — Powered by Krenux');
    expect(m.short_name).toBe('VotezNow');
    expect(m.start_url).toBe('/');
    expect(m.display).toBe('standalone');
  });
});
