/* 떠나YO 서비스워커 — 앱 셸 캐시 + 데이터는 네트워크 우선 (v23: 2027-01-02 하단 푸터에 작은 「DAONSOFT 다른 앱」 링크 버튼 추가(apps.html · 새 탭 · noopener) · css/style.css?v=22 · v22: 2027-01-02 앱 업데이트 안내 표준 — js/daon-update.js?v=20270102a + version.json(latestVersion 1.0.0 · com.daonsoft.tteonayo) · version.json은 캐시하지 않고 네트워크에서 새로 읽는다 · v21: 2027-01-01 Android 앱 출시 준비 — privacy.html AdMob 배너 고지 추가 · 표지 문구 '광고 없이'→'실측 확인' 정정 · 특가 3,237건 유지) */
const VER = 'tteonayo-v23';
const SHELL = [
  './', './index.html', './css/style.css', './js/app.js', './js/aura.js', './js/map-art.js', './js/daon-update.js?v=20270102a', './manifest.json',
  './logo.svg', './hero-900.webp', './hero.webp',
  './assets/maps/osaka.webp', './assets/maps/tokyo.webp', './assets/maps/fukuoka.webp', './assets/maps/danang.webp',
  './assets/maps/bangkok.webp', './assets/maps/taipei.webp', './assets/maps/paris.webp', './assets/maps/jeju.webp',
  './vendor/leaflet/leaflet.js', './vendor/leaflet/leaflet.css',
  './assets/video/opening-jet.mp4', './assets/video/opening-poster.jpg', './assets/video/jet-flyby.mp3',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png',
  './data/deals.json', './data/hubs.json', './data/coupang.json', './data/rental.json', './data/checklist.json',
  './data/currencies.json', './data/emergency.json', './data/maps.json', './privacy.html'
];

self.addEventListener('install', (ev) => {
  /* 한 파일이 실패해도 나머지는 캐시되도록 개별 add (addAll은 전체 취소됨) */
  ev.waitUntil(
    caches.open(VER)
      .then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => false))))
      .then(() => self.skipWaiting())
  );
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
  if (url.origin !== location.origin) return; // 외부(공식 여행사·쿠팡·환율 API 등)는 건드리지 않음

  // 영상·Range(부분 요청)는 서비스워커 캐시를 우회 — iOS Safari 미디어 재생(206 Partial Content) 호환
  if (req.headers.has('range') || req.destination === 'video' || req.destination === 'audio' ||
      /\.(mp4|webm|m4a|mp3)(\?|$)/i.test(url.pathname)) return;

  // version.json(업데이트 안내 기준)은 캐시하지 않고 항상 네트워크에서 새로 읽는다
  if (/\/version\.json$/i.test(url.pathname)) return;

  const isData = url.pathname.indexOf('/data/') >= 0;
  if (isData) {
    // 데이터는 네트워크 우선, 실패하면 캐시
    ev.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VER).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then((r) => r || Response.json({ error: 'offline' }, { status: 503 })))
    );
    return;
  }

  // 정적 자원: 캐시 우선 → 없으면 네트워크 → 실패 시 캐시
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
