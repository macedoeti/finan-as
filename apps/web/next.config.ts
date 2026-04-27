import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@acme/ui', '@acme/types', '@acme/utils'],
};

export default nextConfig;
