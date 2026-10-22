import type { NextConfig } from 'next';

// Baseline security headers (Packet 004 Phase 4 — configuration only, no CSP
// redesign of the app). Applied to every route.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Workspace packages ship TypeScript source and are transpiled by Next.
  transpilePackages: ['@fitness/config', '@fitness/theme', '@fitness/types', '@fitness/utils'],
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
