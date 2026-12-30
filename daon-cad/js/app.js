/* =====================================================================
   다온CAD — 순수 웹 2D CAD (100% 로컬 · 외부 전송 0)
   선·폴리라인·사각형·원·호·문자·치수 / 이동·복사·회전·삭제 / 거리·면적
   레이어 · 속성 인스펙터 · DWG/DXF 열기·내보내기 · 3D 보기
   ===================================================================== */
import { parseDxfText, exportDxf, decodeDxfBuffer, dimGeom, ebbox, bulgeArc } from './dxf.js';
import { sampleApartment, sampleMech, blankDoc, DEFAULT_LAYERS } from './samples.js';
import { View3D, buildScene, layerKind } from './view3d.js';

/* ───────────────────── 공통 유틸 ───────────────────── */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rad = (d) => d * Math.PI / 180;
const deg = (r) => r * 180 / Math.PI;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtNum = (v, dec) => Number.isFinite(v) ? v.toLocaleString('ko-KR', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }) : '0';
const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const fmtS = (v) => { const r = Math.round((Number(v) || 0) * 100) / 100; return String(r); };
function fmtLen(v) { const r = Math.round(v * 10) / 10; if (Math.abs(r - Math.round(r)) < 0.05) return String(Math.round(r)); return r.toFixed(1); }
function fmtSigned(v) { return (v >= 0 ? '+' : '−') + fmtNum(Math.abs(v), 1); }
function fmtCoord(v) { const a = Math.abs(v); return a >= 1000 ? v.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) : String(Math.round(v * 10) / 10); }
function IS_MOBILE() { return window.matchMedia('(max-width: 820px)').matches; }
let IS_TOUCH = false;
try { IS_TOUCH = window.matchMedia('(pointer: coarse)').matches; } catch (e) { /* noop */ }

const GOLD = '#f0c46c';
const ACCENT = '#4da3ff';
const GREEN = '#4fd1a1';

/* ───────────────────── 아이콘 ───────────────────── */
const ICONS = {
  select: '<path d="M5 3l13.5 9.2-6.3 1.4L9.4 20z"/>',
  line: '<path d="M5 19L19 5"/><circle cx="5" cy="19" r="1.7"/><circle cx="19" cy="5" r="1.7"/>',
  poly: '<path d="M4 18l5-10 6 6 5-9"/><circle cx="4" cy="18" r="1.5"/><circle cx="9" cy="8" r="1.5"/><circle cx="15" cy="14" r="1.5"/><circle cx="20" cy="5" r="1.5"/>',
  rect: '<rect x="4" y="6.5" width="16" height="11" rx="1"/>',
  circle: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/>',
  arc: '<path d="M4 18A13 13 0 0 1 20 8"/><circle cx="4" cy="18" r="1.5"/><circle cx="20" cy="8" r="1.5"/>',
  text: '<path d="M5 5h14M12 5v14M8.5 19h7"/>',
  dim: '<path d="M4 6v12M20 6v12M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3"/>',
  measure: '<path d="M4 16L16 4l4 4L8 20z"/><path d="M8 12l1.5 1.5M11 9l1.5 1.5M14 6l1.5 1.5"/>',
  area: '<path d="M5 18l3-11 10-3 1 12z"/><circle cx="5" cy="18" r="1.4"/><circle cx="8" cy="7" r="1.4"/><circle cx="18" cy="4" r="1.4"/><circle cx="19" cy="16" r="1.4"/>',
  move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  copy: '<rect x="4" y="8" width="11" height="11" rx="1.5"/><path d="M8 8V5.5A1.5 1.5 0 0 1 9.5 4h9A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H16"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>',
  delete: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
  undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a5 5 0 0 1 5 5v1"/>',
  redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a5 5 0 0 0-5 5v1"/>'
};
const svgIcon = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id] || ICONS.select}</svg>`;

const TOOLS = [
  { group: 'draw', id: 'select', label: '선택', key: 'V' },
  { group: 'draw', id: 'line', label: '선', key: 'L' },
  { group: 'draw', id: 'poly', label: '폴리선', key: 'P' },
  { group: 'draw', id: 'rect', label: '사각형', key: 'R' },
  { group: 'draw', id: 'circle', label: '원', key: 'C' },
  { group: 'draw', id: 'arc', label: '호', key: 'A' },
  { group: 'draw', id: 'text', label: '문자', key: 'T' },
  { group: 'draw', id: 'dim', label: '치수', key: 'D' },
  { group: 'mod', id: 'move', label: '이동', key: 'M' },
  { group: 'mod', id: 'copy', label: '복사', key: 'K' },
  { group: 'mod', id: 'rotate', label: '회전', key: 'Q' },
  { group: 'mod', id: 'delete', label: '삭제', key: 'Del' },
  { group: 'mod', id: 'undo', label: '취소', key: 'Ctrl+Z', action: 'undo' },
  { group: 'mod', id: 'redo', label: '복구', key: 'Ctrl+Y', action: 'redo' },
  { group: 'measure', id: 'measure', label: '거리', key: 'E' },
  { group: 'measure', id: 'area', label: '면적', key: 'G' }
];
const CREATE_TOOLS = ['line', 'poly', 'rect', 'circle', 'arc', 'text', 'dim'];
const TYPE_KO = { line: '선', poly: '폴리라인', circle: '원', arc: '호', text: '문자', dim: '치수' };

/* ───────────────────── 상태 ───────────────────── */
const S = {
  name: '제목 없음',
  entities: [],
  layers: DEFAULT_LAYERS(),
  currentLayer: '0',
  sel: new Set(),
  snap: true, ortho: false, grid: true,
  view: { tx: 0, ty: 0, scale: 0.08 },
  dimTextH: 180, textH: 220, wallHeight: 2800,
  undoStack: [], redoStack: [],
  nextId: 1
};
let cmd = { tool: 'select', pts: [], result: null, pt: null, cursor: null, screen: null, lastDir: null };
let gesture = null;
let lastTap = null;
let spaceDown = false;
let inspOpen = false;
let mode3d = false;
let textPlacePos = null;
let v3d = null;
const ptrs = new Map();
const engine = { lib: null, promise: null };

/* ───────────────────── 캔버스 ───────────────────── */
const cvs = $('cad');
const ctx = cvs.getContext('2d');
let CW = 1, CH = 1, DPR = 1;
let rafId = 0;

function resizeCanvas() {
  const r = $('stage').getBoundingClientRect();
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  CW = Math.max(1, Math.round(r.width));
  CH = Math.max(1, Math.round(r.height));
  const w = Math.round(CW * DPR), h = Math.round(CH * DPR);
  if (cvs.width !== w || cvs.height !== h) { cvs.width = w; cvs.height = h; }
  invalidate();
}
function invalidate() { if (rafId) return; rafId = requestAnimationFrame(() => { rafId = 0; draw(); }); }

/* ───────────────────── 좌표 변환 ───────────────────── */
const w2sV = (x, y, v) => [v.tx + x * v.scale, v.ty - y * v.scale];
const s2wV = (sx, sy, v) => ({ x: (sx - v.tx) / v.scale, y: (v.ty - sy) / v.scale });
const w2s = (x, y) => w2sV(x, y, S.view);
const s2w = (sx, sy) => s2wV(sx, sy, S.view);

function gridSteps() {
  const target = 26 / S.view.scale;
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(target, 1e-9))));
  const m = target / pow;
  const mult = m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10;
  const major = mult * pow;
  return { major, minor: major / 5 };
}

function contentBBox() {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const e of S.entities) {
    if (!isVisible(e)) continue;
    const b = ebbox(e);
    if (!b) continue;
    x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1);
  }
  if (!Number.isFinite(x0)) return null;
  return { x0, y0, x1, y1 };
}
function fitView() {
  const b = contentBBox();
  if (!b) { S.view = { tx: CW * 0.5, ty: CH * 0.55, scale: 0.08 }; invalidate(); return; }
  const topPad = 62, bottomPad = IS_MOBILE() ? 70 : 56, sidePad = 18;
  const bw = Math.max(b.x1 - b.x0, 1), bh = Math.max(b.y1 - b.y0, 1);
  const availW = Math.max(100, CW - sidePad * 2), availH = Math.max(100, CH - topPad - bottomPad);
  S.view.scale = clamp(Math.min(availW / bw, availH / bh) * 0.92, 0.0002, 80);
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  S.view.tx = CW / 2 - cx * S.view.scale;
  S.view.ty = topPad + availH / 2 + cy * S.view.scale;
  invalidate();
}
function zoomAt(sx, sy, factor) {
  const ns = clamp(S.view.scale * factor, 0.0002, 120);
  const w = s2w(sx, sy);
  S.view.scale = ns;
  S.view.tx = sx - w.x * ns;
  S.view.ty = sy + w.y * ns;
  invalidate();
}

/* ───────────────────── 레이어·엔티티 헬퍼 ───────────────────── */
const layerOf = (name) => S.layers.find(l => l.name === name) || S.layers[0];
const curLayer = () => layerOf(S.currentLayer);
const effColor = (e) => e.color || (layerOf(e.layer) || {}).color || '#e6edf7';
const effLw = (e) => e.lw != null ? e.lw : ((layerOf(e.layer) || {}).lw || 1.2);
const isVisible = (e) => { const L = layerOf(e.layer); return !L || L.visible !== false; };
const isLocked = (e) => { const L = layerOf(e.layer); return !!(L && L.locked); };
const selectedEntities = () => S.entities.filter(e => S.sel.has(e.id));
function addEntity(e) {
  e.id = S.nextId++;
  if (e.color === undefined) e.color = null;
  if (e.lw === undefined) e.lw = null;
  S.entities.push(e);
  return e;
}
function polyArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p.x * q.y - q.x * p.y; }
  return a / 2;
}
function bulgeLen(p1, p2, bulge) {
  const chord = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  if (!bulge || chord < 1e-9) return chord;
  const theta = 4 * Math.atan(Math.abs(bulge));
  return (chord / (2 * Math.sin(theta / 2))) * theta;
}
function polyLen(e) {
  const pts = e.pts, n = pts.length; let L = 0;
  for (let i = 0; i < (e.closed ? n : n - 1); i++) L += bulgeLen(pts[i], pts[(i + 1) % n], pts[i].bulge);
  return L;
}
function arcFrom3(a, b, c) {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < 1e-6) return null;
  const ux = ((a.x * a.x + a.y * a.y) * (b.y - c.y) + (b.x * b.x + b.y * b.y) * (c.y - a.y) + (c.x * c.x + c.y * c.y) * (a.y - b.y)) / d;
  const uy = ((a.x * a.x + a.y * a.y) * (c.x - b.x) + (b.x * b.x + b.y * b.y) * (a.x - c.x) + (c.x * c.x + c.y * c.y) * (b.x - a.x)) / d;
  const r = Math.hypot(a.x - ux, a.y - uy);
  const ang = (pt) => ((deg(Math.atan2(pt.y - uy, pt.x - ux)) % 360) + 360) % 360;
  let a0 = ang(a), am = ang(b), a1 = ang(c);
  const sweep = (a1 - a0 + 360) % 360, dm = (am - a0 + 360) % 360;
  if (dm > sweep) { const t = a0; a0 = a1; a1 = t; }
  return { cx: ux, cy: uy, r, a0, a1 };
}

/* ───────────────────── 기록(Undo/Redo) ───────────────────── */
function snapshot() {
  return JSON.stringify({ name: S.name, entities: S.entities, layers: S.layers, currentLayer: S.currentLayer, dimTextH: S.dimTextH, textH: S.textH, wallHeight: S.wallHeight });
}
function pushUndo() {
  S.undoStack.push(snapshot());
  if (S.undoStack.length > 80) S.undoStack.shift();
  S.redoStack.length = 0;
  updateHistoryButtons();
}
function applySnapshot(str) {
  const d = JSON.parse(str);
  S.name = d.name; S.entities = d.entities; S.layers = d.layers; S.currentLayer = d.currentLayer;
  S.dimTextH = d.dimTextH || 180; S.textH = d.textH || 220; S.wallHeight = d.wallHeight || 2800;
  S.sel.clear(); inspOpen = false;
  S.nextId = S.entities.reduce((m, e) => Math.max(m, e.id || 0), 0) + 1;
  cmd.pts = []; cmd.result = null; hideMeasureHud();
  afterDocChange();
}
function undo() {
  if (!S.undoStack.length) { toast('되돌릴 작업이 없습니다'); return; }
  S.redoStack.push(snapshot());
  applySnapshot(S.undoStack.pop());
  toast('실행취소');
  updateHistoryButtons();
}
function redo() {
  if (!S.redoStack.length) { toast('다시 실행할 작업이 없습니다'); return; }
  S.undoStack.push(snapshot());
  applySnapshot(S.redoStack.pop());
  toast('다시 실행');
  updateHistoryButtons();
}
function updateHistoryButtons() {
  const u = $('btnUndo'), r = $('btnRedo');
  if (u) u.disabled = !S.undoStack.length;
  if (r) r.disabled = !S.redoStack.length;
  document.querySelectorAll('.tool[data-action]').forEach(b => { b.disabled = b.dataset.action === 'undo' ? !S.undoStack.length : !S.redoStack.length; });
}

/* ───────────────────── 문서 로드/정규화 ───────────────────── */
function normalizeDoc(d) {
  let layers = (d.layers && d.layers.length ? d.layers : DEFAULT_LAYERS()).map(l => ({
    name: String(l.name || '0'), color: (l.color || l.hex || '#e6edf7').toUpperCase(),
    visible: l.visible !== false, locked: !!l.locked, lw: Number(l.lw) || 1.4
  }));
  const seen = new Set();
  layers = layers.filter(l => { if (seen.has(l.name)) return false; seen.add(l.name); return true; });
  if (!layers.find(l => l.name === '0')) layers.unshift({ name: '0', color: '#E6EDF7', visible: true, locked: false, lw: 1.2 });
  const names = new Set(layers.map(l => l.name));
  const ents = (d.entities || []).filter(e => e && e.type).map(e => ({
    ...e, layer: names.has(e.layer) ? e.layer : '0',
    color: e.color ? String(e.color).toUpperCase() : null,
    lw: e.lw != null ? e.lw : null
  }));
  return {
    name: d.name || '제목 없음', layers, entities: ents,
    currentLayer: names.has(d.currentLayer) ? d.currentLayer : '0',
    dimTextH: Number(d.dimTextH) || 180, textH: Number(d.textH) || 220, wallHeight: Number(d.wallHeight) || 2800
  };
}
function setDoc(d, opts = {}) {
  S.nextId = 1;
  const nd = normalizeDoc(d);
  Object.assign(S, nd);
  S.sel.clear(); inspOpen = false; S.undoStack.length = 0; S.redoStack.length = 0;
  cmd = { tool: 'select', pts: [], result: null, hover: null };
  hideMeasureHud();
  afterDocChange(); updateHistoryButtons();
  fitView();
  if (opts.toast) toast(opts.toast);
}
function afterDocChange() {
  updateDocName(); renderLayers(); renderInspector(); updateStatusLayerChip(); updateToolButtons(); updatePrompt(); updateHistoryButtons();
  if (mode3d) rebuild3D(true);
  invalidate();
}
function updateDocName() { $('docName').textContent = S.name || '제목 없음'; }
function updateStatusLayerChip() {
  const L = curLayer();
  $('curLayerDot').style.background = L.color;
  $('curLayerName').textContent = L.name;
}

/* ───────────────────── 2D 렌더 ───────────────────── */
function traceBulge(g, p, q, bulge, v) {
  const pts = bulgeArc(p, q, bulge);
  for (const t of pts) { const s = w2sV(t.x, t.y, v); g.lineTo(s[0], s[1]); }
}
function drawEntity(e, preview, colOverride, g, v, lwAdd) {
  g = g || ctx; v = v || S.view;
  const col = colOverride || effColor(e);
  const lw = Math.max(0.8, effLw(e) + (lwAdd || 0));
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  const kind = layerKind(e.layer);

  if (e.type === 'line') {
    const a = w2sV(e.x1, e.y1, v), b = w2sV(e.x2, e.y2, v);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  } else if (e.type === 'poly') {
    const pts = e.pts; if (!pts || !pts.length) return;
    g.beginPath();
    const s0 = w2sV(pts[0].x, pts[0].y, v); g.moveTo(s0[0], s0[1]);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i];
      if (p.bulge) traceBulge(g, p, q, p.bulge, v); else { const s = w2sV(q.x, q.y, v); g.lineTo(s[0], s[1]); }
    }
    if (e.closed && pts.length > 1) {
      const p = pts[pts.length - 1], q = pts[0];
      if (p.bulge) traceBulge(g, p, q, p.bulge, v); else g.closePath();
    }
    if (e.closed && (kind === 'equip' || kind === 'opening')) {
      g.save(); g.globalAlpha = kind === 'equip' ? 0.09 : 0.1; g.fillStyle = col; g.fill(); g.restore();
    }
    g.stroke();
  } else if (e.type === 'circle') {
    const c = w2sV(e.cx, e.cy, v), rs = e.r * v.scale;
    if (rs < 0.4) return;
    g.beginPath(); g.arc(c[0], c[1], rs, 0, Math.PI * 2);
    if (kind === 'equip') { g.save(); g.globalAlpha = 0.09; g.fillStyle = col; g.fill(); g.restore(); }
    g.stroke();
  } else if (e.type === 'arc') {
    const c = w2sV(e.cx, e.cy, v), rs = e.r * v.scale;
    if (rs < 0.4) return;
    g.beginPath(); g.arc(c[0], c[1], rs, -rad(e.a0), -rad(e.a1), true); g.stroke();
  } else if (e.type === 'text') {
    const size = (e.h || 150) * v.scale;
    if (size < 1.0) return;
    const s = w2sV(e.x, e.y, v);
    g.save(); g.translate(s[0], s[1]); g.rotate(-rad(e.rot || 0));
    g.font = `600 ${size}px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif`;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = col;
    g.fillText(String(e.text == null ? '' : e.text), 0, 0);
    g.restore();
  } else if (e.type === 'dim') {
    drawDim(g, e, col, v);
  }
}

function rr(g, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + q, y); g.lineTo(x + w - q, y); g.arcTo(x + w, y, x + w, y + q, q);
  g.lineTo(x + w, y + h - q); g.arcTo(x + w, y + h, x + w - q, y + h, q);
  g.lineTo(x + q, y + h); g.arcTo(x, y + h, x, y + h - q, q);
  g.lineTo(x, y + q); g.arcTo(x, y, x + q, y, q);
  g.closePath();
}

function drawDim(g, e, col, v, previewMode) {
  const dg = dimGeom(e);
  const h = e.h || S.dimTextH;
  const lw = Math.max(0.8, e.lw != null ? e.lw : effLw(e));
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  const gap = h * 0.3, ext = h * 1.25, al = h * 0.72, aw = h * 0.22;
  const dirx = dg.nx * dg.sign, diry = dg.ny * dg.sign;
  const absOff = Math.abs(e.off || 0);
  // 치수 보조선
  if (absOff > gap) {
    for (const p of [{ x: e.x1, y: e.y1 }, { x: e.x2, y: e.y2 }]) {
      const d = { x: p.x + dg.nx * (e.off || 0), y: p.y + dg.ny * (e.off || 0) };
      const s = w2sV(p.x + dirx * gap, p.y + diry * gap, v);
      const t = w2sV(d.x + dirx * ext, d.y + diry * ext, v);
      g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(t[0], t[1]); g.stroke();
    }
  }
  // 치수선
  const s1 = w2sV(dg.d1.x, dg.d1.y, v), s2 = w2sV(dg.d2.x, dg.d2.y, v);
  g.beginPath(); g.moveTo(s1[0], s1[1]); g.lineTo(s2[0], s2[1]); g.stroke();
  // 화살표
  const tri = (tip, bx, by) => {
    const t = w2sV(tip.x, tip.y, v), a = w2sV(bx + dg.nx * aw, by + dg.ny * aw, v), b = w2sV(bx - dg.nx * aw, by - dg.ny * aw, v);
    g.beginPath(); g.moveTo(t[0], t[1]); g.lineTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.closePath();
    g.fillStyle = col; g.fill();
  };
  tri(dg.d1, dg.d1.x + dg.ux * al, dg.d1.y + dg.uy * al);
  tri(dg.d2, dg.d2.x - dg.ux * al, dg.d2.y - dg.uy * al);
  // 문자
  const size = h * v.scale;
  if (size < 3) return;
  const val = e.text != null && e.text !== '' ? String(e.text) : fmtLen(dg.len);
  const ts = w2sV(dg.tp.x, dg.tp.y, v);
  g.save(); g.translate(ts[0], ts[1]); g.rotate(-rad(dg.angDeg));
  g.font = `700 ${size}px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const tw = g.measureText(val).width;
  if (!previewMode) { g.fillStyle = 'rgba(16,20,28,0.86)'; g.fillRect(-tw / 2 - size * 0.18, -size * 0.86, tw + size * 0.36, size); }
  g.fillStyle = col; g.fillText(val, 0, 0);
  g.restore();
}

function draw() {
  if (mode3d) return;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#10141c'; ctx.fillRect(0, 0, CW, CH);
  const v = S.view;
  const tl = s2w(0, 0), br = s2w(CW, CH);

  // ── 그리드 ──
  const { major, minor } = gridSteps();
  if (S.grid) {
    const x0 = Math.floor(tl.x / minor) * minor, x1 = br.x;
    const y0 = Math.floor(br.y / minor) * minor, y1 = tl.y;
    const nx = Math.round((x1 - x0) / minor), ny = Math.round((y1 - y0) / minor);
    if (nx < 420 && ny < 420) {
      ctx.strokeStyle = '#182031'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i <= nx; i++) { const sx = Math.round(v.tx + (x0 + i * minor) * v.scale) + 0.5; ctx.moveTo(sx, 0); ctx.lineTo(sx, CH); }
      for (let j = 0; j <= ny; j++) { const sy = Math.round(v.ty - (y0 + j * minor) * v.scale) + 0.5; ctx.moveTo(0, sy); ctx.lineTo(CW, sy); }
      ctx.stroke();
    }
    const mx0 = Math.floor(tl.x / major) * major, mx1 = br.x, my0 = Math.floor(br.y / major) * major, my1 = tl.y;
    const mnx = Math.round((mx1 - mx0) / major), mny = Math.round((my1 - my0) / major);
    if (mnx < 320 && mny < 320) {
      ctx.strokeStyle = '#222d43'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i <= mnx; i++) { const sx = Math.round(v.tx + (mx0 + i * major) * v.scale) + 0.5; ctx.moveTo(sx, 0); ctx.lineTo(sx, CH); }
      for (let j = 0; j <= mny; j++) { const sy = Math.round(v.ty - (my0 + j * major) * v.scale) + 0.5; ctx.moveTo(0, sy); ctx.lineTo(CW, sy); }
      ctx.stroke();
    }
  }
  // ── 원점 축 (X 빨강 · Y 초록) ──
  const [ox, oy] = w2s(0, 0);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(229,72,77,0.6)';
  ctx.beginPath(); ctx.moveTo(0, Math.round(oy) + 0.5); ctx.lineTo(CW, Math.round(oy) + 0.5); ctx.stroke();
  ctx.strokeStyle = 'rgba(46,190,120,0.6)';
  ctx.beginPath(); ctx.moveTo(Math.round(ox) + 0.5, 0); ctx.lineTo(Math.round(ox) + 0.5, CH); ctx.stroke();
  if (ox > -24 && ox < CW + 24 && oy > -24 && oy < CH + 24) {
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(ox, oy, 5, 0, Math.PI * 2); ctx.moveTo(ox - 10, oy); ctx.lineTo(ox + 10, oy); ctx.moveTo(ox, oy - 10); ctx.lineTo(ox, oy + 10); ctx.stroke();
  }

  // ── 엔티티 ──
  for (const e of S.entities) { if (!isVisible(e)) continue; drawEntity(e); }

  // ── 선택 강조 ──
  if (S.sel.size) {
    ctx.save(); ctx.shadowColor = 'rgba(77,163,255,0.85)'; ctx.shadowBlur = 9;
    for (const e of S.entities) { if (!S.sel.has(e.id) || !isVisible(e)) continue; drawEntity(e, false, '#66b7ff'); }
    ctx.restore();
    for (const e of S.entities) {
      if (!S.sel.has(e.id) || !isVisible(e)) continue;
      for (const p of gripPoints(e)) {
        const s = w2s(p.x, p.y);
        ctx.fillStyle = '#0f1522'; ctx.strokeStyle = '#7cc0ff'; ctx.lineWidth = 1.5;
        ctx.fillRect(s[0] - 3.5, s[1] - 3.5, 7, 7); ctx.strokeRect(s[0] - 3.5, s[1] - 3.5, 7, 7);
      }
    }
  }

  drawOverlays();
}

function gripPoints(e) {
  if (e.type === 'line') return [{ x: e.x1, y: e.y1 }, { x: (e.x1 + e.x2) / 2, y: (e.y1 + e.y2) / 2 }, { x: e.x2, y: e.y2 }];
  if (e.type === 'poly') return e.pts.map(p => ({ x: p.x, y: p.y }));
  if (e.type === 'circle') return [{ x: e.cx, y: e.cy }, { x: e.cx + e.r, y: e.cy }, { x: e.cx - e.r, y: e.cy }, { x: e.cx, y: e.cy + e.r }, { x: e.cx, y: e.cy - e.r }];
  if (e.type === 'arc') {
    const mid = (e.a0 + (((e.a1 - e.a0 + 360) % 360) || 360) / 2) * Math.PI / 180;
    return [{ x: e.cx, y: e.cy }, { x: e.cx + e.r * Math.cos(rad(e.a0)), y: e.cy + e.r * Math.sin(rad(e.a0)) }, { x: e.cx + e.r * Math.cos(rad(e.a1)), y: e.cy + e.r * Math.sin(rad(e.a1)) }, { x: e.cx + e.r * Math.cos(mid), y: e.cy + e.r * Math.sin(mid) }];
  }
  if (e.type === 'text') return [{ x: e.x, y: e.y }];
  if (e.type === 'dim') { const dg = dimGeom(e); return [{ x: e.x1, y: e.y1 }, { x: e.x2, y: e.y2 }, { x: dg.d1.x, y: dg.d1.y }, { x: dg.d2.x, y: dg.d2.y }]; }
  return [];
}

/* ───────────────────── 오버레이 (스냅·미리보기·측정) ───────────────────── */
function labelBox(g, sx, sy, text, bg, fg, align, dy) {
  g.save();
  g.font = '700 11px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  const tw = g.measureText(text).width;
  const w = tw + 12, h = 19;
  let x = sx + 12, y = sy - 26 + (dy || 0);
  if (align === 'center') x = sx - w / 2;
  const pad = 6;
  x = clamp(x, pad, CW - w - pad); y = clamp(y, pad, CH - h - pad);
  g.fillStyle = bg || 'rgba(15,20,32,0.92)';
  rr(g, x, y, w, h, 6); g.fill();
  g.strokeStyle = 'rgba(240,196,108,0.35)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = fg || '#ffe9bd'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(text, x + 6, y + h / 2 + 0.5);
  g.restore();
}

function strokeSegPts(g, a, b, col, dash, lw) {
  g.save(); g.strokeStyle = col; g.lineWidth = lw || 1.4; g.setLineDash(dash || [6, 4]); g.lineCap = 'round';
  const s = w2s(a.x, a.y), t = w2s(b.x, b.y);
  g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(t[0], t[1]); g.stroke();
  g.restore();
}

function ghostEntities(transformFn) {
  for (const e of selectedEntities()) {
    if (!isVisible(e)) continue;
    const c = JSON.parse(JSON.stringify(e));
    transformFn(c);
    drawEntity(c, true, 'rgba(240,196,108,0.85)');
  }
}

function drawOverlays() {
  const g = ctx, v = S.view;

  // ── 드래그 선택 박스 ──
  if (gesture && gesture.type === 'tap' && gesture.box) {
    const b = gesture.box;
    const x = Math.min(b.x0, b.x1), y = Math.min(b.y0, b.y1), w = Math.abs(b.x1 - b.x0), h = Math.abs(b.y1 - b.y0);
    g.fillStyle = 'rgba(77,163,255,0.12)'; g.strokeStyle = ACCENT; g.lineWidth = 1; g.setLineDash([5, 4]);
    g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); g.setLineDash([]);
  }

  // ── 측정 결과 ──
  if (cmd.result) {
    const r = cmd.result;
    if (r.kind === 'dist') {
      const a = w2s(r.a.x, r.a.y), b = w2s(r.b.x, r.b.y);
      g.save(); g.strokeStyle = GREEN; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      g.fillStyle = '#0d1d18'; g.strokeStyle = GREEN; g.lineWidth = 1.6;
      for (const p of [a, b]) { g.beginPath(); g.arc(p[0], p[1], 4, 0, Math.PI * 2); g.fill(); g.stroke(); }
      g.restore();
      const lenTxt = `${fmtNum(r.dist, 1)} mm · ${(r.dist / 1000).toFixed(3)} m`;
      labelBox(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6, lenTxt, 'rgba(13,25,23,0.95)', '#a7f3d0', 'center');
    } else if (r.kind === 'area') {
      g.save(); g.strokeStyle = GREEN; g.lineWidth = 1.6; g.fillStyle = 'rgba(79,209,161,0.12)';
      g.beginPath();
      r.pts.forEach((p, i) => { const s = w2s(p.x, p.y); if (i === 0) g.moveTo(s[0], s[1]); else g.lineTo(s[0], s[1]); });
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#0d1d18';
      for (const p of r.pts) { const s = w2s(p.x, p.y); g.beginPath(); g.arc(s[0], s[1], 3.5, 0, Math.PI * 2); g.fill(); g.stroke(); }
      g.restore();
      let cx = 0, cy = 0; r.pts.forEach(p => { cx += p.x; cy += p.y; }); cx /= r.pts.length; cy /= r.pts.length;
      const s = w2s(cx, cy);
      labelBox(g, s[0], s[1] - 4, `${r.area.toFixed(2)} ㎡`, 'rgba(13,25,23,0.95)', '#a7f3d0', 'center');
    }
  }

  // ── 도구별 미리보기 ──
  const t = cmd.tool;
  const cur = cmd.pt;
  if (cur && t !== 'select') {
    const c = { x: cur.x, y: cur.y };
    if (t === 'line' && cmd.pts.length) {
      const a = cmd.pts[cmd.pts.length - 1];
      strokeSegPts(g, a, c, GOLD, [7, 5], 1.5);
      const L = Math.hypot(c.x - a.x, c.y - a.y);
      if (L * v.scale > 2) labelBox(g, ...w2s(c.x, c.y), `${fmtNum(L, 1)} mm`, null, null, null, 20);
    } else if (t === 'poly' && cmd.pts.length) {
      g.save(); g.strokeStyle = GOLD; g.lineWidth = 1.5; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath(); cmd.pts.forEach((p, i) => { const s = w2s(p.x, p.y); if (i === 0) g.moveTo(s[0], s[1]); else g.lineTo(s[0], s[1]); });
      g.stroke(); g.restore();
      strokeSegPts(g, cmd.pts[cmd.pts.length - 1], c, GOLD, [7, 5], 1.5);
      g.fillStyle = GOLD; for (const p of cmd.pts) { const s = w2s(p.x, p.y); g.beginPath(); g.arc(s[0], s[1], 3, 0, Math.PI * 2); g.fill(); }
    } else if (t === 'rect' && cmd.pts.length) {
      const a = cmd.pts[0];
      const s = w2s(a.x, a.y), e2 = w2s(c.x, c.y);
      g.save(); g.strokeStyle = GOLD; g.lineWidth = 1.5; g.setLineDash([7, 5]); g.fillStyle = 'rgba(240,196,108,0.06)';
      const rx = Math.min(s[0], e2[0]), ry = Math.min(s[1], e2[1]), rw = Math.abs(e2[0] - s[0]), rh = Math.abs(e2[1] - s[1]);
      g.fillRect(rx, ry, rw, rh); g.strokeRect(rx, ry, rw, rh); g.restore();
      labelBox(g, ...w2s(c.x, c.y), `${fmtNum(Math.abs(c.x - a.x), 0)} × ${fmtNum(Math.abs(c.y - a.y), 0)} mm`, null, null, null, 20);
    } else if (t === 'circle' && cmd.pts.length) {
      const a = cmd.pts[0]; const r = Math.hypot(c.x - a.x, c.y - a.y);
      const s = w2s(a.x, a.y);
      g.save(); g.strokeStyle = GOLD; g.lineWidth = 1.5; g.setLineDash([7, 5]);
      g.beginPath(); g.arc(s[0], s[1], r * v.scale, 0, Math.PI * 2); g.stroke();
      strokeSegPts(g, a, c, 'rgba(240,196,108,0.75)', [4, 4], 1.2);
      g.restore();
      labelBox(g, ...w2s(c.x, c.y), `R ${fmtNum(r, 1)} mm`, null, null, null, 20);
    } else if (t === 'arc') {
      if (cmd.pts.length === 1) strokeSegPts(g, cmd.pts[0], c, GOLD, [7, 5], 1.5);
      else if (cmd.pts.length === 2) {
        const arc = arcFrom3(cmd.pts[0], cmd.pts[1], c);
        if (arc) {
          const s = w2s(arc.cx, arc.cy);
          g.save(); g.strokeStyle = GOLD; g.lineWidth = 1.5; g.setLineDash([7, 5]);
          g.beginPath(); g.arc(s[0], s[1], arc.r * v.scale, -rad(arc.a0), -rad(arc.a1), true); g.stroke(); g.restore();
        }
      }
    } else if (t === 'dim') {
      if (cmd.pts.length === 1) strokeSegPts(g, cmd.pts[0], c, GOLD, [7, 5], 1.5);
      else if (cmd.pts.length === 2) {
        const [a, b] = cmd.pts; const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        const off = (c.x - a.x) * (-dy / len) + (c.y - a.y) * (dx / len);
        const tmp = { type: 'dim', layer: S.currentLayer, color: GOLD, lw: 1.4, x1: a.x, y1: a.y, x2: b.x, y2: b.y, off, text: null, h: S.dimTextH };
        drawDim(g, tmp, GOLD, v, true);
      }
    } else if (t === 'move' && cmd.pts.length) {
      const base = cmd.pts[0];
      strokeSegPts(g, base, c, GOLD, [7, 5], 1.5);
      ghostEntities(e => translateEntity(e, c.x - base.x, c.y - base.y));
      labelBox(g, ...w2s(c.x, c.y), `${fmtNum(Math.hypot(c.x - base.x, c.y - base.y), 1)} mm`, null, null, null, 20);
    } else if (t === 'copy' && cmd.pts.length) {
      const base = cmd.pts[0];
      strokeSegPts(g, base, c, GOLD, [7, 5], 1.5);
      ghostEntities(e => translateEntity(e, c.x - base.x, c.y - base.y));
      labelBox(g, ...w2s(c.x, c.y), `${fmtNum(Math.hypot(c.x - base.x, c.y - base.y), 1)} mm`, null, null, null, 20);
    } else if (t === 'rotate' && cmd.pts.length) {
      const base = cmd.pts[0]; const a = Math.atan2(c.y - base.y, c.x - base.x);
      strokeSegPts(g, base, c, GOLD, [7, 5], 1.5);
      ghostEntities(e => rotateEntity(e, deg(a), base.x, base.y));
      labelBox(g, ...w2s(c.x, c.y), `${deg(a).toFixed(1)}°`, null, null, null, 20);
    } else if (t === 'measure' && cmd.pts.length) {
      const a = cmd.pts[0];
      strokeSegPts(g, a, c, GREEN, [7, 5], 1.5);
      const d = Math.hypot(c.x - a.x, c.y - a.y);
      if (d * v.scale > 2) labelBox(g, ...w2s(c.x, c.y), `${fmtNum(d, 1)} mm · ΔX ${fmtSigned(c.x - a.x)} ΔY ${fmtSigned(c.y - a.y)}`, 'rgba(13,25,23,0.95)', '#a7f3d0', null, 20);
    } else if (t === 'area') {
      const pts = [...cmd.pts, c];
      if (pts.length >= 2) {
        g.save(); g.strokeStyle = GREEN; g.lineWidth = 1.5; g.setLineDash([6, 4]); g.fillStyle = 'rgba(79,209,161,0.08)';
        g.beginPath(); pts.forEach((p, i) => { const s = w2s(p.x, p.y); if (i === 0) g.moveTo(s[0], s[1]); else g.lineTo(s[0], s[1]); });
        g.stroke();
        if (pts.length >= 3) { g.closePath(); g.fill(); }
        g.restore();
        g.fillStyle = GREEN; for (const p of cmd.pts) { const s = w2s(p.x, p.y); g.beginPath(); g.arc(s[0], s[1], 3, 0, Math.PI * 2); g.fill(); }
        if (pts.length >= 3) {
          const ar = Math.abs(polyArea(pts)) / 1e6;
          labelBox(g, ...w2s(c.x, c.y), `${ar.toFixed(2)} ㎡`, 'rgba(13,25,23,0.95)', '#a7f3d0', null, 20);
        }
      }
    }
  }

  // ── 스냅 마커 ──
  if (cur && cur.snap && t !== 'select') {
    const s = w2s(cur.x, cur.y);
    g.save();
    g.strokeStyle = GOLD; g.lineWidth = 2; g.fillStyle = 'rgba(240,196,108,0.18)';
    let label = '';
    if (cur.snap.type === 'end') { g.beginPath(); g.rect(s[0] - 6, s[1] - 6, 12, 12); g.fill(); g.stroke(); label = '끝점'; }
    else if (cur.snap.type === 'mid') { g.beginPath(); g.moveTo(s[0], s[1] - 7); g.lineTo(s[0] + 7, s[1] + 6); g.lineTo(s[0] - 7, s[1] + 6); g.closePath(); g.fill(); g.stroke(); label = '중점'; }
    else if (cur.snap.type === 'cen') { g.beginPath(); g.arc(s[0], s[1], 7, 0, Math.PI * 2); g.fill(); g.stroke(); g.beginPath(); g.arc(s[0], s[1], 1.5, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill(); label = '중심'; }
    else if (cur.snap.type === 'grid') { g.beginPath(); g.moveTo(s[0] - 4, s[1]); g.lineTo(s[0] + 4, s[1]); g.moveTo(s[0], s[1] - 4); g.lineTo(s[0], s[1] + 4); g.lineWidth = 1.4; g.stroke(); }
    g.restore();
    if (label) labelBox(g, s[0], s[1], label);
  }

  // ── 십자선 ──
  if (cur && t !== 'select') {
    const s = w2s(cur.x, cur.y);
    if (s[0] > -10 && s[0] < CW + 10 && s[1] > -10 && s[1] < CH + 10) {
      g.save(); g.strokeStyle = 'rgba(240,196,108,0.32)'; g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, Math.round(s[1]) + 0.5); g.lineTo(CW, Math.round(s[1]) + 0.5);
      g.moveTo(Math.round(s[0]) + 0.5, 0); g.lineTo(Math.round(s[0]) + 0.5, CH);
      g.stroke(); g.restore();
    }
  }
}

/* ───────────────────── 스냅 ───────────────────── */
function findOsnap(sx, sy, maxPx) {
  let best = null, bestD = maxPx;
  const v = S.view;
  const consider = (x, y, type) => {
    const p = w2sV(x, y, v);
    const d = Math.hypot(p[0] - sx, p[1] - sy);
    if (d < bestD) { bestD = d; best = { x, y, type }; }
  };
  const maxWorld = maxPx / v.scale; // 빠른 컷
  for (const e of S.entities) {
    if (!isVisible(e)) continue;
    if (e.type === 'line') {
      const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2;
      consider(e.x1, e.y1, 'end'); consider(e.x2, e.y2, 'end'); consider(mx, my, 'mid');
    } else if (e.type === 'poly') {
      const pts = e.pts, n = pts.length;
      for (let i = 0; i < n; i++) {
        consider(pts[i].x, pts[i].y, 'end');
        const q = pts[(i + 1) % n];
        if (e.closed || i < n - 1) consider((pts[i].x + q.x) / 2, (pts[i].y + q.y) / 2, 'mid');
      }
    } else if (e.type === 'circle') {
      consider(e.cx, e.cy, 'cen');
      consider(e.cx + e.r, e.cy, 'end'); consider(e.cx - e.r, e.cy, 'end');
      consider(e.cx, e.cy + e.r, 'end'); consider(e.cx, e.cy - e.r, 'end');
    } else if (e.type === 'arc') {
      consider(e.cx, e.cy, 'cen');
      const s = { x: e.cx + e.r * Math.cos(rad(e.a0)), y: e.cy + e.r * Math.sin(rad(e.a0)) };
      const t = { x: e.cx + e.r * Math.cos(rad(e.a1)), y: e.cy + e.r * Math.sin(rad(e.a1)) };
      consider(s.x, s.y, 'end'); consider(t.x, t.y, 'end');
      const mid = (e.a0 + (((e.a1 - e.a0 + 360) % 360) || 360) / 2) * Math.PI / 180;
      consider(e.cx + e.r * Math.cos(mid), e.cy + e.r * Math.sin(mid), 'mid');
    } else if (e.type === 'dim') {
      consider(e.x1, e.y1, 'end'); consider(e.x2, e.y2, 'end');
    }
  }
  return best;
}
function orthoAnchor() {
  const t = cmd.tool;
  if (t === 'line' || t === 'poly') return cmd.pts.length ? cmd.pts[cmd.pts.length - 1] : null;
  if (t === 'move' || t === 'copy' || t === 'rotate' || t === 'measure') return cmd.pts.length === 1 ? cmd.pts[0] : null;
  return null;
}
function applyAxis(anchor, p) {
  if (!anchor) return p;
  const dx = p.x - anchor.x, dy = p.y - anchor.y;
  if (Math.abs(dx) >= Math.abs(dy)) return { x: p.x, y: anchor.y };
  return { x: anchor.x, y: p.y };
}
function computeActivePoint(sx, sy) {
  const raw = s2w(sx, sy);
  const anchor = orthoAnchor();
  let probe = raw;
  if (anchor && S.ortho) probe = applyAxis(anchor, raw);
  let snap = null;
  if (S.snap) {
    const ps = w2s(probe.x, probe.y);
    snap = findOsnap(ps[0], ps[1], IS_TOUCH ? 22 : 13);
  }
  let pt;
  if (snap) pt = { x: snap.x, y: snap.y, type: snap.type, snap };
  else if (S.snap) { const { minor } = gridSteps(); pt = { x: Math.round(probe.x / minor) * minor, y: Math.round(probe.y / minor) * minor, type: 'grid' }; }
  else pt = { x: probe.x, y: probe.y, type: null };
  if (anchor && S.ortho) { const q = applyAxis(anchor, pt); pt.x = q.x; pt.y = q.y; if (pt.snap) pt.snap = { ...pt.snap, x: pt.x, y: pt.y }; }
  return { raw, pt };
}

/* ───────────────────── 히트 테스트 ───────────────────── */
function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
function hitEntity(e, x, y, tol) {
  if (e.type === 'line') return segDist(x, y, e.x1, e.y1, e.x2, e.y2) <= tol;
  if (e.type === 'poly') {
    const pts = e.pts; const lim = e.closed ? pts.length : pts.length - 1;
    for (let i = 0; i < lim; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if (segDist(x, y, p.x, p.y, q.x, q.y) <= tol) return true; }
    return e.closed && pointInPoly(x, y, pts);
  }
  if (e.type === 'circle') { const d = Math.hypot(x - e.cx, y - e.cy); return Math.abs(d - e.r) <= tol || d <= e.r; }
  if (e.type === 'arc') {
    const d = Math.hypot(x - e.cx, y - e.cy);
    if (Math.abs(d - e.r) > tol) return false;
    const ang = ((deg(Math.atan2(y - e.cy, x - e.cx)) % 360) + 360) % 360;
    const sw = ((e.a1 - e.a0) % 360 + 360) % 360 || 360;
    const da = ((ang - e.a0) % 360 + 360) % 360;
    return da <= sw + 2;
  }
  if (e.type === 'text') { const b = ebbox(e); return b && x >= b.x0 - tol && x <= b.x1 + tol && y >= b.y0 - tol && y <= b.y1 + tol; }
  if (e.type === 'dim') {
    const dg = dimGeom(e);
    if (segDist(x, y, dg.d1.x, dg.d1.y, dg.d2.x, dg.d2.y) <= tol * 1.6) return true;
    if (segDist(x, y, e.x1, e.y1, dg.d1.x, dg.d1.y) <= tol) return true;
    if (segDist(x, y, e.x2, e.y2, dg.d2.x, dg.d2.y) <= tol) return true;
    return Math.hypot(x - dg.tp.x, y - dg.tp.y) <= (e.h || 180) * 0.9 + tol;
  }
  return false;
}
function hitTest(wx, wy, tol) {
  for (let i = S.entities.length - 1; i >= 0; i--) {
    const e = S.entities[i];
    if (!isVisible(e) || isLocked(e)) continue;
    if (hitEntity(e, wx, wy, tol)) return e;
  }
  return null;
}

/* ───────────────────── 변형(이동·회전) ───────────────────── */
function translateEntity(e, dx, dy) {
  if (e.type === 'line') { e.x1 += dx; e.y1 += dy; e.x2 += dx; e.y2 += dy; }
  else if (e.type === 'poly') { e.pts.forEach(p => { p.x += dx; p.y += dy; }); }
  else if (e.type === 'circle' || e.type === 'arc') { e.cx += dx; e.cy += dy; }
  else if (e.type === 'text') { e.x += dx; e.y += dy; }
  else if (e.type === 'dim') { e.x1 += dx; e.y1 += dy; e.x2 += dx; e.y2 += dy; }
}
function rotatePoint(x, y, bx, by, a) {
  const c = Math.cos(a), s = Math.sin(a), dx = x - bx, dy = y - by;
  return { x: bx + dx * c - dy * s, y: by + dx * s + dy * c };
}
function rotateEntity(e, d, bx, by) {
  const a = rad(d);
  if (e.type === 'line') { const p = rotatePoint(e.x1, e.y1, bx, by, a), q = rotatePoint(e.x2, e.y2, bx, by, a); e.x1 = p.x; e.y1 = p.y; e.x2 = q.x; e.y2 = q.y; }
  else if (e.type === 'poly') { e.pts = e.pts.map(p => { const q = rotatePoint(p.x, p.y, bx, by, a); return { x: q.x, y: q.y, bulge: p.bulge || 0 }; }); }
  else if (e.type === 'circle') { const q = rotatePoint(e.cx, e.cy, bx, by, a); e.cx = q.x; e.cy = q.y; }
  else if (e.type === 'arc') { const q = rotatePoint(e.cx, e.cy, bx, by, a); e.cx = q.x; e.cy = q.y; e.a0 = ((e.a0 + d) % 360 + 360) % 360; e.a1 = ((e.a1 + d) % 360 + 360) % 360; }
  else if (e.type === 'text') { const q = rotatePoint(e.x, e.y, bx, by, a); e.x = q.x; e.y = q.y; e.rot = (e.rot || 0) + d; }
  else if (e.type === 'dim') { const p = rotatePoint(e.x1, e.y1, bx, by, a), q = rotatePoint(e.x2, e.y2, bx, by, a); e.x1 = p.x; e.y1 = p.y; e.x2 = q.x; e.y2 = q.y; }
}

/* ───────────────────── 도구 상태 ───────────────────── */
function resetCmd() {
  cmd.pts = []; cmd.result = null; cmd.lastDir = null;
  hideMeasureHud();
  updatePrompt(); invalidate();
}
function updateToolButtons() {
  document.querySelectorAll('.tool[data-tool]').forEach(b => {
    const id = b.dataset.tool;
    b.classList.toggle('active', id !== 'delete' && id === cmd.tool);
    if (id === 'delete') b.disabled = S.sel.size === 0;
  });
  updateHistoryButtons();
  if (window.innerWidth <= 820 && !mode3d) {
    const el = document.querySelector('#toolbarMobile .tool.active');
    if (el && el.scrollIntoView) { try { el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) { /* noop */ } }
  }
}
function selectionChanged() {
  renderInspector(); updateToolButtons(); updateHistoryButtons(); invalidate();
}
function setTool(id) {
  if (id === 'undo') { undo(); return; }
  if (id === 'redo') { redo(); return; }
  if (id === 'delete') { deleteSelection(); return; }
  if (mode3d) toggle3D(false);
  if (CREATE_TOOLS.includes(id)) {
    const L = curLayer();
    if (L.visible === false) { toast(`현재 레이어 '${L.name}'가 숨겨져 있습니다 — 표시하거나 다른 레이어를 선택하세요`); return; }
    if (L.locked) { toast(`현재 레이어 '${L.name}'가 잠겨 있습니다 — 잠금을 풀어 주세요`); return; }
  }
  if (['move', 'copy', 'rotate'].includes(id) && S.sel.size === 0) {
    toast('먼저 [선택] 도구로 옮길 객체를 탭하세요');
    return;
  }
  const prevCursor = cmd.cursor, prevPt = cmd.pt;
  cmd = { tool: id, pts: [], result: null, cursor: prevCursor, pt: prevPt, lastDir: null };
  if (CREATE_TOOLS.includes(id)) { S.sel.clear(); inspOpen = false; renderInspector(); }
  hideMeasureHud();
  lastTap = null;
  updateToolButtons(); updatePrompt(); invalidate();
}

function deleteSelection() {
  const sel = selectedEntities().filter(e => !isLocked(e));
  if (!sel.length) { toast('삭제할 객체를 먼저 선택하세요'); return; }
  pushUndo();
  const ids = new Set(sel.map(e => e.id));
  S.entities = S.entities.filter(e => !ids.has(e.id));
  S.sel.clear(); inspOpen = false;
  selectionChanged(); updatePrompt();
  toast(`${sel.length}개 객체를 삭제했습니다`);
}

function promptFor() {
  const t = cmd.tool, has = cmd.pts.length;
  switch (t) {
    case 'select': return { txt: '객체를 탭해 선택 · 빈 곳 드래그 = 영역 선택', ph: '좌표 x,y' };
    case 'line': return has ? { txt: '다음 점 탭 · 숫자=길이(mm) · Enter=끝', ph: '길이 mm' } : { txt: '선 시작점을 탭하세요 · 숫자=길이 직접 입력', ph: '길이 mm' };
    case 'poly': return has ? { txt: `꼭짓점 ${cmd.pts.length}개 · 다음 점 탭 · Enter=완료 · C=닫기`, ph: '길이 mm' } : { txt: '폴리라인 시작점을 탭하세요', ph: '길이 mm' };
    case 'rect': return has ? { txt: '반대쪽 모서리를 탭하세요 (숫자=정사각형 변)', ph: '변 길이 mm' } : { txt: '사각형 첫 모서리를 탭하세요', ph: 'x,y' };
    case 'circle': return has ? { txt: '반지름 지점을 탭하거나 숫자 입력', ph: '반지름 mm' } : { txt: '원 중심점을 탭하세요', ph: '반지름 mm' };
    case 'arc': return cmd.pts.length === 0 ? { txt: '호 시작점을 탭하세요', ph: 'x,y' } : cmd.pts.length === 1 ? { txt: '호가 지나는 중간점을 탭하세요', ph: 'x,y' } : { txt: '호 끝점을 탭하세요', ph: 'x,y' };
    case 'text': return { txt: '문자를 넣을 위치를 탭하세요', ph: 'x,y' };
    case 'dim': return cmd.pts.length === 0 ? { txt: '치수 첫 번째 점을 탭하세요', ph: 'x,y' } : cmd.pts.length === 1 ? { txt: '두 번째 점을 탭하세요', ph: 'x,y' } : { txt: '치수선 위치를 탭하세요', ph: 'x,y' };
    case 'move': return has ? { txt: '이동할 목적점을 탭하세요 (숫자=거리)', ph: '거리 mm' } : { txt: `기준점을 탭하세요 · 선택 ${S.sel.size}개`, ph: 'x,y' };
    case 'copy': return has ? { txt: '복사할 목적점을 탭하세요 (숫자=거리)', ph: '거리 mm' } : { txt: `기준점을 탭하세요 · 선택 ${S.sel.size}개`, ph: 'x,y' };
    case 'rotate': return has ? { txt: '회전할 각도점을 탭하거나 각도(°) 숫자 입력', ph: '각도 °' } : { txt: `회전 기준점을 탭하세요 · 선택 ${S.sel.size}개`, ph: 'x,y' };
    case 'measure': return cmd.pts.length === 1 ? { txt: '두 번째 점을 탭하면 거리를 측정합니다', ph: 'x,y' } : { txt: '거리 측정 — 시작점을 탭하세요', ph: 'x,y' };
    case 'area': return has ? { txt: `면적 정점 ${cmd.pts.length}개 · 다음 점 탭 · Enter/완료=계산`, ph: 'x,y' } : { txt: '면적 측정 — 첫 꼭짓점을 탭하세요', ph: 'x,y' };
  }
  return { txt: '', ph: '' };
}
function updatePrompt() {
  const info = promptFor();
  $('promptText').textContent = info.txt;
  $('numInput').placeholder = info.ph || '입력';
  $('promptIcon').innerHTML = svgIcon(cmd.tool);
  $('finishBtn').hidden = !((cmd.tool === 'poly' && cmd.pts.length >= 2) || (cmd.tool === 'area' && cmd.pts.length >= 3) || (cmd.tool === 'line' && cmd.pts.length >= 1) || (cmd.tool === 'measure' && cmd.pts.length >= 1));
  cvs.classList.toggle('tool-select', cmd.tool === 'select');
}
function showMeasureHud(html) { const el = $('measureHud'); el.innerHTML = html; el.hidden = false; }
function hideMeasureHud() { const el = $('measureHud'); if (el) el.hidden = true; }

/* ───────────────────── 점 처리 ───────────────────── */
function handlePoint(p) {
  const t = cmd.tool, L = S.currentLayer;
  if (t === 'line') {
    if (!cmd.pts.length) cmd.pts = [p];
    else {
      const a = cmd.pts[cmd.pts.length - 1];
      if (Math.hypot(p.x - a.x, p.y - a.y) > 1e-6) {
        pushUndo();
        addEntity({ type: 'line', layer: L, color: null, lw: null, x1: a.x, y1: a.y, x2: p.x, y2: p.y });
        cmd.pts = [p];
      }
    }
  } else if (t === 'poly') {
    cmd.pts.push({ x: p.x, y: p.y });
  } else if (t === 'rect') {
    if (!cmd.pts.length) cmd.pts = [p];
    else {
      const a = cmd.pts[0];
      const x0 = Math.min(a.x, p.x), x1 = Math.max(a.x, p.x), y0 = Math.min(a.y, p.y), y1 = Math.max(a.y, p.y);
      if (x1 - x0 > 1e-6 && y1 - y0 > 1e-6) {
        pushUndo();
        addEntity({ type: 'poly', layer: L, color: null, lw: null, closed: true, pts: [{ x: x0, y: y0, bulge: 0 }, { x: x1, y: y0, bulge: 0 }, { x: x1, y: y1, bulge: 0 }, { x: x0, y: y1, bulge: 0 }] });
      }
      cmd.pts = [];
    }
  } else if (t === 'circle') {
    if (!cmd.pts.length) cmd.pts = [p];
    else {
      const c = cmd.pts[0], r = Math.hypot(p.x - c.x, p.y - c.y);
      if (r > 1e-6) { pushUndo(); addEntity({ type: 'circle', layer: L, color: null, lw: null, cx: c.x, cy: c.y, r }); }
      cmd.pts = [];
    }
  } else if (t === 'arc') {
    cmd.pts.push({ x: p.x, y: p.y });
    if (cmd.pts.length === 3) {
      const arc = arcFrom3(cmd.pts[0], cmd.pts[1], cmd.pts[2]);
      if (arc) { pushUndo(); addEntity({ type: 'arc', layer: L, color: null, lw: null, ...arc }); }
      else toast('세 점이 일직선상에 있어 호를 만들 수 없습니다');
      cmd.pts = [];
    }
  } else if (t === 'text') {
    openTextModal(p);
  } else if (t === 'dim') {
    if (cmd.pts.length < 2) cmd.pts.push({ x: p.x, y: p.y });
    else {
      const [a, b] = cmd.pts; const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      if (len > 1e-6) {
        const off = (p.x - a.x) * (-dy / len) + (p.y - a.y) * (dx / len);
        pushUndo();
        addEntity({ type: 'dim', layer: L, color: null, lw: null, x1: a.x, y1: a.y, x2: b.x, y2: b.y, off, text: null, h: S.dimTextH });
      }
      cmd.pts = [];
    }
  } else if (t === 'measure') {
    cmd.result = null; hideMeasureHud();
    if (!cmd.pts.length) cmd.pts = [{ x: p.x, y: p.y }];
    else {
      const a = cmd.pts[0]; const d = Math.hypot(p.x - a.x, p.y - a.y);
      const ang = deg(Math.atan2(p.y - a.y, p.x - a.x));
      cmd.result = { kind: 'dist', a: { x: a.x, y: a.y }, b: { x: p.x, y: p.y }, dist: d, dx: p.x - a.x, dy: p.y - a.y, ang };
      cmd.pts = [];
      showMeasureHud(`📏 거리 <b>${fmtNum(d, 1)} mm</b> (${(d / 1000).toFixed(3)} m) · ΔX <b>${fmtSigned(p.x - a.x)}</b> · ΔY <b>${fmtSigned(p.y - a.y)}</b> · ${ang.toFixed(1)}°`);
      toast(`거리 ${fmtNum(d, 1)} mm (${(d / 1000).toFixed(2)} m)`);
    }
  } else if (t === 'area') {
    cmd.result = null; hideMeasureHud();
    cmd.pts.push({ x: p.x, y: p.y });
    updateAreaHud();
  } else if (t === 'move' || t === 'copy') {
    if (!cmd.pts.length) cmd.pts = [p];
    else {
      const base = cmd.pts[0], dx = p.x - base.x, dy = p.y - base.y;
      if (Math.hypot(dx, dy) > 1e-6) {
        const sel = selectedEntities().filter(e => !isLocked(e));
        if (sel.length) {
          pushUndo();
          if (t === 'move') sel.forEach(e => translateEntity(e, dx, dy));
          else {
            const copies = sel.map(e => { const c = JSON.parse(JSON.stringify(e)); c.id = S.nextId++; translateEntity(c, dx, dy); return c; });
            S.entities.push(...copies);
            S.sel = new Set(copies.map(c => c.id));
          }
        }
      }
      const pc = cmd.cursor, pp = cmd.pt;
      cmd = { tool: 'select', pts: [], result: null, cursor: pc, pt: pp, lastDir: null };
      updateToolButtons(); updatePrompt(); selectionChanged(); updateHistoryButtons(); invalidate();
      return;
    }
  } else if (t === 'rotate') {
    if (!cmd.pts.length) cmd.pts = [p];
    else { applyRotate(deg(Math.atan2(p.y - cmd.pts[0].y, p.x - cmd.pts[0].x)), cmd.pts[0]); return; }
  }
  updatePrompt(); invalidate(); updateHistoryButtons();
}
function applyRotate(d, base) {
  const sel = selectedEntities().filter(e => !isLocked(e));
  if (sel.length && Math.abs(d) > 1e-6) { pushUndo(); sel.forEach(e => rotateEntity(e, d, base.x, base.y)); }
  const pc = cmd.cursor, pp = cmd.pt;
  cmd = { tool: 'select', pts: [], result: null, cursor: pc, pt: pp, lastDir: null };
  updateToolButtons(); updatePrompt(); selectionChanged(); updateHistoryButtons(); invalidate();
  toast(`회전 ${d.toFixed(1)}°`);
}
function finishPoly(closed) {
  if (cmd.pts.length >= 2) {
    pushUndo();
    addEntity({ type: 'poly', layer: S.currentLayer, color: null, lw: null, closed: !!closed, pts: cmd.pts.map(p => ({ x: p.x, y: p.y, bulge: 0 })) });
  }
  cmd.pts = [];
  updatePrompt(); invalidate(); updateHistoryButtons();
}
function finishArea() {
  if (cmd.pts.length >= 3) {
    const pts = cmd.pts; const area = Math.abs(polyArea(pts)) / 1e6; let per = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; per += Math.hypot(b.x - a.x, b.y - a.y); }
    cmd.result = { kind: 'area', pts: pts.map(p => ({ x: p.x, y: p.y })), area, per };
    showMeasureHud(`▱ 면적 <b>${area.toFixed(2)} ㎡</b> · 둘레 <b>${fmtNum(per, 1)} mm</b> (${(per / 1000).toFixed(2)} m)`);
    cmd.pts = [];
    toast(`면적 ${area.toFixed(2)} ㎡`);
  } else if (cmd.pts.length) toast('면적은 꼭짓점 3개 이상이 필요합니다');
  updatePrompt(); invalidate();
}
function updateAreaHud() {
  if (cmd.pts.length >= 3) showMeasureHud(`▱ 면적 (진행 중) <b>${(Math.abs(polyArea(cmd.pts)) / 1e6).toFixed(2)} ㎡</b> · 꼭짓점 ${cmd.pts.length}개`);
  else hideMeasureHud();
}
function genericFinish() {
  const t = cmd.tool;
  if (t === 'poly') { if (cmd.pts.length >= 2) finishPoly(false); else cmd.pts = []; }
  else if (t === 'area') finishArea();
  else if (t === 'line') { cmd.pts = []; cmd.lastDir = null; }
  else if (t === 'rect' || t === 'circle' || t === 'arc' || t === 'dim' || t === 'measure') cmd.pts = [];
  else if (t === 'move' || t === 'copy' || t === 'rotate') {
    const pc = cmd.cursor, pp = cmd.pt;
    cmd = { tool: 'select', pts: [], result: null, cursor: pc, pt: pp, lastDir: null };
    updateToolButtons();
  }
  updatePrompt(); invalidate();
}

/* 직접 치수·좌표 입력 */
function applyNumInput(raw) {
  const s = String(raw || '').trim();
  if (!s) return false;
  const t = cmd.tool;
  if (t === 'select') { toast('도구를 먼저 선택하세요'); return false; }
  if (s.includes(',')) {
    const parts = s.replace('@', '').split(',').map(x => parseFloat(x));
    if (parts.length < 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) { toast('좌표 형식: x,y 또는 @dx,dy'); return false; }
    let wx = parts[0], wy = parts[1];
    if (s.startsWith('@')) {
      const base = cmd.pts.length ? cmd.pts[cmd.pts.length - 1] : null;
      if (!base) { toast('기준점이 없습니다 — 먼저 점을 탭하세요'); return false; }
      wx += base.x; wy += base.y;
    }
    handlePoint({ x: wx, y: wy, type: 'num' });
    return true;
  }
  if (t === 'poly' && s.toLowerCase() === 'c') { if (cmd.pts.length >= 3) { finishPoly(true); return true; } }
  const numv = parseFloat(s);
  if (!Number.isFinite(numv)) { toast('숫자를 입력하세요'); return false; }
  if (t === 'line' || t === 'poly') {
    const base = cmd.pts.length ? cmd.pts[cmd.pts.length - 1] : null;
    if (!base) { toast('먼저 시작점을 탭하세요'); return false; }
    if (numv <= 0) { toast('0보다 큰 길이를 입력하세요'); return false; }
    let ang = cmd.lastDir != null ? cmd.lastDir : 0;
    if (cmd.cursor) {
      const dx = cmd.cursor.x - base.x, dy = cmd.cursor.y - base.y;
      if (Math.hypot(dx, dy) * S.view.scale > 3) ang = Math.atan2(dy, dx);
    }
    if (S.ortho) ang = Math.round(ang / (Math.PI / 2)) * (Math.PI / 2);
    const target = { x: base.x + Math.cos(ang) * numv, y: base.y + Math.sin(ang) * numv, type: 'num' };
    cmd.lastDir = ang;
    cmd.cursor = { x: target.x, y: target.y };
    handlePoint(target);
    return true;
  }
  if (t === 'circle') {
    if (!cmd.pts.length) { toast('먼저 중심점을 탭하세요'); return false; }
    if (numv <= 0) return false;
    const c = cmd.pts[0];
    pushUndo(); addEntity({ type: 'circle', layer: S.currentLayer, color: null, lw: null, cx: c.x, cy: c.y, r: numv });
    cmd.pts = []; updatePrompt(); invalidate(); updateHistoryButtons(); return true;
  }
  if (t === 'rect') {
    if (!cmd.pts.length) { toast('먼저 첫 모서리를 탭하세요'); return false; }
    if (numv <= 0) return false;
    const a = cmd.pts[0];
    const dirX = cmd.cursor && cmd.cursor.x < a.x ? -1 : 1, dirY = cmd.cursor && cmd.cursor.y < a.y ? -1 : 1;
    handlePoint({ x: a.x + dirX * numv, y: a.y + dirY * numv, type: 'num' }); return true;
  }
  if (t === 'move' || t === 'copy') {
    if (!cmd.pts.length) { toast('먼저 기준점을 탭하세요'); return false; }
    const base = cmd.pts[0];
    let ang = 0;
    if (cmd.cursor) { const dx = cmd.cursor.x - base.x, dy = cmd.cursor.y - base.y; if (Math.hypot(dx, dy) > 1e-6) ang = Math.atan2(dy, dx); }
    if (S.ortho) ang = Math.round(ang / (Math.PI / 2)) * (Math.PI / 2);
    handlePoint({ x: base.x + Math.cos(ang) * numv, y: base.y + Math.sin(ang) * numv, type: 'num' }); return true;
  }
  if (t === 'rotate') {
    if (!cmd.pts.length) { toast('먼저 회전 기준점을 탭하세요'); return false; }
    applyRotate(numv, cmd.pts[0]); return true;
  }
  toast('이 도구에서는 숫자 입력을 사용할 수 없습니다');
  return false;
}
function commitNumInput(forceFinish) {
  const inp = $('numInput'); const v = inp.value.trim();
  if (!v) { if (forceFinish !== false) genericFinish(); inp.blur(); return; }
  applyNumInput(v);
  inp.value = '';
  inp.blur();
  updatePrompt(); invalidate();
}

/* ───────────────────── 포인터 이벤트 ───────────────────── */
function updateCursorFromScreen(sx, sy) {
  cmd.screen = [sx, sy];
  if (cmd.tool === 'select') {
    const raw = s2w(sx, sy); cmd.pt = null; cmd.cursor = raw; updateCoord(raw.x, raw.y);
  } else {
    const r = computeActivePoint(sx, sy); cmd.pt = r.pt; cmd.cursor = r.raw; updateCoord(r.pt.x, r.pt.y);
  }
  invalidate();
}
function updateCoord(x, y) { $('coord').textContent = `X ${fmtCoord(x)} · Y ${fmtCoord(y)} mm`; }

function doBoxSelect(b, shift) {
  const a = s2w(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1));
  const c = s2w(Math.max(b.x0, b.x1), Math.max(b.y0, b.y1));
  const x0 = Math.min(a.x, c.x), x1 = Math.max(a.x, c.x), y0 = Math.min(a.y, c.y), y1 = Math.max(a.y, c.y);
  if (!shift) S.sel.clear();
  let n = 0;
  for (const e of S.entities) {
    if (!isVisible(e) || isLocked(e)) continue;
    const bb = ebbox(e); if (!bb) continue;
    if (bb.x1 >= x0 && bb.x0 <= x1 && bb.y1 >= y0 && bb.y0 <= y1) { S.sel.add(e.id); n++; }
  }
  selectionChanged();
  if (n) toast(`${n}개 객체 선택`);
}

function handleCanvasClick(sx, sy, shift) {
  const now = performance.now();
  const isDbl = lastTap && (now - lastTap.t) < 340 && Math.hypot(sx - lastTap.x, sy - lastTap.y) < 24;
  lastTap = { x: sx, y: sy, t: now };
  if (isDbl && ['line', 'poly', 'area', 'measure'].includes(cmd.tool)) {
    lastTap = null;
    genericFinish();
    return;
  }
  updateCursorFromScreen(sx, sy);
  if (cmd.tool === 'select') {
    const raw = s2w(sx, sy);
    const tol = (IS_TOUCH ? 16 : 10) / S.view.scale;
    const hit = hitTest(raw.x, raw.y, tol);
    if (hit) {
      if (shift) { if (S.sel.has(hit.id)) S.sel.delete(hit.id); else S.sel.add(hit.id); }
      else { S.sel.clear(); S.sel.add(hit.id); }
    } else if (!shift) S.sel.clear();
    if (!hit) inspOpen = false;
    selectionChanged();
    return;
  }
  if (!cmd.pt) updateCursorFromScreen(sx, sy);
  handlePoint({ x: cmd.pt.x, y: cmd.pt.y, type: cmd.pt.type, snap: cmd.pt.snap });
}

cvs.addEventListener('pointerdown', (e) => {
  if (mode3d) return;
  const r = cvs.getBoundingClientRect();
  const pos = { x: e.clientX - r.left, y: e.clientY - r.top };
  try { cvs.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
  ptrs.set(e.pointerId, pos);
  if (ptrs.size === 1) {
    const panBtn = e.pointerType === 'mouse' && (e.button === 1 || (e.button === 0 && spaceDown));
    if (panBtn) { gesture = { type: 'pan', sx: pos.x, sy: pos.y, tx: S.view.tx, ty: S.view.ty, moved: false }; cvs.classList.add('panning'); return; }
    if (e.pointerType === 'mouse' && e.button === 2) { gesture = null; return; }
    gesture = { type: 'tap', id: e.pointerId, x0: pos.x, y0: pos.y, t: performance.now(), moved: false, box: null };
    updateCursorFromScreen(pos.x, pos.y);
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    gesture = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, view0: { ...S.view } };
  }
});
cvs.addEventListener('pointermove', (e) => {
  if (mode3d) return;
  const r = cvs.getBoundingClientRect();
  const pos = { x: e.clientX - r.left, y: e.clientY - r.top };
  const had = ptrs.has(e.pointerId);
  if (had) ptrs.set(e.pointerId, pos);
  if (gesture && gesture.type === 'pan') {
    const dx = pos.x - gesture.sx, dy = pos.y - gesture.sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) gesture.moved = true;
    S.view.tx = gesture.tx + dx; S.view.ty = gesture.ty + dy; invalidate(); return;
  }
  if (gesture && gesture.type === 'pinch' && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const v0 = gesture.view0;
    const ns = clamp(v0.scale * (d / gesture.d0), 0.0002, 120);
    const wx = (gesture.mid0.x - v0.tx) / v0.scale, wy = (v0.ty - gesture.mid0.y) / v0.scale;
    S.view.scale = ns; S.view.tx = mid.x - wx * ns; S.view.ty = mid.y + wy * ns;
    invalidate(); return;
  }
  if (gesture && gesture.type === 'tap' && had && gesture.id === e.pointerId) {
    if (Math.hypot(pos.x - gesture.x0, pos.y - gesture.y0) > 7) gesture.moved = true;
    if (cmd.tool === 'select' && gesture.moved) gesture.box = { x0: gesture.x0, y0: gesture.y0, x1: pos.x, y1: pos.y };
  }
  updateCursorFromScreen(pos.x, pos.y);
});
cvs.addEventListener('pointerup', (e) => {
  if (mode3d) { ptrs.delete(e.pointerId); return; }
  const r = cvs.getBoundingClientRect();
  const pos = { x: e.clientX - r.left, y: e.clientY - r.top };
  ptrs.delete(e.pointerId);
  if (!gesture) return;
  if (gesture.type === 'pan') { cvs.classList.remove('panning'); gesture = null; return; }
  if (gesture.type === 'pinch') { if (ptrs.size < 2) gesture = null; return; }
  if (gesture.type === 'tap' && gesture.id === e.pointerId) {
    const g0 = gesture; gesture = null;
    if (cmd.tool === 'select' && g0.box) { doBoxSelect(g0.box, e.shiftKey); return; }
    handleCanvasClick(pos.x, pos.y, e.shiftKey);
  }
});
cvs.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); gesture = null; cvs.classList.remove('panning'); });
cvs.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (mode3d) return;
  if (cmd.tool !== 'select') {
    if (cmd.pts.length || ['poly', 'area', 'line'].includes(cmd.tool)) genericFinish();
    else setTool('select');
  }
});
cvs.addEventListener('wheel', (e) => {
  if (mode3d) return;
  e.preventDefault();
  const r = cvs.getBoundingClientRect();
  const sx = e.clientX - r.left, sy = e.clientY - r.top;
  const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.008 : 0.0014));
  zoomAt(sx, sy, f);
  updateCursorFromScreen(sx, sy);
}, { passive: false });

/* ───────────────────── 키보드 ───────────────────── */
const KEY_TOOL = { v: 'select', l: 'line', p: 'poly', r: 'rect', c: 'circle', a: 'arc', t: 'text', d: 'dim', m: 'move', k: 'copy', q: 'rotate', e: 'measure', g: 'area' };
document.addEventListener('keydown', (ev) => {
  const tag = (ev.target && ev.target.tagName) || '';
  const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  const mod = ev.ctrlKey || ev.metaKey;
  if (mod && (ev.key === 'z' || ev.key === 'Z')) { ev.preventDefault(); if (inField) ev.target.blur(); if (ev.shiftKey) redo(); else undo(); return; }
  if (mod && (ev.key === 'y' || ev.key === 'Y')) { ev.preventDefault(); redo(); return; }
  if (mod && (ev.key === 's' || ev.key === 'S')) { ev.preventDefault(); saveJSON(); return; }
  if (ev.key === 'Escape') {
    if (!$('textModal').hidden) { closeTextModal(); return; }
    if (!$('fileMenu').hidden) { closeFileMenu(); return; }
    if (!$('layerDrawer').hidden) { closeLayers(); return; }
    if (inField) { ev.target.blur(); return; }
    if (mode3d) return;
    if (cmd.pts.length || cmd.result) { resetCmd(); return; }
    if (cmd.tool !== 'select') { setTool('select'); return; }
    if (S.sel.size) { S.sel.clear(); inspOpen = false; selectionChanged(); }
    return;
  }
  if (inField) return;
  if (mode3d) return;
  if (ev.key === 'Enter') { ev.preventDefault(); genericFinish(); return; }
  if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); deleteSelection(); return; }
  if (ev.key === ' ') { spaceDown = true; ev.preventDefault(); cvs.classList.add('spacepan'); return; }
  if (ev.key === 'F3') { ev.preventDefault(); setToggle('snap', !S.snap); return; }
  if (ev.key === 'F7') { ev.preventDefault(); setToggle('grid', !S.grid); return; }
  if (ev.key === 'F8') { ev.preventDefault(); setToggle('ortho', !S.ortho); return; }
  if (ev.key === 'f' || ev.key === 'F') { fitView(); return; }
  if (ev.key.length === 1) {
    const k = ev.key.toLowerCase();
    if (/[0-9.\-@,]/.test(ev.key)) { ev.preventDefault(); const inp = $('numInput'); inp.focus(); inp.value = ev.key; return; }
    if (cmd.tool === 'poly' && k === 'c' && cmd.pts.length >= 3) { finishPoly(true); return; }
    if (KEY_TOOL[k]) setTool(KEY_TOOL[k]);
  }
});
document.addEventListener('keyup', (ev) => { if (ev.key === ' ') { spaceDown = false; cvs.classList.remove('spacepan'); } });

/* ───────────────────── 토글 ───────────────────── */
function setToggle(name, val) {
  S[name] = !!val;
  const id = name === 'snap' ? 'tgSnap' : name === 'ortho' ? 'tgOrtho' : 'tgGrid';
  $(id).classList.toggle('on', S[name]);
  invalidate();
}
function updateTogglesUI() {
  $('tgSnap').classList.toggle('on', S.snap);
  $('tgOrtho').classList.toggle('on', S.ortho);
  $('tgGrid').classList.toggle('on', S.grid);
}

/* ───────────────────── 인스펙터 ───────────────────── */
function lwOptions(cur) {
  const opts = [['', '레이어 따름'], ['1', '얇게 1.0'], ['1.6', '보통 1.6'], ['2.4', '굵게 2.4'], ['3.5', '매우 굵게 3.5']];
  return opts.map(([v, l]) => `<option value="${v}" ${String(cur == null ? '' : cur) === v ? 'selected' : ''}>${l}</option>`).join('');
}
function renderInspector() {
  const insp = $('inspector'), body = $('inspBody'), selBar = $('selBar');
  const sel = selectedEntities();
  if (mode3d || sel.length === 0) { insp.hidden = true; selBar.hidden = true; inspOpen = false; return; }
  const single = sel.length === 1 ? sel[0] : null;
  $('selBarText').textContent = single ? (TYPE_KO[single.type] || '객체') + ' 1개 · ' + layerOf(single.layer).name : sel.length + '개 선택';
  selBar.hidden = false;
  if (IS_MOBILE() && !inspOpen) { insp.hidden = true; return; }
  $('inspTitle').textContent = single ? (TYPE_KO[single.type] || '객체') + ' 속성' : sel.length + '개 선택';
  const first = sel[0];
  const layerOpts = S.layers.map(l => `<option value="${esc(l.name)}" ${l.name === first.layer ? 'selected' : ''}>${esc(l.name)}</option>`).join('');
  let h = '';
  h += `<div class="fgrid"><label>레이어<select data-f="layer">${layerOpts}</select></label><label>선굵기<select data-f="lw">${lwOptions(first.lw)}</select></label></div>`;
  h += `<div class="frow"><span class="flabel">색상</span><label class="chk"><input type="checkbox" data-f="colorOn" ${first.color == null ? 'checked' : ''}> 레이어 따름</label><div style="flex:1"></div><input type="color" data-f="color" value="${effColor(first)}"></div>`;
  if (single) {
    if (single.type === 'line') {
      h += `<div class="fgrid three"><label>X1<input type="number" step="1" data-f="x1" value="${round2(single.x1)}"></label><label>Y1<input type="number" step="1" data-f="y1" value="${round2(single.y1)}"></label><label>X2<input type="number" step="1" data-f="x2" value="${round2(single.x2)}"></label></div>`;
      h += `<div class="fgrid three"><label>Y2<input type="number" step="1" data-f="y2" value="${round2(single.y2)}"></label><div></div><div></div></div>`;
      const L = Math.hypot(single.x2 - single.x1, single.y2 - single.y1);
      const ang = deg(Math.atan2(single.y2 - single.y1, single.x2 - single.x1));
      h += `<div class="readout">길이 ${fmtNum(L, 1)} mm · ${(L / 1000).toFixed(2)} m<br>각도 ${ang.toFixed(1)}°</div>`;
    } else if (single.type === 'poly') {
      const n = single.pts.length, L = polyLen(single), area = Math.abs(polyArea(single.pts)) / 1e6;
      h += `<div class="readout">꼭짓점 ${n}개 · ${single.closed ? '닫힘' : '열림'}<br>길이 ${fmtNum(L, 0)} mm · 면적 ${area.toFixed(2)} ㎡</div>`;
      h += `<div class="frow"><span class="flabel">닫기</span><label class="chk"><input type="checkbox" data-f="closed" ${single.closed ? 'checked' : ''}> 폴리라인 닫힘</label></div>`;
    } else if (single.type === 'circle') {
      h += `<div class="fgrid three"><label>중심 X<input type="number" step="1" data-f="cx" value="${round2(single.cx)}"></label><label>중심 Y<input type="number" step="1" data-f="cy" value="${round2(single.cy)}"></label><label>반지름<input type="number" step="1" min="0.01" data-f="r" value="${round2(single.r)}"></label></div>`;
      h += `<div class="readout">지름 Ø${fmtNum(single.r * 2, 1)} mm · 둘레 ${fmtNum(2 * Math.PI * single.r, 1)} mm<br>면적 ${(Math.PI * single.r * single.r / 1e6).toFixed(3)} ㎡</div>`;
    } else if (single.type === 'arc') {
      h += `<div class="fgrid three"><label>중심 X<input type="number" step="1" data-f="cx" value="${round2(single.cx)}"></label><label>중심 Y<input type="number" step="1" data-f="cy" value="${round2(single.cy)}"></label><label>반지름<input type="number" step="1" min="0.01" data-f="r" value="${round2(single.r)}"></label></div>`;
      h += `<div class="fgrid"><label>시작각 °<input type="number" step="1" data-f="a0" value="${round2(single.a0)}"></label><label>끝각 °<input type="number" step="1" data-f="a1" value="${round2(single.a1)}"></label></div>`;
    } else if (single.type === 'text') {
      h += `<div class="frow"><span class="flabel">내용</span><input type="text" data-f="text" value="${esc(single.text)}"></div>`;
      h += `<div class="fgrid three"><label>높이<input type="number" step="10" data-f="h" value="${round2(single.h)}"></label><label>회전 °<input type="number" step="1" data-f="rot" value="${round2(single.rot || 0)}"></label><label>X<input type="number" step="1" data-f="x" value="${round2(single.x)}"></label></div>`;
      h += `<div class="fgrid three"><label>Y<input type="number" step="1" data-f="y" value="${round2(single.y)}"></label><div></div><div></div></div>`;
    } else if (single.type === 'dim') {
      const dg = dimGeom(single);
      h += `<div class="readout">측정값 ${fmtNum(dg.len, 1)} mm · ${(dg.len / 1000).toFixed(2)} m</div>`;
      h += `<div class="fgrid"><label>치수선 오프셋<input type="number" step="10" data-f="off" value="${round2(single.off || 0)}"></label><label>문자 높이<input type="number" step="10" data-f="h" value="${round2(single.h || S.dimTextH)}"></label></div>`;
      h += `<div class="frow"><span class="flabel">문자</span><input type="text" data-f="dimText" placeholder="비움 = 측정값 자동" value="${esc(single.text || '')}"></div>`;
    }
  }
  h += `<button class="insp-del" type="button" id="inspDelBtn">${single ? '이 객체 삭제' : '선택 ' + sel.length + '개 삭제'}</button>`;
  if (!single) h += `<div class="insp-tip">여러 객체의 레이어·색상·선굵기를 한 번에 바꿀 수 있습니다.</div>`;
  body.innerHTML = h;
  insp.hidden = false;
  const delBtn = $('inspDelBtn');
  if (delBtn) delBtn.onclick = () => deleteSelection();
}
function onInspectorChange(ev) {
  const t = ev.target; const f = t.dataset && t.dataset.f;
  if (!f) return;
  const sel = selectedEntities(); if (!sel.length) return;
  const single = sel.length === 1 ? sel[0] : null;
  if (f === 'layer') { pushUndo(); sel.forEach(e => { e.layer = t.value; }); renderLayers(); }
  else if (f === 'colorOn') { pushUndo(); if (t.checked) sel.forEach(e => { e.color = null; }); else sel.forEach(e => { if (e.color == null) e.color = effColor(e).toUpperCase(); }); renderLayers(); }
  else if (f === 'color') { pushUndo(); sel.forEach(e => { e.color = t.value.toUpperCase(); }); renderLayers(); }
  else if (f === 'lw') { pushUndo(); const val = t.value === '' ? null : parseFloat(t.value); sel.forEach(e => { e.lw = val; }); }
  else if (single) {
    if (f === 'closed') { pushUndo(); single.closed = t.checked; }
    else if (f === 'text') { pushUndo(); single.text = t.value; }
    else if (f === 'dimText') { pushUndo(); single.text = t.value.trim() || null; }
    else {
      const v = parseFloat(t.value);
      if (!Number.isFinite(v)) { renderInspector(); return; }
      pushUndo();
      if (f === 'h') { single.h = Math.max(1, v); }
      else if (f === 'rot' && single.type === 'text') single.rot = v;
      else if (f === 'off' && single.type === 'dim') single.off = v;
      else if (f === 'r') single.r = Math.max(0.01, v);
      else if (['cx', 'cy', 'a0', 'a1', 'x', 'y', 'x1', 'y1', 'x2', 'y2'].includes(f)) single[f] = v;
    }
  }
  renderInspector(); updateHistoryButtons(); invalidate();
  if (mode3d) rebuild3D(true);
}

/* ───────────────────── 레이어 드로어 ───────────────────── */
const EYE_ON = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>';
const EYE_OFF = '<path d="M4 4l16 16"/><path d="M9.9 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.1 4M6.2 7.5A16.8 16.8 0 0 0 2.5 12S6 18.5 12 18.5c1.1 0 2.1-.2 3-.5"/>';
const LOCK_ON = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';
const LOCK_OFF = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-1.9"/>';
function renderLayers() {
  const list = $('layerList'); if (!list) return;
  const counts = {};
  for (const e of S.entities) counts[e.layer] = (counts[e.layer] || 0) + 1;
  list.innerHTML = S.layers.map((L, i) => `
    <div class="layer-row ${L.name === S.currentLayer ? 'current' : ''}" data-i="${i}">
      <input type="color" class="lcol" data-act="color" value="${L.color}" title="레이어 색상" aria-label="${esc(L.name)} 색상">
      <span class="lname">${esc(L.name)}</span>
      <span class="lcount">${counts[L.name] || 0}</span>
      ${L.name === S.currentLayer ? '<span class="lcur">현재</span>' : ''}
      <button type="button" class="lbtn ${L.visible !== false ? 'on' : 'off'}" data-act="vis" title="${L.visible !== false ? '숨기기' : '표시하기'}" aria-label="표시 토글"><svg viewBox="0 0 24 24">${L.visible !== false ? EYE_ON : EYE_OFF}</svg></button>
      <button type="button" class="lbtn ${L.locked ? 'on' : 'off'}" data-act="lock" title="${L.locked ? '잠금 해제' : '잠금'}" aria-label="잠금 토글"><svg viewBox="0 0 24 24">${L.locked ? LOCK_ON : LOCK_OFF}</svg></button>
    </div>`).join('');
  updateStatusLayerChip();
}
function openLayers() { $('layerDrawer').hidden = false; $('backdrop').hidden = false; renderLayers(); }
function closeLayers() { $('layerDrawer').hidden = true; $('backdrop').hidden = true; }

/* ───────────────────── 토스트 ───────────────────── */
let toastTimer = 0;
function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

/* ───────────────────── 문자 모달 ───────────────────── */
function openTextModal(p) {
  textPlacePos = { x: p.x, y: p.y };
  $('textModal').hidden = false;
  const inp = $('textModalInput'); inp.value = '';
  setTimeout(() => { try { inp.focus(); } catch (e) { /* noop */ } }, 40);
}
function closeTextModal() { $('textModal').hidden = true; textPlacePos = null; }
function confirmTextModal() {
  const v = $('textModalInput').value.trim();
  if (v && textPlacePos) {
    pushUndo();
    addEntity({ type: 'text', layer: S.currentLayer, color: null, lw: null, x: textPlacePos.x, y: textPlacePos.y, text: v, h: S.textH, rot: 0 });
  }
  closeTextModal();
  cmd.pts = [];
  updatePrompt(); invalidate(); updateHistoryButtons();
}

/* ───────────────────── 파일 입출력 ───────────────────── */
function safeName() { return (S.name || '도면').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_').slice(0, 60); }
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function exportDxfFile() {
  const vis = S.entities.filter(isVisible);
  const text = exportDxf({ entities: vis, layers: S.layers, dimTextH: S.dimTextH });
  downloadBlob(new Blob([text], { type: 'application/dxf;charset=utf-8' }), safeName() + '.dxf');
  toast(`DXF 내보내기 완료 · 엔티티 ${vis.length}개`);
}
function saveJSON() {
  const data = { format: 'daoncad', version: 1, name: S.name, savedAt: new Date().toISOString(), units: 'mm', layers: S.layers, currentLayer: S.currentLayer, dimTextH: S.dimTextH, textH: S.textH, wallHeight: S.wallHeight, view: S.view, entities: S.entities };
  downloadBlob(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), safeName() + '.json');
  toast('프로젝트(.json) 저장 완료');
}
function loadProject(d) {
  S.nextId = 1;
  const nd = normalizeDoc(d);
  Object.assign(S, nd);
  S.sel.clear(); inspOpen = false; S.undoStack.length = 0; S.redoStack.length = 0;
  cmd = { tool: 'select', pts: [], result: null };
  hideMeasureHud();
  afterDocChange(); updateHistoryButtons();
  if (d.view && Number.isFinite(d.view.scale) && d.view.scale > 0) { S.view = { tx: d.view.tx, ty: d.view.ty, scale: d.view.scale }; invalidate(); }
  else fitView();
}
function loadDxfText(text, name) {
  const parsed = parseDxfText(text);
  if (!parsed.entities.length && !parsed.layers.length) throw new Error('도면 엔티티를 찾지 못했습니다 (.dxf ASCII 형식인지 확인)');
  const dimH = parsed.header.dimtxt || 180;
  parsed.entities.forEach(e => { if (e.type === 'dim' && !e.h) e.h = dimH; });
  const layers = DEFAULT_LAYERS();
  for (const il of parsed.layers) {
    const ex = layers.find(l => l.name === il.name);
    if (ex) { ex.color = il.color; ex.visible = il.visible; ex.locked = il.locked; }
    else layers.push({ name: il.name, color: il.color, visible: il.visible, locked: il.locked, lw: 1.6 });
  }
  setDoc({ name: name.replace(/\.dxf$/i, ''), layers, entities: parsed.entities, currentLayer: '0', dimTextH: parsed.header.dimtxt || 180, textH: 220 });
  return parsed;
}
async function ensureEngine() {
  if (engine.lib) return engine.lib;
  if (engine.promise) return engine.promise;
  setEngineStatus('loading', 'DWG 변환 엔진 불러오는 중… (로컬 WASM 7.9MB)');
  engine.promise = (async () => {
    const mod = await import('../vendor/libredwg/dist/libredwg-web.js');
    const lib = await mod.LibreDwg.create();
    engine.lib = lib;
    setEngineStatus('ok', 'DWG 변환 엔진: 준비됨 (로컬 WASM)');
    return lib;
  })();
  try { return await engine.promise; }
  catch (e) { engine.promise = null; setEngineStatus('err', 'DWG 엔진 로드 실패 — DXF는 정상 사용 가능'); throw e; }
}
function setEngineStatus(cls, text) {
  const el = $('engineStatus'); if (!el) return;
  el.className = 'engine-status ' + (cls || ''); el.textContent = text;
}
async function openDwg(file) {
  toast('DWG → DXF 변환 중… (브라우저 안에서 처리)');
  let lib;
  try { lib = await ensureEngine(); } catch (e) { throw new Error('DWG 변환 엔진을 불러오지 못했습니다. 네트워크 확인 후 다시 시도하거나 DXF로 저장해 열어 주세요.'); }
  const buf = new Uint8Array(await file.arrayBuffer());
  let dxf = null;
  try { dxf = lib.dwg_write_dxf(buf); } catch (e) { dxf = null; }
  if (!dxf || !dxf.length) throw new Error('DWG 변환에 실패했습니다. DXF로 저장해 열어 주세요.');
  const bytes = dxf instanceof Uint8Array ? dxf : new Uint8Array(dxf);
  const text = decodeDxfBuffer(bytes);
  const parsed = loadDxfText(text, file.name.replace(/\.dwg$/i, '.dxf'));
  toast(`DWG → DXF 변환 완료 · 엔티티 ${parsed.entities.length}개 · 레이어 ${parsed.layers.length}개`);
  return { dxfBytes: bytes.length, entities: parsed.entities.length, layers: parsed.layers.length, unsupported: parsed.stats.unsupported };
}
async function onFilePicked(file) {
  if (!file) return;
  const name = file.name || '도면';
  const ext = (name.split('.').pop() || '').toLowerCase();
  try {
    if (ext === 'json') {
      const d = JSON.parse(await file.text());
      if (!d || d.format !== 'daoncad') throw new Error('다온CAD 프로젝트 파일(.json)이 아닙니다');
      loadProject(d); toast(`프로젝트 열기 완료 · ${S.name}`);
    } else if (ext === 'dxf') {
      const parsed = loadDxfText(decodeDxfBuffer(await file.arrayBuffer()), name);
      toast(`DXF 열기 완료 · 엔티티 ${parsed.entities.length}개 · 레이어 ${parsed.layers.length}개${parsed.stats.unsupported ? ` (미지원 ${parsed.stats.unsupported}개 제외)` : ''}`);
    } else if (ext === 'dwg') {
      await openDwg(file);
    } else toast('.dwg · .dxf · .json 파일만 열 수 있습니다');
  } catch (err) {
    console.error(err);
    toast('열기 실패: ' + (err && err.message ? err.message : err));
  }
  $('fileInput').value = '';
}

/* SVG 내보내기 */
function flattenPoly(e) {
  const out = []; const pts = e.pts; if (!pts || !pts.length) return out;
  out.push({ x: pts[0].x, y: pts[0].y });
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i];
    if (p.bulge) { for (const t of bulgeArc(p, q, p.bulge)) out.push(t); } else out.push({ x: q.x, y: q.y });
  }
  if (e.closed && pts.length > 1) {
    const p = pts[pts.length - 1], q = pts[0];
    if (p.bulge) { const arr = bulgeArc(p, q, p.bulge); for (let i = 0; i < arr.length - 1; i++) out.push(arr[i]); }
  }
  return out;
}
function exportSVG() {
  const ents = S.entities.filter(isVisible);
  const bb = contentBBox() || { x0: 0, y0: 0, x1: 1000, y1: 1000 };
  const pad = Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0, 1000) * 0.05 + 120;
  const w = bb.x1 - bb.x0 + pad * 2, h = bb.y1 - bb.y0 + pad * 2;
  const X = (x) => fmtS(x), Y = (y) => fmtS(-y);
  const unit = Math.max(w, h) / 1200;
  const out = [];
  out.push('<?xml version="1.0" encoding="UTF-8"?>');
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X(bb.x0 - pad)} ${Y(bb.y1 + pad)} ${fmtS(w)} ${fmtS(h)}" width="${Math.round(w / unit)}" height="${Math.round(h / unit)}">`);
  out.push(`<title>${esc(S.name)} — 다온CAD</title>`);
  out.push(`<rect x="${X(bb.x0 - pad)}" y="${Y(bb.y1 + pad)}" width="${fmtS(w)}" height="${fmtS(h)}" fill="#10141c"/>`);
  const FF = "'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif";
  for (const e of ents) {
    const col = effColor(e), sw = Math.max(0.6, effLw(e)) * unit, kind = layerKind(e.layer);
    const common = `stroke="${col}" stroke-width="${fmtS(sw)}" stroke-linecap="round" stroke-linejoin="round"`;
    if (e.type === 'line') {
      out.push(`<line x1="${X(e.x1)}" y1="${Y(e.y1)}" x2="${X(e.x2)}" y2="${Y(e.y2)}" ${common}/>`);
    } else if (e.type === 'poly') {
      const pts = flattenPoly(e); if (!pts.length) continue;
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${X(p.x)} ${Y(p.y)}`).join(' ') + (e.closed ? ' Z' : '');
      const fill = e.closed && (kind === 'equip' || kind === 'opening') ? `fill="${col}" fill-opacity="0.09"` : 'fill="none"';
      out.push(`<path d="${d}" ${fill} ${common}/>`);
    } else if (e.type === 'circle') {
      const fill = kind === 'equip' ? `fill="${col}" fill-opacity="0.09"` : 'fill="none"';
      out.push(`<circle cx="${X(e.cx)}" cy="${Y(e.cy)}" r="${fmtS(e.r)}" ${fill} ${common}/>`);
    } else if (e.type === 'arc') {
      const sw2 = ((e.a1 - e.a0) % 360 + 360) % 360 || 360;
      const sx = e.cx + e.r * Math.cos(rad(e.a0)), sy = e.cy + e.r * Math.sin(rad(e.a0));
      const ex = e.cx + e.r * Math.cos(rad(e.a1)), ey = e.cy + e.r * Math.sin(rad(e.a1));
      out.push(`<path d="M${X(sx)} ${Y(sy)} A${fmtS(e.r)} ${fmtS(e.r)} 0 ${sw2 > 180 ? 1 : 0} 0 ${X(ex)} ${Y(ey)}" fill="none" ${common}/>`);
    } else if (e.type === 'text') {
      const fs = e.h || 150;
      const tf = e.rot ? ` transform="rotate(${fmtS(-e.rot)} ${X(e.x)} ${Y(e.y)})"` : '';
      out.push(`<text x="${X(e.x)}" y="${Y(e.y)}" font-size="${fmtS(fs)}" font-weight="600" font-family="${FF}" fill="${col}"${tf}>${esc(e.text)}</text>`);
    } else if (e.type === 'dim') {
      const dg = dimGeom(e); const hh = e.h || S.dimTextH;
      const gap = hh * 0.3, ext = hh * 1.25, al = hh * 0.72, aw = hh * 0.22;
      const dirx = dg.nx * dg.sign, diry = dg.ny * dg.sign;
      const swD = Math.max(0.6, effLw(e)) * unit;
      const lc = `stroke="${col}" stroke-width="${fmtS(swD)}" stroke-linecap="round"`;
      if (Math.abs(e.off || 0) > gap) {
        for (const p of [{ x: e.x1, y: e.y1 }, { x: e.x2, y: e.y2 }]) {
          const d = { x: p.x + dg.nx * (e.off || 0), y: p.y + dg.ny * (e.off || 0) };
          out.push(`<line x1="${X(p.x + dirx * gap)}" y1="${Y(p.y + diry * gap)}" x2="${X(d.x + dirx * ext)}" y2="${Y(d.y + diry * ext)}" ${lc}/>`);
        }
      }
      out.push(`<line x1="${X(dg.d1.x)}" y1="${Y(dg.d1.y)}" x2="${X(dg.d2.x)}" y2="${Y(dg.d2.y)}" ${lc}/>`);
      const tri = (tip, bx, by) => {
        const a = { x: bx + dg.nx * aw, y: by + dg.ny * aw }, b = { x: bx - dg.nx * aw, y: by - dg.ny * aw };
        out.push(`<polygon points="${X(tip.x)},${Y(tip.y)} ${X(a.x)},${Y(a.y)} ${X(b.x)},${Y(b.y)}" fill="${col}"/>`);
      };
      tri(dg.d1, dg.d1.x + dg.ux * al, dg.d1.y + dg.uy * al);
      tri(dg.d2, dg.d2.x - dg.ux * al, dg.d2.y - dg.uy * al);
      const val = e.text != null && e.text !== '' ? String(e.text) : fmtLen(dg.len);
      out.push(`<g transform="rotate(${fmtS(-dg.angDeg)} ${X(dg.tp.x)} ${Y(dg.tp.y)})">`);
      out.push(`<text x="${X(dg.tp.x)}" y="${Y(dg.tp.y)}" text-anchor="middle" font-size="${fmtS(hh)}" font-weight="700" font-family="${FF}" fill="${col}">${esc(val)}</text>`);
      out.push('</g>');
    }
  }
  out.push('</svg>');
  downloadBlob(new Blob([out.join('\n')], { type: 'image/svg+xml;charset=utf-8' }), safeName() + '.svg');
  toast(`SVG 저장 완료 · 객체 ${ents.length}개`);
}

/* PNG 내보내기 (고해상도) */
function exportPNG() {
  const ents = S.entities.filter(isVisible);
  const bb = contentBBox() || { x0: 0, y0: 0, x1: 1000, y1: 1000 };
  const bw = Math.max(bb.x1 - bb.x0, 1), bh = Math.max(bb.y1 - bb.y0, 1);
  const pad = Math.max(bw, bh) * 0.05 + 100;
  const w = bw + pad * 2, h = bh + pad * 2;
  const scale = Math.min(2600 / Math.max(w, h), 4096 / w, 4096 / h);
  const cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
  const oc = document.createElement('canvas'); oc.width = cw; oc.height = ch;
  const g = oc.getContext('2d');
  g.fillStyle = '#10141c'; g.fillRect(0, 0, cw, ch);
  const v = { tx: (pad - bb.x0) * scale, ty: (bb.y1 + pad) * scale, scale };
  for (const e of ents) drawEntity(e, false, null, g, v);
  oc.toBlob((blob) => {
    if (blob) { downloadBlob(blob, safeName() + '.png'); toast(`PNG 저장 완료 (${cw}×${ch}px)`); }
    else toast('PNG 생성에 실패했습니다');
  }, 'image/png');
}

/* ───────────────────── 3D 보기 ───────────────────── */
function update3dHud(c) {
  $('v3dHud').textContent = `벽 ${c.walls} · 유리 ${c.glass} · 설비 ${c.equip} · 바닥선 ${c.ground} — 드래그 회전 · 핀치/휠 줌`;
}
function rebuild3D(keepView) {
  if (!v3d) return;
  const scene = buildScene(S.entities, S.layers, { wallHeight: S.wallHeight });
  v3d.setScene(scene, keepView);
  if (v3d.active) { v3d.resize(); v3d.dirty = true; }
}
function toggle3D(on) {
  if (!v3d) return;
  mode3d = on === undefined ? !mode3d : !!on;
  document.body.classList.toggle('mode3d', mode3d);
  $('btn3D').classList.toggle('on', mode3d);
  $('btn3D').setAttribute('aria-pressed', mode3d ? 'true' : 'false');
  $('gl3d').hidden = !mode3d;
  $('view3dUI').hidden = !mode3d;
  closeFileMenu(); closeLayers(); $('inspector').hidden = true; $('selBar').hidden = true; hideMeasureHud();
  if (mode3d) {
    $('wallHSlider').value = S.wallHeight;
    $('wallHVal').textContent = fmtNum(S.wallHeight, 0);
    rebuild3D(false);
    v3d.setActive(true);
    v3d.setPreset('iso');
    v3d.resize(); v3d.draw();
    document.querySelectorAll('.v3d-presets button').forEach(b => b.classList.toggle('on', b.dataset.preset === 'iso'));
  } else {
    v3d.setActive(false);
    renderInspector(); updatePrompt(); updateToolButtons(); invalidate();
  }
}

/* ───────────────────── 파일 메뉴 ───────────────────── */
function openFileMenu() { $('fileMenu').hidden = false; }
function closeFileMenu() { $('fileMenu').hidden = true; }
function handleFileAct(act) {
  if (act === 'new') { setDoc(blankDoc(), { toast: '새 도면을 만들었습니다' }); }
  else if (act === 'open') { $('fileInput').click(); }
  else if (act === 's1') { setDoc(sampleApartment(), { toast: '샘플 ① 아파트 평면도를 열었습니다' }); }
  else if (act === 's2') { setDoc(sampleMech(), { toast: '샘플 ② 기계·설비 배치를 열었습니다' }); }
  else if (act === 'dxf') exportDxfFile();
  else if (act === 'svg') exportSVG();
  else if (act === 'png') exportPNG();
  else if (act === 'json') saveJSON();
}

/* ───────────────────── UI 구성·연결 ───────────────────── */
function buildToolbars() {
  const html = () => {
    let out = '', lastGroup = null;
    for (const t of TOOLS) {
      if (lastGroup !== null && t.group !== lastGroup) out += '<div class="tool-sep"></div>';
      lastGroup = t.group;
      const act = t.action ? `data-action="${t.action}"` : `data-tool="${t.id}"`;
      out += `<button type="button" class="tool" ${act} title="${t.label}${t.key ? ' (' + t.key + ')' : ''}">${svgIcon(t.id)}<span class="tlabel">${t.label}</span></button>`;
    }
    return out;
  };
  $('toolbarDesktop').innerHTML = html();
  $('toolbarMobile').innerHTML = html();
  document.querySelectorAll('.tool').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.action === 'undo') undo();
      else if (btn.dataset.action === 'redo') redo();
      else if (btn.dataset.tool === 'delete') deleteSelection();
      else if (btn.dataset.tool) setTool(btn.dataset.tool);
    });
  });
}

function wireUI() {
  // 상단 바
  $('btnFile').addEventListener('click', (e) => { e.stopPropagation(); const m = $('fileMenu'); m.hidden = !m.hidden; });
  $('fileMenu').addEventListener('click', (e) => { const b = e.target.closest('button[data-act]'); if (!b) return; closeFileMenu(); handleFileAct(b.dataset.act); });
  document.addEventListener('pointerdown', (e) => {
    const m = $('fileMenu'); if (m.hidden) return;
    if (m.contains(e.target) || $('btnFile').contains(e.target)) return;
    closeFileMenu();
  }, true);
  $('btnLayers').addEventListener('click', () => { $('layerDrawer').hidden ? openLayers() : closeLayers(); });
  $('curLayerChip').addEventListener('click', openLayers);
  $('layerClose').addEventListener('click', closeLayers);
  $('backdrop').addEventListener('click', closeLayers);
  $('btnUndo').addEventListener('click', undo);
  $('btnRedo').addEventListener('click', redo);
  $('btnFit').addEventListener('click', () => { fitView(); toast('전체 보기'); });
  $('btn3D').addEventListener('click', () => toggle3D());

  // 상태 바 토글
  $('tgSnap').addEventListener('click', () => setToggle('snap', !S.snap));
  $('tgOrtho').addEventListener('click', () => setToggle('ortho', !S.ortho));
  $('tgGrid').addEventListener('click', () => setToggle('grid', !S.grid));

  // 명령 입력
  $('numGo').addEventListener('click', () => commitNumInput(true));
  $('numInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); commitNumInput(true); }
    else if (e.key === 'Escape') { e.preventDefault(); e.target.value = ''; e.target.blur(); }
    e.stopPropagation();
  });
  $('finishBtn').addEventListener('click', () => { genericFinish(); $('numInput').blur(); });

  // 선택 바로가기·인스펙터
  $('selBarProp').addEventListener('click', () => { inspOpen = true; renderInspector(); });
  $('selBarDel').addEventListener('click', () => deleteSelection());
  $('inspClose').addEventListener('click', () => { inspOpen = false; S.sel.clear(); selectionChanged(); });
  $('inspBody').addEventListener('change', onInspectorChange);

  // 레이어 드로어
  $('layerList').addEventListener('click', (ev) => {
    const row = ev.target.closest('.layer-row'); if (!row) return;
    const L = S.layers[parseInt(row.dataset.i, 10)]; if (!L) return;
    const btn = ev.target.closest('button[data-act]');
    if (btn) {
      pushUndo();
      if (btn.dataset.act === 'vis') L.visible = !(L.visible !== false);
      else if (btn.dataset.act === 'lock') L.locked = !L.locked;
      renderLayers(); renderInspector(); invalidate();
      if (mode3d) rebuild3D(true);
      return;
    }
    if (ev.target.closest('input')) return;
    S.currentLayer = L.name;
    if (L.visible === false) toast(`'${L.name}' 레이어는 숨김 상태입니다 — 눈 아이콘으로 표시하세요`);
    renderLayers(); updatePrompt();
    toast(`현재 레이어: ${L.name}`);
  });
  $('layerList').addEventListener('change', (ev) => {
    if (!ev.target.matches('input.lcol')) return;
    const row = ev.target.closest('.layer-row'); const L = S.layers[parseInt(row.dataset.i, 10)]; if (!L) return;
    pushUndo(); L.color = ev.target.value.toUpperCase();
    invalidate(); renderLayers();
    if (mode3d) rebuild3D(true);
  });
  $('addLayerBtn').addEventListener('click', () => {
    const name = $('newLayerName').value.trim(); const color = $('newLayerColor').value.toUpperCase();
    if (!name) { toast('레이어 이름을 입력하세요'); return; }
    if (S.layers.some(l => l.name === name)) { toast('같은 이름의 레이어가 이미 있습니다'); return; }
    pushUndo();
    S.layers.push({ name, color, visible: true, locked: false, lw: 1.6 });
    S.currentLayer = name;
    $('newLayerName').value = '';
    renderLayers(); updatePrompt(); renderInspector(); invalidate();
    toast(`레이어 '${name}' 추가 · 현재 레이어로 지정`);
  });
  $('newLayerName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('addLayerBtn').click(); } e.stopPropagation(); });

  // 문자 모달
  $('textOk').addEventListener('click', confirmTextModal);
  $('textCancel').addEventListener('click', closeTextModal);
  $('textModalInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); confirmTextModal(); }
    else if (e.key === 'Escape') { e.preventDefault(); closeTextModal(); }
    e.stopPropagation();
  });
  $('textModal').addEventListener('pointerdown', (e) => { if (e.target === $('textModal')) closeTextModal(); });

  // 파일 입력
  $('fileInput').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) onFilePicked(f); });

  // 3D 컨트롤
  document.querySelectorAll('.v3d-presets button').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.v3d-presets button').forEach(x => x.classList.toggle('on', x === b));
      if (v3d) { v3d.setPreset(b.dataset.preset); }
    });
  });
  $('wallHSlider').addEventListener('input', () => {
    S.wallHeight = parseInt($('wallHSlider').value, 10) || 2800;
    $('wallHVal').textContent = fmtNum(S.wallHeight, 0);
    rebuild3D(true);
  });
  $('btnObj').addEventListener('click', () => {
    if (!v3d) return;
    downloadBlob(new Blob([v3d.exportOBJ()], { type: 'text/plain;charset=utf-8' }), safeName() + '_3D.obj');
    toast('3D OBJ 파일 저장 완료');
  });

  // 리사이즈
  window.addEventListener('resize', () => { resizeCanvas(); if (mode3d && v3d) { v3d.resize(); v3d.dirty = true; } });
  if (window.ResizeObserver) new ResizeObserver(() => resizeCanvas()).observe($('stage'));
}

/* ───────────────────── 초기화 ───────────────────── */
function init() {
  buildToolbars();
  wireUI();
  resizeCanvas();
  v3d = new View3D($('gl3d'), { onHud: update3dHud });
  updateTogglesUI();
  setDoc(sampleApartment());
  requestAnimationFrame(() => { resizeCanvas(); fitView(); });
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* offline file 등 */ }); });
  }
}
init();

/* QA·디버그용 (읽기 전용 스냅숏) */
window.__daoncad = {
  get state() { return S; },
  get cmd() { return cmd; },
  get v3d() { return v3d; },
  setTool, fitView, toggle3D, exportDxfFile, exportSVG, exportPNG, saveJSON,
  zoomAt, loadProject, onFilePicked
};
