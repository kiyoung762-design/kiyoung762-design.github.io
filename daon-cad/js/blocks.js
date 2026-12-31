/* =====================================================================
   도면ON — 건축·설비 블록 라이브러리 (무로고 · 도면 표준 탑뷰 벡터 13종)
   공조·환기 7종 / 문·창 2종 / 가구·위생 4종
   - 블록은 정의(로컬 mm 좌표)만 보관하고, 도면에는 {type:'block', name, x, y, rot}로 배치
   - 2D 렌더·히트테스트·DXF/SVG 내보내기·3D 입체 변환은 blockWorldEntities()로 펼쳐 사용
   ===================================================================== */
import { ebbox } from './dxf.js';

const R = (x, y, w, h) => ({ t: 'rect', x, y, w, h });
const L = (x1, y1, x2, y2) => ({ t: 'line', x1, y1, x2, y2 });
const C = (cx, cy, r) => ({ t: 'circle', cx, cy, r });
const A = (cx, cy, r, a0, a1) => ({ t: 'arc', cx, cy, r, a0, a1 });
const PG = (pts) => ({ t: 'poly', pts, closed: true });

export const BLOCK_CATS = [
  { id: 'all', name: '전체' },
  { id: 'hvac', name: '공조·환기' },
  { id: 'opening', name: '문·창' },
  { id: 'furn', name: '가구·위생' },
  { id: 'elec', name: '전기' },
  { id: 'plumb', name: '위생·배관' }
];

/* zb: 3D 돌출 기준 ('ceil' 천장 하부 · 'floor' 바닥 · 'door' 문 0~2100 · 'win' 창 900~2100) */
export const BLOCKS = [
  /* ─────────── 공조·환기 (설비 레이어) ─────────── */
  {
    id: 'ac4way', name: '시스템에어컨 4WAY', cat: 'hvac', layer: '설비', zb: 'ceil', zh: 260,
    prims: [
      R(-430, -430, 860, 860), R(-250, -250, 500, 500),
      R(-200, 280, 400, 130), R(-200, -410, 400, 130), R(-410, -200, 130, 400), R(280, -200, 130, 400),
      C(0, 0, 120), L(-120, 0, 120, 0), L(0, -120, 0, 120),
      L(-250, 250, -430, 430), L(250, 250, 430, 430), L(-250, -250, -430, -430), L(250, -250, 430, -430)
    ]
  },
  {
    id: 'ac1way', name: '시스템에어컨 1WAY', cat: 'hvac', layer: '설비', zb: 'ceil', zh: 230,
    prims: [
      R(-550, -165, 1100, 330), R(-500, -110, 1000, 220),
      R(-480, -150, 960, 50), L(-440, 65, 440, 65), L(-440, 10, 440, 10),
      C(-500, 130, 14), C(500, 130, 14)
    ]
  },
  {
    id: 'ac2way', name: '시스템에어컨 2WAY', cat: 'hvac', layer: '설비', zb: 'ceil', zh: 260,
    prims: [
      R(-430, -430, 860, 860), R(-260, -260, 520, 520),
      R(-220, 290, 440, 120), R(-220, -410, 440, 120),
      C(0, 0, 110), L(-110, 0, 110, 0), L(0, -110, 0, 110)
    ]
  },
  {
    id: 'ac360', name: '시스템에어컨 원형 360', cat: 'hvac', layer: '설비', zb: 'ceil', zh: 320,
    prims: [
      C(0, 0, 440), C(0, 0, 290), C(0, 0, 100),
      A(0, 0, 360, 10, 70), A(0, 0, 360, 130, 190), A(0, 0, 360, 250, 310),
      L(-100, 0, 100, 0), L(0, -100, 0, 100)
    ]
  },
  {
    id: 'acwall', name: '시스템에어컨 벽걸이', cat: 'hvac', layer: '설비', zb: 'ceil', zh: 290,
    prims: [
      R(-450, -150, 900, 300), R(-410, -110, 820, 220),
      L(-390, -70, 390, -70), L(-390, -20, 390, -20), L(-390, 30, 390, 30),
      C(400, 90, 14), C(400, 110, 14)
    ]
  },
  {
    id: 'outdoor', name: '실외기 (단일)', cat: 'hvac', layer: '설비', zb: 'floor', zh: 850,
    prims: [
      R(-480, -180, 960, 360),
      C(-180, 0, 280), C(-180, 0, 90), C(-180, 0, 180),
      L(-460, 0, 100, 0), L(-180, -280, -180, 280),
      L(140, -180, 140, 180), R(170, -140, 280, 280),
      L(180, -80, 430, -80), L(180, -20, 430, -20), L(180, 40, 430, 40), L(180, 100, 430, 100),
      L(-450, 150, -420, 180), L(420, 150, 450, 180)
    ]
  },
  {
    id: 'erv', name: '전열교환기 (ERV)', cat: 'hvac', layer: '설비', zb: 'ceil', zh: 400,
    prims: [
      R(-600, -280, 1200, 560), R(-520, -200, 1040, 400),
      C(-340, 0, 120), C(-340, 0, 38), C(340, 0, 120), C(340, 0, 38),
      PG([[-150, 0], [0, 150], [150, 0], [0, -150]]),
      L(-150, 0, 150, 0), L(0, -150, 0, 150),
      L(-340, -120, -340, -190), L(340, -120, 340, -190)
    ]
  },
  {
    id: 'diffuser', name: '급배기 디퓨저', cat: 'hvac', layer: '설비', zb: 'ceil', zh: 80,
    prims: [
      R(-300, -300, 600, 600), R(-240, -240, 480, 480), R(-180, -180, 360, 360),
      C(0, 0, 70), L(-300, -300, -180, -180), L(300, -300, 180, -180), L(300, 300, 180, 180), L(-300, 300, -180, 180)
    ]
  },

  /* ─────────── 문·창 (문/창 레이어) ─────────── */
  {
    id: 'door900', name: '여닫이문 (900)', cat: 'opening', layer: '문/창', zb: 'door', zh: 2100,
    prims: [
      L(0, 0, 900, 0), R(-25, 0, 50, 900), A(0, 0, 900, 0, 90),
      L(0, -70, 0, 70), L(900, -70, 900, 70)
    ]
  },
  {
    id: 'win1500', name: '창문 (1500)', cat: 'opening', layer: '문/창', zb: 'win', zh: 1200,
    prims: [
      R(-750, -90, 1500, 180), L(-750, 0, 750, 0),
      L(-250, -90, -250, 90), L(250, -90, 250, 90)
    ]
  },

  /* ─────────── 가구·위생 (가구 레이어) ─────────── */
  {
    id: 'toilet', name: '변기', cat: 'furn', layer: '가구', zb: 'floor', zh: 620,
    prims: [
      R(-200, 150, 400, 190), C(0, -60, 185), C(0, -60, 118),
      L(-150, 150, 150, 150)
    ]
  },
  {
    id: 'basin', name: '세면대', cat: 'furn', layer: '가구', zb: 'floor', zh: 800,
    prims: [
      R(-300, -250, 600, 500), C(0, -30, 170), C(0, -30, 28), R(-35, 190, 70, 55)
    ]
  },
  {
    id: 'bed_queen', name: '침대 (퀸)', cat: 'furn', layer: '가구', zb: 'floor', zh: 520,
    prims: [
      R(-750, -1000, 1500, 2000), R(-780, 1000, 1560, 90),
      R(-640, 560, 560, 340), R(80, 560, 560, 340), L(-750, 480, 750, 480)
    ]
  },
  {
    id: 'sofa3', name: '소파 (3인)', cat: 'furn', layer: '가구', zb: 'floor', zh: 780,
    prims: [
      R(-1050, -450, 2100, 900), R(-1050, 280, 2100, 170),
      R(-1050, -450, 170, 900), R(880, -450, 170, 900),
      L(-317, -280, -317, 280), L(317, -280, 317, 280)
    ]
  },

  /* ─────────── 전기 (v4.1 자동설계 — 전기 레이어) ─────────── */
  {
    id: 'db', name: '분전함 (DB)', cat: 'elec', layer: '전기', zb: 'floor', zh: 1200,
    prims: [
      R(-300, -100, 600, 200), R(-270, -70, 540, 140),
      L(-180, -70, -180, 70), L(-60, -70, -60, 70), L(60, -70, 60, 70), L(180, -70, 180, 70),
      L(-300, -100, -270, -70), L(300, 100, 270, 70)
    ]
  },
  {
    id: 'light', name: '조명 (LED 등기구)', cat: 'elec', layer: '전기', zb: 'ceil', zh: 70,
    prims: [
      R(-300, -150, 600, 300), L(-300, -150, 300, 150), L(300, -150, -300, 150), C(0, 0, 55)
    ]
  },
  {
    id: 'outlet', name: '콘센트', cat: 'elec', layer: '전기', zb: 'floor', zh: 110,
    prims: [
      C(0, 0, 120), A(0, 0, 75, 0, 180), L(-45, 15, -45, 45), L(45, 15, 45, 45)
    ]
  },
  {
    id: 'switch', name: '스위치', cat: 'elec', layer: '전기', zb: 'floor', zh: 110,
    prims: [
      C(0, 0, 105), L(-100, 0, 100, 0), L(0, -100, 0, 100), C(0, 0, 28)
    ]
  },

  /* ─────────── 위생·배관 (v4.1 자동설계 — 위생 레이어) ─────────── */
  {
    id: 'sink', name: '주방 싱크대', cat: 'plumb', layer: '위생', zb: 'floor', zh: 850,
    prims: [
      R(-600, -300, 1200, 600), R(-500, -220, 430, 440), R(60, -220, 430, 440),
      C(-285, 0, 60), C(275, 0, 60), R(-40, -260, 80, 60), L(0, -200, 0, -120)
    ]
  },
  {
    id: 'urinal', name: '소변기', cat: 'plumb', layer: '위생', zb: 'floor', zh: 420,
    prims: [
      R(-170, 60, 340, 120), A(0, 60, 170, 180, 360), A(0, 50, 110, 180, 360), C(0, 30, 26)
    ]
  },
  {
    id: 'shower', name: '샤워기', cat: 'plumb', layer: '위생', zb: 'floor', zh: 2200,
    prims: [
      R(-450, -450, 900, 900), R(-380, -380, 760, 760), C(0, 0, 90), C(0, 0, 30),
      L(-380, -380, -250, -250), L(380, -380, 250, -250), L(380, 380, 250, 250), L(-380, 380, -250, 250)
    ]
  },
  {
    id: 'bath', name: '욕조', cat: 'plumb', layer: '위생', zb: 'floor', zh: 600,
    prims: [
      R(-800, -375, 1600, 750), R(-720, -295, 1440, 590), C(-560, 0, 60), L(-480, 0, 360, 0), C(360, 0, 90)
    ]
  },
  {
    id: 'plsource', name: '급수·배수 인입 (PD)', cat: 'plumb', layer: '위생', zb: 'floor', zh: 1200,
    prims: [
      C(0, 0, 150), C(0, 0, 70), L(-150, 0, -70, 0), L(150, 0, 70, 0), L(0, 150, 0, 70), L(0, -150, 0, -70)
    ]
  }
];

export const BLOCK_MAP = {};
for (const b of BLOCKS) BLOCK_MAP[b.id] = b;

/* ── v4.0 사용자 블록(B 명령으로 정의 · 도면별) ── */
export const USER_BLOCKS = {};
export function getUserBlocks() { return USER_BLOCKS; }
export function setUserBlocks(obj) {
  for (const k of Object.keys(USER_BLOCKS)) delete USER_BLOCKS[k];
  if (obj && typeof obj === 'object') for (const k of Object.keys(obj)) { if (obj[k] && Array.isArray(obj[k].entities)) USER_BLOCKS[k] = obj[k]; }
}
export function registerUserBlock(def) { USER_BLOCKS[def.id] = def; return def; }
export function deleteUserBlock(id) { delete USER_BLOCKS[id]; }
export function blockDef(name) { return BLOCK_MAP[name] || USER_BLOCKS[name] || null; }
export function allBlockDefs() { return [...BLOCKS, ...Object.values(USER_BLOCKS)]; }

/* ───────────────────── 로컬 형상 컴파일 ───────────────────── */
const SHAPE_CACHE = new Map();
export function blockLocalShapes(def) {
  if (SHAPE_CACHE.has(def.id)) return SHAPE_CACHE.get(def.id);
  const shapes = [];
  for (const p of (def.prims || [])) {
    if (p.t === 'rect') {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      shapes.push({ k: 'poly', closed: true, pts: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }] });
    } else if (p.t === 'poly') {
      shapes.push({ k: 'poly', closed: p.closed !== false, pts: p.pts.map(q => ({ x: q[0], y: q[1] })) });
    } else if (p.t === 'line') {
      shapes.push({ k: 'line', x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2 });
    } else if (p.t === 'circle') {
      shapes.push({ k: 'circle', cx: p.cx, cy: p.cy, r: p.r });
    } else if (p.t === 'arc') {
      shapes.push({ k: 'arc', cx: p.cx, cy: p.cy, r: p.r, a0: p.a0, a1: p.a1 });
    }
  }
  SHAPE_CACHE.set(def.id, shapes);
  return shapes;
}

/* 블록 배치 엔티티 → 월드 좌표 기본 엔티티 목록 (2D 렌더·히트테스트·내보내기 공용)
   v3.1: 위치·회전·이름·레이어가 같으면 캐시된 결과 재사용 (대용량 블록 도면 고속화) */
const BW_CACHE = new WeakMap();
export function blockWorldEntities(e) {
  const def = e && blockDef(e.name);
  if (!def) return [];
  const sx = Number.isFinite(e.sx) && e.sx !== 0 ? e.sx : 1;
  const sy = Number.isFinite(e.sy) && e.sy !== 0 ? e.sy : 1;
  const key = `${e.name}|${e.x}|${e.y}|${e.rot || 0}|${sx}|${sy}|${e.layer || ''}|${e.color || ''}|${e.lw ?? ''}`;
  const hit = BW_CACHE.get(e);
  if (hit && hit.key === key) return hit.parts;
  const r = (e.rot || 0) * Math.PI / 180;
  const c = Math.cos(r), s = Math.sin(r);
  const W = (x, y) => ({ x: e.x + (x * sx) * c - (y * sy) * s, y: e.y + (x * sx) * s + (y * sy) * c });
  const out = [];
  if (def.user && Array.isArray(def.entities)) {
    // v4.0 사용자 블록 — 로컬 엔티티를 축척·회전·이동 변환해 펼침
    const uni = Math.abs(Math.abs(sx) - Math.abs(sy)) < 1e-9;
    const sc = Math.abs(sx) || 1;
    const base = { layer: e.layer, color: e.color ?? null, lw: e.lw ?? null };
    for (const le of def.entities) {
      if (!le || !le.type) continue;
      const lb = { ...base, color: e.color != null ? e.color : (le.color ?? null), lw: e.lw != null ? e.lw : (le.lw ?? null) };
      if (le.type === 'line') {
        const p = W(le.x1, le.y1), q = W(le.x2, le.y2);
        out.push({ ...lb, type: 'line', x1: p.x, y1: p.y, x2: q.x, y2: q.y });
      } else if (le.type === 'poly') {
        out.push({ ...lb, type: 'poly', closed: !!le.closed, pts: le.pts.map(p => { const q = W(p.x, p.y); return { x: q.x, y: q.y, bulge: uni ? (p.bulge || 0) : 0 }; }) });
      } else if (le.type === 'circle') {
        const q = W(le.cx, le.cy);
        if (uni) out.push({ ...lb, type: 'circle', cx: q.x, cy: q.y, r: le.r * sc });
        else {
          const pts = []; for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; pts.push({ ...W(le.cx + le.r * Math.cos(a), le.cy + le.r * Math.sin(a)), bulge: 0 }); }
          out.push({ ...lb, type: 'poly', closed: true, pts });
        }
      } else if (le.type === 'arc') {
        const q = W(le.cx, le.cy);
        const sweep = ((le.a1 - le.a0) % 360 + 360) % 360 || 360;
        if (uni) { const a0 = le.a0 + (e.rot || 0); out.push({ ...lb, type: 'arc', cx: q.x, cy: q.y, r: le.r * sc, a0, a1: a0 + sweep }); }
        else {
          const pts = []; const N = Math.max(6, Math.ceil(sweep / 7.5));
          for (let k = 0; k <= N; k++) { const a = (le.a0 + sweep * k / N) * Math.PI / 180; pts.push({ ...W(le.cx + le.r * Math.cos(a), le.cy + le.r * Math.sin(a)), bulge: 0 }); }
          out.push({ ...lb, type: 'poly', closed: false, pts });
        }
      } else if (le.type === 'text') {
        const q = W(le.x, le.y);
        out.push({ ...lb, type: 'text', x: q.x, y: q.y, text: le.text, h: (le.h || 150) * sc, rot: (le.rot || 0) + (e.rot || 0) });
      } else if (le.type === 'hatch') {
        out.push({ ...lb, type: 'hatch', pattern: le.pattern, spacing: (le.spacing || 100) * sc, angle: le.angle || 0, pts: (le.pts || []).map(p => { const q = W(p.x, p.y); return { x: q.x, y: q.y }; }) });
      } else if (le.type === 'point') {
        const q = W(le.x, le.y); out.push({ ...lb, type: 'point', x: q.x, y: q.y });
      } else if (le.type === 'dim' && (!le.dimType || le.dimType === 'linear' || le.dimType === 'aligned')) {
        const p = W(le.x1, le.y1), q = W(le.x2, le.y2);
        out.push({ ...lb, type: 'dim', x1: p.x, y1: p.y, x2: q.x, y2: q.y, off: (le.off || 0) * sc, text: le.text || null, h: (le.h || 180) * sc });
      }
    }
    BW_CACHE.set(e, { key, parts: out });
    return out;
  }
  const shapes = blockLocalShapes(def);
  for (const sh of shapes) {
    const base = { layer: e.layer, color: e.color ?? null, lw: e.lw ?? null };
    if (sh.k === 'line') {
      const p = W(sh.x1, sh.y1), q = W(sh.x2, sh.y2);
      out.push({ ...base, type: 'line', x1: p.x, y1: p.y, x2: q.x, y2: q.y });
    } else if (sh.k === 'poly') {
      out.push({ ...base, type: 'poly', closed: sh.closed !== false, pts: sh.pts.map(p => ({ ...W(p.x, p.y), bulge: 0 })) });
    } else if (sh.k === 'circle') {
      const q = W(sh.cx, sh.cy);
      out.push({ ...base, type: 'circle', cx: q.x, cy: q.y, r: sh.r * Math.abs(sx) });
    } else if (sh.k === 'arc') {
      const q = W(sh.cx, sh.cy);
      const sweep = ((sh.a1 - sh.a0) % 360 + 360) % 360 || 360;
      const a0 = sh.a0 + (e.rot || 0);
      out.push({ ...base, type: 'arc', cx: q.x, cy: q.y, r: sh.r * Math.abs(sx), a0, a1: a0 + sweep });
    }
  }
  BW_CACHE.set(e, { key, parts: out });
  return out;
}

export function blockBBox(e) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of blockWorldEntities(e)) {
    const b = ebbox(p);
    if (!b) continue;
    x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1);
  }
  if (!Number.isFinite(x0)) return null;
  return { x0, y0, x1, y1 };
}

/* 3D용: 닫힌 기본 형상(폴리곤·원) 중 다른 닫힌 형상 안에 들어간 장식 도형은 제외 */
function polyArea2(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p.x * q.y - q.x * p.y; }
  return a / 2;
}
function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
export function blockClosedShells(def) {
  const closed = [];
  for (const sh of blockLocalShapes(def)) {
    if (sh.k === 'poly' && sh.closed) {
      let cx = 0, cy = 0; sh.pts.forEach(p => { cx += p.x; cy += p.y; }); cx /= sh.pts.length; cy /= sh.pts.length;
      closed.push({ ...sh, area: Math.abs(polyArea2(sh.pts)), cx, cy });
    } else if (sh.k === 'circle') {
      closed.push({ ...sh, area: Math.PI * sh.r * sh.r, cx: sh.cx, cy: sh.cy });
    }
  }
  const out = [];
  for (let i = 0; i < closed.length; i++) {
    const a = closed[i];
    let hidden = false;
    for (let j = 0; j < closed.length; j++) {
      if (i === j) continue;
      const b = closed[j];
      if (b.area <= a.area * 1.02) continue;
      const inside = b.k === 'circle' ? Math.hypot(a.cx - b.cx, a.cy - b.cy) < b.r : pointInPoly(a.cx, a.cy, b.pts);
      if (inside) { hidden = true; break; }
    }
    if (!hidden) out.push(a);
  }
  return out;
}

/* 블록 하나의 전체(바깥) 경계 상자 (로컬) — 미리보기 SVG용 */
export function blockLocalBounds(def) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const push = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const sh of blockLocalShapes(def)) {
    if (sh.k === 'line') { push(sh.x1, sh.y1); push(sh.x2, sh.y2); }
    else if (sh.k === 'poly') sh.pts.forEach(p => push(p.x, p.y));
    else if (sh.k === 'circle') { push(sh.cx - sh.r, sh.cy - sh.r); push(sh.cx + sh.r, sh.cy + sh.r); }
    else if (sh.k === 'arc') {
      const sw = ((sh.a1 - sh.a0) % 360 + 360) % 360 || 360;
      for (let k = 0; k <= 12; k++) { const a = (sh.a0 + sw * k / 12) * Math.PI / 180; push(sh.cx + sh.r * Math.cos(a), sh.cy + sh.r * Math.sin(a)); }
    }
  }
  if (!Number.isFinite(x0)) return { x0: -100, y0: -100, x1: 100, y1: 100 };
  return { x0, y0, x1, y1 };
}

/* 타일 미리보기용 미니 SVG (무로고 · 도면 색상 통일) */
export function blockSvg(def) {
  const b = blockLocalBounds(def);
  const w = Math.max(b.x1 - b.x0, 1), h = Math.max(b.y1 - b.y0, 1);
  const pad = Math.max(w, h) * 0.08;
  const f = (v) => (Math.round(v * 10) / 10);
  const X = (x) => f(x), Y = (y) => f(-y);
  const parts = [];
  for (const sh of blockLocalShapes(def)) {
    if (sh.k === 'line') {
      parts.push(`<line x1="${X(sh.x1)}" y1="${Y(sh.y1)}" x2="${X(sh.x2)}" y2="${Y(sh.y2)}"/>`);
    } else if (sh.k === 'poly') {
      const pts = sh.pts.map(p => `${X(p.x)},${Y(p.y)}`).join(' ');
      parts.push(sh.closed
        ? `<polygon points="${pts}" class="bf"/>`
        : `<polyline points="${pts}"/>`);
    } else if (sh.k === 'circle') {
      parts.push(`<circle cx="${X(sh.cx)}" cy="${Y(sh.cy)}" r="${f(sh.r)}" class="bf"/>`);
    } else if (sh.k === 'arc') {
      const sw = ((sh.a1 - sh.a0) % 360 + 360) % 360 || 360;
      const sx = sh.cx + sh.r * Math.cos(sh.a0 * Math.PI / 180), sy = sh.cy + sh.r * Math.sin(sh.a0 * Math.PI / 180);
      const ex = sh.cx + sh.r * Math.cos(sh.a1 * Math.PI / 180), ey = sh.cy + sh.r * Math.sin(sh.a1 * Math.PI / 180);
      parts.push(`<path d="M${X(sx)} ${Y(sy)} A${f(sh.r)} ${f(sh.r)} 0 ${sw > 180 ? 1 : 0} 0 ${X(ex)} ${Y(ey)}"/>`);
    }
  }
  return `<svg viewBox="${X(b.x0 - pad)} ${f(-(b.y1 + pad))} ${f(w + pad * 2)} ${f(h + pad * 2)}" stroke-width="${f(Math.max(w, h) * 0.058)}" aria-hidden="true" focusable="false">${parts.join('')}</svg>`;
}

/* 내보내기(DXF·SVG)용: 블록 배치를 기본 엔티티로 펼침 */
export function expandBlocksForExport(entities) {
  const out = [];
  for (const e of entities) {
    if (e.type === 'block') { for (const p of blockWorldEntities(e)) out.push(p); }
    else out.push(e);
  }
  return out;
}
