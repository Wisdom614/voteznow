import type { MetadataRoute } from 'next';
import { resolvePublicAppOrigin } from '@/lib/app-origin';
import { getPublicActiveData } from '@/lib/services/public-data';
import { isEventAcceptingApplications } from '@/lib/utils/event-lifecycle';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = resolvePublicAppOrigin();
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    { url: `${origin}/`, lastModified: now, changeFrequency: 'hourly', priority: 1 },
    { url: `${origin}/events`, lastModified: now, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${origin}/leaderboard`, lastModified: now, changeFrequency: 'hourly', priority: 0.85 },
    { url: `${origin}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${origin}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${origin}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${origin}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];

  try {
    const { event, contestants } = await getPublicActiveData();
    if (event) {
      const eventBase = `${origin}/events/${encodeURIComponent(event.slug)}`;
      entries.push(
        { url: eventBase, lastModified: now, changeFrequency: 'hourly', priority: 0.95 },
        {
          url: `${eventBase}/contestants`,
          lastModified: now,
          changeFrequency: 'hourly',
          priority: 0.85,
        },
      );

      if (isEventAcceptingApplications(event)) {
        entries.push({
          url: `${eventBase}/apply`,
          lastModified: now,
          changeFrequency: 'daily',
          priority: 0.7,
        });
      }

      for (const contestant of contestants) {
        if (!contestant.slug) continue;
        entries.push({
          url: `${eventBase}/contestants/${encodeURIComponent(contestant.slug)}`,
          lastModified: now,
          changeFrequency: 'hourly',
          priority: 0.8,
        });
      }
    }
  } catch {
    // Keep core static routes available if Firestore is temporarily unreachable.
  }

  return entries;
}
