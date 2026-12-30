/* =====================================================================
   다온스페이스 — 기하·교차·프로 편집 연산 (순수 함수 · 외부 의존성 0)
   - 교차점 계산: 선분·폴리라인·원·호 상호 교차 (교차점 OSNAP 공용)
   - 오프셋(Offset) · 트림(Trim) · 연장(Extend) · 미러(Mirror)
   ===================================================================== */
import { dimGeom } from './dxf.js';

export const norm360 = (a) => ((a % 360) + 360) % 360;
const rad = (d) => d * Math.PI / 180;
const deg = (r) => r * 180 / Math.PI;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/* ───────────────────── 곡선 표현 ───────────────────── */
function bulgeToArc(p, q, bulge) {
  const dx = q.x - p.x, dy = q.y - p.y, chord = Math.hypot(dx, dy);
  if (!bulge || chord < 1e-9) return null;
  const theta = 4 * Math.atan(Math.abs(bulge));
  const r = chord / (2 * Math.sin(theta / 2));
  const h = r * Math.cos(theta / 2) * (bulge >= 0 ? 1 : -1);
  const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, nx = -dy / chord, ny = dx / chord;
  const cx = mx + nx * h, cy = my + ny * h;
  const a0 = norm360(deg(Math.atan2(p.y - cy, p.x - cx)));
  return { k: 'arc', cx, cy, r, a0, sweep: bulge > 0 ? deg(theta) : -deg(theta) };
}

export function entityCurves(e) {
  if (!e) return [];
  if (e.type === 'line') return [{ k: 'seg', x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2 }];
  if (e.type === 'poly') {
    const out = [], pts = e.pts || [], n = pts.length;
    const lim = e.closed ? n : n - 1;
    for (let i = 0; i < lim; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      if (!p || !q) continue;
      if (p.bulge) { const a = bulgeToArc(p, q, p.bulge); if (a) { out.push(a); continue; } }
      out.push({ k: 'seg', x1: p.x, y1: p.y, x2: q.x, y2: q.y });
    }
    return out;
  }
  if (e.type === 'circle') return [{ k: 'arc', cx: e.cx, cy: e.cy, r: e.r, a0: 0, sweep: 360 }];
  if (e.type === 'arc') return [{ k: 'arc', cx: e.cx, cy: e.cy, r: e.r, a0: e.a0, sweep: norm360(e.a1 - e.a0) || 360 }];
  return [];
}

function onArc(a, x, y) {
  if (Math.abs(a.sweep) >= 360) return true;
  const ang = norm360(deg(Math.atan2(y - a.cy, x - a.cx)));
  const d = a.sweep >= 0 ? norm360(ang - a.a0) : norm360(a.a0 - ang);
  return d <= Math.abs(a.sweep) + 1e-5;
}

/* ───────────────────── 기본 교차 ───────────────────── */
function segSeg(c1, c2) {
  const x1 = c1.x1, y1 = c1.y1, x2 = c1.x2, y2 = c1.y2, x3 = c2.x1, y3 = c2.y1, x4 = c2.x2, y4 = c2.y2;
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (Math.abs(d) < 1e-9) return [];
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  const e = 1e-6;
  if (t < -e || t > 1 + e || u < -e || u > 1 + e) return [];
  return [{ x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) }];
}
function segArc(seg, arc) {
  const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
  const fx = seg.x1 - arc.cx, fy = seg.y1 - arc.cy;
  const A = dx * dx + dy * dy;
  if (A < 1e-12) return [];
  const B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - arc.r * arc.r;
  let disc = B * B - 4 * A * C;
  if (disc < -1e-5) return [];
  disc = Math.max(0, disc);
  const sq = Math.sqrt(disc);
  const ts = [(-B - sq) / (2 * A)];
  if (sq > 1e-7) ts.push((-B + sq) / (2 * A));
  const out = [];
  for (const t of ts) {
    if (t < -1e-6 || t > 1 + 1e-6) continue;
    const x = seg.x1 + t * dx, y = seg.y1 + t * dy;
    if (onArc(arc, x, y)) out.push({ x, y });
  }
  return out;
}
function arcArc(a, b) {
  const dx = b.cx - a.cx, dy = b.cy - a.cy, d = Math.hypot(dx, dy);
  if (d < 1e-9) return [];
  if (d > a.r + b.r + 1e-5 || d < Math.abs(a.r - b.r) - 1e-5) return [];
  const A = (a.r * a.r - b.r * b.r + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a.r * a.r - A * A));
  const mx = a.cx + A * dx / d, my = a.cy + A * dy / d;
  const px = -dy / d, py = dx / d;
  const pts = h < 1e-7 ? [{ x: mx, y: my }] : [{ x: mx + px * h, y: my + py * h }, { x: mx - px * h, y: my - py * h }];
  return pts.filter(p => onArc(a, p.x, p.y) && onArc(b, p.x, p.y));
}

export function entityIntersections(e1, e2) {
  const out = [];
  const cs1 = entityCurves(e1), cs2 = entityCurves(e2);
  for (const c1 of cs1) for (const c2 of cs2) {
    let pts;
    if (c1.k === 'seg' && c2.k === 'seg') pts = segSeg(c1, c2);
    else if (c1.k === 'seg') pts = segArc(c1, c2);
    else if (c2.k === 'seg') pts = segArc(c2, c1);
    else pts = arcArc(c1, c2);
    for (const p of pts) out.push(p);
  }
  return out;
}

/* ───────────────────── 엔티티 위 파라미터 ───────────────────── */
export function entityParam(e, pt) {
  if (e.type === 'line') {
    const L = Math.hypot(e.x2 - e.x1, e.y2 - e.y1) || 1e-9;
    const ux = (e.x2 - e.x1) / L, uy = (e.y2 - e.y1) / L;
    return { s: (pt.x - e.x1) * ux + (pt.y - e.y1) * uy, total: L };
  }
  if (e.type === 'circle') {
    const ang = norm360(deg(Math.atan2(pt.y - e.cy, pt.x - e.cx)));
    return { s: ang, total: 360 };
  }
  if (e.type === 'arc') {
    const sw = norm360(e.a1 - e.a0) || 360;
    let ang = norm360(deg(Math.atan2(pt.y - e.cy, pt.x - e.cx)) - e.a0);
    if (ang > sw) ang = ang - sw < 360 - ang ? sw : 0;
    return { s: Math.max(0, Math.min(sw, ang)), total: sw };
  }
  return { s: 0, total: 0 };
}

export function paramToPoint(e, s) {
  if (e.type === 'line') {
    const L = Math.hypot(e.x2 - e.x1, e.y2 - e.y1) || 1e-9;
    const ux = (e.x2 - e.x1) / L, uy = (e.y2 - e.y1) / L;
    return { x: e.x1 + ux * s, y: e.y1 + uy * s };
  }
  if (e.type === 'circle') return { x: e.cx + e.r * Math.cos(rad(s)), y: e.cy + e.r * Math.sin(rad(s)) };
  if (e.type === 'arc') { const a = rad(e.a0 + s); return { x: e.cx + e.r * Math.cos(a), y: e.cy + e.r * Math.sin(a) }; }
  return { x: 0, y: 0 };
}

/* ───────────────────── 오프셋 (Offset) ───────────────────── */
function offsetPolyPoints(pts, closed, dist, side) {
  const n = pts.length;
  const segCount = closed ? n : n - 1;
  if (segCount < 1) return null;
  const segs = [];
  for (let i = 0; i < segCount; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy);
    if (L < 1e-9) { segs.push({ nx: 0, ny: 0, ux: 0, uy: 0 }); continue; }
    segs.push({ nx: -dy / L * dist * side, ny: dx / L * dist * side, ux: dx / L, uy: dy / L });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const inIdx = closed ? (i - 1 + n) % n : i - 1;
    const outIdx = i;
    const hasIn = closed || i > 0;
    const hasOut = closed || i < n - 1;
    const sIn = hasIn ? segs[inIdx] : null, sOut = hasOut ? segs[outIdx] : null;
    if (!sIn && sOut) { out.push({ x: p.x + sOut.nx, y: p.y + sOut.ny, bulge: 0 }); continue; }
    if (!sOut && sIn) { out.push({ x: p.x + sIn.nx, y: p.y + sIn.ny, bulge: 0 }); continue; }
    const cross = sIn.ux * sOut.uy - sIn.uy * sOut.ux;
    const wx = sOut.nx - sIn.nx, wy = sOut.ny - sIn.ny;
    if (Math.abs(cross) < 1e-9) {
      out.push({ x: p.x + (sIn.nx + sOut.nx) / 2, y: p.y + (sIn.ny + sOut.ny) / 2, bulge: 0 });
      continue;
    }
    const t = (wx * sOut.uy - wy * sOut.ux) / cross;
    out.push({ x: p.x + sIn.nx + sIn.ux * t, y: p.y + sIn.ny + sIn.uy * t, bulge: 0 });
  }
  return out;
}

/* 클릭한 방향 클릭점 기준으로 dist 만큼 평행 복제한 새 엔티티 반환 */
export function offsetEntity(e, clickPt, dist) {
  if (!e || !(dist > 0) || !clickPt) return null;
  const base = { layer: e.layer, color: e.color ?? null, lw: e.lw ?? null };
  if (e.type === 'line') {
    const L = Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
    if (L < 1e-9) return null;
    const ux = (e.x2 - e.x1) / L, uy = (e.y2 - e.y1) / L;
    const nx = -uy, ny = ux;
    const side = ((clickPt.x - e.x1) * nx + (clickPt.y - e.y1) * ny) >= 0 ? 1 : -1;
    const dx = nx * dist * side, dy = ny * dist * side;
    return { ...base, type: 'line', x1: e.x1 + dx, y1: e.y1 + dy, x2: e.x2 + dx, y2: e.y2 + dy };
  }
  if (e.type === 'circle') {
    const d = Math.hypot(clickPt.x - e.cx, clickPt.y - e.cy);
    const r2 = d < e.r ? e.r - dist : e.r + dist;
    if (r2 <= 1e-3) return null;
    return { ...base, type: 'circle', cx: e.cx, cy: e.cy, r: r2 };
  }
  if (e.type === 'arc') {
    const d = Math.hypot(clickPt.x - e.cx, clickPt.y - e.cy);
    const r2 = d < e.r ? e.r - dist : e.r + dist;
    if (r2 <= 1e-3) return null;
    return { ...base, type: 'arc', cx: e.cx, cy: e.cy, r: r2, a0: e.a0, a1: e.a1 };
  }
  if (e.type === 'poly') {
    const pts = e.pts || [], n = pts.length;
    if (n < 2) return null;
    const lim = e.closed ? n : n - 1;
    let best = null;
    for (let i = 0; i < lim; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy) || 1e-9;
      const t = clamp01(((clickPt.x - p.x) * dx + (clickPt.y - p.y) * dy) / (L * L));
      const px = p.x + dx * t, py = p.y + dy * t;
      const dd = Math.hypot(clickPt.x - px, clickPt.y - py);
      if (!best || dd < best.d) best = { d: dd, px, py, nx: -dy / L, ny: dx / L };
    }
    if (!best) return null;
    const side = ((clickPt.x - best.px) * best.nx + (clickPt.y - best.py) * best.ny) >= 0 ? 1 : -1;
    const offPts = offsetPolyPoints(pts, !!e.closed, dist, side);
    if (!offPts) return null;
    return { ...base, type: 'poly', closed: !!e.closed, pts: offPts };
  }
  return null;
}

/* ───────────────────── 트림 (Trim) ───────────────────── */
export function trimEntity(e, clickPt, others) {
  if (!e || !['line', 'arc', 'circle'].includes(e.type)) return null;
  const pr = entityParam(e, clickPt);
  const total = pr.total;
  const sClick = Math.max(0, Math.min(total, pr.s));
  const cuts = [];
  for (const f of others) {
    if (!f || f === e || f.id === e.id) continue;
    if (f.type === 'text' || f.type === 'dim' || f.type === 'block') continue;
    for (const p of entityIntersections(e, f)) {
      const s = entityParam(e, p).s;
      if (s > 1e-4 && s < total - 1e-4) cuts.push(s);
    }
  }
  cuts.sort((a, b) => a - b);
  const uniq = [];
  for (const s of cuts) if (!uniq.length || s - uniq[uniq.length - 1] > 1e-4) uniq.push(s);
  if (!uniq.length) return { error: 'no-cross' };
  const params = [0, ...uniq, total];
  let i = 0;
  for (let k = 0; k < params.length - 1; k++) {
    if (sClick >= params[k] - 1e-9 && sClick <= params[k + 1] + 1e-9) { i = k; break; }
  }
  const s0 = params[i], s1 = params[i + 1];
  if (s1 - s0 < 1e-5) return { error: 'no-cross' };
  const mk = (a, b) => {
    const base = { layer: e.layer, color: e.color ?? null, lw: e.lw ?? null };
    if (e.type === 'line') {
      const p = paramToPoint(e, a), q = paramToPoint(e, b);
      return { ...base, type: 'line', x1: p.x, y1: p.y, x2: q.x, y2: q.y };
    }
    const st = norm360(e.type === 'circle' ? a : e.a0 + a);
    return { ...base, type: 'arc', cx: e.cx, cy: e.cy, r: e.r, a0: st, a1: st + (b - a) };
  };
  const pieces = [];
  if (i === 0) pieces.push(mk(params[1], total));
  else if (i + 1 === params.length - 1) pieces.push(mk(0, params[i]));
  else { pieces.push(mk(0, params[i])); pieces.push(mk(params[i + 1], total)); }
  return { pieces, cut: { s0, s1, p0: paramToPoint(e, s0), p1: paramToPoint(e, s1) } };
}

/* ───────────────────── 연장 (Extend) ───────────────────── */
export function extendEntity(e, clickPt, others) {
  if (!e || e.type !== 'line') return null;
  const L = Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
  if (L < 1e-6) return null;
  const dx = (e.x2 - e.x1) / L, dy = (e.y2 - e.y1) / L;
  const sClick = (clickPt.x - e.x1) * dx + (clickPt.y - e.y1) * dy;
  const atEnd = sClick >= L / 2;
  const ox = atEnd ? e.x2 : e.x1, oy = atEnd ? e.y2 : e.y1;
  const rx = atEnd ? dx : -dx, ry = atEnd ? dy : -dy;
  let best = null;
  for (const f of others) {
    if (!f || f === e || f.id === e.id) continue;
    if (f.type === 'text' || f.type === 'dim' || f.type === 'block') continue;
    for (const c of entityCurves(f)) {
      if (c.k === 'seg') {
        const sx = c.x2 - c.x1, sy = c.y2 - c.y1;
        const den = rx * sy - ry * sx;
        if (Math.abs(den) < 1e-9) continue;
        const cx_ = c.x1 - ox, cy_ = c.y1 - oy;
        const t = (cx_ * sy - cy_ * sx) / den;
        const u = (cx_ * ry - cy_ * rx) / den;
        if (t > 1e-5 && u >= -1e-6 && u <= 1 + 1e-6 && (!best || t < best.t)) {
          best = { t, x: ox + rx * t, y: oy + ry * t };
        }
      } else {
        const fx = ox - c.cx, fy = oy - c.cy;
        const A = rx * rx + ry * ry, B = 2 * (fx * rx + fy * ry), C = fx * fx + fy * fy - c.r * c.r;
        let disc = B * B - 4 * A * C;
        if (disc < -1e-5) continue;
        disc = Math.max(0, disc);
        const sq = Math.sqrt(disc);
        const ts = [(-B - sq) / (2 * A)];
        if (sq > 1e-7) ts.push((-B + sq) / (2 * A));
        for (const t of ts) {
          if (t <= 1e-5) continue;
          const x = ox + rx * t, y = oy + ry * t;
          if (!onArc(c, x, y)) continue;
          if (!best || t < best.t) best = { t, x, y };
        }
      }
    }
  }
  if (!best) return null;
  const out = JSON.parse(JSON.stringify(e));
  delete out.id;
  if (atEnd) { out.x2 = best.x; out.y2 = best.y; } else { out.x1 = best.x; out.y1 = best.y; }
  return { entity: out, added: best.t, atEnd, point: { x: best.x, y: best.y } };
}

/* ───────────────────── 미러 (Mirror) ───────────────────── */
export function mirrorPoint(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1e-9;
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
  const fx = a.x + t * dx, fy = a.y + t * dy;
  return { x: 2 * fx - p.x, y: 2 * fy - p.y };
}

export function mirrorEntity(e, a, b) {
  const th = Math.atan2(b.y - a.y, b.x - a.x);
  const th2 = 2 * deg(th);
  const out = JSON.parse(JSON.stringify(e));
  delete out.id;
  const mp = (x, y) => mirrorPoint({ x, y }, a, b);
  if (out.type === 'line') {
    const p = mp(out.x1, out.y1), q = mp(out.x2, out.y2);
    out.x1 = p.x; out.y1 = p.y; out.x2 = q.x; out.y2 = q.y;
  } else if (out.type === 'poly') {
    out.pts = out.pts.map(p => { const q = mp(p.x, p.y); return { x: q.x, y: q.y, bulge: -(p.bulge || 0) }; });
  } else if (out.type === 'hatch') {
    out.pts = (out.pts || []).map(p => { const q = mp(p.x, p.y); return { x: q.x, y: q.y }; });
  } else if (out.type === 'circle') {
    const q = mp(out.cx, out.cy); out.cx = q.x; out.cy = q.y;
  } else if (out.type === 'arc') {
    const q = mp(out.cx, out.cy); out.cx = q.x; out.cy = q.y;
    const a0 = norm360(th2 - out.a1), a1 = norm360(th2 - out.a0);
    out.a0 = a0; out.a1 = a1;
  } else if (out.type === 'text') {
    const q = mp(out.x, out.y); out.x = q.x; out.y = q.y;
    out.rot = norm360(th2 - (out.rot || 0));
  } else if (out.type === 'block') {
    const q = mp(out.x, out.y); out.x = q.x; out.y = q.y;
    out.rot = norm360(th2 - (out.rot || 0));
  } else if (out.type === 'dim') {
    const d0 = dimGeom(out);
    const p1 = mp(out.x1, out.y1), p2 = mp(out.x2, out.y2), d1 = mp(d0.d1.x, d0.d1.y);
    out.x1 = p1.x; out.y1 = p1.y; out.x2 = p2.x; out.y2 = p2.y;
    const dx = p2.x - p1.x, dy = p2.y - p1.y, L = Math.hypot(dx, dy) || 1e-9;
    const nx = -dy / L, ny = dx / L;
    out.off = (d1.x - p1.x) * nx + (d1.y - p1.y) * ny;
  }
  return out;
}
