import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // @job1838/ui ships raw TSX source; contracts resolve to compiled dist.
  transpilePackages: ['@job1838/ui'],
  // Same-origin API proxy: browser → Next server → NestJS. API_URL is read at
  // server start (runtime env on Render), never exposed to the client bundle.
  async rewrites() {
    const api = process.env.API_URL ?? 'http://localhost:4000';
    return [{ source: '/api/v1/:path*', destination: `${api}/api/v1/:path*` }];
  },
};

export default withNextIntl(nextConfig);