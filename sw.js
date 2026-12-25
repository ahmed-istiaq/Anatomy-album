// Anatomy Album service worker.
// 1) Big, rarely changing files (3D models, Three.js) are cache-first, so they download once.
// 2) The app shell (HTML, CSS, JS, images) is network-first with a cache fallback, so the site opens offline
//    and a new deploy is always picked up when online.
// When you replace a model, change ASSETS (v1 -> v2). When you change the shell logic, change SHELL.
const ASSETS = 'av-assets-v1';
const SHELL = 'av-shell-v20';
const SHELL_MAX = 80;
const OFFLINE = 'offline.html';
const PRECACHE = ['./', 'index.html', OFFLINE, 'manifest.webmanifest', 'img/icon-192.png', 'img/icon-512.png', 'img/logo.png'];

const CACHEABLE = [
  /\/models\/[^/]+\.(glb|json|bin|gz)$/,   // Basic models and the Human Atlas model chunks
  /\/human-atlas\/assets\//,               // Human Atlas JS/CSS (hashed file names)
  /\/vendor\/three\//                      // Three.js modules
];
const SHELL_FILE = /\.(?:html|css|js|webp|png|jpe?g|svg|webmanifest)$/i;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await Promise.all(PRECACHE.map(u => c.add(u).catch(() => {})));   // one missing file must not block install
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) {
    if ((k.startsWith('av-assets-') && k !== ASSETS) || (k.startsWith('av-shell-') && k !== SHELL)) await caches.delete(k);
  }
  await self.clients.claim();
})()));

async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - SHELL_MAX; i++) await cache.delete(keys[i]);
}

// ----- New-video alerts (Web Push) -----
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'Anatomy Album', body: e.data ? e.data.text() : '' }; }
  const opts = { body: d.body || '', icon: 'img/icon-192.png', badge: 'img/icon-192.png', tag: d.tag || 'new-video', data: { url: d.url || './' }, renotify: true };
  if (d.image) opts.image = d.image;
  e.waitUntil(self.registration.showNotification(d.title || 'Anatomy Album', opts));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if (c.url.startsWith(self.registration.scope) && 'focus' in c) { await c.focus(); if ('navigate' in c) { try { await c.navigate(url); } catch (_) {} } return; } }
    await self.clients.openWindow(url);
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;   // video/PDF range requests go straight to network
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                     // Supabase, YouTube, fonts: never touched

  // Big static files: cache-first
  if (CACHEABLE.some(re => re.test(url.pathname))) {
    e.respondWith((async () => {
      const cache = await caches.open(ASSETS);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok && res.status === 200) cache.put(req, res.clone()).catch(() => {});   // quota full: skip
      return res;
    })());
    return;
  }

  // Page navigations: network-first, then cached index, then offline page
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(SHELL);
      try {
        const res = await fetch(req, { cache: 'no-cache' });   // always revalidate, so a new deploy shows at once
        if (res.ok) cache.put('index.html', res.clone()).catch(() => {});
        return res;
      } catch (_) {
        return (await cache.match('index.html')) || (await cache.match(OFFLINE)) || Response.error();
      }
    })());
    return;
  }

  // App shell files: network-first, cache fallback. Manuals/PDF are not cached here.
  if (SHELL_FILE.test(url.pathname) && !/\/(?:manuals|demo)\//.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(SHELL);
      try {
        const res = await fetch(req);
        if (res.ok && res.status === 200) { cache.put(req, res.clone()).then(() => trim(cache)).catch(() => {}); }
        return res;
      } catch (_) {
        const hit = await cache.match(req);
        if (hit) return hit;
        throw _;
      }
    })());
  }
});
