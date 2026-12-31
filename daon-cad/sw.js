/* 도면ON 서비스 워커 — network-first (domyeonon-v4-1)
 * 같은 출처의 HTML·스크립트·스타일·아이콘은 항상 네트워크를 먼저 확인하고,
 * 성공하면 캐시에 복사본을 둔다. 오프라인일 때만 캐시를 사용한다.
 * DWG 변환 WASM·PDF 렌더러(대용량)는 첫 사용 시 런타임 캐시에만 담는다.
 * 첫 진입 영상 표지(/assets/video/)는 프리캐시 제외, fetch 바이패스(Range 206 스트리밍 보존).
 */
const CACHE = 'domyeonon-v4-1';
const CORE = [
  './', './index.html', './css/app.css', './js/app.js', './js/dxf.js', './js/samples.js', './js/view3d.js',
  './js/geom.js', './js/blocks.js', './js/sheet.js', './js/spatial.js', './js/commands.js',
  './js/mep.js', './js/estimate.js', './js/diff.js', './js/hatch.js', './js/autodim.js', './js/share.js', './js/qr.js',
  './js/linetypes.js', './js/snapx.js', './js/dimx.js', './js/editx.js', './js/plot.js', './js/autodesign.js',
  './vendor/qrcode/qrcode.js',
  './manifest.json', './privacy.html', './assets/icon.svg', './assets/icon-192.png', './assets/icon-512.png'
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
