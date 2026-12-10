import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  manifest: '/staff-portal/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'HM Console',
  },
  icons: {
    apple: [{ url: '/pwa/staff-apple-180.png?v=1', sizes: '180x180', type: 'image/png' }],
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

export const viewport: Viewport = {
  themeColor: '#12284B',
};

export default function StaffPortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
