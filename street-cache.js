// Only immutable opening assets use cache-first. Pages and saves stay independent.
const directory = new URL('assets/opening-v1/', self.registration.scope).href;
const cacheName = 'huolang-opening-v1';

// Reuse the HTTP cache to seed the next visit after first registration.
self.addEventListener('install', event => {
  const files = ['day-0.webp', 'preview.webp', 'hand.woff2'];
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(file => new Request(directory + file, { cache: 'force-cache' })))
  ).catch(() => {}));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(directory)) return;
  event.respondWith((async () => {
    const cached = await caches.match(request, { cacheName }).catch(() => null);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(cacheName).then(cache => cache.put(request, copy)).catch(() => {}));
    }
    return response;
  })());
});
