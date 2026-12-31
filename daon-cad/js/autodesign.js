/* =====================================================================
   도면ON v4.1 — 4대 설비 자동설계 + 공용 표준 장비일람표 (autodesign.js)
   ① ❄️ 시스템에어컨 자동설계 — 실내기·실외기 → 냉매 메인/분기(Y분지관)·드레인·통신
   ② ⚡ 전기 분전함 자동설계 — DB → 전등/전열/냉난방/환기 회로 분리 + 부하·전류·차단기·전선
   ③ 🚿 위생·배관 자동설계 — 인입점(PD) → 급수(청) · 온수(적) · 오수/배수(갈·녹) 직교 배관
   ④ 📋 공용 표준 장비일람표 — 자동 집계 + 사용자 .csv/.xlsx 모델표 매핑 + .xlsx 내보내기
   ※ 모든 수치는 공용 표준 규격을 이용한 참고용 자동 산출이며, 실제 시공·인허가·
      전기/설비 안전 기준은 전문가 검토가 필수입니다. (특정 제조사·상표 미사용)
   - 외부 의존성 0 · 순수 함수 (엔티티 배열을 받아 생성 엔티티 배열을 돌려준다)
   ===================================================================== */
import { blockBBox } from './blocks.js';
import { zipStore, sheetXml } from './estimate.js';

export const AUTO_DISCLAIMER = '참고용 자동 산출 · 실제 시공·인허가·전기/설비 안전 기준은 전문가 검토 필수';

/* ───────────────────── 자동 생성 레이어 정의 ───────────────────── */
export const AUTO_LAYERS = [
  { name: 'AC-PIPE',  color: '#FF9248', lt: 'solid',  lw: 0.5 },
  { name: 'AC-DRAIN', color: '#38BDF8', lt: 'dashed', lw: 0.35 },
  { name: 'AC-COMM',  color: '#C79BFF', lt: 'center', lw: 0.25 },
  { name: 'EL-POWER', color: '#FFD166', lt: 'solid',  lw: 0.5 },
  { name: 'EL-LIGHT', color: '#4FD1A1', lt: 'solid',  lw: 0.5 },
  { name: 'PL-CW',    color: '#3AA0FF', lt: 'solid',  lw: 0.5 },
  { name: 'PL-HW',    color: '#FF5A5A', lt: 'solid',  lw: 0.5 },
  { name: 'PL-DR',    color: '#B6855A', lt: 'solid',  lw: 0.5 }
];

/* ───────────────────── ① 시스템에어컨 공용 표준 규격 ───────────────────── */
export const AC_INDOOR_SPEC = {
  ac4way: { ko: '시스템에어컨 4WAY 천장형', type: '천장형 4WAY', short: '4WAY 7.1kW', kw: 7.1, elecKw: 2.4, hp: 3, model: 'AC-4W-071', power: '220V 1Φ', liquid: 'Ø9.52', gas: 'Ø15.88', pipe: '액 Ø9.52 / 가스 Ø15.88', drain: 'Ø25 PVC', comm: '4심 제어' },
  ac2way: { ko: '시스템에어컨 2WAY 천장형', type: '천장형 2WAY', short: '2WAY 5.2kW', kw: 5.2, elecKw: 1.7, hp: 2, model: 'AC-2W-052', power: '220V 1Φ', liquid: 'Ø9.52', gas: 'Ø15.88', pipe: '액 Ø9.52 / 가스 Ø15.88', drain: 'Ø25 PVC', comm: '4심 제어' },
  ac1way: { ko: '시스템에어컨 1WAY', type: '천장형 1WAY', short: '1WAY 3.2kW', kw: 3.2, elecKw: 1.1, hp: 1.5, model: 'AC-1W-032', power: '220V 1Φ', liquid: 'Ø6.35', gas: 'Ø12.7', pipe: '액 Ø6.35 / 가스 Ø12.7', drain: 'Ø25 PVC', comm: '4심 제어' },
  ac360: { ko: '시스템에어컨 원형 360', type: '원형 360', short: '원형 360 8.0kW', kw: 8.0, elecKw: 2.6, hp: 3, model: 'AC-RD-080', power: '220V 1Φ', liquid: 'Ø9.52', gas: 'Ø15.88', pipe: '액 Ø9.52 / 가스 Ø15.88', drain: 'Ø25 PVC', comm: '4심 제어' },
  acwall: { ko: '시스템에어컨 벽걸이', type: '벽걸이', short: '벽걸이 2.3kW', kw: 2.3, elecKw: 0.75, hp: 1, model: 'AC-WL-023', power: '220V 1Φ', liquid: 'Ø6.35', gas: 'Ø9.52', pipe: '액 Ø6.35 / 가스 Ø9.52', drain: 'Ø16 PVC', comm: '4심 제어' }
};

/* 냉매 추가 충전량 일반 기준(kg/m · 액관 기준) */
export const REF_KG_PER_M = { 'Ø6.35': 0.022, 'Ø9.52': 0.054, 'Ø12.7': 0.11, 'Ø15.88': 0.18, 'Ø19.05': 0.25 };
export const AC_OUTDOOR_KW_PER_HP = 2.5;
const HP_STEPS = [2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30];

export function recommendOutdoorHp(kw) {
  const need = Math.max(2, Number(kw) || 0);
  for (const hp of HP_STEPS) if (hp * AC_OUTDOOR_KW_PER_HP >= need - 1e-6) return hp;
  return 30;
}
export function outdoorSpec(hp) {
  const h = Math.max(2, Math.round(Number(hp) || 2));
  return {
    ko: '실외기', type: h + 'HP 실외기', short: h + 'HP',
    kw: Math.round(h * AC_OUTDOOR_KW_PER_HP * 10) / 10, hp: h,
    elecKw: Math.round(h * 0.85 * 10) / 10,
    model: 'AC-OD-' + String(h).padStart(2, '0') + 'H',
    power: h >= 6 ? '380V 3Φ' : '220V 1Φ',
    pipe: h >= 8 ? '액 Ø12.7 / 가스 Ø19.05' : '액 Ø9.52 / 가스 Ø15.88'
  };
}

/* ───────────────────── ② 전기 회로 기준 ───────────────────── */
export const EL_BREAKERS = [10, 16, 20, 30, 40, 50, 63, 75, 100, 125, 150, 200];
export const EL_CIRCUIT_COLORS = ['#FFD166', '#4DA3FF', '#FF7B72', '#4FD1A1', '#C79BFF', '#FF9F5A', '#63C7FF', '#E879F9', '#A3E635', '#F472B6', '#38BDF8', '#FBBF24'];
export function nextBreaker(a) {
  const req = (Number(a) || 0) * 1.25;
  for (const b of EL_BREAKERS) if (b >= req - 1e-9) return b;
  return 250;
}
export function wireFor(a) {
  if (a <= 16) return '2.5sq';
  if (a <= 25) return '4.0sq';
  if (a <= 32) return '6.0sq';
  if (a <= 50) return '10sq';
  if (a <= 63) return '16sq';
  return '25sq';
}

/* ───────────────────── ③ 위생기구 기준 ───────────────────── */
export const FIXTURE_SPEC = {
  toilet: { ko: '양변기', cold: true, hot: false, drain: 'Ø100', drainKind: '오수', hw: 200, hh: 170 },
  urinal: { ko: '소변기', cold: true, hot: false, drain: 'Ø50', drainKind: '오수', hw: 170, hh: 180 },
  basin:  { ko: '세면대', cold: true, hot: true, drain: 'Ø50', drainKind: '잡배수', hw: 300, hh: 250 },
  sink:   { ko: '주방 싱크대', cold: true, hot: true, drain: 'Ø50', drainKind: '잡배수', hw: 600, hh: 300 },
  shower: { ko: '샤워기', cold: true, hot: true, drain: 'Ø50', drainKind: '잡배수', hw: 450, hh: 450 },
  bath:   { ko: '욕조', cold: true, hot: true, drain: 'Ø50', drainKind: '잡배수', hw: 800, hh: 375 }
};
export const DRAIN_COLOR = { '오수': '#B6855A', '잡배수': '#56C27A' };

/* ───────────────────── 기하 유틸 ───────────────────── */
const P = (x, y) => ({ x: x, y: y, bulge: 0 });
function segLen(a, b) { return Math.hypot(b.x - a.x, b.y - a.y); }
export function ptsLen(pts) {
  let L = 0;
  if (!pts) return 0;
  for (let i = 0; i + 1 < pts.length; i++) L += segLen(pts[i], pts[i + 1]);
  return L;
}
export function halfOf(e) {
  const b = blockBBox(e);
  if (!b) return { hw: 400, hh: 400 };
  return { hw: Math.max(60, (b.x1 - b.x0) / 2), hh: Math.max(60, (b.y1 - b.y0) / 2) };
}
const round1 = (v) => Math.round((Number(v) || 0) * 10) / 10;
const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;

/* 직교 트렁크 라우터 — source 에서 members 로 맨해튼 L자 트렁크 + 브랜치
   도면의 퍼짐(가로/세로)에 따라 트렁크 방향을 자동 선택한다. */
export function routeOrtho(source, members, opts) {
  const o = opts || {};
  const extra = o.extra || 0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const m of members) { minX = Math.min(minX, m.x); maxX = Math.max(maxX, m.x); minY = Math.min(minY, m.y); maxY = Math.max(maxY, m.y); }
  const orient = (maxX - minX) >= (maxY - minY) ? 'h' : 'v';
  const toAB = (p) => orient === 'h' ? { a: p.x, b: p.y } : { a: p.y, b: p.x };
  const W = (a, b) => orient === 'h' ? { x: a, y: b } : { x: b, y: a };
  const sa = toAB(source).a, sb = toAB(source).b;
  const ms = members.map(m => {
    const q = toAB(m);
    return { m: m, a: q.a, b: q.b, ha: orient === 'h' ? (m.hw || 0) : (m.hh || 0), hb: orient === 'h' ? (m.hh || 0) : (m.hw || 0) };
  });
  let minA = Infinity, maxA = -Infinity, sumB = 0, sumA = 0;
  for (const k of ms) { minA = Math.min(minA, k.a); maxA = Math.max(maxA, k.a); sumB += k.b; sumA += k.a; }
  const meanB = sumB / Math.max(1, ms.length), meanA = sumA / Math.max(1, ms.length);
  const dirB = meanB >= sb ? 1 : -1;
  let trunkB = sb + dirB * (Math.max(400, Math.min(900, Math.abs(meanB - sb) * 0.25)) + extra);
  for (let k2 = 0; k2 < 14; k2++) {
    let clash = false;
    for (const k of ms) if (Math.abs(trunkB - k.b) < k.hb + 90) { clash = true; break; }
    if (!clash) break;
    trunkB += dirB * 350;
  }
  const a0 = Math.min(minA, sa), a1 = Math.max(maxA, sa);
  const trunk = [W(a0, trunkB), W(a1, trunkB)];
  const feed = [W(sa, sb), W(sa, trunkB)];
  const branches = [], junctions = [];
  for (const k of ms) {
    const edgeB = k.b > trunkB ? k.b - k.hb : k.b + k.hb;
    const j = W(k.a, trunkB), e = W(k.a, edgeB);
    branches.push({ m: k.m, a: k.a, edgeB: edgeB, from: j, to: e });
    junctions.push({ x: j.x, y: j.y, dx: e.x - j.x, dy: e.y - j.y, m: k.m, a: k.a, edgeB: edgeB });
  }
  return { orient: orient, sa: sa, sb: sb, trunkB: trunkB, a0: a0, a1: a1, minA: minA, maxA: maxA, meanA: meanA, dirB: dirB, W: W, trunk: trunk, feed: feed, branches: branches, junctions: junctions };
}

/* Y 분지관(V자) 기호 꼭짓점 */
function yGlyph(j, size) {
  const len = Math.hypot(j.dx, j.dy) || 1;
  const ux = j.dx / len, uy = j.dy / len, px = -uy, py = ux;
  const s = Math.min(size || 78, Math.max(36, len * 0.5));
  return [P(j.x + px * s, j.y + py * s), P(j.x + ux * s, j.y + uy * s), P(j.x - px * s, j.y - py * s)];
}

/* ═════════════════════ ① 시스템에어컨 자동설계 ═════════════════════ */
export function designAC(entities, opts) {
  const indoors = entities.filter(e => e && e.type === 'block' && AC_INDOOR_SPEC[e.name]);
  const outdoors = entities.filter(e => e && e.type === 'block' && e.name === 'outdoor');
  if (!indoors.length) return { ok: false, msg: '실내기 블록이 없습니다 — [실내기 위치 콕]으로 먼저 배치하세요', entities: [] };
  if (!outdoors.length) return { ok: false, msg: '실외기 블록이 없습니다 — [실외기 위치 콕]으로 먼저 배치하세요', entities: [] };
  const groups = outdoors.map(o => ({ o: o, members: [] }));
  for (const ind of indoors) {
    let bi = 0, bd = Infinity;
    outdoors.forEach((o, i) => { const d = Math.hypot(ind.x - o.x, ind.y - o.y); if (d < bd) { bd = d; bi = i; } });
    groups[bi].members.push(ind);
  }
  const out = [];
  let seq = 0;
  for (const g of groups) {
    if (!g.members.length) continue;
    const o = g.o;
    const ob = halfOf(o);
    const om = { x: o.x, y: o.y, hw: ob.hw, hh: ob.hh, id: o.id };
    const mems = g.members.map(e => { const h = halfOf(e); return { x: e.x, y: e.y, hw: h.hw, hh: h.hh, id: e.id, name: e.name, spec: AC_INDOOR_SPEC[e.name] }; });
    let big = mems[0];
    for (const m of mems) if ((REF_KG_PER_M[m.spec.liquid] || 0) > (REF_KG_PER_M[big.spec.liquid] || 0)) big = m;
    const trunkSpec = big.spec;
    const r = routeOrtho(o, mems);
    const srcHalfB = r.orient === 'h' ? om.hh : om.hw;
    const add = (pts, layer, ex) => {
      if (pts.length < 2 || ptsLen(pts) < 1) return;
      out.push({
        type: 'poly', layer: layer, closed: false, color: ex.color || null, lw: ex.lw || null, lt: ex.lt || null,
        pts: pts, auto: 'ac', kind: ex.kind, zone: ex.zone || null, liquid: ex.liquid || null, gas: ex.gas || null,
        unit: ex.unit || null, seq: seq++
      });
    };
    /* 냉매 메인(트렁크) + 피더 + 분기 */
    add(r.feed, 'AC-PIPE', { kind: 'acpipe', zone: 'feed', liquid: trunkSpec.liquid, gas: trunkSpec.gas, unit: 'outdoor' });
    add(r.trunk, 'AC-PIPE', { kind: 'acpipe', zone: 'trunk', liquid: trunkSpec.liquid, gas: trunkSpec.gas, unit: 'trunk' });
    for (const br of r.branches) add([br.from, br.to], 'AC-PIPE', { kind: 'acpipe', zone: 'branch', liquid: br.m.spec.liquid, gas: br.m.spec.gas, unit: br.m.name });
    /* Y 분지관 기호 */
    for (const j of r.junctions) {
      const g2 = yGlyph(j, 82);
      if (ptsLen(g2) < 1) continue;
      out.push({ type: 'poly', layer: 'AC-PIPE', closed: false, color: '#FFD166', lw: 0.5, lt: null, pts: g2, auto: 'ac', kind: 'acy', zone: 'branch', seq: seq++ });
    }
    /* 드레인 배관 — 인입(실외기) 반대편 평행 트렁크 */
    const gapB = srcHalfB + 170;
    const dStartB = r.sb - r.dirB * srcHalfB;
    const drainB = r.sb - r.dirB * gapB;
    add([r.W(r.sa, dStartB), r.W(r.sa, drainB)], 'AC-DRAIN', { kind: 'acdrain', zone: 'feed', lt: 'dashed', lw: 0.35, unit: 'drain' });
    add([r.W(r.a0, drainB), r.W(r.a1, drainB)], 'AC-DRAIN', { kind: 'acdrain', zone: 'trunk', lt: 'dashed', lw: 0.35, unit: 'drain' });
    for (const br of r.branches) {
      add([r.W(br.a + 110, drainB), r.W(br.a + 110, br.edgeB)], 'AC-DRAIN', { kind: 'acdrain', zone: 'branch', lt: 'dashed', lw: 0.35, unit: 'drain' });
    }
    /* 통신·제어선 — 드레인 바깥쪽 평행 트렁크 */
    const commB = r.sb - r.dirB * (gapB + 250);
    add([r.W(r.sa, dStartB), r.W(r.sa, commB)], 'AC-COMM', { kind: 'accomm', zone: 'feed', lt: 'center', lw: 0.25, unit: 'comm' });
    add([r.W(r.a0, commB), r.W(r.a1, commB)], 'AC-COMM', { kind: 'accomm', zone: 'trunk', lt: 'center', lw: 0.25, unit: 'comm' });
    for (const br of r.branches) {
      add([r.W(br.a - 110, commB), r.W(br.a - 110, br.edgeB)], 'AC-COMM', { kind: 'accomm', zone: 'branch', lt: 'center', lw: 0.25, unit: 'comm' });
    }
  }
  let indoorKw = 0;
  for (const e of indoors) indoorKw += AC_INDOOR_SPEC[e.name].kw;
  const hp = recommendOutdoorHp(indoorKw);
  return {
    ok: true, entities: out,
    stats: { indoorCount: indoors.length, outdoorCount: outdoors.length, indoorKw: round1(indoorKw), recommendedHp: hp }
  };
}

/* ═════════════════════ ② 전기 분전함 자동설계 ═════════════════════ */
export function detectLoads(entities) {
  const lights = [], switches = [], outlets = [], ervs = [], inds = [], outs = [];
  for (const e of entities) {
    if (!e || e.type !== 'block') continue;
    if (e.name === 'light') lights.push(e);
    else if (e.name === 'switch') switches.push(e);
    else if (e.name === 'outlet') outlets.push(e);
    else if (e.name === 'erv') ervs.push(e);
    else if (e.name === 'outdoor') outs.push(e);
    else if (AC_INDOOR_SPEC[e.name]) inds.push(e);
  }
  return { lights: lights, switches: switches, outlets: outlets, ervs: ervs, inds: inds, outs: outs };
}

export function designEL(entities, opts) {
  const dbs = entities.filter(e => e && e.type === 'block' && e.name === 'db');
  if (!dbs.length) return { ok: false, msg: '분전함(DB)이 없습니다 — [분전함 위치 콕]으로 먼저 배치하세요', entities: [], circuits: [] };
  const db = dbs[0];
  const L = detectLoads(entities);
  const dbPt = { x: db.x, y: db.y, hw: 60, hh: 60, id: db.id };
  const ptOf = (e) => { const h = halfOf(e); return { x: e.x, y: e.y, hw: h.hw, hh: h.hh, id: e.id }; };
  const circuits = [];
  let indoorKw = 0;
  for (const e of L.inds) indoorKw += AC_INDOOR_SPEC[e.name].kw;

  /* 전등 회로 (조명 + 스위치) */
  const lightPts = L.lights.map(ptOf).concat(L.switches.map(ptOf));
  if (lightPts.length) circuits.push({ id: 'L1', name: '전등', cat: 'light', volt: 220, phase: 1, kw: round2(L.lights.length * 0.06), pts: lightPts });
  /* 전열 회로 — 콘센트 4개 단위 분리 */
  const outSorted = L.outlets.slice().sort((a, b) => (Math.round(a.y / 500) - Math.round(b.y / 500)) || (a.x - b.x));
  for (let i = 0; i < outSorted.length; i += 4) {
    const grp = outSorted.slice(i, i + 4);
    circuits.push({ id: 'P' + (i / 4 + 1), name: '전열', cat: 'power', volt: 220, phase: 1, kw: round2(grp.length * 0.5), pts: grp.map(ptOf) });
  }
  /* 냉난방 — 실내기 1대 = 1회로 */
  L.inds.forEach((e, i) => {
    const sp = AC_INDOOR_SPEC[e.name];
    circuits.push({ id: 'H' + (i + 1), name: '냉난방', cat: 'power', volt: 220, phase: 1, kw: sp.elecKw, pts: [ptOf(e)], note: sp.short });
  });
  /* 실외기 전용 회로 (3상 380V) */
  if (L.outs.length) {
    const hp = recommendOutdoorHp(indoorKw);
    const osp = outdoorSpec(hp);
    circuits.push({ id: 'H0', name: '실외기 전용', cat: 'power', volt: 380, phase: 3, kw: osp.elecKw, pts: L.outs.map(ptOf), note: osp.short });
  }
  /* 환기 회로 */
  if (L.ervs.length) circuits.push({ id: 'V1', name: '환기', cat: 'power', volt: 220, phase: 1, kw: round2(L.ervs.length * 0.3), pts: L.ervs.map(ptOf) });

  const out = [];
  let seq = 0;
  circuits.forEach((c, idx) => {
    c.color = EL_CIRCUIT_COLORS[idx % EL_CIRCUIT_COLORS.length];
    c.current = round1(c.volt === 380 ? (c.kw * 1000) / (380 * 1.732 * 0.9) : (c.kw * 1000) / (220 * 0.9));
    c.breaker = nextBreaker(c.current);
    c.wire = wireFor(c.current);
    c.layer = c.cat === 'light' ? 'EL-LIGHT' : 'EL-POWER';
    const r = routeOrtho(dbPt, c.pts, { extra: idx * 200 });
    const add = (pts, zone) => {
      if (pts.length < 2 || ptsLen(pts) < 1) return;
      out.push({
        type: 'poly', layer: c.layer, closed: false, color: c.color, lw: 0.5, lt: null,
        pts: pts, auto: 'el', kind: 'elwire', zone: zone, circuit: c.id, cat: c.cat, seq: seq++
      });
    };
    add(r.feed, 'feed');
    add(r.trunk, 'trunk');
    for (const br of r.branches) add([br.from, br.to], 'branch');
    /* 회로 번호 라벨 — 각 회로 트렁크 시작점(피더 합류점) 옆에 200mm 간격으로 쌓아 올린다 */
    const dirA = r.meanA >= r.sa ? 1 : -1;
    const lp = r.W(r.sa + dirA * 300, r.trunkB + r.dirB * 70);
    out.push({
      type: 'text', layer: c.layer, color: c.color, lw: null, x: lp.x, y: lp.y,
      text: c.id + ' ' + c.name, h: 115, rot: 0, auto: 'el', kind: 'ellabel', circuit: c.id, seq: seq++
    });
  });

  const totalKw = round1(circuits.reduce((s, c) => s + c.kw, 0));
  return {
    ok: true, entities: out,
    circuits: circuits.map(c => ({ id: c.id, name: c.name, kw: c.kw, volt: c.volt, phase: c.phase, current: c.current, breaker: c.breaker, wire: c.wire, points: c.pts.length, color: c.color })),
    stats: { circuitCount: circuits.length, totalKw: totalKw }
  };
}

/* ═════════════════════ ③ 위생·배관 자동설계 ═════════════════════ */
const FIXTURE_KW = [
  ['toilet', /변기|toilet|\bwc\b/i],
  ['urinal', /소변기|urinal/i],
  ['basin', /세면|basin/i],
  ['sink', /싱크|sink|개수대/i],
  ['shower', /샤워|shower/i],
  ['bath', /욕조|bath/i]
];

export function detectFixtures(entities) {
  const out = [];
  for (const e of entities) {
    if (!e) continue;
    if (e.type === 'block' && FIXTURE_SPEC[e.name]) {
      const sp = FIXTURE_SPEC[e.name];
      const h = halfOf(e);
      out.push({ kind: e.name, ko: sp.ko, x: e.x, y: e.y, hw: h.hw, hh: h.hh, cold: sp.cold, hot: sp.hot, drain: sp.drain, drainKind: sp.drainKind, src: 'block', id: e.id });
    } else if (e.type === 'text' && e.text) {
      const tx = String(e.text).trim();
      if (/욕실/.test(tx)) continue;
      for (const pair of FIXTURE_KW) {
        if (pair[1].test(tx)) {
          const sp = FIXTURE_SPEC[pair[0]];
          const hh0 = Math.max(80, e.h || 160);
          out.push({ kind: pair[0], ko: sp.ko, x: e.x + hh0 * 1.2, y: e.y + hh0 * 0.3, hw: sp.hw, hh: sp.hh, cold: sp.cold, hot: sp.hot, drain: sp.drain, drainKind: sp.drainKind, src: 'text', id: e.id });
          break;
        }
      }
    }
  }
  return out;
}

export function designPL(entities, opts) {
  const src = entities.find(e => e && e.type === 'block' && e.name === 'plsource');
  if (!src) return { ok: false, msg: '급수·배수 인입점이 없습니다 — [인입 위치 콕]으로 먼저 배치하세요', entities: [] };
  const fx = detectFixtures(entities);
  if (!fx.length) return { ok: false, msg: '위생기구(변기·세면대·싱크대·욕조·샤워·소변기)가 없습니다 — 배치 후 실행하세요', entities: [] };
  const out = [];
  let seq = 0;
  const add = (pts, layer, ex) => {
    if (pts.length < 2 || ptsLen(pts) < 1) return;
    out.push({
      type: 'poly', layer: layer, closed: false, color: ex.color || null, lw: ex.lw || 0.5, lt: null,
      pts: pts, auto: 'pl', kind: ex.kind, zone: ex.zone || null, dia: ex.dia || null, drainKind: ex.drainKind || null, unit: ex.unit || null, seq: seq++
    });
  };
  const label = (layer, x, y, text, color, kind) => {
    out.push({ type: 'text', layer: layer, color: color || null, lw: null, x: x, y: y, text: text, h: 115, rot: 0, auto: 'pl', kind: kind, seq: seq++ });
  };
  const mems = fx.map(f => ({ x: f.x, y: f.y, hw: f.hw, hh: f.hh, f: f }));
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  /* 트렁크의 인입점(PD) 쪽 끝에 관경 라벨을 붙인다 */
  const endLbl = (r, layer, text, color, dx) => {
    const aEnd = r.sa <= r.minA ? r.a0 : r.sa >= r.maxA ? r.a1 : r.sa;
    const pt = r.W(aEnd, r.trunkB);
    label(layer, pt.x + dx, pt.y + r.dirB * 70, text, color, 'pllabel');
  };

  /* ── 급수 (CW) ── */
  const rC = routeOrtho(src, mems);
  const cwDia = fx.length > 2 ? 'Ø20' : 'Ø15';
  add(rC.feed, 'PL-CW', { kind: 'plcw', zone: 'feed', dia: cwDia, unit: '급수' });
  add(rC.trunk, 'PL-CW', { kind: 'plcw', zone: 'trunk', dia: cwDia, unit: '급수' });
  for (const br of rC.branches) {
    add([br.from, br.to], 'PL-CW', { kind: 'plcw', zone: 'branch', dia: 'Ø15', unit: br.m.f.kind });
    if (segLen(br.from, br.to) > 800) { const m = mid(br.from, br.to); label('PL-CW', m.x + 70, m.y + 70, 'Ø15', null, 'pllabel'); }
  }
  endLbl(rC, 'PL-CW', '급수 ' + cwDia, null, -1500);

  /* ── 온수 (HW) ── */
  const hotFx = fx.filter(f => f.hot);
  if (hotFx.length) {
    const rH = routeOrtho(src, hotFx.map(f => ({ x: f.x, y: f.y, hw: f.hw, hh: f.hh, f: f })), { extra: 150 });
    const hwDia = hotFx.length > 3 ? 'Ø20' : 'Ø15';
    add(rH.feed, 'PL-HW', { kind: 'plhw', zone: 'feed', dia: hwDia, unit: '온수' });
    add(rH.trunk, 'PL-HW', { kind: 'plhw', zone: 'trunk', dia: hwDia, unit: '온수' });
    for (const br of rH.branches) {
      add([br.from, br.to], 'PL-HW', { kind: 'plhw', zone: 'branch', dia: 'Ø15', unit: br.m.f.kind });
      if (segLen(br.from, br.to) > 800) { const m = mid(br.from, br.to); label('PL-HW', m.x - 190, m.y + 70, 'Ø15', null, 'pllabel'); }
    }
    endLbl(rH, 'PL-HW', '온수 ' + hwDia, null, -900);
  }

  /* ── 오수 / 배수 (DR) ── */
  const rD = routeOrtho(src, mems, { extra: 300 });
  const hasToilet = fx.some(f => f.drain === 'Ø100');
  const drDia = hasToilet ? 'Ø100' : 'Ø50';
  add(rD.feed, 'PL-DR', { kind: 'pldr', zone: 'feed', dia: drDia, unit: '배수', color: hasToilet ? DRAIN_COLOR['오수'] : DRAIN_COLOR['잡배수'], drainKind: hasToilet ? '오수' : '잡배수' });
  add(rD.trunk, 'PL-DR', { kind: 'pldr', zone: 'trunk', dia: drDia, unit: '배수', drainKind: hasToilet ? '오수' : '잡배수' });
  for (const br of rD.branches) {
    const f = br.m.f;
    const col = DRAIN_COLOR[f.drainKind] || DRAIN_COLOR['잡배수'];
    add([br.from, br.to], 'PL-DR', { kind: 'pldr', zone: 'branch', dia: f.drain, drainKind: f.drainKind, color: col, unit: f.kind });
    if (segLen(br.from, br.to) > 600) { const m = mid(br.from, br.to); label('PL-DR', m.x + 70, m.y - 150, f.drain, col, 'pllabel'); }
  }
  endLbl(rD, 'PL-DR', '배수 ' + drDia, hasToilet ? DRAIN_COLOR['오수'] : DRAIN_COLOR['잡배수'], -300);

  const counts = {};
  for (const f of fx) counts[f.ko] = (counts[f.ko] || 0) + 1;
  return { ok: true, entities: out, stats: { fixtureCount: fx.length, fixtureCounts: counts } };
}

/* ═════════════════════ 자동설계 물량 집계 ═════════════════════ */
export function analyzeAuto(entities) {
  const res = {
    ac: { pipeM: 0, pipeByDiaM: {}, drainM: 0, commM: 0, yCount: 0, refrigerantKg: 0, indoorKw: 0, recommendedHp: 0, indoorCount: 0, outdoorCount: 0 },
    el: { lightM: 0, powerM: 0, labelCount: 0 },
    pl: { cwM: 0, hwM: 0, drM: 0, cwByDiaM: {}, hwByDiaM: {}, drByDiaM: {} },
    pump: { fixtureCounts: {} }
  };
  for (const e of entities) {
    if (!e) continue;
    if (e.type === 'block') {
      if (AC_INDOOR_SPEC[e.name]) { res.ac.indoorCount++; res.ac.indoorKw += AC_INDOOR_SPEC[e.name].kw; }
      else if (e.name === 'outdoor') res.ac.outdoorCount++;
    }
    if (e.auto === 'ac') {
      const m = ptsLen(e.pts) / 1000;
      if (e.kind === 'acpipe') { const d = e.liquid || 'Ø9.52'; res.ac.pipeM += m; res.ac.pipeByDiaM[d] = (res.ac.pipeByDiaM[d] || 0) + m; }
      else if (e.kind === 'acdrain') res.ac.drainM += m;
      else if (e.kind === 'accomm') res.ac.commM += m;
      else if (e.kind === 'acy') res.ac.yCount++;
    } else if (e.auto === 'el') {
      if (e.kind === 'elwire') { const m = ptsLen(e.pts) / 1000; if (e.layer === 'EL-LIGHT') res.el.lightM += m; else res.el.powerM += m; }
      else if (e.kind === 'ellabel') res.el.labelCount++;
    } else if (e.auto === 'pl') {
      const m = ptsLen(e.pts) / 1000;
      if (e.kind === 'plcw') { res.pl.cwM += m; const d = e.dia || 'Ø15'; res.pl.cwByDiaM[d] = (res.pl.cwByDiaM[d] || 0) + m; }
      else if (e.kind === 'plhw') { res.pl.hwM += m; const d = e.dia || 'Ø15'; res.pl.hwByDiaM[d] = (res.pl.hwByDiaM[d] || 0) + m; }
      else if (e.kind === 'pldr') { res.pl.drM += m; const d = e.dia || 'Ø50'; res.pl.drByDiaM[d] = (res.pl.drByDiaM[d] || 0) + m; }
    }
  }
  for (const d in res.ac.pipeByDiaM) res.ac.refrigerantKg += res.ac.pipeByDiaM[d] * (REF_KG_PER_M[d] || 0.054);
  res.ac.pipeM = round1(res.ac.pipeM); res.ac.drainM = round1(res.ac.drainM); res.ac.commM = round1(res.ac.commM);
  res.ac.refrigerantKg = round2(res.ac.refrigerantKg);
  for (const d in res.ac.pipeByDiaM) res.ac.pipeByDiaM[d] = round1(res.ac.pipeByDiaM[d]);
  res.ac.indoorKw = round1(res.ac.indoorKw);
  res.ac.recommendedHp = res.ac.indoorCount ? recommendOutdoorHp(res.ac.indoorKw) : 0;
  res.el.lightM = round1(res.el.lightM); res.el.powerM = round1(res.el.powerM);
  res.pl.cwM = round1(res.pl.cwM); res.pl.hwM = round1(res.pl.hwM); res.pl.drM = round1(res.pl.drM);
  for (const d in res.pl.cwByDiaM) res.pl.cwByDiaM[d] = round1(res.pl.cwByDiaM[d]);
  for (const d in res.pl.hwByDiaM) res.pl.hwByDiaM[d] = round1(res.pl.hwByDiaM[d]);
  for (const d in res.pl.drByDiaM) res.pl.drByDiaM[d] = round1(res.pl.drByDiaM[d]);
  return res;
}

/* ═════════════════════ ④ 공용 표준 장비일람표 ═════════════════════ */
export const EQUIP_SPEC = [
  { key: 'ac4way', name: '시스템에어컨 4WAY 천장형', type: '천장형 4WAY', model: 'AC-4W-071', unit: '대', cap: '7.1 kW', hp: '', power: '220V 1Φ', pipe: '액 Ø9.52 / 가스 Ø15.88', note: '냉방 7.1kW' },
  { key: 'ac2way', name: '시스템에어컨 2WAY 천장형', type: '천장형 2WAY', model: 'AC-2W-052', unit: '대', cap: '5.2 kW', hp: '', power: '220V 1Φ', pipe: '액 Ø9.52 / 가스 Ø15.88', note: '냉방 5.2kW' },
  { key: 'ac1way', name: '시스템에어컨 1WAY', type: '천장형 1WAY', model: 'AC-1W-032', unit: '대', cap: '3.2 kW', hp: '', power: '220V 1Φ', pipe: '액 Ø6.35 / 가스 Ø12.7', note: '냉방 3.2kW' },
  { key: 'ac360', name: '시스템에어컨 원형 360', type: '원형 360', model: 'AC-RD-080', unit: '대', cap: '8.0 kW', hp: '', power: '220V 1Φ', pipe: '액 Ø9.52 / 가스 Ø15.88', note: '냉방 8.0kW' },
  { key: 'acwall', name: '시스템에어컨 벽걸이', type: '벽걸이', model: 'AC-WL-023', unit: '대', cap: '2.3 kW', hp: '', power: '220V 1Φ', pipe: '액 Ø6.35 / 가스 Ø9.52', note: '냉방 2.3kW' },
  { key: 'outdoor', name: '실외기', type: '냉방 전용', model: 'AC-OD-08H', unit: '대', cap: '20.0 kW', hp: '8 HP', power: '380V 3Φ', pipe: '액 Ø12.7 / 가스 Ø19.05', note: '실내기 합계 기준 권장' },
  { key: 'erv', name: '전열교환기 (ERV)', type: '열교환 환기', model: 'ERV-250', unit: '대', cap: '250 CMH', hp: '', power: '220V 1Φ', pipe: '덕트 250×150', note: '환기 풍량 참고' },
  { key: 'diffuser', name: '급배기 디퓨저', type: '4방 디퓨저', model: 'DIF-600', unit: '개', cap: '', hp: '', power: '', pipe: '덕트 Ø200', note: '170 CMH/개 참고' },
  { key: 'db', name: '분전함 (DB)', type: '매입형 분전함', model: 'DB-24H', unit: '대', cap: '', hp: '', power: '220/380V', pipe: '전선관 Ø28', note: '회로 자동 분리' },
  { key: 'light', name: '조명 (LED 등기구)', type: '직부등 600×300', model: 'LED-6030', unit: '개', cap: '60 W', hp: '', power: '220V 1Φ', pipe: '전선관 Ø16', note: '전등 회로' },
  { key: 'outlet', name: '콘센트', type: '매립 2구', model: 'OUT-2G', unit: '개', cap: '500 W/회로분담', hp: '', power: '220V 1Φ', pipe: '전선관 Ø16', note: '전열 회로' },
  { key: 'switch', name: '스위치', type: '매립 1로', model: 'SW-1G', unit: '개', cap: '', hp: '', power: '220V 1Φ', pipe: '전선관 Ø16', note: '전등 회로 제어' },
  { key: 'toilet', name: '양변기', type: '대변기', model: 'WC-01', unit: '개', cap: '', hp: '', power: '', pipe: '급수 Ø15 / 오수 Ø100', note: '오수' },
  { key: 'urinal', name: '소변기', type: '벽걸이형', model: 'UR-01', unit: '개', cap: '', hp: '', power: '', pipe: '급수 Ø15 / 오수 Ø50', note: '오수' },
  { key: 'basin', name: '세면대', type: '세면기', model: 'BS-01', unit: '개', cap: '', hp: '', power: '', pipe: '급수 Ø15 / 온수 Ø15 / 배수 Ø50', note: '잡배수' },
  { key: 'sink', name: '주방 싱크대', type: '1조 싱크볼', model: 'SK-12', unit: '개', cap: '', hp: '', power: '', pipe: '급수 Ø15 / 온수 Ø15 / 배수 Ø50', note: '잡배수' },
  { key: 'shower', name: '샤워기', type: '벽걸이 샤워', model: 'SH-01', unit: '개', cap: '', hp: '', power: '', pipe: '급수 Ø15 / 온수 Ø15 / 배수 Ø50', note: '잡배수' },
  { key: 'bath', name: '욕조', type: '매립형', model: 'BT-16', unit: '개', cap: '', hp: '', power: '', pipe: '급수 Ø15 / 온수 Ø15 / 배수 Ø50', note: '잡배수' },
  { key: 'plsource', name: '급수·배수 인입 입상관 (PD)', type: '인입구', model: 'PD-01', unit: '개', cap: '', hp: '', power: '', pipe: '급수 Ø20 / 오수 Ø100', note: '자동설계 기준점' }
];
export const EQUIP_MAP = {};
for (const s of EQUIP_SPEC) EQUIP_MAP[s.key] = s;

/* 모델표 별칭 → 블록 키 매핑 */
const KEY_ALIASES = [
  ['ac4way', /4way|4웨이|4-way|ac4w/i],
  ['ac2way', /2way|2웨이|2-way|ac2w/i],
  ['ac1way', /1way|1웨이|1-way|ac1w/i],
  ['ac360', /360|원형/i],
  ['acwall', /벽걸이|wall/i],
  ['outdoor', /실외기|outdoor|실외/i],
  ['erv', /erv|전열교환|환기/i],
  ['diffuser', /디퓨저|diffuser/i],
  ['light', /조명|등기구|light/i],
  ['outlet', /콘센트|outlet/i],
  ['switch', /스위치|switch/i],
  ['toilet', /양변기|변기|toilet|\bwc\b/i],
  ['urinal', /소변기|urinal/i],
  ['basin', /세면|basin/i],
  ['sink', /싱크|sink|개수대/i],
  ['shower', /샤워|shower/i],
  ['bath', /욕조|bath/i],
  ['plsource', /입상|인입|psource|plsource/i]
];
export function resolveEquipKey(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const low = s.toLowerCase();
  if (EQUIP_MAP[low]) return low;
  if (low === 'db' || low === '분전함' || low === '분전반') return 'db';
  for (const pair of KEY_ALIASES) if (pair[1].test(s)) return pair[0];
  return null;
}

/* 도면 설비 자동 집계 → 장비일람표 행 (사용자 모델표 매핑 반영) */
export function buildEquipList(entities, models) {
  const counts = {};
  let indoorKw = 0;
  for (const e of entities) {
    if (!e || e.type !== 'block') continue;
    counts[e.name] = (counts[e.name] || 0) + 1;
    if (AC_INDOOR_SPEC[e.name]) indoorKw += AC_INDOOR_SPEC[e.name].kw;
  }
  const mm = models || {};
  const rows = [];
  let totalQty = 0;
  for (const sp of EQUIP_SPEC) {
    const qty = counts[sp.key] || 0;
    if (!qty) continue;
    let r = { key: sp.key, name: sp.name, type: sp.type, model: sp.model, qty: qty, unit: sp.unit, cap: sp.cap, hp: sp.hp, power: sp.power, pipe: sp.pipe, note: sp.note, mapped: false };
    if (sp.key === 'outdoor') {
      const o = outdoorSpec(recommendOutdoorHp(indoorKw));
      r.type = o.type; r.model = o.model; r.cap = o.kw.toFixed(1) + ' kW'; r.hp = o.hp + ' HP'; r.power = o.power; r.pipe = o.pipe;
      r.note = '실내기 합계 ' + round1(indoorKw) + 'kW 기준 권장';
    }
    const um = mm[sp.key];
    if (um) {
      if (um.model) r.model = um.model;
      if (um.kw != null && um.kw !== '') r.cap = (Number(um.kw) || 0).toFixed(1) + ' kW';
      if (um.hp != null && um.hp !== '') r.hp = um.hp + ' HP';
      if (um.power) r.power = um.power;
      if (um.pipe) r.pipe = um.pipe;
      if (um.name) r.name = um.name;
      r.mapped = true;
      r.note = (r.note ? r.note + ' · ' : '') + '사용자 모델표';
    }
    r.capText = [r.cap, r.hp].filter(Boolean).join(' · ') || '—';
    rows.push(r);
    totalQty += qty;
  }
  return { rows: rows, totalQty: totalQty, totalKw: round1(indoorKw), types: rows.length };
}

/* 일람표 → 도면 표(TABLE) 행 — 좌상단 헤더 포함 8열 */
export function equipTableRows(rows) {
  const out = [['장비명', '형식', '모델명', '수량', '용량', '전원', '배관규격', '비고']];
  for (const r of rows) {
    out.push([r.name, r.type, r.model, r.qty + r.unit, r.capText === '—' ? '' : r.capText, r.power || '', r.pipe || '', r.note || '']);
  }
  return out;
}

/* 장비일람표 CSV 텍스트 */
export function equipCsv(rows) {
  const head = ['장비명', '형식', '모델명', '수량', '단위', '용량', '전원', '배관규격', '비고'];
  const lines = [head];
  for (const r of rows) lines.push([r.name, r.type, r.model, r.qty, r.unit, r.capText === '—' ? '' : r.capText, r.power, r.pipe, r.note]);
  lines.push([AUTO_DISCLAIMER]);
  const q = (c) => { const s = String(c == null ? '' : c); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '\ufeff' + lines.map(r => r.map(q).join(',')).join('\r\n') + '\r\n';
}

/* 샘플 모델표 CSV 양식 */
export function equipSampleCsv() {
  const head = ['category', 'model', 'capacity_kw', 'hp', 'power', 'pipe_spec', 'name'];
  const lines = [head];
  for (const s of EQUIP_SPEC) {
    let kw = '', hp = s.hp, name = s.name;
    if (s.key === 'outdoor') { kw = '20.0'; hp = '8'; }
    else if (AC_INDOOR_SPEC[s.key]) kw = String(AC_INDOOR_SPEC[s.key].kw);
    lines.push([s.key, s.model, kw, hp, s.power, s.pipe, name]);
  }
  const q = (c) => { const t = String(c == null ? '' : c); return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  return '\ufeff' + lines.map(r => r.map(q).join(',')).join('\r\n') + '\r\n';
}

/* ───────────────────── 사용자 모델표(.csv/.xlsx) 읽기 ───────────────────── */
export function parseCsvRows(text) {
  const s = String(text || '').replace(/^\ufeff/, '');
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) {
      if (ch === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); cur = ''; rows.push(row); row = []; }
    else if (ch === '\r') { /* skip */ }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim() !== ''));
}

const nk = (s) => String(s == null ? '' : s).toLowerCase().replace(/[\s_()\[\]\-./°]/g, '');
const COL_ALIAS = {
  category: ['category', '구분', '분류', '코드', 'key', 'id', '기종', '카테고리'],
  model: ['model', '모델', '모델명', '모델번호'],
  capacity: ['capacitykw', 'capacity', '용량', '용량kw', 'kw', '냉방용량', '용량(kw)'],
  hp: ['hp', '마력', '마력hp'],
  power: ['power', '전원', '전원방식'],
  pipe: ['pipespec', 'pipe', '배관', '배관규격', '배관경'],
  name: ['name', '장비명', '명칭', '품명', '이름'],
  note: ['note', '비고', '메모']
};
function colIdxOf(header, field) {
  const al = COL_ALIAS[field];
  for (let i = 0; i < header.length; i++) { const h = nk(header[i]); if (al.some(a => nk(a) === h)) return i; }
  return -1;
}
export function modelRowsFromTable(table) {
  if (!table || !table.length) return [];
  const head = table[0].map(c => String(c == null ? '' : c));
  const idx = { category: colIdxOf(head, 'category'), model: colIdxOf(head, 'model'), capacity: colIdxOf(head, 'capacity'), hp: colIdxOf(head, 'hp'), power: colIdxOf(head, 'power'), pipe: colIdxOf(head, 'pipe'), name: colIdxOf(head, 'name'), note: colIdxOf(head, 'note') };
  const hasHead = idx.category >= 0 || idx.model >= 0 || idx.capacity >= 0 || idx.pipe >= 0 || idx.power >= 0;
  const start = hasHead ? 1 : 0;
  const map = hasHead ? idx : { category: 0, model: 1, capacity: 2, hp: 3, power: 4, pipe: 5, name: 6, note: 7 };
  const out = [];
  for (let r = start; r < table.length; r++) {
    const row = table[r]; if (!row) continue;
    const get = (f) => { const i = map[f]; return (i != null && i >= 0) ? String(row[i] == null ? '' : row[i]).trim() : ''; };
    const cat = get('category');
    if (!cat) continue;
    const key = resolveEquipKey(cat);
    if (!key && !/^(#|\/\/)/.test(cat)) { /* 알 수 없는 구분도 원문 유지 */ }
    const kwS = get('capacity'), hpS = get('hp');
    out.push({
      key: key || nk(cat), rawCategory: cat, model: get('model'),
      kw: kwS !== '' && Number.isFinite(parseFloat(kwS)) ? parseFloat(kwS) : null,
      hp: hpS !== '' && Number.isFinite(parseFloat(hpS)) ? parseFloat(hpS) : null,
      power: get('power'), pipe: get('pipe'), name: get('name'), note: get('note')
    });
  }
  return out;
}
export function parseModelCsv(text) { return modelRowsFromTable(parseCsvRows(text)); }

export function buildModelMap(rows) {
  const map = {};
  let matched = 0;
  for (const r of rows || []) {
    if (!r || !r.key || !EQUIP_MAP[r.key]) continue;
    map[r.key] = r; matched++;
  }
  return { map: map, matched: matched };
}

/* 최소 ZIP 읽기 (xlsx = deflate/inflate ZIP) — 브라우저 내장 DecompressionStream 사용 */
function readZipEntries(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('xlsx(ZIP) 형식이 아닙니다');
  const n = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const entries = [];
  const dec = new TextDecoder('utf-8');
  for (let k = 0; k < n; k++) {
    if (off + 46 > u8.length || dv.getUint32(off, true) !== 0x02014b50) break;
    const method = dv.getUint16(off + 10, true);
    const compSize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true), extraLen = dv.getUint16(off + 30, true), cmtLen = dv.getUint16(off + 32, true);
    const localOff = dv.getUint32(off + 42, true);
    const name = dec.decode(u8.subarray(off + 46, off + 46 + nameLen));
    const lNameLen = dv.getUint16(localOff + 26, true), lExtraLen = dv.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    entries.push({ name: name, method: method, data: u8.subarray(dataStart, dataStart + compSize) });
    off += 46 + nameLen + extraLen + cmtLen;
  }
  return entries;
}
async function inflateRaw(u8) {
  if (typeof DecompressionStream === 'undefined') throw new Error('이 브라우저는 xlsx 압축 해제를 지원하지 않습니다 — CSV로 불러오세요');
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([u8]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function colIndexOf(letters) {
  let n = 0;
  for (let i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
  return Math.max(0, n - 1);
}
export async function parseModelXlsx(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const entries = readZipEntries(u8);
  const find = (name) => entries.find(e => e.name === name);
  const textOf = async (ent) => {
    if (!ent) return '';
    const data = ent.method === 0 ? ent.data : await inflateRaw(ent.data);
    return new TextDecoder('utf-8').decode(data);
  };
  const sharedXml = await textOf(find('xl/sharedStrings.xml'));
  const shared = [];
  if (sharedXml) {
    const doc = new DOMParser().parseFromString(sharedXml, 'application/xml');
    const sis = doc.getElementsByTagName('si');
    for (let i = 0; i < sis.length; i++) {
      const ts = sis[i].getElementsByTagName('t');
      let t = '';
      for (let j = 0; j < ts.length; j++) t += ts[j].textContent || '';
      shared.push(t);
    }
  }
  const sheets = entries.filter(e => /^xl\/worksheets\/sheet\d+\.xml$/.test(e.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  if (!sheets.length) throw new Error('시트를 찾지 못했습니다');
  const doc = new DOMParser().parseFromString(await textOf(sheets[0]), 'application/xml');
  const rowEls = doc.getElementsByTagName('row');
  const table = [];
  for (let i = 0; i < rowEls.length; i++) {
    const cells = rowEls[i].getElementsByTagName('c');
    const arr = [];
    for (let j = 0; j < cells.length; j++) {
      const c = cells[j];
      const ref = c.getAttribute('r') || 'A1';
      const col = colIndexOf(ref.replace(/[^A-Z]/g, '') || 'A');
      const t = c.getAttribute('t');
      let v = '';
      if (t === 's') { const vv = c.getElementsByTagName('v')[0]; v = shared[parseInt(vv ? vv.textContent : '', 10)] || ''; }
      else if (t === 'inlineStr') { const tt = c.getElementsByTagName('t')[0]; v = tt ? tt.textContent : ''; }
      else { const vv = c.getElementsByTagName('v')[0]; v = vv ? vv.textContent : ''; }
      arr[col] = v;
    }
    if (arr.some(x => x != null && String(x).trim() !== '')) table.push(arr.map(x => x == null ? '' : x));
  }
  return modelRowsFromTable(table);
}

/* ───────────────────── XLSX 생성 (장비일람표 + 자동설계 물량) ───────────────────── */
function xmlEscAttr(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
}
function buildWorkbookXlsx(sheets) {
  const files = [];
  let ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>';
  let wbSheets = '', wbRels = '';
  sheets.forEach((sh, i) => {
    ct += '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    wbSheets += '<sheet name="' + xmlEscAttr(sh.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
    wbRels += '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
    files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: sheetXml(sh.rows, sh.widths) });
  });
  ct += '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
  wbRels += '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';
  const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2"><font><sz val="10"/><name val="Malgun Gothic"/></font><font><b/><sz val="10"/><name val="Malgun Gothic"/></font></fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const head = [
    { name: '[Content_Types].xml', data: ct },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + wbSheets + '</sheets></workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + wbRels + '</Relationships>' },
    { name: 'xl/styles.xml', data: styles }
  ];
  return zipStore(head.concat(files));
}

export function buildEquipXlsx(rows, meta, extra) {
  const m = meta || {}, ex = extra || {};
  const auto = ex.auto || analyzeAuto(ex.entities || []);
  /* ① 장비일람표 */
  const s1 = [];
  s1.push([{ v: '장비일람표 (공용 표준 규격)', bold: true }]);
  s1.push(['도면명', m.docName || '', '', '작성일', m.date || '', '', '작성', m.designer || '']);
  if (m.modelNote) s1.push(['모델표', m.modelNote]);
  s1.push([]);
  s1.push([{ v: '장비명', bold: true }, { v: '형식', bold: true }, { v: '모델명', bold: true }, { v: '수량', bold: true }, { v: '단위', bold: true }, { v: '용량', bold: true }, { v: '전원', bold: true }, { v: '배관규격', bold: true }, { v: '비고', bold: true }]);
  for (const r of rows) s1.push([r.name, r.type, r.model, r.qty, r.unit, r.capText === '—' ? '' : r.capText, r.power || '', r.pipe || '', r.note || '']);
  s1.push([]);
  s1.push([{ v: '합계', bold: true }, rows.length + '종', '', rows.reduce((s, r) => s + r.qty, 0) + '개']);
  s1.push([]);
  s1.push([AUTO_DISCLAIMER]);

  /* ② 자동설계 물량 + 전기 회로표 */
  const s2 = [];
  s2.push([{ v: '자동설계 물량 산출 (배관 · 배선 · 덕트)', bold: true }]);
  s2.push(['도면명', m.docName || '', '', '작성일', m.date || '']);
  s2.push([]);
  s2.push([{ v: '구분', bold: true }, { v: '항목', bold: true }, { v: '규격', bold: true }, { v: '수량', bold: true }, { v: '단위', bold: true }, { v: '비고', bold: true }]);
  for (const d in auto.ac.pipeByDiaM) if (auto.ac.pipeByDiaM[d] > 0) s2.push(['에어컨 냉매배관', '냉매 메인·분기 (액관)', d, auto.ac.pipeByDiaM[d], 'm', '자동 직교 루팅']);
  if (auto.ac.drainM > 0) s2.push(['에어컨 드레인배관', '응축수 드레인', 'Ø25 PVC', auto.ac.drainM, 'm', 'AC-DRAIN 레이어']);
  if (auto.ac.commM > 0) s2.push(['에어컨 통신·제어선', '제어 통신선', '4심', auto.ac.commM, 'm', 'AC-COMM 레이어']);
  if (auto.ac.yCount > 0) s2.push(['에어컨 분기', 'Y 분지관', 'Y', auto.ac.yCount, '개', '분기 기호']);
  if (auto.ac.refrigerantKg > 0) s2.push(['에어컨 냉매', '추가 냉매 충전량 추정', 'R-410A급 참고', auto.ac.refrigerantKg, 'kg', '액관 길이 × 관경별 기준']);
  if (auto.el.lightM > 0) s2.push(['전기 배선', '전등·스위치 회로', 'EL-LIGHT', auto.el.lightM, 'm', '전선관 포함']);
  if (auto.el.powerM > 0) s2.push(['전기 배선', '전열·냉난방·환기 회로', 'EL-POWER', auto.el.powerM, 'm', '전선관 포함']);
  for (const d in auto.pl.cwByDiaM) if (auto.pl.cwByDiaM[d] > 0) s2.push(['위생 급수', '급수관', d, auto.pl.cwByDiaM[d], 'm', 'PL-CW 청색']);
  for (const d in auto.pl.hwByDiaM) if (auto.pl.hwByDiaM[d] > 0) s2.push(['위생 온수', '온수관', d, auto.pl.hwByDiaM[d], 'm', 'PL-HW 적색']);
  for (const d in auto.pl.drByDiaM) if (auto.pl.drByDiaM[d] > 0) s2.push(['위생 배수', d === 'Ø100' ? '오수관' : '오수·잡배수관', d, auto.pl.drByDiaM[d], 'm', 'PL-DR']);
  const mep = ex.mep;
  if (mep) {
    if (mep.pipeTotalM > 0.05) s2.push(['배관 루팅(v4.0)', '냉매배관 (자동 루팅)', '—', Math.round(mep.pipeTotalM * 10) / 10, 'm', '냉매배관 레이어']);
    if (mep.ductByTypeM && mep.ductByTypeM.SA > 0.05) s2.push(['덕트', 'SA 급기 덕트', mep.ductSize || '—', Math.round(mep.ductByTypeM.SA * 10) / 10, 'm', 'ERV → 디퓨저']);
    if (mep.ductByTypeM && mep.ductByTypeM.RA > 0.05) s2.push(['덕트', 'RA 배기 덕트', mep.ductSize || '—', Math.round(mep.ductByTypeM.RA * 10) / 10, 'm', '디퓨저 → ERV']);
    if (mep.ductByTypeM && mep.ductByTypeM['기타'] > 0.05) s2.push(['덕트', '덕트 (구분 없음)', mep.ductSize || '—', Math.round(mep.ductByTypeM['기타'] * 10) / 10, 'm', '덕트 레이어']);
  }
  s2.push([]);
  if (ex.circuits && ex.circuits.length) {
    s2.push([{ v: '전기 회로표 (참고)', bold: true }]);
    s2.push([{ v: '회로', bold: true }, { v: '구분', bold: true }, { v: '부하(kW)', bold: true }, { v: '전압(V)', bold: true }, { v: '상', bold: true }, { v: '예상전류(A)', bold: true }, { v: '차단기(A)', bold: true }, { v: '전선', bold: true }, { v: '부하 수', bold: true }]);
    for (const c of ex.circuits) s2.push([c.id, c.name, c.kw, c.volt, c.phase + 'Φ', c.current, c.breaker, c.wire, c.points]);
    s2.push(['합계', '', Math.round(ex.circuits.reduce((s, c) => s + c.kw, 0) * 10) / 10]);
    s2.push([]);
  }
  s2.push([AUTO_DISCLAIMER]);

  /* ③ 모델표 (사용자 매핑 시) */
  const sheets = [
    { name: '장비일람표', rows: s1, widths: [30, 16, 16, 7, 7, 16, 12, 30, 28] },
    { name: '자동설계 물량', rows: s2, widths: [20, 26, 16, 10, 7, 28, 11, 12, 9] }
  ];
  if (ex.models && Object.keys(ex.models).length) {
    const s3 = [];
    s3.push([{ v: '사용자 모델표 (매핑)', bold: true }]);
    s3.push([{ v: '구분', bold: true }, { v: '모델명', bold: true }, { v: '용량(kW)', bold: true }, { v: 'HP', bold: true }, { v: '전원', bold: true }, { v: '배관규격', bold: true }, { v: '장비명', bold: true }, { v: '비고', bold: true }]);
    for (const k in ex.models) {
      const r = ex.models[k];
      s3.push([k, r.model || '', r.kw == null ? '' : r.kw, r.hp == null ? '' : r.hp, r.power || '', r.pipe || '', r.name || '', r.note || '']);
    }
    s3.push([]);
    s3.push([AUTO_DISCLAIMER]);
    sheets.push({ name: '사용자 모델표', rows: s3, widths: [14, 20, 11, 7, 14, 30, 26, 20] });
  }
  return buildWorkbookXlsx(sheets);
}
