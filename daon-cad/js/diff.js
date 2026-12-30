/* =====================================================================
   다온스페이스 — v3.0 🔍 도면 신/구 비교 (Rev1 vs Rev2)
   - 엔티티 서명(sig)으로 동일 객체를 찾고, 남은 객체끼리 타입·레이어·근접도
     기반으로 "변경" 짝을 지은 뒤, 나머지를 추가/삭제로 분류한다.
   - 반환: { same:[base..], added:[rev2..], removed:[base..], changed:[{from,to}..], counts }
   - makeDemoRev2(): 1클릭 체험용 Rev2(객체 이동·크기 변경·삭제·추가)
   ===================================================================== */
import { ebbox, dimGeom } from './dxf.js';
import { blockBBox } from './blocks.js';

const q = (v) => Math.round((Number(v) || 0) * 10) / 10;
function ptsSig(pts, closed) {
  return (closed ? '1' : '0') + '|' + (pts || []).map(p => `${q(p.x)},${q(p.y)},${q(p.bulge || 0)}`).join(';');
}

export function entitySig(e) {
  const L = e.layer || '0';
  if (e.type === 'line') {
    const a = `${q(e.x1)},${q(e.y1)}`, b = `${q(e.x2)},${q(e.y2)}`;
    return `l|${L}|${a <= b ? a + '|' + b : b + '|' + a}`;
  }
  if (e.type === 'poly') return `p|${L}|${ptsSig(e.pts, e.closed)}`;
  if (e.type === 'circle') return `c|${L}|${q(e.cx)},${q(e.cy)},${q(e.r)}`;
  if (e.type === 'arc') return `a|${L}|${q(e.cx)},${q(e.cy)},${q(e.r)},${q(e.a0)},${q(e.a1)}`;
  if (e.type === 'text') return `t|${L}|${q(e.x)},${q(e.y)},${q(e.h)},${q(e.rot || 0)}|${e.text || ''}`;
  if (e.type === 'dim') return `d|${L}|${q(e.x1)},${q(e.y1)},${q(e.x2)},${q(e.y2)},${q(e.off || 0)},${q(e.h || 180)}|${e.text || ''}`;
  if (e.type === 'block') return `b|${L}|${e.name}|${q(e.x)},${q(e.y)},${q(e.rot || 0)}`;
  if (e.type === 'hatch') return `h|${L}|${e.pattern}|${q(e.spacing)}|${ptsSig(e.pts, true)}`;
  return `?|${L}|${JSON.stringify(e)}`;
}

export function entBounds(e) {
  if (e.type === 'block') return blockBBox(e);
  return ebbox(e);
}
function mid(e, bb) {
  if (e.type === 'block') return { x: e.x, y: e.y };
  if (e.type === 'text') return { x: e.x, y: e.y };
  if (!bb) return { x: 0, y: 0 };
  return { x: (bb.x0 + bb.x1) / 2, y: (bb.y0 + bb.y1) / 2 };
}
function segLen(e) { return Math.hypot(e.x2 - e.x1, e.y2 - e.y1); }
function polyLen(e) {
  const pts = e.pts || []; let L = 0; const lim = e.closed ? pts.length : pts.length - 1;
  for (let i = 0; i < lim; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L += Math.hypot(b.x - a.x, b.y - a.y); }
  return L;
}
function centroid(e, bb) {
  if (e.type === 'poly' && e.pts && e.pts.length) {
    let x = 0, y = 0; for (const p of e.pts) { x += p.x; y += p.y; }
    return { x: x / e.pts.length, y: y / e.pts.length };
  }
  if (e.type === 'hatch' && e.pts && e.pts.length) {
    let x = 0, y = 0; for (const p of e.pts) { x += p.x; y += p.y; }
    return { x: x / e.pts.length, y: y / e.pts.length };
  }
  return mid(e, bb);
}

function pairCost(a, b, ba, bb) {
  if (a.type !== b.type) return null;
  if (a.type === 'block') {
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (a.name === b.name) return 0.25 * d;
    if (a.layer === b.layer) return 6000 + d;
    return null;
  }
  if ((a.layer || '0') !== (b.layer || '0')) {
    // 레이어만 바뀐 동일 모양은 "변경"으로 볼 수 있게 아주 비슷하면 허용
    const ca = centroid(a, ba), cb = centroid(b, bb);
    const d = Math.hypot(ca.x - cb.x, ca.y - cb.y);
    if (a.type === 'text' && a.text === b.text && d < 5) return 300 + d;
    return null;
  }
  const ca = centroid(a, ba), cb = centroid(b, bb);
  const d = Math.hypot(ca.x - cb.x, ca.y - cb.y);
  if (a.type === 'line') return d + Math.abs(segLen(a) - segLen(b));
  if (a.type === 'poly') return d + 0.5 * Math.abs(polyLen(a) - polyLen(b)) + Math.abs((a.pts || []).length - (b.pts || []).length) * 150;
  if (a.type === 'circle') return Math.hypot(a.cx - b.cx, a.cy - b.cy) + 2 * Math.abs(a.r - b.r);
  if (a.type === 'arc') return Math.hypot(a.cx - b.cx, a.cy - b.cy) + Math.abs(a.r - b.r) + Math.abs(((a.a0 - b.a0 + 540) % 360) - 180) * 5;
  if (a.type === 'text') return d + (a.text === b.text ? 0 : 2500 + Math.abs((a.text || '').length - (b.text || '').length) * 120) + Math.abs((a.h || 0) - (b.h || 0)) * 3;
  if (a.type === 'dim') {
    const d1 = Math.hypot(a.x1 - b.x1, a.y1 - b.y1) + Math.hypot(a.x2 - b.x2, a.y2 - b.y2);
    const d2 = Math.hypot(a.x1 - b.x2, a.y1 - b.y2) + Math.hypot(a.x2 - b.x1, a.y2 - b.y1);
    return Math.min(d1, d2) + Math.abs((a.off || 0) - (b.off || 0));
  }
  if (a.type === 'hatch') return (a.pattern === b.pattern ? 0 : 2000) + d + Math.abs((a.pts || []).length - (b.pts || []).length) * 150;
  return null;
}

export function diffEntities(base, rev2) {
  // 1) 완전 동일 매칭
  const pool = new Map();
  for (const e of base) {
    const s = entitySig(e);
    if (!pool.has(s)) pool.set(s, []);
    pool.get(s).push(e);
  }
  const same = [];
  const unmatchedB = [];
  const matchedA = new Set();
  for (const e of rev2) {
    const s = entitySig(e);
    const arr = pool.get(s);
    if (arr && arr.length) {
      const hit = arr.shift();
      same.push(hit);
      matchedA.add(hit);
    } else unmatchedB.push(e);
  }
  const unmatchedA = base.filter(e => !matchedA.has(e));
  // 2) 변경 짝짓기 (greedy 최소 비용)
  const bboxA = new Map(unmatchedA.map(e => [e, entBounds(e)]));
  const bboxB = new Map(unmatchedB.map(e => [e, entBounds(e)]));
  let all = [...unmatchedA, ...unmatchedB];
  let dx0 = Infinity, dy0 = Infinity, dx1 = -Infinity, dy1 = -Infinity;
  for (const e of all) {
    const b = bboxA.get(e) || bboxB.get(e); if (!b) continue;
    dx0 = Math.min(dx0, b.x0); dy0 = Math.min(dy0, b.y0); dx1 = Math.max(dx1, b.x1); dy1 = Math.max(dy1, b.y1);
  }
  const diag = Number.isFinite(dx0) ? Math.hypot(dx1 - dx0, dy1 - dy0) : 5000;
  const thresh = Math.max(2500, diag * 0.16);
  const cands = [];
  if (unmatchedA.length * unmatchedB.length <= 40000) {
    for (let i = 0; i < unmatchedA.length; i++) {
      const a = unmatchedA[i], ba = bboxA.get(a);
      for (let j = 0; j < unmatchedB.length; j++) {
        const b = unmatchedB[j];
        const cost = pairCost(a, b, ba, bboxB.get(b));
        if (cost == null) continue;
        const lim = b.type === 'block' ? Math.max(thresh * 3, 12000) : thresh;
        if (cost <= lim) cands.push({ i, j, cost });
      }
    }
  }
  cands.sort((x, y) => x.cost - y.cost);
  const usedA = new Set(), usedB = new Set();
  const changed = [];
  for (const c of cands) {
    if (usedA.has(c.i) || usedB.has(c.j)) continue;
    usedA.add(c.i); usedB.add(c.j);
    changed.push({ from: unmatchedA[c.i], to: unmatchedB[c.j], cost: c.cost });
  }
  const removed = unmatchedA.filter((_, i) => !usedA.has(i));
  const added = unmatchedB.filter((_, j) => !usedB.has(j));
  return {
    same, added, removed, changed,
    counts: { same: same.length, added: added.length, removed: removed.length, changed: changed.length }
  };
}

/* 1클릭 체험용 Rev2: 현재 도면을 복제해 객체 이동·크기 변경·삭제·추가 */
export function makeDemoRev2(entities) {
  const out = JSON.parse(JSON.stringify(entities || []));
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (const e of out) { const b = entBounds(e); if (!b) continue; bx0 = Math.min(bx0, b.x0); by0 = Math.min(by0, b.y0); bx1 = Math.max(bx1, b.x1); by1 = Math.max(by1, b.y1); }
  if (!Number.isFinite(bx0)) { bx0 = 0; by0 = 0; bx1 = 6000; by1 = 4000; }
  let changedN = 0, removedN = 0, addedN = 0;

  // ① 블록 이동 → 변경
  const bi = out.findIndex(e => e.type === 'block' && e.name.startsWith('ac'));
  const bi2 = bi >= 0 ? bi : out.findIndex(e => e.type === 'block');
  if (bi2 >= 0) { out[bi2].x += 750; out[bi2].y += 450; changedN++; }

  // ② 닫힌 비-벽체 폴리라인 크기 변경 → 변경
  const polyCands = out.map((e, i) => ({ e, i })).filter(o => o.i !== bi2 && o.e.type === 'poly' && o.e.closed && o.e.layer !== '벽체' && o.e.layer !== '문/창' && (o.e.pts || []).length >= 3);
  if (polyCands.length) {
    const t = polyCands[0].e; const b = entBounds(t);
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    for (const p of t.pts) { p.x = cx + (p.x - cx) * 1.28; p.y = cy + (p.y - cy) * 0.82; }
    changedN++;
  }

  // ③ 벽체가 아닌 객체 하나 삭제 → 삭제
  const delCands = out.map((e, i) => ({ e, i })).filter(o => o.i !== bi2 && o.e.type === 'poly' && o.e.layer === '0' && (o.e.pts || []).length >= 3);
  const delPick = delCands.length > 1 ? delCands[delCands.length - 1] : null;
  if (delPick) { out.splice(delPick.i, 1); removedN++; }

  // ④ 새 시스템에어컨 4WAY 블록 + 선 추가 → 추가
  out.push({ type: 'block', name: 'ac4way', layer: '설비', color: null, lw: null, x: bx1 + 1600, y: by0 + 1200, rot: 0 });
  out.push({ type: 'line', layer: '0', color: null, lw: null, x1: bx0, y1: by1 + 900, x2: bx1, y2: by1 + 900 });
  addedN += 2;
  return { entities: out, summary: { changedN, removedN, addedN } };
}
