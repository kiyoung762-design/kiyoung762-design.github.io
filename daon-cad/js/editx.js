/* =====================================================================
   도면ON v4.0 — 고급 편집 기하(신축 STRETCH · 끊기 BREAK · 표 TABLE)
   - stretchEntity(e, box, dx, dy): 선택 창(box) 안의 꼭짓점만 이동
   - breakEntity(e, p1, p2): 두 점 사이 구간을 제거하고 남은 조각 반환 (선·원·호·열린 폴리선)
   - buildTableEntities(): 도면 내 표(격자선 + 셀 문자) 엔티티 생성
   - 외부 의존성 0 · 순수 함수
   ===================================================================== */

const norm360 = (a) => ((a % 360) + 360) % 360;
const rad = (d) => d * Math.PI / 180;
const deg = (r) => r * 180 / Math.PI;

const inBox = (x, y, b) => x >= b.x0 - 1e-6 && x <= b.x1 + 1e-6 && y >= b.y0 - 1e-6 && y <= b.y1 + 1e-6;

/* ───────── 신축(STRETCH): 창 안의 점만 이동 ───────── */
export function stretchEntity(e, box, dx, dy) {
  const mv = (x, y) => (inBox(x, y, box) ? { x: x + dx, y: y + dy } : { x, y });
  let touched = false;
  const flag = (p, q) => { if (p.x !== q.x || p.y !== q.y) touched = true; return q; };
  if (e.type === 'line') {
    const a = flag({ x: e.x1, y: e.y1 }, mv(e.x1, e.y1)); e.x1 = a.x; e.y1 = a.y;
    const b = flag({ x: e.x2, y: e.y2 }, mv(e.x2, e.y2)); e.x2 = b.x; e.y2 = b.y;
  } else if (e.type === 'poly' || e.type === 'hatch') {
    for (const p of e.pts || []) { const q = flag({ x: p.x, y: p.y }, mv(p.x, p.y)); p.x = q.x; p.y = q.y; }
  } else if (e.type === 'circle' || e.type === 'arc') {
    const c = flag({ x: e.cx, y: e.cy }, mv(e.cx, e.cy)); e.cx = c.x; e.cy = c.y;
  } else if (e.type === 'text' || e.type === 'block' || e.type === 'point' || e.type === 'xline') {
    const c = flag({ x: e.x, y: e.y }, mv(e.x, e.y)); e.x = c.x; e.y = c.y;
  } else if (e.type === 'dim') {
    if (e.dimType === 'radius' || e.dimType === 'diameter') {
      const c = flag({ x: e.cx, y: e.cy }, mv(e.cx, e.cy)); e.cx = c.x; e.cy = c.y;
    } else if (e.dimType === 'angular') {
      const c = flag({ x: e.cx, y: e.cy }, mv(e.cx, e.cy)); e.cx = c.x; e.cy = c.y;
      const a = flag({ x: e.x1, y: e.y1 }, mv(e.x1, e.y1)); e.x1 = a.x; e.y1 = a.y;
      const b = flag({ x: e.x2, y: e.y2 }, mv(e.x2, e.y2)); e.x2 = b.x; e.y2 = b.y;
    } else if (e.dimType === 'leader') {
      const a = flag({ x: e.x1, y: e.y1 }, mv(e.x1, e.y1)); e.x1 = a.x; e.y1 = a.y;
      const b = flag({ x: e.x2, y: e.y2 }, mv(e.x2, e.y2)); e.x2 = b.x; e.y2 = b.y;
    } else {
      const a = flag({ x: e.x1, y: e.y1 }, mv(e.x1, e.y1)); e.x1 = a.x; e.y1 = a.y;
      const b = flag({ x: e.x2, y: e.y2 }, mv(e.x2, e.y2)); e.x2 = b.x; e.y2 = b.y;
      if (e.ey1 != null) e.ey1 = mv(e.x1, e.ey1).y;
      if (e.ey2 != null) e.ey2 = mv(e.x2, e.ey2).y;
    }
  }
  return touched;
}

/* ───────── 끊기(BREAK): 두 점 사이 구간 제거 ───────── */
export function breakEntity(e, p1, p2) {
  const base = { layer: e.layer, color: e.color ?? null, lw: e.lw ?? null };
  if (e.type === 'line') {
    const dx = e.x2 - e.x1, dy = e.y2 - e.y1, L = Math.hypot(dx, dy) || 1e-9;
    const ux = dx / L, uy = dy / L;
    let s1 = (p1.x - e.x1) * ux + (p1.y - e.y1) * uy;
    let s2 = (p2.x - e.x1) * ux + (p2.y - e.y1) * uy;
    s1 = Math.max(0, Math.min(L, s1)); s2 = Math.max(0, Math.min(L, s2));
    if (s1 > s2) { const t = s1; s1 = s2; s2 = t; }
    const eps = Math.max(1e-4, L * 1e-5);
    const pieces = [];
    if (s1 > eps) pieces.push({ ...base, type: 'line', x1: e.x1, y1: e.y1, x2: e.x1 + ux * s1, y2: e.y1 + uy * s1 });
    if (L - s2 > eps) pieces.push({ ...base, type: 'line', x1: e.x1 + ux * s2, y1: e.y1 + uy * s2, x2: e.x2, y2: e.y2 });
    if (!pieces.length && s2 - s1 > L - eps) return { pieces: [], removedAll: true };
    if (s2 - s1 < 1e-6) return { error: 'break-zero' };
    return { pieces, cut: [s1, s2], total: L };
  }
  if (e.type === 'circle') {
    let a1 = norm360(deg(Math.atan2(p1.y - e.cy, p1.x - e.cx)));
    let a2 = norm360(deg(Math.atan2(p2.y - e.cy, p2.x - e.cx)));
    if (Math.abs(a1 - a2) < 0.05) return { error: 'break-zero' };
    // 반시계(a2→a1)로 남는 호
    const sweep = norm360(a1 - a2) || 360;
    return { pieces: [{ ...base, type: 'arc', cx: e.cx, cy: e.cy, r: e.r, a0: a2, a1: a2 + sweep }], cut: [a1, a2], total: 360 };
  }
  if (e.type === 'arc') {
    const sw = norm360(e.a1 - e.a0) || 360;
    let s1 = norm360(deg(Math.atan2(p1.y - e.cy, p1.x - e.cx)) - e.a0);
    let s2 = norm360(deg(Math.atan2(p2.y - e.cy, p2.x - e.cx)) - e.a0);
    if (s1 > sw && s1 - sw < 360 - s1 + sw) return { error: 'break-out' };
    if (s2 > sw && s2 - sw < 360 - s2 + sw) return { error: 'break-out' };
    s1 = Math.max(0, Math.min(sw, s1)); s2 = Math.max(0, Math.min(sw, s2));
    if (s1 > s2) { const t = s1; s1 = s2; s2 = t; }
    const eps = 1e-4;
    const pieces = [];
    if (s1 > eps) pieces.push({ ...base, type: 'arc', cx: e.cx, cy: e.cy, r: e.r, a0: e.a0, a1: e.a0 + s1 });
    if (sw - s2 > eps) pieces.push({ ...base, type: 'arc', cx: e.cx, cy: e.cy, r: e.r, a0: e.a0 + s2, a1: e.a0 + sw });
    if (s2 - s1 < eps) return { error: 'break-zero' };
    return { pieces, cut: [s1, s2], total: sw };
  }
  if (e.type === 'poly' && !e.closed && (e.pts || []).every(p => !p.bulge)) {
    const pts = e.pts, n = pts.length;
    const cum = [0];
    for (let i = 0; i < n - 1; i++) cum.push(cum[i] + Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y));
    const total = cum[n - 1];
    if (total < 1e-6) return { error: 'break-zero' };
    const loc = (p) => {
      let best = null;
      for (let i = 0; i < n - 1; i++) {
        const ax = pts[i].x, ay = pts[i].y, bx = pts[i + 1].x, by = pts[i + 1].y;
        const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9;
        const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / l2));
        const x = ax + t * dx, y = ay + t * dy, d = Math.hypot(p.x - x, p.y - y);
        if (!best || d < best.d) best = { d, s: cum[i] + t * Math.sqrt(l2), x, y };
      }
      return best;
    };
    const l1 = loc(p1), l2 = loc(p2);
    let s1 = l1.s, s2 = l2.s, q1 = l1, q2 = l2;
    if (s1 > s2) { const t = s1; s1 = s2; s2 = t; const q = q1; q1 = q2; q2 = q; }
    if (s2 - s1 < 1e-6) return { error: 'break-zero' };
    const ptsAt = (s) => {
      if (s <= 1e-9) return { ...pts[0], x: pts[0].x, y: pts[0].y };
      if (s >= total - 1e-9) return { ...pts[n - 1], x: pts[n - 1].x, y: pts[n - 1].y };
      for (let i = 0; i < n - 1; i++) {
        if (s >= cum[i] - 1e-9 && s <= cum[i + 1] + 1e-9) {
          const t = (s - cum[i]) / Math.max(1e-9, cum[i + 1] - cum[i]);
          return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t };
        }
      }
      return { x: pts[n - 1].x, y: pts[n - 1].y };
    };
    const slice = (sa, sb) => {
      const arr = [ptsAt(sa)];
      for (let i = 0; i < n; i++) if (cum[i] > sa + 1e-9 && cum[i] < sb - 1e-9) arr.push({ x: pts[i].x, y: pts[i].y });
      arr.push(ptsAt(sb));
      return arr.map(p => ({ x: p.x, y: p.y, bulge: 0 }));
    };
    const pieces = [];
    if (s1 > 1e-6) pieces.push({ ...base, type: 'poly', closed: false, pts: slice(0, s1) });
    if (total - s2 > 1e-6) pieces.push({ ...base, type: 'poly', closed: false, pts: slice(s2, total) });
    return { pieces, cut: [s1, s2], total };
  }
  return { error: 'unsupported' };
}

/* ───────── 도면 내 표(TABLE) — 격자선 + 셀 문자 ───────── */
export function buildTableEntities(opt) {
  const x = opt.x || 0, y = opt.y || 0;       // 좌상단 기준점
  const rows = opt.rows || [];               // [['헤더1','헤더2'], [...]]
  const rowH = opt.rowH || 320;
  const textH = opt.textH || 140;
  const layer = opt.layer || '문자';
  const header = opt.header !== false;
  const nCols = Math.max(...rows.map(r => r.length), 1);
  const colW = opt.colWidths || (() => {
    const w = [];
    for (let c = 0; c < nCols; c++) {
      let m = 4;
      for (const r of rows) m = Math.max(m, String(r[c] == null ? '' : r[c]).length);
      w.push(Math.max(900, Math.round((m * textH * 0.72 + textH * 1.2) / 50) * 50));
    }
    return w;
  })();
  const totalW = colW.reduce((a, b) => a + b, 0);
  const totalH = rows.length * rowH;
  const out = [];
  const base = { layer, color: null, lw: null };
  // 외곽
  out.push({ ...base, type: 'poly', closed: true, pts: [
    { x: x, y: y, bulge: 0 }, { x: x + totalW, y: y, bulge: 0 }, { x: x + totalW, y: y - totalH, bulge: 0 }, { x: x, y: y - totalH, bulge: 0 }
  ] });
  // 가로선
  for (let r = 1; r < rows.length; r++) {
    out.push({ ...base, type: 'line', x1: x, y1: y - r * rowH, x2: x + totalW, y2: y - r * rowH });
  }
  // 세로선
  let cx = x;
  for (let c = 0; c < nCols - 1; c++) { cx += colW[c]; out.push({ ...base, type: 'line', x1: cx, y1: y, x2: cx, y2: y - totalH }); }
  // 셀 문자
  for (let r = 0; r < rows.length; r++) {
    let cxo = x;
    for (let c = 0; c < nCols; c++) {
      const txt = rows[r][c] == null ? '' : String(rows[r][c]);
      if (txt !== '') {
        out.push({ ...base, type: 'text', x: cxo + textH * 0.45, y: y - r * rowH - rowH / 2 - textH * 0.35, text: txt, h: textH, rot: 0 });
      }
      cxo += colW[c];
    }
  }
  return { entities: out, width: totalW, height: totalH, rowH };
}
