/* 다온TV 서비스 워커 — network-first (daontv-v3)
 * 같은 출처의 HTML·스크립트·카탈로그 JSON 은 항상 네트워크를 먼저 확인하고,
 * 성공하면 캐시에 복사본을 둔다. 오프라인일 때만 캐시를 사용한다.
 * 썸네일(/thumbs/)과 외부(유튜브·쿠팡) 요청은 가로채지 않는다.
 */
const CACHE = 'daontv-v3';
const CORE = ['./', './index.html', './manifest.json', './privacy.html', './data/catalog.json'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.all(
      CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => null))
    ))
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/thumbs/') !== -1) return; // 썸네일은 브라우저 캐시에 맡김
  if (url.pathname.indexOf('/assets/video/') !== -1) return; // 표지 영상·포스터는 프리캐시 제외, Range 206 스트리밍 보존

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
