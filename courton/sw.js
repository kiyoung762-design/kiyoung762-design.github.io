/* 전국유소년농구대회 service worker — network-first (HTML·CSS·JS·data) / cache-first (이미지 등 정적 자산) + offline fallback
   courton-v13: 2026-12-31 접수 알림 점검 반영 — 제천 2027 12/30 KBA 공지 수정(신청 방법·참가자격) · 창원 동계 접수중 · 은평구협회장배 오늘 마감 · KYSDF 20팀 확정 · v12 네이티브 준비물 스트립·추천 슬롯·v11 전력분석 잠금·영상 165편 유지 · ?v=20261231v13 버전 쿼리 · network-first 유지 · 오프닝 /assets/opening/ 캐시 제외 유지 */
const VER = 'courton-v13';
const ASSET_VER = '20261231v13';
const SHELL = [
  './', './index.html',
  './css/style.css?v=' + ASSET_VER, './js/ads-config.js?v=' + ASSET_VER, './js/app.js?v=' + ASSET_VER,
  './manifest.json', './logo.svg', './privacy.html',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png',
  './data/tournaments.json', './data/power.json', './data/hubs.json', './data/shop.json', './data/checklist.json', './data/meta.json', './data/finals-videos.json', './data/gear.json'
];
self.addEventListener('install', (ev) => {
  ev.waitUntil(
    caches.open(VER)
      .then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
function putCache(url, res) {
  if (res && res.status === 200 && (res.type === 'basic' || res.type === 'cors')) {
    const copy = res.clone();
    caches.open(VER).then((c) => c.put(url, copy)).catch(() => {});
  }
}
function networkFirst(ev, req, url, offlineFallback) {
  ev.respondWith(
    fetch(req).then((res) => { putCache(url.href, res); return res; })
      .catch(() => caches.match(req, { ignoreSearch: false }).then((r) => r || offlineFallback()))
  );
}
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // external official sites / maps / coupang: never touched
  if (url.pathname.indexOf('/assets/opening/') >= 0) return; // 오프닝 영상·사운드(대용량·Range 요청): 캐시하지 않고 브라우저가 직접 스트리밍

  const isData = url.pathname.indexOf('/data/') >= 0;
  const isNav = req.mode === 'navigate';
  const isHtml = /\.html?$/i.test(url.pathname) || /\/$/.test(url.pathname);
  const isAssetText = /\.(?:css|js|mjs)$/i.test(url.pathname);

  if (isData) {
    networkFirst(ev, req, url, () => Response.json({ error: 'offline' }, { status: 503 }));
    return;
  }
  if (isNav || isHtml) {
    networkFirst(ev, req, url, () => caches.match('./index.html').then((r) => r || caches.match('./')));
    return;
  }
  if (isAssetText) {
    networkFirst(ev, req, url, () => {
      /* 쿼리 버전이 바뀐 경우에도 같은 경로의 캐시본으로 폴백 */
      const bare = url.origin + url.pathname;
      return caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match(bare) || Response.error());
    });
    return;
  }
  /* 그 외 정적 자산(아이콘·로고·매니페스트·이미지): cache-first */
  ev.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    putCache(url.href, res);
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })).then((r) => r || Response.error())));
});
