import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Gestao Hub',
    short_name: 'GestaoHub',
    description: 'Sistema de gestao responsivo preparado para PWA.',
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
