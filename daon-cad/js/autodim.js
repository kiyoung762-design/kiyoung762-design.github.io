/* =====================================================================
   다온스페이스 — v3.0 📏 자동 치수 기입 (선택/전체 외곽 치수선 자동 생성 · 단위 mm)
   - 선택 객체(사각형·벽체·외곽선·블록)가 있으면 선택만, 없으면 도면 전체 기준
   - 하단: 외곽 세그먼트 치수(체인) + 전체 치수 / 상단·좌측·우측: 외곽 전체 치수
   - 이미 같은 치수가 있으면 중복 생성하지 않음. 반환값은 dim 초안 배열(호출 측이 addEntity)
   ===================================================================== */
import { ebbox } from './dxf.js';
import { blockBBox } from './blocks.js';

const DIM_LAYER = '치수';

function bboxOf(e) {
  if (e.type === 'block') return blockBBox(e);
  if (e.type === 'hatch') {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of e.pts || []) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    return Number.isFinite(x0) ? { x0, y0, x1, y1 } : null;
  }
  return ebbox(e);
}

/* 고유 좌표값(1mm 반올림 후 ±tol 병합) */
function uniqueSorted(vals, tol = 2) {
  vals.sort((a, b) => a - b);
  const out = [];
  for (const v of vals) {
    if (!out.length || Math.abs(v - out[out.length - 1]) > tol) out.push(v);
  }
  return out;
}

export function autoDimDrafts(entities, selIds, dimTextH) {
  const baseH = dimTextH || 180;
  const usable = entities.filter(e => e && e.type && e.type !== 'dim' && e.type !== 'text' && e.layer !== '치수');
  const scope = selIds && selIds.size ? usable.filter(e => selIds.has(e.id)) : usable;
  const shapes = [];
  for (const e of scope) {
    const bb = bboxOf(e);
    if (bb) shapes.push({ e, bb });
  }
  if (!shapes.length) return { drafts: [], count: 0 };

  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (const s of shapes) { bx0 = Math.min(bx0, s.bb.x0); by0 = Math.min(by0, s.bb.y0); bx1 = Math.max(bx1, s.bb.x1); by1 = Math.max(by1, s.bb.y1); }

  // 체인 치수 후보 좌표: 닫힌 폴리라인·원·블록의 외곽 변
  const xsRaw = [bx0, bx1], ysRaw = [by0, by1];
  for (const s of shapes) {
    const e = s.e;
    if ((e.type === 'poly' && e.closed) || e.type === 'block' || e.type === 'circle') {
      xsRaw.push(s.bb.x0, s.bb.x1); ysRaw.push(s.bb.y0, s.bb.y1);
    }
  }
  const xs = uniqueSorted(xsRaw, 2);
  const ys = uniqueSorted(ysRaw, 2);

  const nearOff = Math.max(300, Math.round(baseH * 2.4 / 10) * 10);
  const farOff = nearOff + Math.max(420, Math.round(baseH * 3.0 / 10) * 10);
  const drafts = [];
  const mk = (x1, y1, x2, y2, off) => drafts.push({
    type: 'dim', layer: DIM_LAYER, color: null, lw: null, x1, y1, x2, y2, off, text: null, h: baseH
  });

  // 하단 체인 (x가 너무 많으면 생략)
  if (xs.length >= 2 && xs.length <= 26) {
    for (let i = 0; i + 1 < xs.length; i++) if (xs[i + 1] - xs[i] > 1) mk(xs[i], by0, xs[i + 1], by0, -nearOff);
  }
  // 좌측 체인
  if (ys.length >= 2 && ys.length <= 26) {
    for (let i = 0; i + 1 < ys.length; i++) if (ys[i + 1] - ys[i] > 1) mk(bx0, ys[i], bx0, ys[i + 1], nearOff);
  }
  // 외곽 전체 치수 (하단·상단·좌측·우측)
  if (bx1 - bx0 > 1) {
    mk(bx0, by0, bx1, by0, -farOff);
    mk(bx0, by1, bx1, by1, nearOff);
  }
  if (by1 - by0 > 1) {
    mk(bx0, by0, bx0, by1, farOff);
    mk(bx1, by0, bx1, by1, -nearOff);
  }

  // 기존 치수와 중복 제거
  const existing = entities.filter(e => e.type === 'dim');
  const same = (a, b) => Math.abs(a - b) <= 2;
  const out = drafts.filter(d => !existing.some(e =>
    same(e.x1, d.x1) && same(e.y1, d.y1) && same(e.x2, d.x2) && same(e.y2, d.y2) && same(e.off || 0, d.off || 0)
  ));
  return { drafts: out, count: out.length, bbox: { x0: bx0, y0: by0, x1: bx1, y1: by1 } };
}
