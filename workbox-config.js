// The service worker, generated from dist/ after `expo export` (npm run build:web).
// It keeps the app's files on the phone so the installed app opens with no connection.
// Pages go to the network first, so a deploy still shows on the next launch with a connection.
// Firestore, Auth and search requests match no rule and always use the network
// (Firestore keeps its own offline copy).
module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{js,css,html,ttf,png,svg,json,ico}'],
  globIgnores: ['sw.js', 'workbox-*.js', '404.html', 'startup/**'],
  swDest: 'dist/sw.js',
  // Bundles have hashed names already.
  dontCacheBustURLsMatching: /\/_expo\/static\//,
  maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
  skipWaiting: true,
  clientsClaim: true,
  cleanupOutdatedCaches: true,
  navigateFallback: null,
  runtimeCaching: [
    {
      urlPattern: ({ request }) => request.mode === 'navigate',
      handler: 'NetworkFirst',
      options: { cacheName: 'pages', networkTimeoutSeconds: 3, precacheFallback: { fallbackURL: '/index.html' } },
    },
    {
      urlPattern: /^https:\/\/(books\.google\.com|books\.googleusercontent\.com|covers\.openlibrary\.org)\//,
      handler: 'CacheFirst',
      options: {
        cacheName: 'covers',
        expiration: { maxEntries: 300, maxAgeSeconds: 365 * 24 * 60 * 60 },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
  ],
};
