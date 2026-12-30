/* 다온공수 서비스 워커 — network-first (daongongsu-v2)
 * 같은 출처의 HTML·스크립트·스타일·아이콘은 항상 네트워크를 먼저 확인하고,
 * 성공하면 캐시에 사본을 둔다. 오프라인일 때만 캐시를 사용한다.
 * 첫 진입 10초 영상 표지(/assets/video/ 영상·포스터)는 프리캐시·런타임 캐시에서 제외하고
 * fetch 이벤트에서도 건너뛰어 Range(206) 스트리밍을 그대로 통과시킨다.
 */
const CACHE = 'daongongsu-v2';
const CORE = [
  './', './index.html', './css/app.css', './js/calc.js', './js/store.js', './js/app.js',
  './manifest.json', './privacy.html',
  './assets/icon.svg', './assets/icon-192.png', './assets/icon-512.png'
];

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
  /* 영상·포스터는 캐시하지 않고 네트워크로 바로 보낸다 (Range 206 요청 보존) */
  if (url.pathname.indexOf('/assets/video/') !== -1) return;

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
