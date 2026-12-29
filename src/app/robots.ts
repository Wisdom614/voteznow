import type { MetadataRoute } from 'next';
import { resolvePublicAppOrigin } from '@/lib/app-origin';

export default function robots(): MetadataRoute.Robots {
  const origin = resolvePublicAppOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/organizer/',
          '/contestant/',
          '/api/',
          '/sign-in',
          '/sign-up',
          '/forgot-password',
        ],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
