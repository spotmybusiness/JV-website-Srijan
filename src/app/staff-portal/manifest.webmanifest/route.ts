import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const manifestUrl = `${origin}/staff-portal/manifest.webmanifest`;

  const manifest = {
    id: '/staff-portal',
    name: 'JV Headmaster & Admin Console',
    short_name: 'HM Console',
    description:
      'Private mobile console for Jadavpur Vidyapith Headmaster & School Admin to post notices, events, and approve alumni/donation requests.',
    start_url: '/staff-portal/dashboard?source=staff-pwa',
    scope: '/staff-portal',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'portrait-primary',
    background_color: '#12284B',
    theme_color: '#12284B',
    lang: 'en-IN',
    dir: 'ltr',
    categories: ['education', 'productivity'],
    icons: [
      {
        src: '/pwa/staff-icon-192.png?v=1',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa/staff-icon-512.png?v=1',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa/staff-icon-maskable-512.png?v=1',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'HM Dashboard',
        short_name: 'Dashboard',
        url: '/staff-portal/dashboard?source=staff-pwa',
        icons: [
          {
            src: '/pwa/staff-icon-192.png?v=1',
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
