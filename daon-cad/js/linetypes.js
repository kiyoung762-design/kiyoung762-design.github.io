/* =====================================================================
   도면ON v4.0 — 선종류(Line Type) · 선가중치(Line Weight) 표준표
   - 레이어·객체 공용: 실선 · 점선 · 중심선 · 은선 (setLineDash 패턴)
   - 선가중치 0.05 ~ 2.0 mm (DXF 370 그룹코드 = 1/100 mm 와 1:1 왕복)
   - 외부 의존성 0
   ===================================================================== */

export const LINETYPES = [
  { id: 'solid',  name: '실선',   en: 'Continuous', dxf: 'CONTINUOUS', desc: 'Solid line',            dash: [] },
  { id: 'dashed', name: '점선',   en: 'Dashed',     dxf: 'DASHED',     desc: 'Dashed __ __ __ __ __', dash: [12, 6] },
  { id: 'center', name: '중심선', en: 'Center',     dxf: 'CENTER',     desc: 'Center ____ _ ____ _',  dash: [20, 5, 4, 5] },
  { id: 'hidden', name: '은선',   en: 'Hidden',     dxf: 'HIDDEN',     desc: 'Hidden _ _ _ _ _',      dash: [6, 4] }
];
export const LT_MAP = {};
for (const t of LINETYPES) LT_MAP[t.id] = t;

export function ltOf(id) { return LT_MAP[id] || LT_MAP.solid; }
export function ltByName(name) {
  const n = String(name || '').trim().toUpperCase();
  if (!n || n === 'BYLAYER' || n === 'BYBLOCK') return 'solid';
  for (const t of LINETYPES) if (t.dxf === n || t.id.toUpperCase() === n) return t.id;
  if (n.includes('DASH')) return 'dashed';
  if (n.includes('CENTER')) return 'center';
  if (n.includes('HIDDEN')) return 'hidden';
  return 'solid';
}

/* 화면 대시 패턴 — 월드 mm 기준 패턴을 화면 px 로 환산 (최소 2px 보장) */
export function ltDash(ltId, scale) {
  const lt = LT_MAP[ltId] || LT_MAP.solid;
  if (!lt.dash.length) return [];
  const s = scale || 1;
  return lt.dash.map(v => Math.max(2, v * s));
}

/* 선가중치(mm) — 표준 DXF 370 목록(1/100 mm) */
export const LW_VALUES = [0.05, 0.09, 0.13, 0.18, 0.25, 0.35, 0.5, 0.7, 1.0, 1.4, 2.0];
export const LW_SELECT = [0.05, 0.13, 0.25, 0.35, 0.5, 0.7, 1.0, 1.4, 2.0];

export function normLw(mm, dflt) {
  const d = dflt == null ? 0.25 : dflt;
  const n = Number(mm);
  if (!Number.isFinite(n) || n <= 0) return d;
  return Math.min(2.0, Math.max(0.05, Math.round(n * 100) / 100));
}

/* 선가중치(mm) → 화면 굵기(px). 0.05→0.9px · 0.25→1.3px · 1.0→2.8px · 2.0→4.8px */
export function lwToPx(mm) {
  const m = normLw(mm, 0.25);
  return Math.min(6.5, Math.max(0.8, 0.8 + m * 2.0));
}

/* DXF 370 그룹코드(1/100 mm) ↔ mm */
export function lwToDxf(mm) {
  const n = normLw(mm, 0.25);
  return Math.round(n * 100);
}
export function lwFromDxf(code) {
  const n = Number(code);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(2.0, Math.max(0.05, Math.round(n) / 100));
}

/* DXF LTYPE 정의용 대시 배열 — [대시, 간격, 대시, 간격...] (mm) */
export function dxfDashArray(ltId) {
  const lt = LT_MAP[ltId] || LT_MAP.solid;
  return lt.dash.map((v, i) => (i % 2 === 1 ? -v : v));
}
