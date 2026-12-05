import type { Metadata, Viewport } from 'next';
import { NoticesAppSplash } from '@/components/notices/NoticesAppSplash';

export const metadata: Metadata = {
  manifest: '/notices/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'JV Notices',
  },
  icons: {
    apple: [{ url: '/pwa/notices-apple-180.png?v=2', sizes: '180x180', type: 'image/png' }],
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

export const viewport: Viewport = {
  themeColor: '#12284B',
};

export default function NoticesLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <NoticesAppSplash />
      {children}
    </>
  );
}
