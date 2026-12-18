/* 에어패스 필터찾기 서비스워커 — 앱 껍데기는 캐시 우선, 데이터(JSON)는 네트워크 우선 */
const SHELL = 'airpass-shell-v7'; // v7: 관리자 지도 마커(Leaflet 지연 로드)·기사님 배정표 복사·에어컨 교체 상담·1년 단위 관리
const DATA = 'airpass-data-v5';
const SHELL_FILES = [
  './', './index.html', './css/app.css', './js/app.js', './pkl-auth.js', './vendor/qrcode.js', './manifest.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== SHELL && k !== DATA).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // firebase/gstatic 등 외부는 그대로

  // 데이터(JSON): 네트워크 우선, 실패하면 캐시
  if (url.pathname.includes('/data/')) {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-cache' });
        const cache = await caches.open(DATA);
        cache.put(req, fresh.clone());
        return fresh;
      } catch (err) {
        const hit = await caches.match(req);
        return hit || new Response('{}', { headers: { 'Content-Type': 'application/json' } });
      }
    })());
    return;
  }

  // 껍데기: 캐시 우선 + 뒤에서 갱신
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) {
      fetch(req).then((r) => { if (r && r.ok) caches.open(SHELL).then((c) => c.put(req, r)); }).catch(() => { });
      return hit;
    }
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) (await caches.open(SHELL)).put(req, fresh.clone());
      return fresh;
    } catch (err) {
      const fb = await caches.match('./index.html');
      return fb || Response.error();
    }
  })());
});
