const api = new URL(process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.zexy.live');

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['192.168.*.*'], // phones on the same Wi-Fi during development
  headers: async () => [{
    source: '/:path*',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ],
  }],
  async redirects() {
    return [
      { source: '/feed', destination: '/creators', permanent: false },
      // Old links and bookmarks
      { source: '/chats/:path*', destination: '/messages/:path*', permanent: false },
    ];
  },
  // Strict Mode remounts <Router> in dev; Next 14 clears a module-level `initialParallelRoutes`
  // map on first mount, so the remount can crash with:
  // "Cannot read properties of null (reading 'get')" in fillLazyItemsTillLeafWithHead.
  // Re-enable after upgrading to a Next release that fixes this (see vercel/next.js #67730 / #75360).
  reactStrictMode: false,
  images: {
    // Smallest first: browsers that support AVIF get it, else WebP.
    formats: ['image/avif', 'image/webp'],
    // Optimized variants are keyed by URL; media files never change in place, so cache for a day.
    minimumCacheTTL: 86400,
    // The local API is on a private address, which Next refuses to fetch images from by default
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== 'production',
    // Only our own API and Google profile photos: an open list lets anyone use this server to resize any image
    remotePatterns: [
      { protocol: api.protocol.slice(0, -1), hostname: api.hostname, port: api.port },
      { protocol: 'https', hostname: '*.googleusercontent.com' },
    ],
  },
  compress: true,
  poweredByHeader: false,
  // Production only: Turbopack (dev) rejects the `compiler` option even when it is a no-op.
  ...(process.env.NODE_ENV === 'production' && {
    compiler: { removeConsole: { exclude: ['error', 'warn'] } },
  }),
  // Each Font Awesome named import compiles to its own icon file instead of a ~1 MB pack index.
  modularizeImports: {
    '@fortawesome/free-solid-svg-icons': { transform: '@fortawesome/free-solid-svg-icons/{{member}}', skipDefaultConversion: true },
    '@fortawesome/free-regular-svg-icons': { transform: '@fortawesome/free-regular-svg-icons/{{member}}', skipDefaultConversion: true },
    '@fortawesome/free-brands-svg-icons': { transform: '@fortawesome/free-brands-svg-icons/{{member}}', skipDefaultConversion: true },
  },
  experimental: {
    // Client router cache: a visited page is reused on back/forward and re-visits instead of refetched.
    staleTimes: { dynamic: 60, static: 300 },
    optimizePackageImports: [
      'date-fns',
      '@tanstack/react-query',
      'axios',
      'sonner',
    ],
  },
};

export default nextConfig;
