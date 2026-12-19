// Cache the public entry and the authenticated ciphertext only. Never cache navigation URLs.
const base = new URL('./', self.location.href);
const prefix = 'manyouji:pages:' + base.pathname + ':';
const cacheName = prefix + '7233eb2dcb5808f8bd6a47d3f45b7cabbecf46dc2053426b35e2c8e1befa958f';
const page = new URL('index.html', base).href;
const icon = new URL('icon.png', base).href;
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(
        [page, icon].map((url) => new Request(url, { cache: 'reload', credentials: 'omit' }))
      );
      await self.skipWaiting();
    })()
  )
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(prefix) && name !== cacheName)
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  )
);
self.addEventListener('fetch', (event) => {
  const r = event.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin !== base.origin) return;
  if (r.mode === 'navigate' && [base.pathname, new URL(page).pathname].includes(url.pathname)) {
    event.respondWith(
      (async () => {
        const cached = await (await caches.open(cacheName)).match(page);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4000);
        try {
          const response = await fetch(r, { signal: controller.signal, cache: 'no-cache' });
          if (response.ok && !response.redirected) return response;
          if (!cached) return response;
        } catch {
        } finally {
          clearTimeout(timeout);
        }
        return cached || Response.error();
      })()
    );
  } else if (url.href === icon)
    event.respondWith(caches.open(cacheName).then(async (cache) => (await cache.match(icon)) || fetch(r)));
});
