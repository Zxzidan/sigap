import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Tangguh Bumi — Siaga Bencana Geologi',
    short_name: 'Tangguh Bumi',
    description: 'Dari data teknis MAGMA PVMBG, jadi langkah nyata sesuai lokasi & keluarga Anda.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F7F8FA',
    theme_color: '#1F5F5B',
    lang: 'id',
    icons: [
      {
        src: '/icons/icon-192.svg',
        sizes: '192x192',
        type: 'image/svg+xml',
      },
      {
        src: '/icons/icon-512.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
      },
    ],
  };
}
