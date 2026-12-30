/* =====================================================================
   도면ON v4.0 — 플롯(PLOT) · 인쇄 설정 렌더러
   - 용지 A4 / A3 / A2 / A1 · 방향 가로/세로 · 축척 1:1 ~ 1:200 / 맞춤
   - 흑백(CTB) vs 컬러 · 영역 전체 / 윈도우(지정 영역)
   - 도면 → 흰 종이 캔버스 렌더 (PDF 는 sheet.js buildPdfFromJpeg 재사용)
   - 외부 의존성 0
   ===================================================================== */

export const PLOT_PAPER = {
  A4: { w: 297, h: 210, name: 'A4 · 297×210' },
  A3: { w: 420, h: 297, name: 'A3 · 420×297' },
  A2: { w: 594, h: 420, name: 'A2 · 594×420' },
  A1: { w: 841, h: 594, name: 'A1 · 841×594' }
};
export const PLOT_SCALES = [
  { v: 'fit', label: '맞춤 (자동)' },
  { v: '1', label: '1:1' }, { v: '2', label: '1:2' }, { v: '5', label: '1:5' }, { v: '10', label: '1:10' },
  { v: '20', label: '1:20' }, { v: '50', label: '1:50' }, { v: '100', label: '1:100' }, { v: '200', label: '1:200' }
];

const PAD_MM = 10; // 종이 여백(mm)

function bboxOf(entities) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const e of entities) {
    const b = ebboxLite(e);
    if (!b) continue;
    x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1);
  }
  if (!Number.isFinite(x0)) return null;
  return { x0, y0, x1, y1 };
}

/* plot.js 는 dxf.js 의 ebbox 를 직접 import 하지 않는다(순환 방지) — env.bboxOf 로 주입 */
let ebboxLite = () => null;
export function setPlotBBoxFn(fn) { ebboxLite = fn; }

export function plotLayout(entities, opts) {
  const paper = PLOT_PAPER[opts.paper] || PLOT_PAPER.A3;
  const portrait = opts.orient === 'portrait';
  const pw = portrait ? Math.min(paper.w, paper.h) : Math.max(paper.w, paper.h);
  const ph = portrait ? Math.max(paper.w, paper.h) : Math.min(paper.w, paper.h);
  const area = { x0: PAD_MM, y0: PAD_MM, x1: pw - PAD_MM, y1: ph - PAD_MM };
  const availW = area.x1 - area.x0, availH = area.y1 - area.y0;
  let bb = null;
  if (opts.area === 'window' && opts.win) bb = { ...opts.win };
  else bb = bboxOf(entities);
  let ratio = 1, custom = false, fits = true;
  if (bb) {
    const bw = Math.max(bb.x1 - bb.x0, 0.001), bh = Math.max(bb.y1 - bb.y0, 0.001);
    if (opts.scale === 'fit' || opts.scale == null) {
      const fit = Math.max(bw / availW, bh / availH); // mm(종이)/mm(도면) → 축척 배율
      const std = [1, 2, 5, 10, 20, 30, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000];
      ratio = std.find(r => r >= fit * 0.999) || Math.ceil(fit / 100) * 100;
      custom = true;
    } else {
      ratio = Math.max(0.01, parseFloat(opts.scale) || 1);
      fits = bw / ratio <= availW + 0.01 && bh / ratio <= availH + 0.01;
    }
  }
  const ratioLabel = '1:' + (Math.round(ratio * 100) / 100) + (custom && opts.scale === 'fit' ? ' (맞춤)' : '');
  return { pw, ph, area, availW, availH, bbox: bb, ratio, ratioLabel, fits, pad: PAD_MM };
}

/* 흰 종이 캔버스에 도면 렌더.
   env: { pxPerMm, drawEntity(e, g, v, colOverride), entities } */
export function renderPlot(canvas, entities, opts, env) {
  const L = plotLayout(entities, opts);
  const pxPerMm = env.pxPerMm;
  const cw = Math.max(1, Math.round(L.pw * pxPerMm)), ch = Math.max(1, Math.round(L.ph * pxPerMm));
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, cw, ch);
  const M = (v) => v * pxPerMm;

  // 종이 테두리 (얇은 실선)
  g.strokeStyle = '#9aa4b2'; g.lineWidth = Math.max(1, M(0.2));
  g.strokeRect(M(4), M(4), M(L.pw - 8), M(L.ph - 8));

  if (!L.bbox) {
    g.fillStyle = '#7b8696'; g.font = `600 ${M(4.2)}px 'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('도면이 비어 있습니다 — 2D 화면에서 도면을 먼저 그려 주세요', M(L.pw / 2), M(L.ph / 2));
    return L;
  }

  // 도면 영역 클립
  g.save();
  g.beginPath(); g.rect(M(L.area.x0), M(L.area.y0), M(L.availW), M(L.availH)); g.clip();
  const bb = L.bbox;
  const bcx = (bb.x0 + bb.x1) / 2, bcy = (bb.y0 + bb.y1) / 2;
  const pcx = (L.area.x0 + L.area.x1) / 2, pcy = (L.area.y0 + L.area.y1) / 2;
  const s = pxPerMm / L.ratio;
  const v = { scale: s, tx: pxPerMm * (pcx - bcx / L.ratio), ty: pxPerMm * (pcy + bcy / L.ratio) };
  for (const e of entities) env.drawEntity(e, g, v, opts.mono ? '#1a1a1a' : null);
  g.restore();

  // 축척·용지 캡션 (하단 여백)
  g.fillStyle = '#5d6878'; g.font = `600 ${M(2.4)}px 'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif`;
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText(`${opts.paper || 'A3'} ${opts.orient === 'portrait' ? '세로' : '가로'} · 축척 ${L.ratioLabel} · ${opts.mono ? '흑백(CTB)' : '컬러'}${opts.area === 'window' ? ' · 윈도우 영역' : ''}`, M(6), M(L.ph - 3.2));
  g.textAlign = 'right';
  g.fillText('도면ON', M(L.pw - 6), M(L.ph - 3.2));

  if (!L.fits) {
    g.fillStyle = '#b23a2e'; g.textAlign = 'center';
    g.font = `700 ${M(2.8)}px 'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif`;
    g.fillText('※ 현재 축척에서 도면 일부가 용지를 벗어납니다 — 맞춤 축척을 권장합니다', M(L.pw / 2), M(L.area.y0 + 4));
  }
  return L;
}
