/* =====================================================================
   도면ON v4.0 — 고급 치수 6종 기하 (반지름·지름·각도·지시선) + 스타일
   - advDimPrims(e, style): 렌더러(2D·도곽·플롯)·히트테스트·바운딩박스 공용 프리미티브
     prims: line · arc · arrow(촉) · text
   - 선형(DLI)·정렬(DAL)은 기존 dimGeom(dxf.js) 사용, 연쇄(DCO)는 선형을 이어 붙임
   - 외부 의존성 0 · 순수 함수
   ===================================================================== */

const rad = (d) => d * Math.PI / 180;
const deg = (r) => r * 180 / Math.PI;
const norm360 = (a) => ((a % 360) + 360) % 360;

export const DIM_TYPES = {
  linear: '선형 치수', aligned: '정렬 치수', radius: '반지름 치수', diameter: '지름 치수',
  angular: '각도 치수', leader: '지시선'
};

export function fmtDimVal(v, dec) {
  const d = Math.max(0, Math.min(3, dec == null ? 0 : (dec | 0)));
  const n = Number(v) || 0;
  if (d === 0) return String(Math.round(n));
  return n.toFixed(d);
}

function textPrim(x, y, angDeg, text, h, align) {
  const w = String(text).length * h * 0.62;
  return { k: 'text', x, y, ang: angDeg, text: String(text), align: align || 'center', h, w };
}

function normTextAng(a) {
  let t = norm360(a);
  if (t > 90 && t <= 270) t -= 180;
  return t;
}

/* 프리미티브 → 바운딩 박스 */
export function primsBBox(prims) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const push = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const p of prims) {
    if (p.k === 'line') { push(p.x1, p.y1); push(p.x2, p.y2); }
    else if (p.k === 'arrow') {
      const ax = p.x + p.dx * p.len, ay = p.y + p.dy * p.len;
      push(p.x, p.y); push(ax - p.dy * p.len * 0.33, ay + p.dx * p.len * 0.33); push(ax + p.dy * p.len * 0.33, ay - p.dx * p.len * 0.33);
    } else if (p.k === 'arc') {
      const sweep = norm360(p.a1 - p.a0) || 360;
      push(p.cx + p.r * Math.cos(rad(p.a0)), p.cy + p.r * Math.sin(rad(p.a0)));
      push(p.cx + p.r * Math.cos(rad(p.a0 + sweep)), p.cy + p.r * Math.sin(rad(p.a0 + sweep)));
      for (let k = 0; k < 4; k++) {
        const a = k * 90, d = norm360(a - p.a0);
        if (d <= sweep + 1e-6) push(p.cx + p.r * Math.cos(rad(a)), p.cy + p.r * Math.sin(rad(a)));
      }
    } else if (p.k === 'text') {
      const w = p.w || (String(p.text).length * (p.h || 150) * 0.62), h = p.h || 150;
      const r = rad(p.ang || 0), c = Math.cos(r), s = Math.sin(r);
      const pts = p.align === 'left' ? [[0, 0], [w, 0], [w, h], [0, h]] : [[-w / 2, -h * 0.25], [w / 2, -h * 0.25], [w / 2, h * 0.85], [-w / 2, h * 0.85]];
      for (const [lx, ly] of pts) push(p.x + lx * c - ly * s, p.y + lx * s + ly * c);
    }
  }
  if (!Number.isFinite(x0)) return null;
  return { x0, y0, x1, y1 };
}

export function advDimValue(e, style) {
  const dec = style && style.dec != null ? style.dec : 1;
  if (e.dimType === 'radius') return 'R ' + fmtDimVal(e.r, dec);
  if (e.dimType === 'diameter') return 'Ø ' + fmtDimVal(e.r * 2, dec);
  if (e.dimType === 'angular') {
    const a1 = deg(Math.atan2(e.y1 - e.cy, e.x1 - e.cx));
    const a2 = deg(Math.atan2(e.y2 - e.cy, e.x2 - e.cx));
    const sw = norm360(a2 - a1) || 360;
    return fmtDimVal(sw, dec) + '°';
  }
  if (e.dimType === 'leader') return String(e.text == null ? '' : e.text);
  return String(e.text == null ? '' : e.text);
}

/* 반지름·지름·각도·지시선 치수 → 프리미티브 목록 */
export function advDimPrims(e, style) {
  const st = style || {};
  const h = e.h || st.textH || 180;
  const arrow = Math.max(10, e.arrow || st.arrow || h * 0.72);
  const prims = [];
  const dt = e.dimType;
  let value = '';

  if (dt === 'radius' || dt === 'diameter') {
    const ang = rad(e.ang || 0), ux = Math.cos(ang), uy = Math.sin(ang);
    const C = { x: e.cx, y: e.cy };
    const P1 = { x: C.x + e.r * ux, y: C.y + e.r * uy };
    if (dt === 'radius') {
      prims.push({ k: 'line', x1: C.x, y1: C.y, x2: P1.x, y2: P1.y });
      prims.push({ k: 'arrow', x: P1.x, y: P1.y, dx: -ux, dy: -uy, len: arrow });
      value = e.text != null && e.text !== '' ? String(e.text) : advDimValue(e, st);
      const tx = P1.x + ux * (h * 0.55), ty = P1.y + uy * (h * 0.55);
      prims.push(textPrim(tx, ty, normTextAng(e.ang || 0), value, h, ux >= 0 ? 'left' : 'center'));
    } else {
      const P2 = { x: C.x - e.r * ux, y: C.y - e.r * uy };
      prims.push({ k: 'line', x1: P2.x, y1: P2.y, x2: P1.x, y2: P1.y });
      prims.push({ k: 'arrow', x: P1.x, y: P1.y, dx: -ux, dy: -uy, len: arrow });
      prims.push({ k: 'arrow', x: P2.x, y: P2.y, dx: ux, dy: uy, len: arrow });
      value = e.text != null && e.text !== '' ? String(e.text) : advDimValue(e, st);
      const nx = -uy, ny = ux;
      prims.push(textPrim(C.x + nx * (h * 0.35), C.y + ny * (h * 0.35) + h * 0.15, normTextAng(e.ang || 0), value, h, 'center'));
    }
  } else if (dt === 'angular') {
    const a1 = Math.atan2(e.y1 - e.cy, e.x1 - e.cx);
    const a2 = Math.atan2(e.y2 - e.cy, e.x2 - e.cx);
    const a1d = deg(a1), a2d = deg(a2);
    const sweep = norm360(a2d - a1d) || 360;
    const rr = e.rr || Math.max(50, 0.6 * Math.min(Math.hypot(e.x1 - e.cx, e.y1 - e.cy), Math.hypot(e.x2 - e.cx, e.y2 - e.cy)));
    prims.push({ k: 'arc', cx: e.cx, cy: e.cy, r: rr, a0: a1d, a1: a1d + sweep });
    const u1 = { x: Math.cos(a1), y: Math.sin(a1) }, u2 = { x: Math.cos(a2), y: Math.sin(a2) };
    const A1 = { x: e.cx + u1.x * rr, y: e.cy + u1.y * rr };
    const A2 = { x: e.cx + u2.x * rr, y: e.cy + u2.y * rr };
    prims.push({ k: 'line', x1: e.x1, y1: e.y1, x2: A1.x, y2: A1.y });
    prims.push({ k: 'line', x1: e.x2, y1: e.y2, x2: A2.x, y2: A2.y });
    prims.push({ k: 'arrow', x: A1.x, y: A1.y, dx: -u1.y, dy: u1.x, len: arrow });
    prims.push({ k: 'arrow', x: A2.x, y: A2.y, dx: u2.y, dy: -u2.x, len: arrow });
    value = e.text != null && e.text !== '' ? String(e.text) : advDimValue(e, st);
    const am = a1 + rad(sweep) / 2;
    const tm = { x: e.cx + Math.cos(am) * (rr + h * 0.35), y: e.cy + Math.sin(am) * (rr + h * 0.35) };
    prims.push(textPrim(tm.x, tm.y, normTextAng(deg(am)), value, h, 'center'));
  } else if (dt === 'leader') {
    const dx = e.x2 - e.x1, dy = e.y2 - e.y1, L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L;
    prims.push({ k: 'line', x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2 });
    prims.push({ k: 'arrow', x: e.x1, y: e.y1, dx: ux, dy: uy, len: arrow });
    value = String(e.text == null ? '' : e.text);
    if (value) {
      const sign = e.x2 >= e.x1 ? 1 : -1;
      const tw = Math.max(value.length, 1) * h * 0.62 + h * 0.25;
      prims.push({ k: 'line', x1: e.x2, y1: e.y2, x2: e.x2 + sign * tw, y2: e.y2 });
      prims.push(textPrim(e.x2 + sign * tw / 2, e.y2 + h * 0.32, 0, value, h, 'center'));
    }
  }
  return { prims, bbox: primsBBox(prims), value };
}

/* 프리미티브 → DXF/SVG 내보내기용 기본 엔티티 (반지름·지름·각도·지시선) */
export function expandAdvDim(e, style, layer, color, lw) {
  const { prims } = advDimPrims(e, style);
  const out = [];
  const base = { layer: layer || e.layer || '0', color: color != null ? color : (e.color ?? null), lw: lw != null ? lw : (e.lw ?? null) };
  for (const p of prims) {
    if (p.k === 'line') out.push({ ...base, type: 'line', x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2 });
    else if (p.k === 'arc') out.push({ ...base, type: 'arc', cx: p.cx, cy: p.cy, r: p.r, a0: p.a0, a1: p.a0 + (norm360(p.a1 - p.a0) || 360) });
    else if (p.k === 'arrow') {
      const ax = p.x + p.dx * p.len, ay = p.y + p.dy * p.len;
      const w = p.len * 0.33;
      out.push({ ...base, type: 'poly', closed: true, pts: [
        { x: p.x, y: p.y, bulge: 0 }, { x: ax - p.dy * w, y: ay + p.dx * w, bulge: 0 }, { x: ax + p.dy * w, y: ay - p.dx * w, bulge: 0 }
      ] });
    } else if (p.k === 'text') {
      out.push({ ...base, type: 'text', x: p.x, y: p.y - p.h * 0.35, text: p.text, h: p.h, rot: p.ang || 0 });
    }
  }
  return out;
}
