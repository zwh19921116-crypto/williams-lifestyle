// Network first, so updates show up straight away. The saved copy is used offline.
const CACHE = 'lifestyle-v13';
const FILES = ['./', 'index.html', 'styles.css', 'plan.js', 'meals.js', 'moves.js', 'app.js', 'cloud.js', 'manifest.webmanifest', 'trainer.bin', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  // Sign-in, saved data and private files always go straight to the server.
  if (/^(api|auth|login|logout)/.test(e.request.url.slice(self.registration.scope.length))) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
