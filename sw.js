/* Jejak Kota — service worker: seluruh aplikasi tersimpan offline. Naikkan VERSION setiap rilis. */
const VERSION = 'jejak-kota-v25';
const CORE = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/logic.js', 'js/city3d.js', 'js/kit3d.js', 'js/landmarks3d.js', 'js/vendor/BufferGeometryUtils.js', 'js/app.js',
  'js/vendor/three.module.js', 'js/vendor/three.core.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // halaman: coba jaringan dulu supaya update cepat, jatuh ke cache saat offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const cp = r.clone(); caches.open(VERSION).then((c) => c.put('index.html', cp)); return r; }).catch(() => caches.match('index.html')));
    return;
  }
  // vendor three.js: cache dulu (besar, jarang berubah). Kode aplikasi (js/css/html): JARINGAN DULU supaya hasil push langsung terlihat, cache hanya untuk offline
  if (/\/vendor\//.test(req.url)) { e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); } return r; }))); return; }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); } return r; }).catch(() => caches.match(req, { ignoreSearch: true })));
});
