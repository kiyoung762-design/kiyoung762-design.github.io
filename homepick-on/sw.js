/* 홈픽ON 서비스 워커 — 앱 껍데기(HTML·CSS·JS·데이터·아이콘)만 프리캐시한다.
   외부 CDN(images.unsplash.com · fonts.googleapis.com)은 가로채지 않고 브라우저가 직접 불러온다.
   · install  — 껍데기만 파일별 독립 저장(하나 실패해도 설치 진행) + skipWaiting
   · activate — 구버전 homepickon-* 캐시 삭제 + clients.claim + 구버전 기기 새로고침
   · fetch    — HTML·.js·.css·.json·/data/ → 네트워크 우선(실패 시 캐시)
               그 밖의 같은 오리진 정적 파일 → 캐시 우선(없으면 네트워크)
   찜 목록은 이 기기의 localStorage에만 저장된다. */
const CACHE = 'homepickon-shell-v1';
const FILES = [
  './',
  './index.html',
  './css/app.css?v=1',
  './js/app.js?v=1',
  './data/items.json',
  './manifest.json',
  './privacy.html',
  './og-cover.jpg',
  './icons/favicon-32.png',
  './icons/favicon.png',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192-maskable.png',
  './icons/icon-512-maskable.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map(async (f) => {
      try {
        const res = await fetch(new Request(f, { cache: 'reload' }));
        if (res && res.ok) await cache.put(f, res.clone());
      } catch (err) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const oldShell = keys.filter((k) => k.indexOf('homepickon-') === 0 && k !== CACHE);
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
    if (oldShell.length) {
      const cls = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      cls.forEach((c) => { try { c.navigate(c.url); } catch (err) {} });
    }
  })());
});

function networkFirst(req) {
  return fetch(req).then((res) => {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 외부 CDN(images.unsplash.com · fonts.googleapis.com 등)은 SW가 건드리지 않는다
  if (url.origin !== self.location.origin) return;

  // 1) HTML(문서 이동) → 네트워크 우선, 실패 시 캐시된 index.html
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 2) 앱 코드·데이터(.js .css .json) → 네트워크 우선(실패 시 캐시). ignoreSearch 금지!
  if (/\.(?:js|css|json)$/i.test(url.pathname) || url.pathname.indexOf('/data/') >= 0) {
    e.respondWith(networkFirst(req).catch(() => caches.match(req)));
    return;
  }

  // 3) 그 밖의 같은 오리진 정적 파일(아이콘·og 이미지 등) → 캐시 우선, 없으면 네트워크
  e.respondWith(caches.match(req).then((hit) => hit || networkFirst(req)));
});
