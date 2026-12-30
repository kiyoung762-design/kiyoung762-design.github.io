/* =====================================================================
   도면ON v4.0 — 확장 객체 스냅(OSNAP) · 극좌표 추적 헬퍼
   - 수직(PER) · 사분점(QUA) · 최근접(NEA) · 접선(TAN) 후보점 계산
   - 극좌표 추적(F10): 기준점 → 커서 각도를 15/30/45/90° 증분으로 스냅
   - 외부 의존성 0 · 순수 함수
   ===================================================================== */

const rad = (d) => d * Math.PI / 180;
const deg = (r) => r * 180 / Math.PI;
const norm360 = (a) => ((a % 360) + 360) % 360;

function arcSweep(e) { return norm360(e.a1 - e.a0) || 360; }
function angleOnArc(e, ang) {
  const sw = arcSweep(e);
  const d = norm360(ang - e.a0);
  return d <= sw + 1e-6;
}
function nearestOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  const x = x1 + t * dx, y = y1 + t * dy;
  return { x, y, dist: Math.hypot(px - x, py - y), t };
}
function edgeSegs(e) {
  const out = [];
  if (e.type === 'line') out.push({ x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2 });
  else if (e.type === 'poly') {
    const pts = e.pts || [], n = pts.length, lim = e.closed ? n : n - 1;
    for (let i = 0; i < lim; i++) { const p = pts[i], q = pts[(i + 1) % n]; out.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y }); }
  }
  return out;
}

/* 최근접점(NEA) — 커서에서 가장 가까운 객체 위의 점 */
export function nearestOnEntity(e, px, py) {
  if (!e) return null;
  if (e.type === 'line' || e.type === 'poly') {
    let best = null;
    for (const s of edgeSegs(e)) {
      const r = nearestOnSegment(px, py, s.x1, s.y1, s.x2, s.y2);
      if (!best || r.dist < best.dist) best = r;
    }
    return best;
  }
  if (e.type === 'circle' || e.type === 'arc') {
    const dx = px - e.cx, dy = py - e.cy;
    const d = Math.hypot(dx, dy);
    if (d < 1e-9) return null;
    let ang = norm360(deg(Math.atan2(dy, dx)));
    if (e.type === 'arc' && !angleOnArc(e, ang)) {
      // 호 밖 각도면 가까운 끝점
      const a0 = e.cx + e.r * Math.cos(rad(e.a0)), b0 = e.cy + e.r * Math.sin(rad(e.a0));
      const a1 = e.cx + e.r * Math.cos(rad(e.a1)), b1 = e.cy + e.r * Math.sin(rad(e.a1));
      const d0 = Math.hypot(px - a0, py - b0), d1 = Math.hypot(px - a1, py - b1);
      if (d0 <= d1) return { x: a0, y: b0, dist: d0 };
      return { x: a1, y: b1, dist: d1 };
    }
    const x = e.cx + e.r * Math.cos(rad(ang)), y = e.cy + e.r * Math.sin(rad(ang));
    return { x, y, dist: Math.hypot(px - x, py - y) };
  }
  return null;
}

/* 사분점(QUA) — 원·호의 0/90/180/270° 지점 */
export function quadPoints(e) {
  const out = [];
  if (!e) return out;
  if (e.type === 'circle') {
    for (let k = 0; k < 4; k++) { const a = k * 90; out.push({ x: e.cx + e.r * Math.cos(rad(a)), y: e.cy + e.r * Math.sin(rad(a)) }); }
  } else if (e.type === 'arc') {
    for (let k = 0; k < 4; k++) {
      const a = k * 90;
      if (angleOnArc(e, a)) out.push({ x: e.cx + e.r * Math.cos(rad(a)), y: e.cy + e.r * Math.sin(rad(a)) });
    }
  }
  return out;
}

/* 수직(PER) — 기준점 a 에서 객체에 내린 수선의 발 */
export function perpPoints(e, a) {
  const out = [];
  if (!e || !a) return out;
  if (e.type === 'line' || e.type === 'poly') {
    for (const s of edgeSegs(e)) {
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, l2 = dx * dx + dy * dy;
      if (l2 < 1e-9) continue;
      const t = ((a.x - s.x1) * dx + (a.y - s.y1) * dy) / l2;
      if (t < -1e-6 || t > 1 + 1e-6) continue;
      const x = s.x1 + t * dx, y = s.y1 + t * dy;
      out.push({ x, y });
    }
    return out;
  }
  if (e.type === 'circle' || e.type === 'arc') {
    const dx = a.x - e.cx, dy = a.y - e.cy, d = Math.hypot(dx, dy);
    if (d < 1e-9) return out;
    for (const s of [1, -1]) {
      const ang = norm360(deg(Math.atan2(dy, dx)) + (s > 0 ? 0 : 180));
      if (e.type === 'arc' && !angleOnArc(e, ang)) continue;
      out.push({ x: e.cx + e.r * Math.cos(rad(ang)), y: e.cy + e.r * Math.sin(rad(ang)) });
    }
    return out;
  }
  return out;
}

/* 접선(TAN) — 기준점 a 에서 원·호에 그은 접선의 접점 */
export function tangentPoints(e, a) {
  const out = [];
  if (!e || !a || (e.type !== 'circle' && e.type !== 'arc')) return out;
  const dx = a.x - e.cx, dy = a.y - e.cy, d = Math.hypot(dx, dy);
  if (d <= e.r + 1e-6) return out;
  const base = Math.atan2(dy, dx);
  const alpha = Math.acos(Math.min(1, e.r / d));
  for (const s of [1, -1]) {
    const ang = base + s * alpha;
    const angDeg = norm360(deg(ang));
    if (e.type === 'arc' && !angleOnArc(e, angDeg)) continue;
    out.push({ x: e.cx + e.r * Math.cos(ang), y: e.cy + e.r * Math.sin(ang) });
  }
  return out;
}

/* 극좌표 추적(F10) — anchor→p 방향을 증분(incDeg) 배수로 스냅 */
export function polarSnap(anchor, p, incDeg) {
  const inc = rad(incDeg || 45);
  const dx = p.x - anchor.x, dy = p.y - anchor.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-9) return null;
  const ang = Math.atan2(dy, dx);
  const snapped = Math.round(ang / inc) * inc;
  const r = dx * Math.cos(snapped) + dy * Math.sin(snapped); // 스냅 광선 위 투영 거리
  return {
    x: anchor.x + Math.cos(snapped) * r,
    y: anchor.y + Math.sin(snapped) * r,
    angDeg: norm360(deg(snapped)),
    dist: Math.abs(r)
  };
}

/* 사분면(현재 호가 걸친 0/90/180/270) 각도인지 — 외부 사용 */
export function isQuadOnArc(e) { return quadPoints(e); }
