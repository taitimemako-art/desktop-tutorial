// Serve from cache at once (works offline), and refresh the cache for the next launch.
const PREFIX = 'money-tracker-', CACHE = PREFIX + 'v6', OCR = PREFIX + 'ocr-7.0.0';
const FILES = ['./', 'style.css', 'app.js', 'pets.js', 'receipt.js', 'manifest.webmanifest',
  'fonts/mali-thai-400-normal.woff2', 'fonts/mali-thai-600-normal.woff2', 'fonts/mali-latin-400-normal.woff2', 'fonts/mali-latin-600-normal.woff2',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE && k !== OCR).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? self.registration.scope : e.request.url;
  // The receipt reader is large and its folder name carries its version: fetch once, on first use.
  if (key.startsWith(self.registration.scope + 'ocr/')) {
    e.respondWith(caches.open(OCR).then(async c => {
      const hit = await c.match(key);
      if (hit) return hit;
      const r = await fetch(key);
      if (r.ok) await c.put(key, r.clone()).catch(() => {});
      return r;
    }));
    return;
  }
  const fresh = fetch(key, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fresh));
});
