/* 전국유소년농구대회 service worker — app shell + network-first data (courton-v6: 4차 클럽배 전수 발굴 320→355개 · 구단 유소년 클럽배·민간 농구교실 자체 대회·지역 클럽대항전 35개 추가 · 배경 농구공 워터마크·푸터 비공식 안내/수정요청 · 10초 오프닝 영상 유지) */
const VER = 'courton-v6';
const SHELL = [
  './', './index.html', './css/style.css', './js/app.js', './manifest.json', './logo.svg', './privacy.html',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png',
  './data/tournaments.json', './data/power.json', './data/hubs.json', './data/shop.json', './data/checklist.json', './data/meta.json'
];
self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(VER).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // external official sites / maps / coupang: never touched
  if (url.pathname.indexOf('/assets/opening/') >= 0) return; // 오프닝 영상·사운드(대용량·Range 요청): 캐시하지 않고 브라우저가 직접 스트리밍
  const isData = url.pathname.indexOf('/data/') >= 0;
  if (isData) {
    ev.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(VER).then((c) => c.put(req, copy)).catch(() => {}); return res; })
      .catch(() => caches.match(req).then((r) => r || Response.json({ error: 'offline' }, { status: 503 }))));
    return;
  }
  ev.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res && res.status === 200 && res.type === 'basic') { const copy = res.clone(); caches.open(VER).then((c) => c.put(req, copy)).catch(() => {}); }
    return res;
  }).catch(() => caches.match('./index.html'))));
});
