// 'version' and 'files' are prepended by scripts/build-offline.js.
const scope = new URL(self.registration.scope);
const prefix = 'guitar-path:' + scope.pathname + ':';
const cacheName = prefix + version;
const assets = new Set(files.map((path) => new URL(path, scope).href));

self.addEventListener('install', (event) => {
  // addAll is atomic. Keep the active edition if any part of the next one is missing.
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll([...assets].map((url) => new Request(url, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  // Let open tabs finish practicing before retiring their edition.
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith(prefix) && k !== cacheName).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (
    request.mode === 'navigate' &&
    (url.pathname === scope.pathname || url.pathname === scope.pathname + 'index.html')
  ) {
    url.pathname = scope.pathname + 'index.html';
    url.search = '';
    url.hash = '';
  }
  if (!assets.has(url.href)) return;
  event.respondWith(caches.match(url.href, { cacheName }).then((hit) => hit || fetch(request)));
});
