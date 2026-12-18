/* 단지ON 서비스 워커 — 앱 껍데기를 캐시해 오프라인에서도 열린다.
   단지 자료는 Firestore 실시간 구독으로 불러온다. */
const CACHE = 'apton-shell-v1';
const FILES = [
  './',
  './index.html',
  './css/app.css?v=1',
  './js/cloud.js?v=1',
  './js/seed.js?v=1',
  './js/app.js?v=1',
  './vendor/qrcode.js',
  './pkl-rate.js?v=1',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()).catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 폰트·Firestore·방문자 카운터 등 외부 요청은 그대로

  // 페이지 이동은 네트워크 우선(새 버전 바로 반영) → 실패 시 캐시
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) (await caches.open(CACHE)).put(req, fresh.clone());
        return fresh;
      } catch (err) {
        return (await caches.match(req)) || (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  // 정적 자산: 캐시 우선 + 뒤에서 조용히 갱신
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) {
      fetch(req).then((r) => { if (r && r.ok) caches.open(CACHE).then((c) => c.put(req, r)); }).catch(() => { });
      return hit;
    }
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) (await caches.open(CACHE)).put(req, fresh.clone());
      return fresh;
    } catch (err) {
      return Response.error();
    }
  })());
});
