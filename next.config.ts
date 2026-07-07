import type { NextConfig } from 'next';

/**
 * Security response headers applied to every route.
 * NOTE: A full CSP `script-src`/`connect-src` allowlist should be tuned in
 * staging against Clerk, Paystack, PostHog and Supabase before enabling — the
 * conservative directives below (frame-ancestors/object-src/base-uri) close
 * clickjacking and base-tag injection without risking third-party breakage.
 */
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: [
      // Deliberately NOT setting default-src so third-party scripts/XHR
      // (Clerk, Paystack, PostHog, Supabase, YouTube) keep working. These
      // directives don't inherit from default-src, so they apply on their own.
      "frame-ancestors 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      'upgrade-insecure-requests',
    ].join('; '),
  },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'kohlegvunumiwxbhfbwb.supabase.co' },
      { protocol: 'https', hostname: 'img.clerk.com' },
      { protocol: 'https', hostname: 'nowpayments.io' },
    ],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
