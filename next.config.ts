import type { NextConfig } from 'next';

if (!process.env.VERCEL && process.env.NODE_ENV === 'development') {
  void import('@opennextjs/cloudflare')
    .then((m) => m.initOpenNextCloudflareForDev())
    .catch(() => {});
}

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://*.supabase.co https://*.googleapis.com https://*.googleusercontent.com https://drive.google.com https://firebasestorage.googleapis.com https://img.youtube.com https://i.ytimg.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.googleapis.com https://apis.google.com https://accounts.google.com https://drive.google.com https://*.googleusercontent.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebasestorage.googleapis.com",
  "frame-src 'self' https://*.supabase.co https://*.firebaseapp.com https://accounts.google.com https://www.google.com https://maps.google.com https://drive.google.com https://docs.google.com https://firebasestorage.googleapis.com https://*.googleapis.com https://www.youtube.com https://www.youtube-nocookie.com blob:",
  "object-src 'self' https://*.supabase.co https://drive.google.com https://docs.google.com https://firebasestorage.googleapis.com https://*.googleapis.com blob:",
  "worker-src 'self'",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const pdfPreviewCsp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://*.googleapis.com https://*.googleusercontent.com https://firebasestorage.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self'",
  "object-src 'self' blob:",
  "base-uri 'self'",
  "frame-ancestors 'self'",
  'upgrade-insecure-requests',
].join('; ');

const nextConfig: NextConfig = {
  experimental: {
    turbopackFileSystemCacheForDev: false,
  },
  serverExternalPackages: [
    'firebase-admin',
    '@google-cloud/firestore',
    'google-gax',
    '@grpc/grpc-js',
  ],
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [53, 96, 128, 256, 360, 400],
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'drive.google.com',
      },
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/notices-sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
          {
            key: 'Service-Worker-Allowed',
            value: '/notices',
          },
        ],
      },
      {
        source: '/api/firebase/pdf/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: pdfPreviewCsp,
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      {
        source: '/((?!api/firebase/pdf/).*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: contentSecurityPolicy,
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: '/Default.aspx', destination: '/', permanent: true },
      { source: '/glance.aspx', destination: '/about', permanent: true },
      { source: '/vision.aspx', destination: '/about#vision', permanent: true },
      { source: '/facilities.aspx', destination: '/infrastructure', permanent: true },
      { source: '/hm.aspx', destination: '/about/headmaster', permanent: true },
      { source: '/faculty.aspx', destination: '/faculty', permanent: true },
      { source: '/admission.aspx', destination: '/admissions', permanent: true },
      { source: '/rules.aspx', destination: '/academics/rules', permanent: true },
      { source: '/toppers.aspx', destination: '/toppers', permanent: true },
      { source: '/topper.aspx', destination: '/toppers', permanent: true },
      { source: '/notice.aspx', destination: '/notices', permanent: true },
      { source: '/events.aspx', destination: '/events', permanent: true },
      { source: '/tender.aspx', destination: '/tenders', permanent: true },
      { source: '/gallery.aspx', destination: '/gallery', permanent: true },
      { source: '/activities.aspx', destination: '/activities', permanent: true },
      { source: '/alumni.aspx', destination: '/alumni', permanent: true },
      { source: '/membership.aspx', destination: '/alumni/membership', permanent: true },
      { source: '/contact.aspx', destination: '/contact', permanent: true },
      { source: '/:legacy(.*\\.aspx)', destination: '/', permanent: true },
    ];
  },
};

export default nextConfig;
