/* 전국유소년농구대회 service worker — network-first (HTML·CSS·JS·data) / cache-first (이미지 등 정적 자산) + offline fallback
   courton-v17: 2027-01-02 하단 푸터 f-links(대한민국농구협회·농구쌤 옆)에 작은 「DAONSOFT 다른 앱」 링크 버튼 추가(apps.html · 새 탭 · noopener noreferrer) · ?v=20270102v17 · 자사 앱 추천 카드 제거(v16) 유지
   courton-v16: 2027-01-02 자사 앱 추천 카드 전면 제거 — 농구쌤·다온TV·오늘도 심장 ON·다온소프트 추천 박스(대회 피드·우승경기 영상 피드·전력분석·협회허브·농구쌤 자매앱 카드) 삭제 · house.apps=[] · admob.enabled=false 면 슬롯 미표시(빈 자리 0) · AdMob 전환 시 같은 자리에 광고 유닛 · ?v=20270102v16 · 쿠팡 준비물 스트립·4탭·하단 AdMob 배너 유지
   courton-v15: 2027-01-02 앱 업데이트 안내 표준 — js/daon-update.js?v=20270102a + version.json(latestVersion 1.0.0 · com.daonsoft.courton) · version.json은 캐시하지 않고 네트워크에서 새로 읽는다
   courton-v14: 2027-01-01 구글 플레이 5호 앱 출시 준비 — privacy.html 최신 양식(AdMob 하단 배너 고지 5항 · 쿠팡 파트너스 AF1925764 · 비공식 안내 · 이메일 최소 표기 · 시행일 2027-01-01)으로 갱신 · 데이터·기능 변화 없음(courton-v13과 동일)
   courton-v13: 2026-12-31 접수 알림 점검 반영 — 제천 2027 12/30 KBA 공지 수정(신청 방법·참가자격) · 창원 동계 접수중 · 은평구협회장배 오늘 마감 · KYSDF 20팀 확정 · v12 네이티브 준비물 스트립·추천 슬롯·v11 전력분석 잠금·영상 165편 유지 · ?v=20261231v13 버전 쿼리 · network-first 유지 · 오프닝 /assets/opening/ 캐시 제외 유지 */
const VER = 'courton-v17';
const ASSET_VER = '20270102v17';
const SHELL = [
  './', './index.html',
  './css/style.css?v=' + ASSET_VER, './js/ads-config.js?v=' + ASSET_VER, './js/app.js?v=' + ASSET_VER, './js/daon-update.js?v=20270102a',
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
  if (/\/version\.json$/i.test(url.pathname)) return; // 앱 업데이트 안내 기준: 캐시하지 않고 항상 네트워크에서 새로 읽는다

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
