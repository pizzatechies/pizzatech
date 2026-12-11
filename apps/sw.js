/* Offline support. Network first, so visitors always get the latest
   catalogue when online; the cached copy is used only when offline.
   Bump VERSION if you ever need to force every visitor to refetch. */
const VERSION = 'v1';
const CACHE = `pt-apps-${VERSION}`;
const SHELL = [
  './',
  'index.html',
  'assets/css/store.css',
  'assets/js/store.js',
  'assets/js/icons.js',
  'assets/js/config.js',
  'data/apps.json',
  'assets/img/logo.svg',
  'assets/img/favicon.svg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('pt-apps-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Leave app downloads (APKs and the like) to the browser; don't copy them into the cache.
  if (/\.(apk|aab|zip|exe|msi|dmg)$/i.test(new URL(req.url).pathname)) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())),
  );
});
