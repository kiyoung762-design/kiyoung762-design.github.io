/* =====================================================================
   도면ON — 3D 보기 (순수 Canvas 2D 소프트웨어 렌더러 · 외부 라이브러리 0)
   - 2D 도면을 레이어 규칙으로 자동 돌출:
       벽체 계열 → 층고(기본 2,800mm, 1,000~5,000 조절)
       문/창     → 반투명 유리 (문 2,100mm · 창 900~2,100mm)
       설비 계열 → 장비 높이 900mm (박스·실린더)
       그 외     → 바닥(0mm) 기준선으로 투영
   - 궤도 회전 · 핀치/휠 줌 · 탑뷰/아이소/정면 프리셋 · OBJ 내보내기
   ===================================================================== */

import { BLOCK_MAP, blockClosedShells, blockLocalShapes } from './blocks.js';

const WALL_RGB = [203, 212, 226];
const GLASS_RGB = [110, 200, 255];
const EQUIP_RGB = [232, 178, 88];
const PIPE_RGB = [205, 160, 80];
const FURN_RGB = [222, 168, 122];
const FLOOR = { walls: [205, 214, 228], glass: [120, 205, 255], equip: [231, 180, 92] };

export function layerKind(name) {
  const n = String(name || '');
  if (/벽|wall/i.test(n)) return 'wall';
  if (/문|창|door|window|opening/i.test(n)) return 'opening';
  if (/냉매|refpipe/i.test(n)) return 'refpipe';
  if (/덕트|duct/i.test(n)) return 'duct';
  if (/설비|장비|기계|equip|mep|배관|pipe/i.test(n)) return 'equip';
  if (/가구|furniture|비품/i.test(n)) return 'furniture';
  if (/치수|dim/i.test(n)) return 'dim';
  if (/문자|text/i.test(n)) return 'text';
  return 'other';
}

/* ───────────────────── 기하 빌더 ───────────────────── */
function hexToRgb(hex) {
  const h = String(hex || '#FFFFFF').replace('#', '');
  if (h.length !== 6) return [230, 237, 247];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

/* 단순 다각형 삼각분할(이어 클리핑) — CCW 꼭짓점 → 삼각형 인덱스 배열 */
function triangulate(pts) {
  const n = pts.length;
  if (n < 3) return [];
  if (n === 3) return [[0, 1, 2]];
  const area = polyArea(pts);
  const idx = pts.map((_, i) => i);
  if (area < 0) idx.reverse();
  const tris = [];
  let guard = 0;
  const cross2 = (a, b, c) => (pts[b].x - pts[a].x) * (pts[c].y - pts[a].y) - (pts[b].y - pts[a].y) * (pts[c].x - pts[a].x);
  const inTri = (p, a, b, c) => {
    const d1 = cross2(a, b, p), d2 = cross2(b, c, p), d3 = cross2(c, a, p);
    return d1 >= -1e-9 && d2 >= -1e-9 && d3 >= -1e-9;
  };
  while (idx.length > 3 && guard++ < 4000) {
    let found = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i - 1 + idx.length) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      if (cross2(a, b, c) <= 1e-9) continue;
      let inside = false;
      for (const p of idx) {
        if (p === a || p === b || p === c) continue;
        if (inTri(p, a, b, c)) { inside = true; break; }
      }
      if (inside) continue;
      tris.push([a, b, c]);
      idx.splice(i, 1);
      found = true;
      break;
    }
    if (!found) break;
  }
  if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]);
  return tris;
}
function polyArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p.x * q.y - q.x * p.y; }
  return a / 2;
}

function makeBuilder() {
  const faces = [];   // {pts:[[x,y,z]..], n:[..], rgb:[r,g,b], alpha, group}
  const lines = [];   // {x1,y1,x2,y2,rgb}
  const addFace = (pts, n, rgb, alpha, group) => faces.push({ pts, n, rgb, alpha, group });

  function addPrism(pts, z0, z1, rgb, alpha, group) {
    if (!pts || pts.length < 3) return;
    let P = pts.map(p => ({ x: p.x, y: p.y }));
    if (polyArea(P) < 0) P = P.reverse();
    if (z1 <= z0) return;
    // 윗면
    const tris = triangulate(P);
    for (const t of tris) addFace(t.map(i => [P[i].x, P[i].y, z1]), [0, 0, 1], rgb, alpha, group);
    // 밑면
    for (const t of tris) addFace([t[2], t[1], t[0]].map(i => [P[i].x, P[i].y, z0]), [0, 0, -1], rgb, alpha, group);
    // 측면
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      if (L < 1e-6) continue;
      const n = [dy / L, -dx / L, 0];
      addFace([[a.x, a.y, z0], [b.x, b.y, z0], [b.x, b.y, z1], [a.x, a.y, z1]], n, rgb, alpha, group);
    }
  }

  function addCylinder(cx, cy, r, z0, z1, rgb, alpha, group, seg = 24) {
    if (r <= 0 || z1 <= z0) return;
    const top = [], bot = [];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      top.push([cx + r * c, cy + r * s, z1]);
      bot.push([cx + r * c, cy + r * s, z0]);
    }
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      const a = (i / seg) * Math.PI * 2, b = (j / seg) * Math.PI * 2;
      const n = [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0];
      addFace([bot[i], bot[j], top[j], top[i]], n, rgb, alpha, group);
      addFace([[cx, cy, z1], top[i], top[j]], [0, 0, 1], rgb, alpha, group);
      addFace([[cx, cy, z0], bot[j], bot[i]], [0, 0, -1], rgb, alpha, group);
    }
  }

  function addLineBox(x1, y1, x2, y2, thick, z0, z1, rgb, alpha, group) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    if (L < 1e-6) return;
    const nx = -dy / L, ny = dx / L, hw = thick / 2;
    addPrism([
      { x: x1 + nx * hw, y: y1 + ny * hw }, { x: x1 - nx * hw, y: y1 - ny * hw },
      { x: x2 - nx * hw, y: y2 - ny * hw }, { x: x2 + nx * hw, y: y2 + ny * hw }
    ], z0, z1, rgb, alpha, group);
  }

  function addGroundLine(x1, y1, x2, y2, rgb) { lines.push({ x1, y1, x2, y2, rgb }); }

  return { faces, lines, addPrism, addCylinder, addLineBox, addGroundLine };
}

/* 점 목록(폴리라인) → 선분 배열 */
function polySegs(pts, closed) {
  const segs = [];
  const n = pts.length;
  if (n < 2) return segs;
  const lim = closed ? n : n - 1;
  for (let i = 0; i < lim; i++) segs.push([pts[i], pts[(i + 1) % n]]);
  return segs;
}

/* ───────────────────── 장면 빌드 ───────────────────── */
export function buildScene(entities, layers, opts = {}) {
  const H = Math.max(1000, Math.min(5000, Number(opts.wallHeight) || 2800));
  const layerMap = {};
  for (const l of layers) layerMap[l.name] = l;
  const b = makeBuilder();
  const counts = { walls: 0, glass: 0, equip: 0, furn: 0, ground: 0, pipe: 0, duct: 0 };
  const ext = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };

  const grow = (x, y) => { ext.x0 = Math.min(ext.x0, x); ext.y0 = Math.min(ext.y0, y); ext.x1 = Math.max(ext.x1, x); ext.y1 = Math.max(ext.y1, y); };

  const groundEntity = (e, rgb) => {
    if (e.type === 'line') { b.addGroundLine(e.x1, e.y1, e.x2, e.y2, rgb); counts.ground++; grow(e.x1, e.y1); grow(e.x2, e.y2); }
    else if (e.type === 'poly') {
      const raw = e.pts;
      for (let i = 0; i < (e.closed ? raw.length : raw.length - 1); i++) {
        const p = raw[i], q = raw[(i + 1) % raw.length];
        b.addGroundLine(p.x, p.y, q.x, q.y, rgb); grow(p.x, p.y); grow(q.x, q.y);
        if (p.bulge) {
          // bulge 호 근사
          const pts = bulgePts(p, q, p.bulge);
          let prev = p;
          for (const t of pts) { b.addGroundLine(prev.x, prev.y, t.x, t.y, rgb); grow(t.x, t.y); prev = t; }
        }
      }
      if (e.closed) counts.ground++;
    }
    else if (e.type === 'circle') {
      const seg = 36, r = e.r;
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
        const x1 = e.cx + r * Math.cos(a0), y1 = e.cy + r * Math.sin(a0), x2 = e.cx + r * Math.cos(a1), y2 = e.cy + r * Math.sin(a1);
        b.addGroundLine(x1, y1, x2, y2, rgb); grow(x1, y1);
      }
      counts.ground++;
    }
    else if (e.type === 'arc') {
      const s = ((e.a1 - e.a0) % 360 + 360) % 360 || 360, seg = Math.max(4, Math.ceil(s / 8));
      let px = e.cx + e.r * Math.cos(e.a0 * Math.PI / 180), py = e.cy + e.r * Math.sin(e.a0 * Math.PI / 180);
      for (let i = 1; i <= seg; i++) {
        const a = (e.a0 + s * i / seg) * Math.PI / 180;
        const x = e.cx + e.r * Math.cos(a), y = e.cy + e.r * Math.sin(a);
        b.addGroundLine(px, py, x, y, rgb); grow(x, y); px = x; py = y;
      }
      counts.ground++;
    }
    else if (e.type === 'dim') {
      if (e.dimType && e.dimType !== 'linear' && e.dimType !== 'aligned') { if (e.cx != null) grow(e.cx, e.cy); else { grow(e.x1, e.y1); grow(e.x2, e.y2); } return; } // v4.0 고급 치수는 3D 바닥선 생략
      const dx = e.x2 - e.x1, dy = e.y2 - e.y1, L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L, off = e.off || 0, h = e.h || 180;
      const d1x = e.x1 + nx * off, d1y = e.y1 + ny * off, d2x = e.x2 + nx * off, d2y = e.y2 + ny * off;
      const sign = off >= 0 ? 1 : -1, ext2 = h * 1.2;
      b.addGroundLine(e.x1, e.y1, d1x + nx * sign * ext2, d1y + ny * sign * ext2, rgb);
      b.addGroundLine(e.x2, e.y2, d2x + nx * sign * ext2, d2y + ny * sign * ext2, rgb);
      b.addGroundLine(d1x, d1y, d2x, d2y, rgb);
      grow(e.x1, e.y1); grow(e.x2, e.y2); grow(d1x, d1y); grow(d2x, d2y);
      counts.ground++;
    }
    else if (e.type === 'text') {
      grow(e.x, e.y);
    } else if (e.type === 'hatch') {
      const pts = e.pts || [];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        b.addGroundLine(p.x, p.y, q.x, q.y, rgb); grow(p.x, p.y); grow(q.x, q.y);
      }
    }
  };

  const wallHeightOf = (e, kind) => H;

  for (const e of entities) {
    const lay = layerMap[e.layer] || { color: '#e6edf7', visible: true };
    if (lay.visible === false) continue;
    const kind = layerKind(e.layer);
    const lrgb = hexToRgb(lay.color);

    // 해칭(Hatch)은 3D에서 외곽 기준선으로만 표시 (돌출하지 않음)
    if (e.type === 'hatch') { groundEntity(e, lrgb); continue; }

    // ── 블록 배치: 블록 정의를 3D 입체로 자동 반영 ──
    if (e.type === 'block') {
      const def = BLOCK_MAP[e.name];
      if (!def) continue;
      const cat = kind === 'opening' ? 'glass' : kind === 'furniture' ? 'furn' : 'equip';
      const rgb = cat === 'glass' ? GLASS_RGB : cat === 'furn' ? FURN_RGB : EQUIP_RGB;
      const alpha = cat === 'glass' ? 0.42 : 1;
      const group = cat === 'glass' ? 'glass' : cat === 'furn' ? 'furn' : 'equip';
      let z0 = 0, z1 = Math.min(def.zh || 600, H);
      if (def.zb === 'ceil') { z1 = H; z0 = Math.max(0, H - (def.zh || 300)); }
      else if (def.zb === 'door') { z0 = 0; z1 = Math.min(2100, H); }
      else if (def.zb === 'win') { z0 = Math.min(900, H * 0.35); z1 = Math.max(z0 + 150, Math.min(2100, H)); }
      const r = (e.rot || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
      const W = (x, y) => ({ x: e.x + x * c - y * s, y: e.y + x * s + y * c });
      for (const sh of blockClosedShells(def)) {
        if (sh.k === 'poly') {
          const pts = sh.pts.map(p => W(p.x, p.y));
          b.addPrism(pts, z0, z1, rgb, alpha, group);
          pts.forEach(p => grow(p.x, p.y));
          counts[cat]++;
        } else if (sh.k === 'circle') {
          const q = W(sh.cx, sh.cy);
          b.addCylinder(q.x, q.y, sh.r, z0, z1, rgb, alpha, group);
          grow(q.x - sh.r, q.y - sh.r); grow(q.x + sh.r, q.y + sh.r);
          counts[cat]++;
        }
      }
      for (const sh of blockLocalShapes(def)) {
        if (sh.k === 'line') {
          const p = W(sh.x1, sh.y1), q = W(sh.x2, sh.y2);
          b.addGroundLine(p.x, p.y, q.x, q.y, lrgb); grow(p.x, p.y); grow(q.x, q.y); counts.ground++;
        } else if (sh.k === 'arc') {
          const sw = ((sh.a1 - sh.a0) % 360 + 360) % 360 || 360;
          const seg = Math.max(4, Math.ceil(sw / 12));
          const ctr = W(sh.cx, sh.cy);
          let prev = null;
          for (let i = 0; i <= seg; i++) {
            const a = (sh.a0 + sw * i / seg + (e.rot || 0)) * Math.PI / 180;
            const pt = { x: ctr.x + sh.r * Math.cos(a), y: ctr.y + sh.r * Math.sin(a) };
            if (prev) { b.addGroundLine(prev.x, prev.y, pt.x, pt.y, lrgb); grow(pt.x, pt.y); counts.ground++; }
            else grow(pt.x, pt.y);
            prev = pt;
          }
        }
      }
      continue;
    }

    let cat = 'ground';
    if (kind === 'wall') cat = 'wall';
    else if (kind === 'opening') cat = 'opening';
    else if (kind === 'equip') cat = 'equip';

    if (cat === 'wall') {
      let made = false;
      if (e.type === 'poly' && e.closed && e.pts.length >= 3) {
        b.addPrism(e.pts, 0, H, WALL_RGB, 1, 'walls'); counts.walls++; made = true;
        e.pts.forEach(p => grow(p.x, p.y));
      } else if (e.type === 'poly') {
        for (const [p, q] of polySegs(e.pts, !!e.closed)) {
          b.addLineBox(p.x, p.y, q.x, q.y, 180, 0, H, WALL_RGB, 1, 'walls'); counts.walls++; made = true;
          grow(p.x, p.y); grow(q.x, q.y);
        }
      } else if (e.type === 'line') {
        b.addLineBox(e.x1, e.y1, e.x2, e.y2, 180, 0, H, WALL_RGB, 1, 'walls'); counts.walls++; made = true;
        grow(e.x1, e.y1); grow(e.x2, e.y2);
      } else if (e.type === 'circle') {
        b.addCylinder(e.cx, e.cy, e.r, 0, H, WALL_RGB, 1, 'walls'); counts.walls++; made = true;
        grow(e.cx - e.r, e.cy - e.r); grow(e.cx + e.r, e.cy + e.r);
      }
      if (!made) groundEntity(e, lrgb);
      continue;
    }

    if (kind === 'refpipe' || kind === 'duct') {
      // ── 냉매배관 · 덕트: 천장 하부 높이로 입체 표시 ──
      const isDuct = kind === 'duct';
      const z1 = Math.max(300, H - (isDuct ? 60 : 150));
      const z0 = Math.max(0, z1 - (isDuct ? 300 : 90));
      const thick = isDuct ? 280 : 80;
      const rgb2 = e.color ? hexToRgb(e.color) : (isDuct ? [110, 196, 245] : [226, 148, 84]);
      const grp = isDuct ? 'duct' : 'pipe';
      let made = false;
      if (e.type === 'poly') {
        for (const [p, q] of polySegs(e.pts, !!e.closed)) {
          b.addLineBox(p.x, p.y, q.x, q.y, thick, z0, z1, rgb2, 1, grp); counts[grp]++; grow(p.x, p.y); grow(q.x, q.y); made = true;
        }
      } else if (e.type === 'line') {
        b.addLineBox(e.x1, e.y1, e.x2, e.y2, thick, z0, z1, rgb2, 1, grp); counts[grp]++; grow(e.x1, e.y1); grow(e.x2, e.y2); made = true;
      }
      if (!made) groundEntity(e, rgb2);
      continue;
    }

    if (cat === 'opening') {
      const isWin = e.kind === 'window';
      const z0 = isWin ? Math.min(900, H * 0.35) : 0;
      const z1 = Math.max(z0 + 150, Math.min(2100, H));
      let made = false;
      if (e.type === 'poly' && e.closed && e.pts.length >= 3) {
        b.addPrism(e.pts, z0, z1, GLASS_RGB, 0.42, 'glass'); counts.glass++; made = true;
        e.pts.forEach(p => grow(p.x, p.y));
      } else if (e.type === 'poly') {
        for (const [p, q] of polySegs(e.pts, !!e.closed)) { b.addLineBox(p.x, p.y, q.x, q.y, 60, z0, z1, GLASS_RGB, 0.42, 'glass'); counts.glass++; made = true; }
      } else if (e.type === 'line') {
        b.addLineBox(e.x1, e.y1, e.x2, e.y2, 50, z0, z1, GLASS_RGB, 0.42, 'glass'); counts.glass++; made = true;
      } else if (e.type === 'circle') {
        b.addCylinder(e.cx, e.cy, e.r, z0, z1, GLASS_RGB, 0.42, 'glass'); counts.glass++; made = true;
      }
      if (!made) groundEntity(e, lrgb);
      continue;
    }

    if (cat === 'equip') {
      const EH = 900;
      let made = false;
      if (e.type === 'poly' && e.closed && e.pts.length >= 3) {
        b.addPrism(e.pts, 0, EH, EQUIP_RGB, 1, 'equip'); counts.equip++; made = true;
        e.pts.forEach(p => grow(p.x, p.y));
      } else if (e.type === 'poly') {
        for (const [p, q] of polySegs(e.pts, !!e.closed)) { b.addLineBox(p.x, p.y, q.x, q.y, 70, 0, EH, PIPE_RGB, 1, 'equip'); counts.equip++; made = true; }
      } else if (e.type === 'line') {
        b.addLineBox(e.x1, e.y1, e.x2, e.y2, 70, 0, EH, PIPE_RGB, 1, 'equip'); counts.equip++; made = true;
        grow(e.x1, e.y1); grow(e.x2, e.y2);
      } else if (e.type === 'circle') {
        b.addCylinder(e.cx, e.cy, e.r, 0, EH, EQUIP_RGB, 1, 'equip'); counts.equip++; made = true;
        grow(e.cx - e.r, e.cy - e.r); grow(e.cx + e.r, e.cy + e.r);
      }
      if (!made) groundEntity(e, lrgb);
      continue;
    }

    // 나머지 레이어 → 바닥 기준선
    groundEntity(e, lrgb);
  }

  if (!Number.isFinite(ext.x0)) { ext.x0 = 0; ext.y0 = 0; ext.x1 = 1000; ext.y1 = 1000; }
  ext.z0 = 0; ext.z1 = H;
  return { faces: b.faces, lines: b.lines, counts, bbox: ext, height: H };
}

function bulgePts(p1, p2, bulge) {
  const dx = p2.x - p1.x, dy = p2.y - p1.y, chord = Math.hypot(dx, dy);
  if (!bulge || chord < 1e-9) return [p2];
  const theta = 4 * Math.atan(Math.abs(bulge));
  const r = chord / (2 * Math.sin(theta / 2));
  const h = r * Math.cos(theta / 2) * (bulge >= 0 ? 1 : -1);
  const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2, nx = -dy / chord, ny = dx / chord;
  const cx = mx + nx * h, cy = my + ny * h;
  const a0 = Math.atan2(p1.y - cy, p1.x - cx);
  let sweep = Math.atan2(p2.y - cy, p2.x - cx) - a0;
  if (bulge > 0) { while (sweep <= 0) sweep += Math.PI * 2; } else { while (sweep >= 0) sweep -= Math.PI * 2; }
  const steps = Math.max(3, Math.ceil(theta / (Math.PI / 16))), pts = [];
  for (let i = 1; i <= steps; i++) { const a = a0 + sweep * i / steps; pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }); }
  return pts;
}

/* ───────────────────── 3D 뷰어 ───────────────────── */
const LIGHT = norm3([-0.45, -0.62, 0.78]);

export class View3D {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scene = { faces: [], lines: [], counts: { walls: 0, glass: 0, equip: 0, furn: 0, ground: 0 }, bbox: { x0: 0, y0: 0, x1: 1000, y1: 1000, z0: 0, z1: 2800 }, height: 2800 };
    this.yaw = -55; this.pitch = 32; this.dist = 20000;
    this.target = [0, 0, 0];
    this.active = false;
    this.dirty = true;
    this._autoFit = true;
    this._R = 5000;
    this.fitDist = 12000;
    this.W = 0; this.H = 0;
    this.onHud = opts.onHud || null;
    this.pointers = new Map();
    this._bind();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  setActive(on) {
    this.active = !!on;
    if (on) { this.resize(); this._calcFit(); if (this._autoFit) this.dist = this.fitDist; this.draw(); }
  }
  setScene(scene, keepView) {
    this.scene = scene;
    const bb = scene.bbox;
    this.target = [(bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2, scene.height * 0.38];
    this._R = 0.5 * Math.hypot(bb.x1 - bb.x0, bb.y1 - bb.y0, scene.height);
    this._calcFit();
    if (!keepView) { this.dist = this.fitDist; this._autoFit = true; }
    else if (this._autoFit) this.dist = this.fitDist;
    this.dirty = true;
    if (this.onHud) this.onHud(scene.counts);
  }
  _calcFit() {
    const R = this._R || 5000;
    const vf = 42 * Math.PI / 180;
    const W = this.W || 1, H = this.H || 1;
    const hf = 2 * Math.atan(Math.tan(vf / 2) * (W / H));
    const f = Math.min(vf, hf);
    this.fitDist = Math.max(R / Math.sin(f / 2) * 1.1, 2000);
  }
  setPreset(name) {
    if (name === 'iso') { this.yaw = -55; this.pitch = 32; }
    else if (name === 'top') { this.yaw = -90; this.pitch = 89.5; }
    else if (name === 'front') { this.yaw = -90; this.pitch = 4; }
    this._calcFit();
    this.dist = this.fitDist;
    this._autoFit = true;
    this.dirty = true;
  }
  resize() {
    const c = this.canvas;
    const r = c.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.dpr = dpr; this.W = r.width; this.H = r.height;
    this._calcFit();
    if (this._autoFit) this.dist = this.fitDist;
    this.dirty = true;
  }

  _bind() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      c.setPointerCapture && c.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this._pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, dist: this.dist };
      }
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.active || !this.pointers.has(e.pointerId)) return;
      const prev = this.pointers.get(e.pointerId);
      const cur = { x: e.clientX, y: e.clientY };
      this.pointers.set(e.pointerId, cur);
      if (this.pointers.size === 1) {
        const dx = cur.x - prev.x, dy = cur.y - prev.y;
        this.yaw -= dx * 0.45;
        this.pitch = Math.max(0, Math.min(89.5, this.pitch + dy * 0.32));
        this.dirty = true;
      } else if (this.pointers.size === 2 && this._pinch) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        this.dist = Math.max((this.fitDist || 10000) * 0.12, Math.min((this.fitDist || 10000) * 8, this._pinch.dist * (this._pinch.d / d)));
        this._autoFit = false;
        this.dirty = true;
      }
    });
    const up = (e) => { this.pointers.delete(e.pointerId); if (this.pointers.size < 2) this._pinch = null; };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => {
      if (!this.active) return;
      e.preventDefault();
      this.dist = Math.max((this.fitDist || 10000) * 0.12, Math.min((this.fitDist || 10000) * 8, this.dist * Math.exp(e.deltaY * 0.0012)));
      this._autoFit = false;
      this.dirty = true;
    }, { passive: false });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _loop() {
    requestAnimationFrame(this._loop);
    if (!this.active || !this.dirty) return;
    this.dirty = false;
    this.draw();
  }

  camera() {
    const yaw = this.yaw * Math.PI / 180, pitch = this.pitch * Math.PI / 180;
    const eye = [
      this.target[0] + this.dist * Math.cos(pitch) * Math.cos(yaw),
      this.target[1] + this.dist * Math.cos(pitch) * Math.sin(yaw),
      this.target[2] + this.dist * Math.sin(pitch)
    ];
    const fwd = norm3(sub(this.target, eye));
    const right = [-Math.sin(yaw), Math.cos(yaw), 0];
    const up = cross(right, fwd);
    return { eye, fwd, right, up };
  }

  draw() {
    const ctx = this.ctx, W = this.W || this.canvas.clientWidth, H = this.H || this.canvas.clientHeight;
    if (!W || !H) return;
    const dpr = this.dpr || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 배경 (세로 그라데이션)
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#121826');
    bg.addColorStop(0.55, '#0e131e');
    bg.addColorStop(1, '#090d15');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const cam = this.camera();
    const focal = (H / 2) / Math.tan(21 * Math.PI / 180);
    const cx0 = W / 2, cy0 = H / 2 + H * 0.02;
    const proj = (p) => {
      const v = sub(p, cam.eye);
      const z = dot(v, cam.fwd);
      if (z < 10) return null;
      return [cx0 + focal * dot(v, cam.right) / z, cy0 - focal * dot(v, cam.up) / z, z];
    };

    // ── 바닥 모눈 + 기준선 (z=0) ──
    const bb = this.scene.bbox;
    const spanX = bb.x1 - bb.x0, spanY = bb.y1 - bb.y0;
    const padX = spanX * 0.25 + 500, padY = spanY * 0.25 + 500;
    const gx0 = Math.floor((bb.x0 - padX) / 1000) * 1000, gx1 = Math.ceil((bb.x1 + padX) / 1000) * 1000;
    const gy0 = Math.floor((bb.y0 - padY) / 1000) * 1000, gy1 = Math.ceil((bb.y1 + padY) / 1000) * 1000;
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(90,110,145,0.16)';
    ctx.beginPath();
    for (let x = gx0; x <= gx1; x += 1000) { const a = proj([x, gy0, 0]), b = proj([x, gy1, 0]); if (a && b) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } }
    for (let y = gy0; y <= gy1; y += 1000) { const a = proj([gx0, y, 0]), b = proj([gx1, y, 0]); if (a && b) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } }
    ctx.stroke();
    // 원점 축 (X 빨강 · Y 초록)
    const ax = proj([gx1, 0, 0]), ay = proj([0, gy1, 0]), o = proj([0, 0, 0]);
    if (o && ax) { ctx.strokeStyle = 'rgba(229,72,77,0.55)'; ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(ax[0], ax[1]); ctx.stroke(); }
    if (o && ay) { ctx.strokeStyle = 'rgba(48,163,108,0.55)'; ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(ay[0], ay[1]); ctx.stroke(); }

    // ── 바닥 기준선 ──
    for (const l of this.scene.lines) {
      const a = proj([l.x1, l.y1, 3]), b = proj([l.x2, l.y2, 3]);
      if (!a || !b) continue;
      ctx.strokeStyle = `rgba(${l.rgb[0]},${l.rgb[1]},${l.rgb[2]},0.8)`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }

    // ── 면 정렬: 불투명 + 유리를 하나의 목록으로 뒤→앞 정렬(화가 알고리즘) ──
    const list = [];
    for (const f of this.scene.faces) {
      const c = [0, 0, 0];
      for (const p of f.pts) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }
      const k = f.pts.length; c[0] /= k; c[1] /= k; c[2] /= k;
      const vdir = sub(c, cam.eye);
      const facing = dot(f.n, vdir);
      const isGlass = f.alpha < 1;
      if (!isGlass && facing >= 0) continue; // 불투명 뒷면 컬링
      let ppts = [], zsum = 0, ok = true;
      for (const p of f.pts) { const q = proj(p); if (!q) { ok = false; break; } ppts.push(q); zsum += q[2]; }
      if (!ok) continue;
      const rec = { ppts, depth: zsum / k, f, isGlass, back: isGlass && facing >= 0 };
      // 유리의 앞면·뒷면은 모두 그려 입체감을 살린다
      list.push(rec);
    }
    list.sort((a, b) => b.depth - a.depth);

    const paint = (rec) => {
      const f = rec.f, p = rec.ppts, isGlass = rec.isGlass;
      const ndl = dot(f.n, LIGHT);
      let sh;
      if (isGlass) sh = 0.72 + 0.28 * Math.abs(ndl);
      else sh = 0.44 + 0.56 * Math.max(0, ndl);
      const r = Math.min(255, Math.round(f.rgb[0] * sh)), g = Math.min(255, Math.round(f.rgb[1] * sh)), b = Math.min(255, Math.round(f.rgb[2] * sh));
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.closePath();
      const gAlpha = rec.back ? f.alpha * 0.45 : f.alpha;
      ctx.fillStyle = isGlass ? `rgba(${Math.round(110 + 60 * Math.abs(ndl))},${Math.round(196 + 30 * Math.abs(ndl))},255,${gAlpha})` : `rgb(${r},${g},${b})`;
      ctx.fill();
      if (!isGlass) {
        ctx.strokeStyle = `rgba(${Math.round(r * 0.62)},${Math.round(g * 0.62)},${Math.round(b * 0.64)},0.85)`;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(190,235,255,0.7)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    };
    for (const rec of list) paint(rec);
  }

  exportOBJ() {
    const out = [];
    out.push('# 도면ON 3D — OBJ 내보내기');
    out.push('# 단위: mm · 층고 ' + this.scene.height + 'mm');
    out.push('');
    let vi = 1;
    const groups = new Map();
    for (const f of this.scene.faces) {
      if (!groups.has(f.group)) groups.set(f.group, []);
      groups.get(f.group).push(f);
    }
    const names = { walls: 'Walls', glass: 'Glass', equip: 'Equipment', furn: 'Furniture' };
    for (const [grp, faces] of groups) {
      out.push('o ' + (names[grp] || grp));
      const lines = [];
      for (const f of faces) {
        for (const p of f.pts) out.push(`v ${round3(p[0])} ${round3(p[1])} ${round3(p[2])}`);
        const n = f.pts.length;
        const idx = []; for (let i = 0; i < n; i++) idx.push(vi++);
        lines.push('f ' + idx.join(' '));
      }
      out.push(...lines);
      out.push('');
    }
    if (this.scene.lines.length) {
      out.push('o GroundLines');
      for (const l of this.scene.lines) {
        out.push(`v ${round3(l.x1)} ${round3(l.y1)} 0`);
        out.push(`v ${round3(l.x2)} ${round3(l.y2)} 0`);
        out.push(`l ${vi} ${vi + 1}`);
        vi += 2;
      }
    }
    return out.join('\n') + '\n';
  }
}
function round3(v) { return Math.round(v * 1000) / 1000; }
