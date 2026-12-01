import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Musisi Wholesalers POS',
    short_name: 'Musisi POS',
    description: 'Wholesale Point of Sale & Inventory System',
    start_url: '/login',
    display: 'standalone',
    background_color: '#f1f5f9',
    theme_color: '#1d4ed8',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}