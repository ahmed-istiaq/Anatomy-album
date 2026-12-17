// Keeps the 3D models on the device after the first download, so later visits load fast and offline-ish.
// Cache-first for big, rarely changing files. When you replace a model or rebuild Human Atlas with a new
// version, change CACHE below (v1 -> v2) so devices fetch the new files once.
const CACHE = 'av-assets-v1';
const CACHEABLE = [
  /\/models\/[^/]+\.(glb|json|bin|gz)$/,   // Basic models and the Human Atlas model chunks
  /\/human-atlas\/assets\//,               // Human Atlas JS/CSS (hashed file names)
  /\/vendor\/three\//                      // Three.js modules
];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('av-assets-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !CACHEABLE.some(re => re.test(url.pathname))) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && res.status === 200) cache.put(req, res.clone()).catch(() => {});   // quota full: just skip caching
    return res;
  })());
});
