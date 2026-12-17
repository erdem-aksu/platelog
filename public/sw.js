const CACHE_NAME = 'platelog-static-v4';

function getRootUrl() {
  return new URL('./', self.registration.scope).toString();
}

function getPrecacheUrls() {
  const scope = self.registration.scope;
  return [
    new URL('./manifest.json', scope).toString(),
    new URL('./icon.svg', scope).toString(),
    new URL('./icon-192.png', scope).toString(),
    new URL('./icon-512.png', scope).toString(),
  ];
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(getPrecacheUrls()))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')) return;

  const rootUrl = getRootUrl();
  const precacheSet = new Set(getPrecacheUrls());

  // Network-first so app updates stay fresh, falling back to cache when offline
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (
          res &&
          res.ok &&
          res.type === 'basic' &&
          (req.url === rootUrl ||
            precacheSet.has(req.url) ||
            url.pathname.includes('/assets/') ||
            url.pathname.includes('/_next/static/'))
        ) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          const fallback = await caches.match(rootUrl);
          if (fallback) return fallback;
        }
        const offlineText = /^tr\b/i.test(self.navigator.language || 'tr') ? 'Çevrimdışı' : 'Offline';
        return new Response(offlineText, {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      })
  );
});
