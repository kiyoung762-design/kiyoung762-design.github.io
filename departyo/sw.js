/* departyo service worker — app shell cache + network-first data (v5: 2027-01-02 app update notice standard — js/daon-update.js?v=20270102a + version.json(latestVersion 1.0.0) · version.json always read from network, never cached · v4: 2027-01-01 Play release prep — AdMob bottom banner notice · hero badge wording · section header wrap fix for CJK/long titles) */
const VER = 'departyo-v5';
const SHELL = [
  './', './index.html', './css/style.css', './js/app.js', './js/map-art.js', './js/daon-update.js?v=20270102a', './manifest.json',
  './logo.svg', './hero-900.webp', './hero.webp',
  './assets/video/opening-jet.mp4', './assets/video/opening-poster.jpg',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png',
  './data/deals.json', './data/hubs.json', './data/rental.json', './data/checklist.json',
  './data/currencies.json', './data/emergency.json', './data/maps.json', './privacy.html'
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(VER).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VER).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Never touch external requests (official sites, weather & currency APIs)

  // Video & Range (partial) requests bypass the service worker cache — iOS Safari media (206 Partial Content)
  if (req.headers.has('range') || req.destination === 'video' || req.destination === 'audio' ||
      /\.(mp4|webm|m4a|mp3)(\?|$)/i.test(url.pathname)) return;

  if (/\/version\.json$/i.test(url.pathname)) return; // app update notice source: never cache

  const isData = url.pathname.indexOf('/data/') >= 0;
  if (isData) {
    // Data: network first, fall back to cache
    ev.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VER).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then((r) => r || Response.json({ error: 'offline' }, { status: 503 })))
    );
    return;
  }

  // Static assets: cache first → network → cache fallback
  ev.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(VER).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
