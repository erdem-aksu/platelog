import type { NextConfig } from 'next';

const isBrowserExport = process.env.NEXT_PUBLIC_STORAGE_MODE === 'browser';
const rawBasePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').trim();
const basePath = rawBasePath && rawBasePath !== '/' ? rawBasePath.replace(/\/+$/, '') : '';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
  },
];

const nextConfig: NextConfig = {
  agentRules: false,
  ...(isBrowserExport
    ? {
        output: 'export' as const,
        trailingSlash: true,
        ...(basePath ? { basePath, assetPrefix: basePath } : {}),
      }
    : process.env.NEXT_STANDALONE === '1'
      ? { output: 'standalone' as const }
      : {}),
  experimental: {
    agentUpgrade: false,
    proxyClientMaxBodySize: '55mb',
  },
  serverExternalPackages: ['node:sqlite'],
  allowedDevOrigins: ['localhost', '127.0.0.1', '*.local', '*.ts.net'],
  images: {
    unoptimized: true,
  },
  ...(!isBrowserExport
    ? {
        async headers() {
          return [
            { source: '/(.*)', headers: securityHeaders },
            {
              source: '/manifest.json',
              headers: [
                { key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' },
                { key: 'Cache-Control', value: 'no-cache' },
              ],
            },
            {
              source: '/sw.js',
              headers: [
                { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
                { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
                { key: 'Service-Worker-Allowed', value: '/' },
              ],
            },
          ];
        },
      }
    : {}),
};

export default nextConfig;
