import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'nucon',
    short_name: 'nucon',
    description: 'No controle sem controle!',
    start_url: '/',
    display: 'standalone',
    background_color: '#f7f2ea',
    theme_color: '#127b4a',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
