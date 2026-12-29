import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'VotezNow — Powered by Krenux',
    short_name: 'VotezNow',
    description: 'Verified online competition voting powered by MTN Mobile Money and Orange Money.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#101827',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
