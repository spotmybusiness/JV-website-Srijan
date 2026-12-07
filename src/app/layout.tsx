import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { Noto_Sans_Bengali, Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { PreferencesProvider } from '@/components/providers/PreferencesProvider';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { SiteTopChrome } from '@/components/layout/SiteTopChrome';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { getRollingTickerNotices, getUrgentAlertConfig } from '@/lib/data/queries';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

const NoticePushWatcher = dynamic(() =>
  import('@/components/notifications/NoticePushWatcher').then((m) => m.NoticePushWatcher)
);

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-playfair',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ['bengali'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-bengali',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://jadavpurvidyapith.ac.in'),
  title: {
    default: 'Jadavpur Vidyapith (Estd. 1957) • Official Portal & Campus Tour',
    template: '%s | Jadavpur Vidyapith',
  },
  description:
    'Jadavpur Vidyapith, Kolkata (Estd. 1957) — Govt.-Sponsored Co-Ed Higher Secondary School offering Bengali & English Medium education (Classes V–XII).',
  openGraph: {
    title: 'Jadavpur Vidyapith (Estd. 1957) • Kolkata',
    description:
      'Govt.-Sponsored Co-Ed Higher Secondary School (Bengali & English Medium). Explore our campus tour, events, board toppers, and official notices portal.',
    url: 'https://jadavpurvidyapith.ac.in',
    siteName: 'Jadavpur Vidyapith',
    locale: 'en_IN',
    type: 'website',
    images: ['/images/Jadavpur_Vidyapith_Logo.jpg'],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [urgentAlert, tickerNotices] = await Promise.all([
    getUrgentAlertConfig(),
    getRollingTickerNotices(),
  ]);
  const usingSeedFallback = !isFirebaseAdminConfigured();

  return (
    <html
      lang="en"
      data-font-scale="md"
      data-high-contrast="false"
      className={`${playfair.variable} ${jakarta.variable} ${notoBengali.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-white text-[#12284B]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[#0055A0] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
        >
          Skip to main content
        </a>
        <PreferencesProvider>
          <MotionProvider>
            <SiteTopChrome urgentAlert={urgentAlert} tickerNotices={tickerNotices} />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <SiteFooter usingSeedFallback={usingSeedFallback} />
            <NoticePushWatcher />
          </MotionProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
