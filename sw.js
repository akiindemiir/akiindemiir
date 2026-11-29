// Çevrimdışı oynama için basit önbellek
const CACHE = 'ebk-v2';
const FILES = [
  './', './index.html', './css/style.css', './manifest.webmanifest', './assets/icon.svg',
  './js/main.js', './js/render3d.js', './vendor/three.module.min.js', './js/game.js', './js/world.js', './js/render.js', './js/hud.js', './js/input.js',
  './js/audio.js', './js/icons.js', './js/config.js', './js/util.js', './js/rng.js', './js/story.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok && new URL(e.request.url).origin === location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
      }
      return res;
    }).catch(() => hit)),
  );
});
