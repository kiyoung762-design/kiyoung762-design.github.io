/* =====================================================================
   다온스페이스 — v3.0 해칭(Hatch) 기하 엔진 (순수 함수 · 외부 의존성 0)
   - 닫힌 폴리곤 내부 채우기: 빗금 45°(diag) · 격자(grid) · 콘크리트(점·삼각)
   - 2D 렌더·SVG·DXF·3D 공용: hatchSegments(hatch) → 선분/점/삼각 기본 도형
   - entity 형식: { type:'hatch', layer, color, lw, pattern, spacing, angle, pts:[{x,y}..] }
   ===================================================================== */

export const HATCH_PATTERNS = [
  { id: 'diag', name: '빗금 45°' },
  { id: 'grid', name: '격자' },
  { id: 'concrete', name: '콘크리트 (점·삼각)' }
];
export const HATCH_DEFAULT_SPACING = 200;

export function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

export function hatchBBox(h) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of h.pts || []) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  if (!Number.isFinite(x0)) return null;
  return { x0, y0, x1, y1 };
}

/* 무한 직선(점 p0, 방향 d) → 폴리곤 내부 구간 [t0,t1] 목록 */
function clipLineToPoly(px, py, dx, dy, pts) {
  const hits = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const ex = b.x - a.x, ey = b.y - a.y;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((a.x - px) * ey - (a.y - py) * ex) / den;
    const u = ((a.x - px) * dy - (a.y - py) * dx) / den;
    if (u >= -1e-9 && u <= 1 + 1e-9) hits.push(t);
  }
  if (hits.length < 2) return [];
  hits.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i + 1 < hits.length; i += 2) {
    const t0 = hits[i], t1 = hits[i + 1];
    if (t1 - t0 < 1e-6) continue;
    const tm = (t0 + t1) / 2;
    if (!pointInPoly(px + dx * tm, py + dy * tm, pts)) continue;
    out.push([t0, t1]);
  }
  return out;
}

function family(poly, x0, y0, x1, y1, angleDeg, spacing, out) {
  const a = angleDeg * Math.PI / 180;
  const dx = Math.cos(a), dy = Math.sin(a);
  const nx = -dy, ny = dx;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  let nmin = Infinity, nmax = -Infinity;
  for (const [x, y] of corners) { const n = (x - cx) * nx + (y - cy) * ny; nmin = Math.min(nmin, n); nmax = Math.max(nmax, n); }
  const start = Math.ceil(nmin / spacing) * spacing;
  let guard = 0;
  for (let c = start; c <= nmax && guard < 4000; c += spacing, guard++) {
    const px = cx + nx * c, py = cy + ny * c;
    const segs = clipLineToPoly(px, py, dx, dy, poly);
    for (const [t0, t1] of segs) out.push({ k: 'seg', x1: px + dx * t0, y1: py + dy * t0, x2: px + dx * t1, y2: py + dy * t1 });
  }
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* 해칭 채우기 기본 도형 목록 */
export function hatchSegments(h) {
  const pts = h.pts || [];
  if (pts.length < 3) return [];
  const bb = hatchBBox(h);
  if (!bb) return [];
  const sp = Math.max(20, Number(h.spacing) || HATCH_DEFAULT_SPACING);
  const pat = h.pattern || 'diag';
  const out = [];
  if (pat === 'diag') {
    family(pts, bb.x0, bb.y0, bb.x1, bb.y1, 45 + (Number(h.angle) || 0), sp, out);
  } else if (pat === 'grid') {
    family(pts, bb.x0, bb.y0, bb.x1, bb.y1, 0 + (Number(h.angle) || 0), sp, out);
    family(pts, bb.x0, bb.y0, bb.x1, bb.y1, 90 + (Number(h.angle) || 0), sp, out);
  } else {
    // 콘크리트: 작은 점 + 삼각형 골재를 결정적 난수로 배치
    const rnd = seeded(pts.length * 7919 + Math.round(bb.x0) * 31 + Math.round(bb.y0) * 17);
    const step = sp * 0.95;
    let guard = 0;
    for (let y = bb.y0 + step * 0.45; y < bb.y1 && guard < 6000; y += step) {
      for (let x = bb.x0 + step * 0.45; x < bb.x1 && guard < 6000; x += step) {
        guard++;
        const jx = x + (rnd() - 0.5) * step * 0.7, jy = y + (rnd() - 0.5) * step * 0.7;
        if (!pointInPoly(jx, jy, pts)) continue;
        const r = rnd();
        if (r < 0.42) out.push({ k: 'dot', x: jx, y: jy, r: Math.max(sp * 0.035, 3) });
        else if (r < 0.72) {
          const s = sp * 0.14 * (0.7 + rnd() * 0.6), a = rnd() * Math.PI * 2;
          out.push({ k: 'tri', x: jx, y: jy, s, a });
        }
      }
    }
  }
  return out;
}

export function hatchHit(h, x, y, tol) {
  if (!h.pts || h.pts.length < 3) return false;
  if (pointInPoly(x, y, h.pts)) return true;
  const lim = h.pts.length;
  for (let i = 0; i < lim; i++) {
    const a = h.pts[i], b = h.pts[(i + 1) % lim];
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    if (l2 < 1e-9) continue;
    let t = ((x - a.x) * dx + (y - a.y) * dy) / l2; t = Math.max(0, Math.min(1, t));
    if (Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy)) <= tol) return true;
  }
  return false;
}

/* 해칭을 기본 선분(도면 단위)으로 펼침 — DXF·SVG·3D 내보내기용 */
export function explodeHatch(h) {
  const segs = hatchSegments(h);
  const out = [];
  for (const s of segs) {
    if (s.k === 'seg') out.push({ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 });
    else if (s.k === 'dot') {
      out.push({ x1: s.x - s.r, y1: s.y, x2: s.x + s.r, y2: s.y });
      out.push({ x1: s.x, y1: s.y - s.r, x2: s.x, y2: s.y + s.r });
    } else if (s.k === 'tri') {
      const c = Math.cos(s.a), n = Math.sin(s.a);
      const v = [0, 120, 240].map(d => ({ x: s.x + Math.cos(s.a + d * Math.PI / 180) * s.s, y: s.y + Math.sin(s.a + d * Math.PI / 180) * s.s }));
      void c; void n;
      out.push({ x1: v[0].x, y1: v[0].y, x2: v[1].x, y2: v[1].y });
      out.push({ x1: v[1].x, y1: v[1].y, x2: v[2].x, y2: v[2].y });
      out.push({ x1: v[2].x, y1: v[2].y, x2: v[0].x, y2: v[0].y });
    }
  }
  return out;
}
