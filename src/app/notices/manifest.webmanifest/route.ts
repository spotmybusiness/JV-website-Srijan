import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const manifestUrl = `${origin}/notices/manifest.webmanifest`;

  const manifest = {
    id: '/notices',
    name: 'Jadavpur Vidyapith Notices',
    short_name: 'JV Notices',
    description:
      'Official bilingual Notice Board for Jadavpur Vidyapith — instant circular alerts, exam schedules, admission updates, and PDF downloads.',
    start_url: '/notices?source=pwa',
    scope: '/notices',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'portrait-primary',
    background_color: '#12284B',
    theme_color: '#12284B',
    lang: 'en-IN',
    dir: 'ltr',
    categories: ['education', 'news'],
    icons: [
      {
        src: '/pwa/notices-icon-192.png?v=2',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa/notices-icon-512.png?v=2',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa/notices-icon-maskable-512.png?v=2',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'All Notices',
        short_name: 'Notices',
        url: '/notices?source=pwa',
        icons: [
          {
            src: '/pwa/notices-icon-192.png?v=2',
            sizes: '192x192',
            type: 'image/png',
          },
        ],
      },
    ],
    related_applications: [
      {
        platform: 'webapp',
        url: manifestUrl,
      },
    ],
    prefer_related_applications: false,
  };

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'no-cache, must-revalidate',
    },
  });
}
