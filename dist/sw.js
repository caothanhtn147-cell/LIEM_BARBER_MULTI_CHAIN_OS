const CACHE_NAME = 'liem-heritage-shell-v7.5.0';
const MEDIA_CACHE_NAME = 'liem-heritage-media-v7.5.0';
const MAX_MEDIA_ENTRIES = 48;
const APP_SHELL = [
  '/',
  '/book',
  '/manifest.json',
  '/favicon.ico',
  '/icon-192.png',
  '/media/liem-crest.webp',
];

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const excess = keys.slice(0, keys.length - maxEntries);
  await Promise.all(excess.map((req) => cache.delete(req)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const allowed = new Set([CACHE_NAME, MEDIA_CACHE_NAME]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !allowed.has(k)).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never cache authenticated API or financial endpoints
  if (url.pathname.startsWith('/api/')) return;

  // Media assets: bounded LRU-style cache with eviction cap
  if (url.pathname.startsWith('/media/')) {
    event.respondWith(
      caches.open(MEDIA_CACHE_NAME).then((cache) =>
        cache.match(request).then((hit) => {
          if (hit) return hit;
          return fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              event.waitUntil(
                cache.put(request, copy).then(() => trimCache(MEDIA_CACHE_NAME, MAX_MEDIA_ENTRIES))
              );
            }
            return res;
          });
        })
      )
    );
    return;
  }

  // Immutable hashed bundles & fonts: cache-first
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/fonts/')) {
    event.respondWith(
      caches.match(request).then((hit) => {
        if (hit) return hit;
        return fetch(request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // Navigation requests: network-first with shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/'))
    );
  }
});
