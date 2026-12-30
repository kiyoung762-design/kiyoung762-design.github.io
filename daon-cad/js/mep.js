/* =====================================================================
   다온스페이스 — v3.0 ⚡ 자동 배관·덕트 루팅 + 관경·풍량 자동 계산
   - 도면의 블록(실외기 ↔ 실내기 4WAY/2WAY/1WAY/360)을 90° 직교 트렁크-브랜치
     냉매배관(냉매배관 레이어)으로 자동 연결
   - 전열교환기(ERV) ↔ 급배기 디퓨저를 SA/RA 덕트(덕트 레이어)로 자동 연결
   - 배관 총 길이(m)·관경별 길이·추가 냉매 추정(kg)·ERV 풍량(CMH)·권장 덕트 규격 계산
   ※ 모든 수치는 일반 기준의 추정치(참고용 초안)이며 실제 설계는 전문가 검토·현장 실측 필요.
   ===================================================================== */
import { blockBBox } from './blocks.js';
import { ebbox } from './dxf.js';

export const REF_LAYER = '냉매배관';
export const DUCT_LAYER = '덕트';
export const REF_COLOR = '#ff9248';
export const DUCT_COLOR = '#63c7ff';
export const DUCT_SA_COLOR = '#5fc8ff';
export const DUCT_RA_COLOR = '#c79bff';

/* 실내기 종류별 일반 관경 기준(액관/가스관) — 참고용 */
export const INDOOR_SPEC = {
  ac4way: { ko: '4WAY', liquid: 'Ø9.52', gas: 'Ø15.88' },
  ac2way: { ko: '2WAY', liquid: 'Ø9.52', gas: 'Ø15.88' },
  ac360: { ko: '원형 360', liquid: 'Ø9.52', gas: 'Ø15.88' },
  ac1way: { ko: '1WAY', liquid: 'Ø6.35', gas: 'Ø12.7' }
};

/* 관경별 추가 냉매 충전량 일반 기준(kg/m, 액관 기준) */
export const REF_KG_PER_M = { 'Ø6.35': 0.022, 'Ø9.52': 0.054, 'Ø12.7': 0.11, 'Ø15.88': 0.18 };

/* 디퓨저 1개당 평균 풍량(CMH) 일반 가정 */
export const DIFFUSER_CMH = 170;

/* 표준 장방형 덕트 규격(mm) — 풍속 4 m/s 기준 단면적에 맞는 최소 규격 */
const STD_DUCT = [
  [150, 100], [200, 100], [200, 150], [250, 150], [300, 150], [300, 200],
  [400, 200], [400, 250], [500, 250], [500, 300], [600, 300], [700, 400], [800, 400], [900, 500], [1000, 500]
];

export function suggestDuctSize(cmh, velocity = 4) {
  if (!(cmh > 0)) return null;
  const areaMm2 = (cmh / 3600) / velocity * 1e6;
  for (const [w, h] of STD_DUCT) if (w * h >= areaMm2 && w / h <= 3) return `${w}×${h}`;
  const w = Math.ceil(areaMm2 / 400 / 50) * 50 + 100;
  return `${w}×400`;
}

export function polyLineLen(pts, closed) {
  let L = 0;
  if (!pts || pts.length < 2) return 0;
  const lim = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < lim; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L += Math.hypot(b.x - a.x, b.y - a.y); }
  return L;
}
function entityLen(e) {
  if (e.type === 'line') return Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
  if (e.type === 'poly') return polyLineLen(e.pts, e.closed);
  return 0;
}
function blockBB(e) {
  return blockBBox(e) || { x0: e.x - 400, y0: e.y - 400, x1: e.x + 400, y1: e.y + 400 };
}
const P = (x, y) => ({ x, y, bulge: 0 });

/* ───────────────────── 냉매배관 자동 루팅 ───────────────────── */
function routeRefrigerant(entities) {
  const pipes = [];
  const outdoors = entities.filter(e => e.type === 'block' && e.name === 'outdoor');
  const indoors = entities.filter(e => e.type === 'block' && INDOOR_SPEC[e.name]);
  if (!outdoors.length || !indoors.length) return pipes;

  const groups = outdoors.map(o => ({ o, members: [] }));
  for (const ind of indoors) {
    let best = 0, bd = Infinity;
    outdoors.forEach((o, i) => { const d = Math.hypot(ind.x - o.x, ind.y - o.y); if (d < bd) { bd = d; best = i; } });
    groups[best].members.push(ind);
  }
  let seq = 0;
  for (const g of groups) {
    if (!g.members.length) continue;
    const ox = g.o.x, oy = g.o.y;
    const meanX = g.members.reduce((s, e) => s + e.x, 0) / g.members.length;
    const dirX = meanX >= ox ? 1 : -1;
    let trunkX = ox + dirX * Math.max(400, Math.min(900, Math.abs(meanX - ox) * 0.25));
    // 트렁크가 실내기 박스 안을 지나지 않도록 밀어낸다
    for (let k = 0; k < 8; k++) {
      let clash = false;
      for (const ind of g.members) {
        const bb = blockBB(ind);
        if (trunkX > bb.x0 - 80 && trunkX < bb.x1 + 80) { clash = true; break; }
      }
      if (!clash) break;
      trunkX += dirX * 350;
    }
    // 가장 굵은 관경(대표) = 구성원 중 우선순위 최대
    const big = g.members.find(m => m.name !== 'ac1way') || g.members[0];
    const trunkSpec = INDOOR_SPEC[big.name];
    let minY = oy, maxY = oy;
    for (const ind of g.members) { minY = Math.min(minY, ind.y); maxY = Math.max(maxY, ind.y); }
    const push = (pts, zone, spec, unit) => {
      if (pts.length < 2) return;
      pipes.push({
        type: 'poly', layer: REF_LAYER, closed: false, color: null, lw: 2.0,
        pts, kind: 'refpipe', zone, liquid: spec.liquid, gas: spec.gas, unit, seq: seq++
      });
    };
    // 실외기 → 트렁크 피더
    if (Math.abs(trunkX - ox) > 1) push([P(ox, oy), P(trunkX, oy)], 'feed', trunkSpec, g.o.name);
    // 수직 트렁크
    if (maxY - minY > 1) push([P(trunkX, minY), P(trunkX, maxY)], 'trunk', trunkSpec, 'trunk');
    // 실내기별 브랜치 (트렁크 → 실내기 박스의 트렁크 쪽 변)
    for (const ind of g.members) {
      const bb = blockBB(ind);
      const spec = INDOOR_SPEC[ind.name];
      const ex = trunkX < bb.x0 ? bb.x0 : trunkX > bb.x1 ? bb.x1 : ind.x;
      if (Math.abs(ex - trunkX) > 1) push([P(trunkX, ind.y), P(ex, ind.y)], 'branch', spec, ind.name);
    }
  }
  return pipes;
}

/* ───────────────────── ERV ↔ 디퓨저 SA/RA 덕트 자동 루팅 ───────────────────── */
function routeDucts(entities) {
  const ducts = [];
  const ervs = entities.filter(e => e.type === 'block' && e.name === 'erv');
  const diffs = entities.filter(e => e.type === 'block' && e.name === 'diffuser');
  if (!ervs.length || !diffs.length) return ducts;

  const groups = ervs.map(v => ({ v, members: [] }));
  for (const d of diffs) {
    let best = 0, bd = Infinity;
    ervs.forEach((v, i) => { const dist = Math.hypot(d.x - v.x, d.y - v.y); if (dist < bd) { bd = dist; best = i; } });
    groups[best].members.push(d);
  }
  let seq = 0;
  for (const g of groups) {
    if (!g.members.length) continue;
    const ex = g.v.x, ey = g.v.y;
    // 좌/우 측 분리 → 측 방향으로 트렁크 (SA 안쪽 · RA 바깥쪽으로 분리)
    for (const side of [1, -1]) {
      const sideMembers = g.members.filter(d => (side > 0 ? d.x >= ex : d.x < ex));
      if (!sideMembers.length) continue;
      // ERV에 가까운 순서로 정렬해 SA/RA 교대 배정
      sideMembers.sort((a, b) => Math.hypot(a.x - ex, a.y - ey) - Math.hypot(b.x - ex, b.y - ey) || a.y - b.y);
      const sa = sideMembers.filter((_, i) => i % 2 === 0);
      const ra = sideMembers.filter((_, i) => i % 2 === 1);
      const portX = ex + side * 340; // ERV 급/배기 포트(로컬 ±340) 기준
      const routeSet = (list, type, trunkX, color) => {
        if (!list.length) return;
        let minY = ey, maxY = ey;
        for (const d of list) { minY = Math.min(minY, d.y); maxY = Math.max(maxY, d.y); }
        const push = (pts, zone) => {
          if (pts.length < 2) return;
          ducts.push({
            type: 'poly', layer: DUCT_LAYER, closed: false, color, lw: 2.4,
            pts, kind: 'duct', duct: type, zone, unit: 'diffuser', seq: seq++
          });
        };
        push([P(portX, ey), P(trunkX, ey)], 'feed');
        if (maxY - minY > 1) push([P(trunkX, minY), P(trunkX, maxY)], 'trunk');
        for (const d of list) {
          if (Math.abs(d.x - trunkX) > 1) push([P(trunkX, d.y), P(d.x, d.y)], 'branch');
        }
      };
      routeSet(sa, 'SA', ex + side * 900, DUCT_SA_COLOR);
      routeSet(ra, 'RA', ex + side * 1150, DUCT_RA_COLOR);
    }
  }
  return ducts;
}

/* 자동 배관·덕트 엔티티 생성 (id는 호출 측 addEntity에서 부여) */
export function routeMep(entities) {
  return { pipes: routeRefrigerant(entities), ducts: routeDucts(entities) };
}

/* ───────────────────── 현재 도면의 설비 물량·계산 요약 ───────────────────── */
export function analyzeMep(entities) {
  const indoor = {}, indoorCounts = {};
  let indoorTotal = 0, outdoor = 0, erv = 0, diffuser = 0;
  const pipeBySize = {}, ductByType = { SA: 0, RA: 0, '기타': 0 };
  let pipeTotal = 0, ductTotal = 0;
  for (const e of entities) {
    if (!e) continue;
    if (e.type === 'block') {
      if (e.name === 'outdoor') outdoor++;
      else if (e.name === 'erv') erv++;
      else if (e.name === 'diffuser') diffuser++;
      else if (INDOOR_SPEC[e.name]) { indoorTotal++; indoorCounts[e.name] = (indoorCounts[e.name] || 0) + 1; }
    } else if (e.layer === REF_LAYER && (e.type === 'poly' || e.type === 'line')) {
      const L = entityLen(e);
      const sz = e.liquid && REF_KG_PER_M[e.liquid] != null ? e.liquid : 'Ø9.52';
      pipeBySize[sz] = (pipeBySize[sz] || 0) + L;
      pipeTotal += L;
    } else if (e.layer === DUCT_LAYER && (e.type === 'poly' || e.type === 'line')) {
      const L = entityLen(e);
      const t = e.duct === 'SA' || e.duct === 'RA' ? e.duct : (e.color === DUCT_RA_COLOR.toUpperCase() ? 'RA' : e.color === DUCT_SA_COLOR.toUpperCase() ? 'SA' : '기타');
      ductByType[t] += L;
      ductTotal += L;
    }
  }
  let refrigerantKg = 0;
  for (const sz in pipeBySize) refrigerantKg += (pipeBySize[sz] / 1000) * (REF_KG_PER_M[sz] || 0.054);
  const airflowCmh = (erv > 0 && diffuser > 0) ? Math.round(diffuser * DIFFUSER_CMH / 50) * 50 : 0;
  const ductSize = suggestDuctSize(airflowCmh);
  return {
    indoorTotal, indoorCounts, outdoor, erv, diffuser,
    pipeTotalM: pipeTotal / 1000,
    pipeBySizeM: Object.fromEntries(Object.entries(pipeBySize).map(([k, v]) => [k, v / 1000])),
    refrigerantKg: Math.round(refrigerantKg * 100) / 100,
    ductTotalM: ductTotal / 1000,
    ductByTypeM: { SA: ductByType.SA / 1000, RA: ductByType.RA / 1000, 기타: ductByType['기타'] / 1000 },
    airflowCmh, ductSize
  };
}

export function hasMepBlocks(entities) {
  return entities.some(e => e.type === 'block' && (e.name === 'outdoor' || e.name === 'erv' || e.name === 'diffuser' || INDOOR_SPEC[e.name]));
}
