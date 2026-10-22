import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Workspace packages ship TypeScript source and are transpiled by Next.
  transpilePackages: ['@fitness/config', '@fitness/theme', '@fitness/types', '@fitness/utils'],
};

export default nextConfig;
