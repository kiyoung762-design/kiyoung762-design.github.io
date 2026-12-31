/* =====================================================================
   도면ON — 순수 웹 2D 도면 (100% 로컬 · 외부 전송 0)
   선·폴리라인·사각형·원·호·문자·치수 / 이동·복사·회전·삭제 / 거리·면적
   레이어 · 속성 인스펙터 · DWG/DXF 열기·내보내기 · 3D 보기
   ===================================================================== */
import { parseDxfText, exportDxf, decodeDxfBuffer, dimGeom, ebbox, bulgeArc } from './dxf.js';
import { sampleApartment, sampleMech, blankDoc, DEFAULT_LAYERS } from './samples.js';
import { View3D, buildScene, layerKind } from './view3d.js';
import { entityIntersections, offsetEntity, trimEntity, extendEntity, mirrorEntity, norm360 } from './geom.js';
import { BLOCKS, BLOCK_MAP, BLOCK_CATS, blockWorldEntities, blockBBox, blockSvg, expandBlocksForExport, blockDef, allBlockDefs, getUserBlocks, setUserBlocks, registerUserBlock, deleteUserBlock } from './blocks.js';
import { renderSheet, buildPdfFromJpeg } from './sheet.js';
import { routeMep, analyzeMep, hasMepBlocks, REF_LAYER, DUCT_LAYER, REF_COLOR, DUCT_COLOR, INDOOR_SPEC as MEP_INDOOR_SPEC } from './mep.js';
import { ITEM_TABLE, ITEM_MAP, DISCLAIMER, computeEstimate, buildXlsx, estimateCsv } from './estimate.js';
import { diffEntities, makeDemoRev2 } from './diff.js';
import { HATCH_PATTERNS, HATCH_DEFAULT_SPACING, hatchSegments, hatchHit, explodeHatch } from './hatch.js';
import { autoDimDrafts } from './autodim.js';
import { encodeShare, decodeShare } from './share.js';
import { renderQR } from './qr.js';
import { SpatialIndex } from './spatial.js';
import { COMMANDS, lookupCommand, suggestCommands, cheatSheetHTML, parsePolar, CommandBar } from './commands.js';
/* ── v4.0 프로 완전체 모듈 ── */
import { LINETYPES, LT_MAP, ltOf, ltByName, ltDash, LW_SELECT, normLw, lwToPx } from './linetypes.js';
import { nearestOnEntity, quadPoints, perpPoints, tangentPoints, polarSnap } from './snapx.js';
import { advDimPrims, advDimValue, expandAdvDim, primsBBox, fmtDimVal, DIM_TYPES } from './dimx.js';
import { stretchEntity, breakEntity, buildTableEntities } from './editx.js';
import { PLOT_PAPER, PLOT_SCALES, renderPlot, plotLayout, setPlotBBoxFn } from './plot.js';
/* ── v4.1 4대 설비 자동설계 · 장비일람표 ── */
import { AUTO_LAYERS, AUTO_DISCLAIMER, AC_INDOOR_SPEC, designAC, designEL, designPL, analyzeAuto, buildEquipList, equipTableRows, equipCsv, equipSampleCsv, buildEquipXlsx, parseModelCsv, parseModelXlsx, buildModelMap, recommendOutdoorHp, outdoorSpec } from './autodesign.js';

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
  redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a5 5 0 0 0-5 5v1"/>',
  offset: '<path d="M4 9h8v8H4z"/><path d="M9 4h11v11"/><path d="M9 4L4 9M20 15l-5 5"/>',
  trim: '<path d="M3 12h18"/><path d="M9 6l6 12M15 6L9 18"/>',
  extend: '<path d="M3 12h11"/><path d="M14 12h4"/><path d="M16 9l3 3-3 3"/><path d="M21 4v16"/>',
  mirror: '<path d="M12 3v18" stroke-dasharray="2.5 2.5"/><path d="M8 7L3.5 12 8 17z"/><path d="M16 7l4.5 5-4.5 5z"/>',
  block: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
  underlay: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.2" r="1.6"/><path d="M21 16.5l-5-5-7.5 7.5"/>',
  print: '<path d="M6 9V4h12v5"/><rect x="4" y="9" width="16" height="8" rx="1.6"/><path d="M7 15h10v5H7z"/>',
  calib: '<path d="M4 16L16 4l4 4L8 20z"/><path d="M8 12l1.8 1.8M11 9l1.8 1.8M14 6l1.8 1.8"/>',
  pipe: '<path d="M4 19h5v-7h5V5h6"/><circle cx="4" cy="19" r="1.6"/><circle cx="16" cy="12" r="1.6"/><circle cx="20" cy="5" r="1.6"/>',
  estimate: '<path d="M6 4l6 8 6-8M6 11h12M6 15h12M12 12v8M8.5 20h7"/>',
  compare: '<rect x="3" y="5" width="8" height="14" rx="1.5"/><rect x="13" y="5" width="8" height="14" rx="1.5" stroke-dasharray="2.5 2.2"/><path d="M10 12h4"/>',
  share: '<circle cx="6" cy="12" r="2.3"/><circle cx="17" cy="6" r="2.3"/><circle cx="17" cy="18" r="2.3"/><path d="M8.2 11l6.6-3.8M8.2 13l6.6 3.8"/>',
  autodim: '<path d="M4 6v4M20 6v4M4 8h16M7 4.5L4 8l3 3.5M17 4.5l3 3.5-3 3.5"/><path d="M4 18h16" stroke-dasharray="2 2"/><path d="M9 14l3 5 3-5"/>',
  hatch: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M5 15L15 5M8 19L19 8M13 19l6-6"/>',
  array: '<rect x="3.5" y="3.5" width="5" height="5" rx="1"/><rect x="10.5" y="3.5" width="5" height="5" rx="1"/><rect x="17" y="3.5" width="4" height="5" rx="1"/><rect x="3.5" y="10.5" width="5" height="5" rx="1"/><rect x="10.5" y="10.5" width="5" height="5" rx="1"/><rect x="17" y="10.5" width="4" height="5" rx="1"/><path d="M3.5 18.5h17"/>'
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
  { group: 'pro', id: 'offset', label: '오프셋', key: 'O' },
  { group: 'pro', id: 'trim', label: '트림', key: 'X' },
  { group: 'pro', id: 'extend', label: '연장', key: 'J' },
  { group: 'pro', id: 'mirror', label: '미러', key: 'I' },
  { group: 'v3', id: 'autodim', label: '자동치수', key: 'U' },
  { group: 'v3', id: 'hatch', label: '해칭', key: 'H' },
  { group: 'v3', id: 'array', label: '배열', key: 'Y' },
  { group: 'measure', id: 'measure', label: '거리', key: 'E' },
  { group: 'measure', id: 'area', label: '면적', key: 'G' },
  { group: 'hist', id: 'undo', label: '취소', key: 'Ctrl+Z', action: 'undo' },
  { group: 'hist', id: 'redo', label: '복구', key: 'Ctrl+Y', action: 'redo' }
];
const CREATE_TOOLS = ['line', 'poly', 'rect', 'circle', 'arc', 'text', 'dim', 'polygon', 'ellipse', 'xline', 'point'];
const TYPE_KO = { line: '선', poly: '폴리라인', circle: '원', arc: '호', text: '문자', dim: '치수', block: '블록', hatch: '해칭', point: '점', xline: '보조선' };
const SELECT_TOOLS = ['move', 'copy', 'rotate', 'mirror', 'scale', 'stretch', 'align']; // 선택이 필요한 편집 도구

/* ───────────────────── 상태 ───────────────────── */
const S = {
  name: '제목 없음',
  entities: [],
  layers: DEFAULT_LAYERS(),
  currentLayer: '0',
  sel: new Set(),
  snap: true, ortho: false, grid: true,
  polar: false, polarInc: 45, track: false,
  view: { tx: 0, ty: 0, scale: 0.08 },
  dimTextH: 180, textH: 220, wallHeight: 2800,
  dimStyle: { arrow: 130, textH: 180, dec: 1 },
  undoStack: [], redoStack: [],
  nextId: 1,
  underlay: null, blockRot: 0, offsetDist: 100, blockCat: 'all',
  hatchPattern: 'diag', hatchSpacing: HATCH_DEFAULT_SPACING,
  filletR: 0, chaD1: 0, chaD2: 0,
  estimate: { prices: {}, rates: {} },
  plotWin: null,
  plot: { paper: 'A3', orient: 'landscape', scale: 'fit', mono: false, area: 'all' },
  selBox: null,
  sheet: { paper: 'A4', orient: 'landscape', scale: 'auto', title: '', project: '', designer: '다온소프트', date: '', no: 'A-01' }
};
let cmd = { tool: 'select', pts: [], result: null, pt: null, cursor: null, screen: null, lastDir: null };
let lastSheetInfo = null;
let lastQty = null;
let sheetPxPerMm = 5.5;
let gesture = null;
let lastTap = null;
let spaceDown = false;
let inspOpen = false;
let mode3d = false;
let textPlacePos = null;
let v3d = null;
let SHARE_VIEW = false;
let lastShareLink = '';
let estTab = 'customer';
let arrayMode = 'grid';
let arraySel = [];
let cmdBar = null;
let lastCommand = null;
let cmdHistorySeq = 0;
let osnapExclude = null; // v4.0: 롱프레스 이동 중 자기 자신 스냅 제외
const hatchCache = new WeakMap();
const ptrs = new Map();
const engine = { lib: null, promise: null };

/* ───────────────────── 캔버스 ───────────────────── */
const cvs = $('cad');
const ctx = cvs.getContext('2d');
let CW = 1, CH = 1, DPR = 1;
let rafId = 0;

/* ── v3.1 성능 계층: 공간 인덱스 · 팬/줌 비트맵 캐시 · LOD ── */
const spatial = new SpatialIndex();
const fastView = { bmp: null, view0: null, active: false, timer: 0 };
let viewStack = [];
let loadSeq = 0;
const LOD = { tiny: 1.5, text: 6 };
function captureFastView() {
  if (fastView.active) return;
  try {
    if (!fastView.bmp) { fastView.bmp = document.createElement('canvas'); }
    if (fastView.bmp.width !== cvs.width || fastView.bmp.height !== cvs.height) { fastView.bmp.width = cvs.width; fastView.bmp.height = cvs.height; }
    const g = fastView.bmp.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, fastView.bmp.width, fastView.bmp.height);
    g.drawImage(cvs, 0, 0);
    fastView.view0 = { tx: S.view.tx, ty: S.view.ty, scale: S.view.scale, cw: CW, ch: CH };
    fastView.active = true;
  } catch (e) { fastView.active = false; }
}
function scheduleFastEnd(delay) {
  clearTimeout(fastView.timer);
  fastView.timer = setTimeout(() => {
    if (!fastView.active) return;
    fastView.active = false;
    fastView.bmp = null;
    invalidate();
  }, delay == null ? 100 : delay);
}
function drawFast() {
  const v0 = fastView.view0; if (!v0 || !fastView.bmp) { fastView.active = false; return; }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#10141c'; ctx.fillRect(0, 0, CW, CH);
  const k = S.view.scale / v0.scale;
  const dx = S.view.tx - v0.tx * k;
  const dy = S.view.ty - v0.ty * k;
  if (k > 24 || k < 0.04) { fastView.active = false; return draw(); }
  ctx.save();
  ctx.translate(dx, dy); ctx.scale(k, k);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(fastView.bmp, 0, 0, v0.cw, v0.ch);
  ctx.restore();
  drawOverlays();
}
function pushViewHistory() {
  const top = viewStack[viewStack.length - 1];
  const cur = S.view;
  if (top && Math.abs(top.tx - cur.tx) < 0.01 && Math.abs(top.ty - cur.ty) < 0.01 && Math.abs(top.scale - cur.scale) < 1e-9) return;
  viewStack.push({ tx: cur.tx, ty: cur.ty, scale: cur.scale });
  if (viewStack.length > 30) viewStack.shift();
}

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
  const grow = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const e of S.entities) {
    if (!isVisible(e) || e.type === 'xline') continue; // 무한 보조선은 전체 맞춤에서 제외
    const b = entBB(e);
    if (!b) continue;
    grow(b.x0, b.y0); grow(b.x1, b.y1);
  }
  if (S.compare && S.compare.rev2Entities) {
    for (const e of S.compare.rev2Entities) { const b = entBB(e); if (b) { grow(b.x0, b.y0); grow(b.x1, b.y1); } }
  }
  if (S.underlay && S.underlay.visible !== false) {
    for (const p of underlayCorners()) grow(p.x, p.y);
  }
  if (!Number.isFinite(x0)) return null;
  return { x0, y0, x1, y1 };
}
function fitView() {
  pushViewHistory();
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
  pushViewHistory();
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
const effLw = (e) => normLw(e.lw != null ? e.lw : ((layerOf(e.layer) || {}).lw != null ? layerOf(e.layer).lw : 0.25), 0.25);
const effLt = (e) => e.lt || ((layerOf(e.layer) || {}).lt) || 'solid';
const isVisible = (e) => { const L = layerOf(e.layer); return !L || (L.visible !== false && !L.frozen); };
const isLocked = (e) => { const L = layerOf(e.layer); return !!(L && (L.locked || L.frozen)); };
const entBB = (e) => (e && e.type === 'block') ? blockBBox(e) : ebbox(e);
spatial.setBBoxFn(entBB);
setPlotBBoxFn(entBB); // v4.0 플롯 렌더러 바운딩박스 공급
const selectedEntities = () => S.entities.filter(e => S.sel.has(e.id));
const DEFAULT_LAYER_COLORS = { '설비': '#5fe0b0', '문/창': '#5cc8ff', '가구': '#ffb38a', '냉매배관': '#ff9248', '덕트': '#63c7ff', '전기': '#ffd166', '위생': '#7dd3fc' };
function ensureLayer(name) {
  let L = S.layers.find(l => l.name === name);
  if (!L) {
    L = { name, color: DEFAULT_LAYER_COLORS[name] || '#5fe0b0', visible: true, locked: false, frozen: false, lt: 'solid', lw: 0.35 };
    S.layers.push(L);
    renderLayers();
  }
  return L;
}
function addEntity(e) {
  e.id = S.nextId++;
  if (e.color === undefined) e.color = null;
  if (e.lw === undefined) e.lw = null;
  S.entities.push(e);
  spatial.markDirty();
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
  let u = null;
  if (S.underlay) { const { img, ...meta } = S.underlay; u = meta; }
  return JSON.stringify({ name: S.name, entities: S.entities, layers: S.layers, currentLayer: S.currentLayer, dimTextH: S.dimTextH, textH: S.textH, wallHeight: S.wallHeight, dimStyle: S.dimStyle, blocks: getUserBlocks(), underlay: u, estimate: S.estimate, autoModels: autoModels });
}
const UNDO_LIMIT = 100;
function pushUndo() {
  S.undoStack.push(snapshot());
  if (S.undoStack.length > UNDO_LIMIT) S.undoStack.shift();
  S.redoStack.length = 0;
  updateHistoryButtons();
}
function applySnapshot(str) {
  const d = JSON.parse(str);
  const prevU = S.underlay;
  S.name = d.name; S.entities = d.entities; S.layers = d.layers; S.currentLayer = d.currentLayer;
  S.dimTextH = d.dimTextH || 180; S.textH = d.textH || 220; S.wallHeight = d.wallHeight || 2800;
  if (d.dimStyle) S.dimStyle = { arrow: 130, textH: 180, dec: 1, ...d.dimStyle };
  setUserBlocks(d.blocks || null);
  if (d.estimate && typeof d.estimate === 'object') S.estimate = { prices: { ...(d.estimate.prices || {}) }, rates: { ...(d.estimate.rates || {}) } };
  if (d.autoModels && typeof d.autoModels === 'object') autoModels = d.autoModels;
  if (d.underlay) {
    const img = prevU && prevU.img ? prevU.img : null;
    S.underlay = { ...d.underlay, img };
    if (!img) S.underlay = null;
  } else S.underlay = null;
  S.sel.clear(); inspOpen = false;
  S.nextId = S.entities.reduce((m, e) => Math.max(m, e.id || 0), 0) + 1;
  cmd.pts = []; cmd.result = null; hideMeasureHud();
  afterDocChange();
}
function undo() {
  if (S.compare) exitCompare(true);
  if (!S.undoStack.length) { toast('되돌릴 작업이 없습니다'); return; }
  S.redoStack.push(snapshot());
  applySnapshot(S.undoStack.pop());
  toast('실행취소');
  updateHistoryButtons();
}
function redo() {
  if (S.compare) exitCompare(true);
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
function normLayerObj(l) {
  return {
    name: String(l.name || '0'), color: (l.color || l.hex || '#e6edf7').toUpperCase(),
    visible: l.visible !== false, locked: !!l.locked, frozen: !!l.frozen,
    lt: (l.lt && LT_MAP[l.lt]) ? l.lt : 'solid', lw: normLw(l.lw, 0.25)
  };
}
function normalizeDoc(d) {
  setUserBlocks(d && d.blocks ? d.blocks : null);
  let layers = (d.layers && d.layers.length ? d.layers : DEFAULT_LAYERS()).map(normLayerObj);
  const seen = new Set();
  layers = layers.filter(l => { if (seen.has(l.name)) return false; seen.add(l.name); return true; });
  if (!layers.find(l => l.name === '0')) layers.unshift({ name: '0', color: '#E6EDF7', visible: true, locked: false, frozen: false, lt: 'solid', lw: 0.25 });
  const names = new Set(layers.map(l => l.name));
  const ents = (d.entities || []).filter(e => e && e.type).map(e => ({
    ...e, layer: names.has(e.layer) ? e.layer : '0',
    color: e.color ? String(e.color).toUpperCase() : null,
    lw: e.lw != null ? normLw(e.lw, 0.25) : null,
    lt: (e.lt && LT_MAP[e.lt]) ? e.lt : null
  })).filter(e => {
    if (e.type !== 'block') return true;
    const def = blockDef(e.name);
    if (!def) return false;
    e.x = Number(e.x) || 0; e.y = Number(e.y) || 0; e.rot = Number(e.rot) || 0;
    e.sx = Number.isFinite(e.sx) && e.sx !== 0 ? e.sx : 1; e.sy = Number.isFinite(e.sy) && e.sy !== 0 ? e.sy : 1;
    return true;
  });
  // 엔티티 id 정규화 — 불러온 도면(샘플·DXF·JSON)에도 반드시 고유 id 부여 (선택·편집 정확도)
  let maxId = 0;
  for (const e of ents) { const n = Number(e.id); if (Number.isFinite(n) && n > 0 && Number.isInteger(n)) { e.id = n; if (n > maxId) maxId = n; } else e.id = 0; }
  const usedIds = new Set();
  for (const e of ents) {
    if (e.id && usedIds.has(e.id)) e.id = 0;
    if (e.id) usedIds.add(e.id);
  }
  for (const e of ents) if (!e.id) { e.id = ++maxId; usedIds.add(e.id); }
  const sh = d.sheet && typeof d.sheet === 'object' ? { ...S.sheet, ...d.sheet } : S.sheet;
  const est = d.estimate && typeof d.estimate === 'object' ? { prices: { ...(d.estimate.prices || {}) }, rates: { ...(d.estimate.rates || {}) } } : { prices: {}, rates: {} };
  const ds = d.dimStyle && typeof d.dimStyle === 'object' ? { arrow: 130, textH: 180, dec: 1, ...d.dimStyle } : { ...S.dimStyle };
  return {
    name: d.name || '제목 없음', layers, entities: ents,
    currentLayer: names.has(d.currentLayer) ? d.currentLayer : '0',
    dimTextH: Number(d.dimTextH) || 180, textH: Number(d.textH) || 220, wallHeight: Number(d.wallHeight) || 2800,
    dimStyle: ds, sheet: sh, estimate: est, nextId: maxId + 1
  };
}
function setDoc(d, opts = {}) {
  S.nextId = 1;
  if (S.compare) exitCompare(true);
  const rawN = d && Array.isArray(d.entities) ? d.entities.length : 0;
  if (rawN > 4000 && !opts.sync) return setDocChunked(d, opts); // v3.1 대용량 비동기 최적화
  const nd = normalizeDoc(d);
  Object.assign(S, nd);
  if (nd.nextId) S.nextId = nd.nextId;
  if (!opts.keepUnderlay) S.underlay = null;
  S.sel.clear(); inspOpen = false; S.undoStack.length = 0; S.redoStack.length = 0;
  cmd = { tool: 'select', pts: [], result: null, hover: null };
  hideMeasureHud();
  if (opts.view && Number.isFinite(opts.view.scale) && opts.view.scale > 0) {
    afterDocChange(); updateHistoryButtons();
    S.view = { tx: opts.view.tx, ty: opts.view.ty, scale: opts.view.scale };
    if (mode3d) rebuild3D(true);
    invalidate();
  } else {
    afterDocChange(); updateHistoryButtons();
    fitView();
  }
  if (opts.toast) toast(opts.toast);
}

/* ── v3.1 대용량 도면 비동기 로딩: 정규화·공간 인덱스 빌드를 청크로 나눠 UI 프리징 방지 ── */
function showLoadOverlay(title, done, total, ratio) {
  const el = $('loadOverlay'); if (!el) return;
  el.hidden = false;
  $('loTitle').textContent = title || '도면 최적화 중…';
  $('loText').textContent = `${fmtNum(done || 0, 0)} / ${fmtNum(total || 0, 0)}`;
  const bar = $('loBar'); if (bar) bar.style.width = `${clamp(Math.round((ratio || 0) * 100), 0, 100)}%`;
}
function hideLoadOverlay() { const el = $('loadOverlay'); if (el) el.hidden = true; }
const tickUI = () => new Promise((r) => setTimeout(r, 0));

async function normalizeDocAsync(d, onProg) {
  setUserBlocks(d && d.blocks ? d.blocks : null);
  let layers = (d.layers && d.layers.length ? d.layers : DEFAULT_LAYERS()).map(normLayerObj);
  const seenL = new Set();
  layers = layers.filter(l => { if (seenL.has(l.name)) return false; seenL.add(l.name); return true; });
  if (!layers.find(l => l.name === '0')) layers.unshift({ name: '0', color: '#E6EDF7', visible: true, locked: false, frozen: false, lt: 'solid', lw: 0.25 });
  const names = new Set(layers.map(l => l.name));
  const src = d.entities || [];
  const ents = [];
  let maxId = 0;
  const usedIds = new Set();
  const CHUNK = 3000;
  for (let s = 0; s < src.length; s += CHUNK) {
    const end = Math.min(src.length, s + CHUNK);
    for (let i = s; i < end; i++) {
      const e = src[i];
      if (!e || !e.type) continue;
      const ne = {
        ...e, layer: names.has(e.layer) ? e.layer : '0',
        color: e.color ? String(e.color).toUpperCase() : null,
        lw: e.lw != null ? normLw(e.lw, 0.25) : null,
        lt: (e.lt && LT_MAP[e.lt]) ? e.lt : null
      };
      if (ne.type === 'block') {
        const def = blockDef(ne.name);
        if (!def) continue;
        ne.x = Number(ne.x) || 0; ne.y = Number(ne.y) || 0; ne.rot = Number(ne.rot) || 0;
        ne.sx = Number.isFinite(ne.sx) && ne.sx !== 0 ? ne.sx : 1; ne.sy = Number.isFinite(ne.sy) && ne.sy !== 0 ? ne.sy : 1;
      }
      // id 정규화
      const n = Number(ne.id);
      if (Number.isFinite(n) && n > 0 && Number.isInteger(n) && !usedIds.has(n)) { ne.id = n; usedIds.add(n); if (n > maxId) maxId = n; }
      else ne.id = 0;
      ents.push(ne);
    }
    if (onProg) onProg(end, src.length, end / Math.max(1, src.length) * 0.35);
    await tickUI();
  }
  for (const e of ents) if (!e.id) { e.id = ++maxId; usedIds.add(e.id); }
  const sh = d.sheet && typeof d.sheet === 'object' ? { ...S.sheet, ...d.sheet } : S.sheet;
  const est = d.estimate && typeof d.estimate === 'object' ? { prices: { ...(d.estimate.prices || {}) }, rates: { ...(d.estimate.rates || {}) } } : { prices: {}, rates: {} };
  const ds = d.dimStyle && typeof d.dimStyle === 'object' ? { arrow: 130, textH: 180, dec: 1, ...d.dimStyle } : { ...S.dimStyle };
  return {
    name: d.name || '제목 없음', layers, entities: ents,
    currentLayer: names.has(d.currentLayer) ? d.currentLayer : '0',
    dimTextH: Number(d.dimTextH) || 180, textH: Number(d.textH) || 220, wallHeight: Number(d.wallHeight) || 2800,
    dimStyle: ds, sheet: sh, estimate: est, nextId: maxId + 1
  };
}

async function setDocChunked(d, opts = {}) {
  const seq = ++loadSeq;
  const total = (d.entities || []).length;
  const t0 = performance.now();
  showLoadOverlay('도면 최적화 중…', 0, total, 0);
  await tickUI();
  let nd;
  try {
    nd = await normalizeDocAsync(d, (done, tot, r) => { if (seq === loadSeq) showLoadOverlay('도면 최적화 중…', done, tot, r); });
    if (seq !== loadSeq) return null;
    S.nextId = 1;
    Object.assign(S, nd);
    if (nd.nextId) S.nextId = nd.nextId;
    if (!opts.keepUnderlay) S.underlay = null;
    S.sel.clear(); inspOpen = false; S.undoStack.length = 0; S.redoStack.length = 0;
    cmd = { tool: 'select', pts: [], result: null, hover: null };
    hideMeasureHud();
    // 공간 인덱스 청크 빌드 (진행률 35% → 100%)
    spatial.markDirty();
    await spatial.buildAsync(S.entities, (done, tot, r) => {
      if (seq === loadSeq) showLoadOverlay('공간 인덱스 구축 중…', done, tot, 0.35 + r * 0.65);
    });
    if (seq !== loadSeq) return null;
    afterDocChange(); updateHistoryButtons();
    if (opts.view && Number.isFinite(opts.view.scale) && opts.view.scale > 0) S.view = { tx: opts.view.tx, ty: opts.view.ty, scale: opts.view.scale };
    else fitView();
    hideLoadOverlay();
    const ms = Math.round(performance.now() - t0);
    if (opts.toast) toast(opts.toast);
    else toast(`대용량 도면 ${fmtNum(S.entities.length, 0)}개 · ⚡ 고속모드 최적화 ${ms}ms`);
    return S.entities.length;
  } catch (err) {
    hideLoadOverlay();
    console.error(err);
    toast('대용량 도면 처리 실패: ' + (err && err.message ? err.message : err));
    return null;
  }
}
function afterDocChange() {
  spatial.markDirty();
  updatePerfBadge();
  updateDocName(); renderLayers(); renderInspector(); updateStatusLayerChip(); updateToolButtons(); updatePrompt(); updateHistoryButtons();
  renderBlockGrid(); renderQty(); updateUnderlayUI();
  if (!$('estimateDrawer').hidden) renderEstimate();
  if (!$('mepPanel').hidden) renderMepPanel();
  if (mode3d) rebuild3D(true);
  invalidate();
}
function updateDocName() { $('docName').textContent = S.name || '제목 없음'; }
function updatePerfBadge() {
  const el = $('perfBadge'); if (!el) return;
  const n = S.entities.length;
  el.hidden = n === 0;
  if (!n) return;
  const fast = n >= 2000;
  el.textContent = fast ? `${fmtNum(n, 0)}개 · ⚡ 고속모드` : `${fmtNum(n, 0)}개`;
  el.classList.toggle('fast', fast);
  el.title = fast ? 'v3.1 최적화: 공간 인덱스 + 뷰포트 컬링 + LOD + 패닝 비트맵 캐시' : '도면 엔티티 수';
}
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
function drawEntity(e, preview, colOverride, g, v, lwAdd, lwMul, lod) {
  g = g || ctx; v = v || S.view;
  if (e.type === 'block') {
    const parts = blockWorldEntities(e);
    for (const p of parts) drawEntity(p, preview, colOverride, g, v, lwAdd, lwMul, lod);
    return;
  }
  const col = colOverride || effColor(e);
  const lw = Math.max(0.8, lwToPx(effLw(e)) + (lwAdd || 0)) * (lwMul || 1);
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  if (e.type !== 'xline') g.setLineDash(ltDash(effLt(e), v.scale)); // v4.0 선종류(실선·점선·중심선·은선)
  const kind = layerKind(e.layer);

  // ── v3.1 LOD: 화면상 초소형 도형은 스킵, 초소형 문자·해칭은 생략 (줌인 시 즉시 복원) ──
  if (lod) {
    const bb = spatial.bb(e);
    if (bb) {
      const scr = Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0) * v.scale;
      if (scr < LOD.tiny && e.type !== 'point' && e.type !== 'xline') return;
      if (scr < LOD.text && (e.type === 'text' || e.type === 'hatch')) return;
    }
  }

  if (e.type === 'line') {
    const a = w2sV(e.x1, e.y1, v), b = w2sV(e.x2, e.y2, v);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  } else if (e.type === 'xline') {
    // 무한 기준선 — 현재 뷰포트 양끝으로 잘라 그리기
    const a = rad(e.ang || 0), dx = Math.cos(a), dy = Math.sin(a);
    const wx0 = (0 - v.tx) / v.scale, wx1 = (CW - v.tx) / v.scale;
    const wyT = v.ty / v.scale, wyB = (v.ty - CH) / v.scale;
    let p1, p2;
    if (Math.abs(dy) < 1e-9) { p1 = { x: wx0, y: e.y }; p2 = { x: wx1, y: e.y }; }
    else if (Math.abs(dx) < 1e-9) { p1 = { x: e.x, y: wyB }; p2 = { x: e.x, y: wyT }; }
    else {
      const L = Math.hypot(wx1 - wx0, wyT - wyB) * 2 + Math.abs(e.x) + Math.abs(e.y) + 10;
      p1 = { x: e.x - dx * L, y: e.y - dy * L }; p2 = { x: e.x + dx * L, y: e.y + dy * L };
    }
    const s1 = w2sV(p1.x, p1.y, v), s2 = w2sV(p2.x, p2.y, v);
    g.save(); g.setLineDash([10, 5]); g.lineWidth = Math.max(0.8, lw * 0.8);
    g.beginPath(); g.moveTo(s1[0], s1[1]); g.lineTo(s2[0], s2[1]); g.stroke(); g.restore();
  } else if (e.type === 'point') {
    const s = w2sV(e.x, e.y, v);
    g.beginPath(); g.arc(s[0], s[1], 2.6, 0, Math.PI * 2); g.fillStyle = col; g.fill();
    g.beginPath(); g.moveTo(s[0] - 6, s[1]); g.lineTo(s[0] + 6, s[1]); g.moveTo(s[0], s[1] - 6); g.lineTo(s[0], s[1] + 6); g.stroke();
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
    if (e.closed && (kind === 'equip' || kind === 'opening' || kind === 'furniture')) {
      g.save(); g.globalAlpha = kind === 'equip' ? 0.09 : 0.1; g.fillStyle = col; g.fill(); g.restore();
    }
    g.stroke();
  } else if (e.type === 'circle') {
    const c = w2sV(e.cx, e.cy, v), rs = e.r * v.scale;
    if (rs < 0.4) return;
    g.beginPath(); g.arc(c[0], c[1], rs, 0, Math.PI * 2);
    if (kind === 'equip' || kind === 'furniture') { g.save(); g.globalAlpha = 0.09; g.fillStyle = col; g.fill(); g.restore(); }
    g.stroke();
  } else if (e.type === 'arc') {
    const c = w2sV(e.cx, e.cy, v), rs = e.r * v.scale;
    if (rs < 0.4) return;
    g.beginPath(); g.arc(c[0], c[1], rs, -rad(e.a0), -rad(e.a1), true); g.stroke();
  } else if (e.type === 'text') {
    const size = (e.h || 150) * v.scale;
    if (size < (lod ? LOD.text : 1.0)) return;
    const s = w2sV(e.x, e.y, v);
    const lines = String(e.text == null ? '' : e.text).split('\n');
    g.save(); g.translate(s[0], s[1]); g.rotate(-rad(e.rot || 0));
    g.font = `600 ${size}px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif`;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = col;
    g.setLineDash([]);
    for (let li = 0; li < lines.length; li++) g.fillText(lines[li], 0, li * size * 1.45); // MT 멀티라인
    g.restore();
  } else if (e.type === 'hatch') {
    drawHatchEntity(g, e, col, v, lw);
  } else if (e.type === 'dim') {
    drawDim(g, e, col, v, preview);
  }
}

/* ── 해칭(벡터 패턴) 렌더 ── */
function hatchSegsCached(e) {
  let segs = hatchCache.get(e);
  if (!segs) { segs = hatchSegments(e); hatchCache.set(e, segs); }
  return segs;
}
function drawHatchEntity(g, e, col, v, lw) {
  const segs = hatchSegsCached(e);
  if (!segs.length) return;
  g.save();
  g.setLineDash([]);
  g.strokeStyle = col; g.fillStyle = col;
  g.lineWidth = Math.max(0.55, (lw || 1) * 0.7); g.lineCap = 'butt';
  g.beginPath();
  for (const s of segs) {
    if (s.k !== 'seg') continue;
    const a = w2sV(s.x1, s.y1, v), b = w2sV(s.x2, s.y2, v);
    g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
  }
  g.stroke();
  for (const s of segs) {
    if (s.k === 'dot') {
      const c = w2sV(s.x, s.y, v); const rs = Math.max(0.8, s.r * v.scale);
      g.beginPath(); g.arc(c[0], c[1], rs, 0, Math.PI * 2); g.fill();
    } else if (s.k === 'tri') {
      const pts = [0, 120, 240].map(d => {
        const a = s.a + d * Math.PI / 180;
        return w2sV(s.x + Math.cos(a) * s.s, s.y + Math.sin(a) * s.s, v);
      });
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.lineTo(pts[2][0], pts[2][1]); g.closePath(); g.fill();
    }
  }
  g.restore();
}

/* ── 비교 모드(Rev1 vs Rev2) 오버레이 렌더 ── */
function drawCompareView() {
  const c = S.compare; if (!c) return;
  const g = ctx, v = S.view;
  for (const e of c.same) drawEntity(e, false, 'rgba(150,164,188,0.32)', g, v, -0.5);
  for (const e of c.removed) drawEntity(e, false, '#ff5b5b', g, v, 1.0, 1.3);
  for (const ch of c.changed) drawEntity(ch.from, false, 'rgba(255,210,74,0.36)', g, v, 0.0);
  for (const ch of c.changed) drawEntity(ch.to, false, '#ffd24a', g, v, 1.0, 1.35);
  for (const e of c.added) drawEntity(e, false, '#48e09e', g, v, 1.0, 1.35);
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
  if (e.dimType && e.dimType !== 'linear' && e.dimType !== 'aligned') return drawAdvDim(g, e, col, v, previewMode); // v4.0 반지름·지름·각도·지시선
  const dg = dimGeom(e);
  const st = dimStyle();
  const h = e.h || st.textH || S.dimTextH;
  const lw = Math.max(0.8, lwToPx(effLw(e)));
  g.save(); g.setLineDash([]);
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  const al = Math.max(8, st.arrow || h * 0.72), aw = al * 0.32, gap = h * 0.3, ext = h * 1.25;
  const dirx = dg.nx * dg.sign, diry = dg.ny * dg.sign;
  const absOff = Math.abs(e.off || 0);
  // 치수 보조선 — v4.0: 실제 측정점(dg.p1·p2)에서 치수선 끝까지
  if (absOff > gap) {
    for (let k = 0; k < 2; k++) {
      const p = k === 0 ? dg.p1 : dg.p2;
      const d = k === 0 ? dg.d1 : dg.d2;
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
  if (size < 3) { g.restore(); return; }
  const val = e.text != null && e.text !== '' ? String(e.text) : fmtDimVal(dg.len, st.dec);
  const ts = w2sV(dg.tp.x, dg.tp.y, v);
  g.save(); g.translate(ts[0], ts[1]); g.rotate(-rad(dg.angDeg));
  g.font = `700 ${size}px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const tw = g.measureText(val).width;
  if (!previewMode) { g.fillStyle = 'rgba(16,20,28,0.86)'; g.fillRect(-tw / 2 - size * 0.18, -size * 0.86, tw + size * 0.36, size); }
  g.fillStyle = col; g.fillText(val, 0, 0);
  g.restore();
  g.restore();
}

/* v4.0 치수 스타일 (화살표·문자 크기·소수점 자릿수) */
function dimStyle() {
  const d = S.dimStyle || (S.dimStyle = { arrow: 130, textH: 180, dec: 1 });
  return { arrow: Number(d.arrow) || 130, textH: Number(d.textH) || 180, dec: d.dec == null ? 1 : d.dec };
}

/* v4.0 고급 치수 — 반지름·지름·각도·지시선 (dimx.js 프리미티브 렌더) */
function drawAdvDim(g, e, col, v, previewMode) {
  const { prims } = advDimPrims(e, dimStyle());
  const lw = Math.max(0.8, lwToPx(effLw(e)));
  g.save(); g.setLineDash([]);
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const p of prims) {
    if (p.k === 'line') {
      const a = w2sV(p.x1, p.y1, v), b = w2sV(p.x2, p.y2, v);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    } else if (p.k === 'arc') {
      const c = w2sV(p.cx, p.cy, v); const sw = norm360(p.a1 - p.a0) || 360;
      g.beginPath(); g.arc(c[0], c[1], Math.max(0.5, p.r * v.scale), -rad(p.a0), -rad(p.a0 + sw), true); g.stroke();
    } else if (p.k === 'arrow') {
      const tip = w2sV(p.x, p.y, v);
      const bx = p.x + p.dx * p.len, by = p.y + p.dy * p.len, w = p.len * 0.33;
      const a = w2sV(bx - p.dy * w, by + p.dx * w, v), b = w2sV(bx + p.dy * w, by - p.dx * w, v);
      g.beginPath(); g.moveTo(tip[0], tip[1]); g.lineTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.closePath();
      g.fillStyle = col; g.fill();
    } else if (p.k === 'text') {
      const size = p.h * v.scale; if (size < 2.5) continue;
      const s = w2sV(p.x, p.y, v);
      g.save(); g.translate(s[0], s[1]); g.rotate(-rad(p.ang || 0));
      g.font = `700 ${size}px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif`;
      g.textAlign = p.align === 'left' ? 'left' : 'center'; g.textBaseline = 'alphabetic';
      const tw = g.measureText(p.text).width;
      if (!previewMode) {
        g.fillStyle = 'rgba(16,20,28,0.86)';
        const bx = p.align === 'left' ? -size * 0.1 : -tw / 2 - size * 0.18;
        g.fillRect(bx, -size * 0.86, tw + size * 0.36, size);
      }
      g.fillStyle = col; g.fillText(p.text, 0, 0);
      g.restore();
    }
  }
  g.restore();
}

/* ───────────────────── 밑그림(사진·PDF) 배경 레이어 ───────────────────── */
function underlayCorners() {
  const u = S.underlay;
  if (!u) return [];
  const r = rad(u.rot || 0), c = Math.cos(r), s = Math.sin(r);
  const hw = u.w / 2, hh = u.h / 2;
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => ({ x: u.x + x * c - y * s, y: u.y + x * s + y * c }));
}
function drawUnderlay() {
  const u = S.underlay;
  if (!u || u.visible === false || !u.img) return;
  const v = S.view;
  const c = w2s(u.x, u.y);
  ctx.save();
  ctx.globalAlpha = clamp(u.opacity == null ? 0.55 : u.opacity, 0.05, 1);
  ctx.translate(c[0], c[1]); ctx.rotate(-rad(u.rot || 0));
  const w = u.w * v.scale, h = u.h * v.scale;
  try { ctx.imageSmoothingEnabled = true; ctx.drawImage(u.img, -w / 2, -h / 2, w, h); } catch (e) { /* 노드 캔버스 등 */ }
  ctx.restore();
  // 외곽선 + 코너 핸들
  const cs = underlayCorners().map(p => w2s(p.x, p.y));
  if (cs.length) {
    const moving = cmd.tool === 'umove';
    ctx.save();
    ctx.strokeStyle = moving ? 'rgba(77,163,255,0.95)' : 'rgba(77,163,255,0.6)';
    ctx.lineWidth = moving ? 2 : 1.2;
    ctx.setLineDash(moving ? [] : [6, 4]);
    ctx.beginPath(); cs.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.stroke();
    ctx.setLineDash([]);
    if (moving) {
      for (const p of cs) { ctx.fillStyle = '#0f1522'; ctx.strokeStyle = '#7cc0ff'; ctx.lineWidth = 1.6; ctx.fillRect(p[0] - 4, p[1] - 4, 8, 8); ctx.strokeRect(p[0] - 4, p[1] - 4, 8, 8); }
    }
    ctx.restore();
    if (moving) labelBox(ctx, c[0], c[1], '밑그림 이동 — 드래그 · Esc=끝', 'rgba(15,20,32,0.94)', '#9fd0ff', 'center');
  }
}

function draw() {
  if (mode3d) return;
  if (fastView.active) return drawFast();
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

  // ── 밑그림 배경 레이어 ──
  drawUnderlay();

  // ── 엔티티 ──
  if (S.compare) {
    drawCompareView();
  } else {
  // ── v3.1 뷰포트 컬링: 공간 인덱스로 현재 화면과 겹치는 객체만 렌더 ──
  spatial.ensure(S.entities);
  const padW = 32 / v.scale;
  const vx0 = Math.min(tl.x, br.x) - padW, vx1 = Math.max(tl.x, br.x) + padW;
  const vy0 = Math.min(tl.y, br.y) - padW, vy1 = Math.max(tl.y, br.y) + padW;
  const cand = spatial.query(vx0, vy0, vx1, vy1);
  const fullScan = cand.length >= S.entities.length;
  for (let ci = 0; ci < cand.length; ci++) {
    const e = S.entities[cand[ci]];
    if (!e || !isVisible(e)) continue;
    if (!fullScan) {
      const b = spatial.bb(e);
      if (b && (b.x1 < vx0 || b.x0 > vx1 || b.y1 < vy0 || b.y0 > vy1)) continue;
    }
    drawEntity(e, false, null, ctx, v, 0, 1, true);
  }

  // ── 선택 강조 (v4.0: 롱프레스 이동 중에는 황금빛 하이라이트) ──
  if (S.sel.size) {
    const selList = selectedEntities();
    const dragOn = !!(cmd.drag && cmd.drag.active);
    ctx.save(); ctx.shadowColor = dragOn ? 'rgba(255,210,122,0.95)' : 'rgba(77,163,255,0.85)'; ctx.shadowBlur = dragOn ? 14 : 9;
    for (const e of selList) { if (!isVisible(e)) continue; drawEntity(e, false, dragOn ? '#ffd27a' : '#66b7ff'); }
    ctx.restore();
    if (dragOn) {
      // 반투명 황금빛 프리뷰 외곽
      for (const e of selList) {
        if (!isVisible(e)) continue;
        const b = entBB(e); if (!b) continue;
        const a = w2s(b.x0, b.y1), c2 = w2s(b.x1, b.y0);
        ctx.save(); ctx.strokeStyle = 'rgba(255,210,122,0.75)'; ctx.lineWidth = 1.2; ctx.setLineDash([6, 4]);
        ctx.strokeRect(a[0] - 3, a[1] - 3, Math.max(6, c2[0] - a[0] + 6), Math.max(6, c2[1] - a[1] + 6)); ctx.restore();
      }
    } else {
      for (const e of selList) {
        if (!isVisible(e)) continue;
        for (const p of gripPoints(e)) {
          const s = w2s(p.x, p.y);
          ctx.fillStyle = '#0f1522'; ctx.strokeStyle = '#7cc0ff'; ctx.lineWidth = 1.5;
          ctx.fillRect(s[0] - 3.5, s[1] - 3.5, 7, 7); ctx.strokeRect(s[0] - 3.5, s[1] - 3.5, 7, 7);
        }
      }
    }
  }
  }

  drawOverlays();
}

function gripPoints(e) {
  if (e.type === 'block') return [{ x: e.x, y: e.y }];
  if (e.type === 'hatch') return (e.pts || []).map(p => ({ x: p.x, y: p.y }));
  if (e.type === 'line') return [{ x: e.x1, y: e.y1 }, { x: (e.x1 + e.x2) / 2, y: (e.y1 + e.y2) / 2 }, { x: e.x2, y: e.y2 }];
  if (e.type === 'poly') return e.pts.map(p => ({ x: p.x, y: p.y }));
  if (e.type === 'circle') return [{ x: e.cx, y: e.cy }, { x: e.cx + e.r, y: e.cy }, { x: e.cx - e.r, y: e.cy }, { x: e.cx, y: e.cy + e.r }, { x: e.cx, y: e.cy - e.r }];
  if (e.type === 'arc') {
    const mid = (e.a0 + (((e.a1 - e.a0 + 360) % 360) || 360) / 2) * Math.PI / 180;
    return [{ x: e.cx, y: e.cy }, { x: e.cx + e.r * Math.cos(rad(e.a0)), y: e.cy + e.r * Math.sin(rad(e.a0)) }, { x: e.cx + e.r * Math.cos(rad(e.a1)), y: e.cy + e.r * Math.sin(rad(e.a1)) }, { x: e.cx + e.r * Math.cos(mid), y: e.cy + e.r * Math.sin(mid) }];
  }
  if (e.type === 'text') return [{ x: e.x, y: e.y }];
  if (e.type === 'dim') {
    if (e.dimType === 'radius' || e.dimType === 'diameter') { const a = rad(e.ang || 0); return [{ x: e.cx, y: e.cy }, { x: e.cx + e.r * Math.cos(a), y: e.cy + e.r * Math.sin(a) }]; }
    if (e.dimType === 'angular') return [{ x: e.cx, y: e.cy }, { x: e.x1, y: e.y1 }, { x: e.x2, y: e.y2 }];
    if (e.dimType === 'leader') return [{ x: e.x1, y: e.y1 }, { x: e.x2, y: e.y2 }];
    const dg = dimGeom(e); return [{ x: dg.p1.x, y: dg.p1.y }, { x: dg.p2.x, y: dg.p2.y }, { x: dg.d1.x, y: dg.d1.y }, { x: dg.d2.x, y: dg.d2.y }];
  }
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

  // ── 드래그 선택 박스 (v4.0: 좌→우 파란 윈도우 / 우→좌 초록 크로싱) ──
  if (gesture && gesture.type === 'tap' && gesture.box) {
    const b = gesture.box;
    const x = Math.min(b.x0, b.x1), y = Math.min(b.y0, b.y1), w = Math.abs(b.x1 - b.x0), h = Math.abs(b.y1 - b.y0);
    const isWin = b.x1 >= b.x0; // 좌→우 = 윈도우(완전 포함)
    if (isWin) {
      g.fillStyle = 'rgba(77,163,255,0.16)'; g.strokeStyle = '#4da3ff'; g.lineWidth = 1.4; g.setLineDash([]);
    } else {
      g.fillStyle = 'rgba(79,209,161,0.16)'; g.strokeStyle = '#4fd1a1'; g.lineWidth = 1.4; g.setLineDash([8, 5]);
    }
    g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); g.setLineDash([]);
    labelBox(g, x + w / 2, y - 4, isWin ? '윈도우 선택 — 완전히 포함된 객체' : '크로싱 선택 — 걸친 객체 포함', isWin ? 'rgba(13,25,40,0.95)' : 'rgba(13,25,23,0.95)', isWin ? '#9fd0ff' : '#a7f3d0', 'center');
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
    } else if (t === 'dim' || t === 'dimaligned') {
      if (cmd.pts.length === 1) strokeSegPts(g, cmd.pts[0], c, GOLD, [7, 5], 1.5);
      else if (cmd.pts.length === 2) {
        const [a, b] = cmd.pts;
        let tmp;
        if (t === 'dim') tmp = makeLinearDim(a, b, c, GOLD, true);
        else {
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          const off = (c.x - a.x) * (-dy / len) + (c.y - a.y) * (dx / len);
          tmp = { type: 'dim', dimType: 'aligned', layer: S.currentLayer, color: GOLD, lw: null, x1: a.x, y1: a.y, x2: b.x, y2: b.y, off, text: null, h: null };
        }
        if (tmp) drawDim(g, tmp, GOLD, v, true);
      }
    } else if (t === 'dimradius' || t === 'dimdiameter') {
      const tgt = cmd.dimTarget ? S.entities.find(e => e.id === cmd.dimTarget) : null;
      if (tgt) {
        const ang = deg(Math.atan2(c.y - tgt.cy, c.x - tgt.cx));
        const tmp = { type: 'dim', dimType: t === 'dimradius' ? 'radius' : 'diameter', layer: S.currentLayer, color: GOLD, lw: null, cx: tgt.cx, cy: tgt.cy, r: tgt.r, ang, text: null, h: null };
        drawAdvDim(g, tmp, GOLD, v, true);
        labelBox(g, ...w2s(c.x, c.y), t === 'dimradius' ? '반지름 치수 — 위치 클릭' : '지름 치수 — 위치 클릭', null, null, null, 20);
      } else {
        const tol = (IS_TOUCH ? 18 : 10) / v.scale;
        const hit = hitCircleOrArc(c.x, c.y, tol);
        if (hit) drawEntity(hit, true, 'rgba(240,196,108,0.95)');
      }
    } else if (t === 'dimangular') {
      for (const p of cmd.pts) { const sp = w2s(p.x, p.y); g.save(); g.fillStyle = GOLD; g.beginPath(); g.arc(sp[0], sp[1], 3.5, 0, Math.PI * 2); g.fill(); g.restore(); }
      if (cmd.pts.length === 1) strokeSegPts(g, cmd.pts[0], c, GOLD, [7, 5], 1.4);
      else if (cmd.pts.length === 2) strokeSegPts(g, cmd.pts[0], c, GOLD, [7, 5], 1.4);
      else if (cmd.pts.length === 3) {
        const [vx, p1, p2] = cmd.pts; const rr = Math.hypot(c.x - vx.x, c.y - vx.y);
        const tmp = { type: 'dim', dimType: 'angular', layer: S.currentLayer, color: GOLD, lw: null, cx: vx.x, cy: vx.y, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, rr, text: null, h: null };
        drawAdvDim(g, tmp, GOLD, v, true);
      }
    } else if (t === 'leader') {
      if (cmd.pts.length === 1) {
        strokeSegPts(g, cmd.pts[0], c, GOLD, [7, 5], 1.5);
        const dx = c.x - cmd.pts[0].x, dy = c.y - cmd.pts[0].y, L = Math.hypot(dx, dy) || 1;
        const tip = w2sV(cmd.pts[0].x, cmd.pts[0].y, v), base = w2sV(cmd.pts[0].x + dx / L * 120, cmd.pts[0].y + dy / L * 120, v);
        g.save(); g.fillStyle = GOLD; g.beginPath(); g.arc(tip[0], tip[1], 4, 0, Math.PI * 2); g.fill(); g.restore();
        void base;
      }
    } else if (t === 'stretch' && cmd.pts.length === 1) {
      const base = cmd.pts[0];
      strokeSegPts(g, base, c, GOLD, [7, 5], 1.5);
      const box = S.selBox;
      if (box) { const a = w2s(box.x0, box.y1), b2 = w2s(box.x1, box.y0); g.save(); g.strokeStyle = 'rgba(240,196,108,0.7)'; g.setLineDash([5, 4]); g.strokeRect(a[0], a[1], b2[0] - a[0], b2[1] - a[1]); g.restore(); }
      for (const e of selectedEntities()) { if (!isVisible(e) || isLocked(e)) continue; const cp = JSON.parse(JSON.stringify(e)); stretchEntity(cp, box || entBB(e) || { x0: 0, y0: 0, x1: 0, y1: 0 }, c.x - base.x, c.y - base.y); drawEntity(cp, true, 'rgba(240,196,108,0.85)'); }
      labelBox(g, ...w2s(c.x, c.y), `신축 ΔX ${fmtSigned(c.x - base.x)} ΔY ${fmtSigned(c.y - base.y)}`, null, null, null, 20);
    } else if (t === 'break') {
      if (cmd.pts.length === 1) {
        strokeSegPts(g, cmd.pts[0], c, '#ff8a8a', [6, 4], 1.6);
        labelBox(g, ...w2s(c.x, c.y), '끊을 두 번째 점을 탭하세요', 'rgba(40,16,16,0.95)', '#ffb3b3', null, 20);
      } else {
        const tol = (IS_TOUCH ? 18 : 10) / v.scale;
        const hit = hitTest(c.x, c.y, tol);
        if (hit && ['line', 'arc', 'circle', 'poly'].includes(hit.type)) drawEntity(hit, true, 'rgba(255,138,138,0.95)');
      }
    } else if (t === 'align') {
      for (const p of cmd.pts) { const sp = w2s(p.x, p.y); g.save(); g.fillStyle = GOLD; g.beginPath(); g.arc(sp[0], sp[1], 3.5, 0, Math.PI * 2); g.fill(); g.restore(); }
      if (cmd.pts.length === 1) strokeSegPts(g, cmd.pts[0], c, GOLD, [7, 5], 1.4);
      else if (cmd.pts.length === 2) {
        const [s1, d1] = cmd.pts; const ddx = d1.x - s1.x, ddy = d1.y - s1.y;
        for (const e of selectedEntities()) { if (!isVisible(e) || isLocked(e)) continue; const cp = JSON.parse(JSON.stringify(e)); translateEntity(cp, ddx, ddy); drawEntity(cp, true, 'rgba(240,196,108,0.85)'); }
      } else if (cmd.pts.length === 3) strokeSegPts(g, cmd.pts[2], c, GOLD, [7, 5], 1.4);
    } else if (t === 'mtext') {
      labelBox(g, ...w2s(c.x, c.y), '멀티라인 텍스트 — 위치 클릭', null, null, null, 20);
    } else if (t === 'tableplace' && cmd.tableEnts) {
      for (const e of cmd.tableEnts) { const cp = JSON.parse(JSON.stringify(e)); translateEntity(cp, c.x, c.y); drawEntity(cp, true, 'rgba(240,196,108,0.9)'); }
      labelBox(g, ...w2s(c.x, c.y), '표 삽입 위치 클릭', null, null, null, 20);
    } else if (t === 'insert' && cmd.ins) {
      const def = blockDef(cmd.ins.name);
      if (def) {
        drawEntity({ type: 'block', name: cmd.ins.name, layer: def.layer || S.currentLayer, color: null, lw: null, x: c.x, y: c.y, rot: cmd.ins.rot || 0, sx: cmd.ins.sx || 1, sy: cmd.ins.sy || 1 }, true, 'rgba(240,196,108,0.95)');
        labelBox(g, ...w2s(c.x, c.y), `${def.name} · ${Math.round(cmd.ins.rot || 0)}° · ${cmd.ins.sx || 1}×${cmd.ins.sy || 1}`, null, null, null, 20);
      }
    } else if (t === 'plotwin') {
      if (cmd.pts.length === 1) {
        const a = w2s(cmd.pts[0].x, cmd.pts[0].y), b2 = w2s(c.x, c.y);
        g.save(); g.strokeStyle = '#f0c46c'; g.setLineDash([7, 4]); g.lineWidth = 1.6; g.fillStyle = 'rgba(240,196,108,0.08)';
        g.fillRect(Math.min(a[0], b2[0]), Math.min(a[1], b2[1]), Math.abs(b2[0] - a[0]), Math.abs(b2[1] - a[1])); g.strokeRect(Math.min(a[0], b2[0]), Math.min(a[1], b2[1]), Math.abs(b2[0] - a[0]), Math.abs(b2[1] - a[1])); g.restore();
        labelBox(g, ...w2s(c.x, c.y), '플롯 윈도우 — 반대쪽 모서리 클릭', null, null, null, 20);
      }
    } else if (t === 'dimcont') {
      const lp = cmd.contPt || (cmd.contBase ? { x: cmd.contBase.x2, y: cmd.contBase.ey2 != null ? cmd.contBase.ey2 : cmd.contBase.y2 } : null);
      if (lp && cmd.contBase) {
        const tmp = { type: 'dim', dimType: 'aligned', layer: S.currentLayer, color: GOLD, lw: null, x1: lp.x, y1: lp.y, x2: c.x, y2: c.y, off: cmd.contBase.off, text: null, h: null };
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
    } else if (t === 'offset') {
      const cp = cmd.cursor || c;
      const target = cmd.targetId ? S.entities.find(e => e.id === cmd.targetId) : null;
      if (target) {
        const dist = cmd.dist || S.offsetDist || 100;
        const ne = offsetEntity(target, cp, dist);
        if (ne) {
          ne.layer = target.layer; drawEntity(ne, true, 'rgba(240,196,108,0.92)');
          labelBox(g, ...w2s(cp.x, cp.y), `오프셋 ${fmtNum(dist, 0)} mm — 방향 클릭`, null, null, null, 20);
        }
      } else {
        const tol = (IS_TOUCH ? 18 : 11) / v.scale;
        const hit = hitTest(cp.x, cp.y, tol);
        if (hit) drawEntity(hit, true, 'rgba(240,196,108,0.95)');
      }
    } else if (t === 'trim') {
      const cp = cmd.cursor || c;
      const tol = (IS_TOUCH ? 18 : 10) / v.scale;
      const hit = hitTest(cp.x, cp.y, tol);
      if (hit && ['line', 'arc', 'circle'].includes(hit.type)) {
        const res = trimEntity(hit, cp, S.entities);
        if (res && res.pieces) {
          drawEntity(hit, true, 'rgba(120,200,255,0.55)');
          g.save(); g.strokeStyle = '#ff6b6b'; g.lineWidth = 4; g.lineCap = 'round'; g.setLineDash([9, 5]);
          const cut = res.cut;
          if (hit.type === 'line') {
            const a = w2s(cut.p0.x, cut.p0.y), b = w2s(cut.p1.x, cut.p1.y);
            g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
          } else {
            const st = w2s(hit.cx, hit.cy), sw = cut.s1 - cut.s0;
            const a0 = (hit.type === 'circle' ? 0 : hit.a0) + cut.s0;
            g.beginPath(); g.arc(st[0], st[1], hit.r * v.scale, -rad(a0), -rad(a0 + sw), true); g.stroke();
          }
          g.restore();
          labelBox(g, ...w2s(cp.x, cp.y), '이 구간을 자릅니다', 'rgba(40,16,16,0.95)', '#ffb3b3', null, 20);
        } else if (res && res.error === 'no-cross') {
          labelBox(g, ...w2s(cp.x, cp.y), '교차점 없음 — 자를 수 없음', 'rgba(40,16,16,0.95)', '#ffb3b3', null, 20);
        }
      }
    } else if (t === 'extend') {
      const cp = cmd.cursor || c;
      const tol = (IS_TOUCH ? 18 : 10) / v.scale;
      const hit = hitTest(cp.x, cp.y, tol);
      if (hit && hit.type === 'line') {
        const res = extendEntity(hit, cp, S.entities);
        if (res) {
          const endP = res.atEnd ? { x: hit.x2, y: hit.y2 } : { x: hit.x1, y: hit.y1 };
          strokeSegPts(g, endP, res.point, '#4fd1a1', [8, 5], 2);
          const s = w2s(res.point.x, res.point.y);
          g.save(); g.strokeStyle = '#4fd1a1'; g.lineWidth = 2; g.beginPath(); g.arc(s[0], s[1], 5, 0, Math.PI * 2); g.stroke(); g.restore();
          labelBox(g, ...w2s(cp.x, cp.y), `연장 +${fmtNum(res.added, 0)} mm`, 'rgba(13,25,23,0.95)', '#a7f3d0', null, 20);
        }
      }
    } else if (t === 'mirror' && cmd.pts.length === 1) {
      const cp = cmd.cursor || c;
      const a = cmd.pts[0];
      strokeSegPts(g, a, cp, '#7cc0ff', [8, 5], 1.6);
      const s0 = w2s(a.x, a.y), s1 = w2s(cp.x, cp.y);
      g.save(); g.fillStyle = '#7cc0ff'; g.beginPath(); g.arc(s0[0], s0[1], 3.5, 0, Math.PI * 2); g.fill(); g.restore();
      for (const e of selectedEntities()) drawEntity(mirrorEntity(e, a, cp), true, 'rgba(240,196,108,0.9)');
      labelBox(g, s1[0], s1[1], `${cmd.mirrorMove ? '대칭 이동' : '대칭 복사'} — 축 두 번째 점`, null, null, null, 20);
    } else if (t === 'block') {
      const def = BLOCK_MAP[cmd.block];
      if (def) {
        drawEntity({ type: 'block', name: def.id, layer: def.layer, color: null, lw: null, x: c.x, y: c.y, rot: S.blockRot || 0 }, true, 'rgba(240,196,108,0.95)');
        labelBox(g, ...w2s(c.x, c.y), `${def.name} · ${Math.round(S.blockRot || 0)}°`, null, null, null, 20);
      }
    } else if (t === 'polygon' && cmd.pts.length === 1 && cmd.sides) {
      const a = cmd.pts[0]; const r = Math.hypot(c.x - a.x, c.y - a.y); const n = clamp(Math.round(cmd.sides), 3, 64);
      const a0 = Math.atan2(c.y - a.y, c.x - a.x);
      g.save(); g.strokeStyle = GOLD; g.lineWidth = 1.5; g.setLineDash([7, 5]); g.beginPath();
      for (let i = 0; i <= n; i++) { const ang = a0 + i * Math.PI * 2 / n; const s = w2s(a.x + Math.cos(ang) * r, a.y + Math.sin(ang) * r); if (i === 0) g.moveTo(s[0], s[1]); else g.lineTo(s[0], s[1]); }
      g.stroke(); g.restore();
      labelBox(g, ...w2s(c.x, c.y), `정${n}각형 · R ${fmtNum(r, 1)} mm`, null, null, null, 20);
    } else if (t === 'ellipse' && cmd.pts.length === 1) {
      const a = cmd.pts[0];
      const rx = cmd.elRx != null ? cmd.elRx : (Math.abs(c.x - a.x) > 1e-6 ? Math.abs(c.x - a.x) : Math.hypot(c.x - a.x, c.y - a.y));
      const ry = cmd.elRx != null ? (Math.abs(c.y - a.y) > 1e-6 ? Math.abs(c.y - a.y) : Math.hypot(c.x - a.x, c.y - a.y)) : null;
      g.save(); g.strokeStyle = GOLD; g.lineWidth = 1.5; g.setLineDash([7, 5]); g.beginPath();
      const sc = w2s(a.x, a.y);
      g.ellipse(sc[0], sc[1], rx * v.scale, Math.max(0.5, (ry == null ? rx : ry) * v.scale), 0, 0, Math.PI * 2); g.stroke(); g.restore();
      labelBox(g, ...w2s(c.x, c.y), ry == null ? `가로 R ${fmtNum(rx, 1)} mm` : `타원 ${fmtNum(rx, 1)} × ${fmtNum(ry, 1)} mm`, null, null, null, 20);
    } else if (t === 'xline') {
      if (cmd.xlMode) {
        const y = w2s(c.x, c.y)[1], x = w2s(c.x, c.y)[0];
        g.save(); g.strokeStyle = 'rgba(240,196,108,0.8)'; g.lineWidth = 1.4; g.setLineDash([10, 5]); g.beginPath();
        if (cmd.xlMode === 'H') { g.moveTo(0, y); g.lineTo(CW, y); } else { g.moveTo(x, 0); g.lineTo(x, CH); }
        g.stroke(); g.restore();
      } else if (cmd.pts.length === 1) {
        const a = cmd.pts[0], s = w2s(a.x, a.y), e2 = w2s(c.x, c.y);
        const dx = c.x - a.x, dy = c.y - a.y, L = Math.hypot(dx, dy) || 1;
        const far = Math.max(CW, CH) * 2;
        g.save(); g.strokeStyle = 'rgba(240,196,108,0.8)'; g.lineWidth = 1.4; g.setLineDash([10, 5]); g.beginPath();
        g.moveTo(s[0] - dx / L * far, s[1] + dy / L * far); g.lineTo(s[0] + dx / L * far, s[1] - dy / L * far); g.stroke(); g.restore();
        labelBox(g, e2[0], e2[1], `보조선 ${norm360(deg(Math.atan2(dy, dx))).toFixed(1)}°`, null, null, null, 20);
      }
    } else if (t === 'scale' && cmd.pts.length === 1) {
      const a = cmd.pts[0];
      const k = Math.hypot(c.x - a.x, c.y - a.y) / (cmd.refLen || 1000);
      for (const e of selectedEntities()) { if (!isVisible(e) || isLocked(e)) continue; const cp = JSON.parse(JSON.stringify(e)); scaleEntity(cp, Math.max(k, 0.0001), a.x, a.y); drawEntity(cp, true, 'rgba(240,196,108,0.85)'); }
      labelBox(g, ...w2s(c.x, c.y), `축척 ${k.toFixed(3)}× (1000mm 기준)`, null, null, null, 20);
    } else if (t === 'calib') {
      const cp = cmd.cursor || c;
      if (cmd.pts.length === 1) strokeSegPts(g, cmd.pts[0], cp, ACCENT, [8, 5], 1.8);
      cmd.pts.forEach((pt, i) => {
        const s = w2s(pt.x, pt.y);
        g.save(); g.fillStyle = '#0d1d2b'; g.strokeStyle = ACCENT; g.lineWidth = 2; g.beginPath(); g.arc(s[0], s[1], 6, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
        labelBox(g, s[0], s[1], `기준점 ${i + 1}`, 'rgba(13,25,40,0.95)', '#9fd0ff', 'center', -14);
      });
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
    else if (cur.snap.type === 'int') { g.strokeStyle = '#ff9d5c'; g.beginPath(); g.moveTo(s[0] - 7, s[1] - 7); g.lineTo(s[0] + 7, s[1] + 7); g.moveTo(s[0] + 7, s[1] - 7); g.lineTo(s[0] - 7, s[1] + 7); g.lineWidth = 2.4; g.stroke(); g.strokeStyle = GOLD; g.lineWidth = 2; label = '× 교차점'; }
    else if (cur.snap.type === 'grid') { g.beginPath(); g.moveTo(s[0] - 4, s[1]); g.lineTo(s[0] + 4, s[1]); g.moveTo(s[0], s[1] - 4); g.lineTo(s[0], s[1] + 4); g.lineWidth = 1.4; g.stroke(); }
    else if (cur.snap.type === 'per') { g.strokeStyle = '#ff9d5c'; g.lineWidth = 2; g.beginPath(); g.moveTo(s[0] - 7, s[1] + 7); g.lineTo(s[0] - 7, s[1] - 7); g.lineTo(s[0] + 7, s[1] - 7); g.moveTo(s[0] - 7, s[1] + 1); g.lineTo(s[0] - 1, s[1] + 1); g.lineTo(s[0] - 1, s[1] - 7); g.stroke(); label = '⊥ 수직'; }
    else if (cur.snap.type === 'qua') { g.beginPath(); g.moveTo(s[0], s[1] - 7); g.lineTo(s[0] + 7, s[1]); g.lineTo(s[0], s[1] + 7); g.lineTo(s[0] - 7, s[1]); g.closePath(); g.fill(); g.stroke(); label = '◇ 사분점'; }
    else if (cur.snap.type === 'nea') { g.beginPath(); g.moveTo(s[0] - 6, s[1] - 6); g.lineTo(s[0] + 6, s[1] - 6); g.lineTo(s[0] - 6, s[1] + 6); g.lineTo(s[0] + 6, s[1] + 6); g.closePath(); g.fill(); g.stroke(); label = '⌁ 최근접'; }
    else if (cur.snap.type === 'tan') { g.beginPath(); g.arc(s[0], s[1], 7, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(s[0] - 7, s[1] + 7); g.lineTo(s[0] + 7, s[1] - 7); g.lineWidth = 2; g.stroke(); label = '◯ 접선'; }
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

  // ── v4.0 극좌표 추적(F10) 가이드 라인 ──
  if (cur && cur.polar != null && cur.polarAnchor) {
    const a = w2s(cur.polarAnchor.x, cur.polarAnchor.y), b2 = w2s(cur.x, cur.y);
    const dx = b2[0] - a[0], dy = b2[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const far = Math.max(CW, CH) * 1.5;
    g.save(); g.strokeStyle = 'rgba(79,209,161,0.85)'; g.lineWidth = 1.3; g.setLineDash([10, 6]);
    g.beginPath(); g.moveTo(a[0] - dx / L * far, a[1] - dy / L * far); g.lineTo(a[0] + dx / L * far, a[1] + dy / L * far); g.stroke();
    g.restore();
    labelBox(g, b2[0], b2[1], `극좌표 ${Math.round(cur.polar)}° · ${fmtNum(Math.hypot(cur.x - cur.polarAnchor.x, cur.y - cur.polarAnchor.y), 1)} mm`, 'rgba(13,25,23,0.95)', '#a7f3d0', null, 20);
  }

  // ── v4.0 객체 스냅 추적(F11) — 습득점 가이드 + 정렬점 ──
  if (S.track && cmd.trackPts && cmd.trackPts.length) {
    for (const tp of cmd.trackPts) {
      const s = w2s(tp.x, tp.y);
      g.save(); g.strokeStyle = 'rgba(124,192,255,0.45)'; g.lineWidth = 1; g.setLineDash([4, 6]);
      g.beginPath(); g.moveTo(0, Math.round(s[1]) + 0.5); g.lineTo(CW, Math.round(s[1]) + 0.5); g.moveTo(Math.round(s[0]) + 0.5, 0); g.lineTo(Math.round(s[0]) + 0.5, CH); g.stroke(); g.restore();
      g.save(); g.strokeStyle = '#7cc0ff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(s[0] - 5, s[1]); g.lineTo(s[0] + 5, s[1]); g.moveTo(s[0], s[1] - 5); g.lineTo(s[0], s[1] + 5); g.stroke(); g.restore();
    }
    if (cur && cur.trackX != null && cur.trackY != null) labelBox(g, ...w2s(cur.x, cur.y), `추적점 (${fmtNum(cur.x, 1)}, ${fmtNum(cur.y, 1)})`, 'rgba(13,25,40,0.95)', '#9fd0ff', null, 20);
  }

  // ── v4.0 롱프레스 드래그 이동 — 「이동 중」 배지 ──
  if (cmd.drag && cmd.drag.active) {
    const s = w2s(cmd.drag.cur.x, cmd.drag.cur.y);
    labelBox(g, s[0], s[1] + 14, `✥ 이동 중 · ΔX ${fmtSigned(cmd.drag.cur.x - cmd.drag.start.x)} ΔY ${fmtSigned(cmd.drag.cur.y - cmd.drag.start.y)}`, 'rgba(40,30,6,0.96)', '#ffe19a', 'center');
  }
}

/* ───────────────────── 스냅 ───────────────────── */
function osnapAnchor() {
  if (cmd.drag && cmd.drag.active) return cmd.drag.start;
  if (cmd.pts && cmd.pts.length) return cmd.pts[cmd.pts.length - 1];
  return orthoAnchor();
}
function findOsnap(sx, sy, maxPx) {
  let best = null, bestD = maxPx;
  const v = S.view;
  const consider = (x, y, type, pen) => {
    const p = w2sV(x, y, v);
    const d = Math.hypot(p[0] - sx, p[1] - sy) + (pen || 0);
    if (d < bestD) { bestD = d; best = { x, y, type }; }
  };
  const anchor = osnapAnchor();
  const maxWorld = maxPx / v.scale; // 빠른 컷
  const wq = s2wV(sx, sy, v);
  spatial.ensure(S.entities);
  const near = spatial.query(wq.x - maxWorld, wq.y - maxWorld, wq.x + maxWorld, wq.y + maxWorld);
  for (const i of near) {
    const e = S.entities[i];
    if (!e || !isVisible(e)) continue;
    if (osnapExclude && osnapExclude.has(e.id)) continue;
    if (e.type === 'line') {
      const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2;
      consider(e.x1, e.y1, 'end'); consider(e.x2, e.y2, 'end'); consider(mx, my, 'mid');
    } else if (e.type === 'point') {
      consider(e.x, e.y, 'end');
    } else if (e.type === 'poly') {
      const pts = e.pts, n = pts.length;
      for (let i = 0; i < n; i++) {
        consider(pts[i].x, pts[i].y, 'end');
        const q = pts[(i + 1) % n];
        if (e.closed || i < n - 1) consider((pts[i].x + q.x) / 2, (pts[i].y + q.y) / 2, 'mid');
      }
    } else if (e.type === 'circle') {
      consider(e.cx, e.cy, 'cen');
      for (const q of quadPoints(e)) consider(q.x, q.y, 'qua'); // v4.0 사분점(QUA)
    } else if (e.type === 'arc') {
      consider(e.cx, e.cy, 'cen');
      const s = { x: e.cx + e.r * Math.cos(rad(e.a0)), y: e.cy + e.r * Math.sin(rad(e.a0)) };
      const t = { x: e.cx + e.r * Math.cos(rad(e.a1)), y: e.cy + e.r * Math.sin(rad(e.a1)) };
      consider(s.x, s.y, 'end'); consider(t.x, t.y, 'end');
      const mid = (e.a0 + (((e.a1 - e.a0 + 360) % 360) || 360) / 2) * Math.PI / 180;
      consider(e.cx + e.r * Math.cos(mid), e.cy + e.r * Math.sin(mid), 'mid');
      for (const q of quadPoints(e)) consider(q.x, q.y, 'qua');
    } else if (e.type === 'dim') {
      if (!e.dimType || e.dimType === 'linear' || e.dimType === 'aligned') { consider(e.x1, e.y1, 'end'); consider(e.x2, e.y2, 'end'); }
    }
    // ── v4.0 확장 스냅: 최근접(NEA) · 수직(PER) · 접선(TAN) ──
    if (['line', 'poly', 'circle', 'arc'].includes(e.type)) {
      const ne = nearestOnEntity(e, wq.x, wq.y);
      if (ne && ne.dist * v.scale <= maxPx) consider(ne.x, ne.y, 'nea', 4);
      if (anchor) {
        for (const q of perpPoints(e, anchor)) consider(q.x, q.y, 'per', 1.5);
        for (const q of tangentPoints(e, anchor)) consider(q.x, q.y, 'tan', 2.5);
      }
    }
  }
  // ── 교차점 OSNAP (× 교차점): 공간 인덱스로 모은 커서 주변 소수 후보끼리만 교차 계산 ──
  {
    const w = wq;
    const pad = maxWorld;
    const cands = [];
    for (const i of near) {
      const e = S.entities[i];
      if (!e || !isVisible(e) || e.type === 'text' || e.type === 'dim' || e.type === 'block' || e.type === 'point' || e.type === 'xline') continue;
      const b = spatial.bb(e);
      if (!b) continue;
      if (w.x < b.x0 - pad || w.x > b.x1 + pad || w.y < b.y0 - pad || w.y > b.y1 + pad) continue;
      // 커서에 가까운 객체 우선
      const dx = Math.max(b.x0 - w.x, 0, w.x - b.x1), dy = Math.max(b.y0 - w.y, 0, w.y - b.y1);
      cands.push({ e, d: dx * dx + dy * dy });
    }
    cands.sort((a, b) => a.d - b.d);
    const lim = Math.min(cands.length, 18);
    for (let i = 0; i < lim; i++) {
      for (let j = i + 1; j < lim; j++) {
        const pts = entityIntersections(cands[i].e, cands[j].e);
        for (const p of pts) consider(p.x, p.y, 'int');
      }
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
function acquireTrackPoint(p) {
  if (!cmd.trackPts) cmd.trackPts = [];
  if (cmd.trackPts.some(t => Math.hypot(t.x - p.x, t.y - p.y) < 1e-3)) return;
  cmd.trackPts.unshift({ x: p.x, y: p.y });
  if (cmd.trackPts.length > 3) cmd.trackPts.length = 3;
}
function applyTracking(pt, snap, useTrack) {
  if (!S.track) return pt;
  if (snap && ['end', 'mid', 'cen', 'int', 'qua'].includes(snap.type)) acquireTrackPoint({ x: snap.x, y: snap.y });
  if (snap || !useTrack || !cmd.trackPts || !cmd.trackPts.length) return pt;
  const th = 8 / S.view.scale;
  let tx = null, ty = null;
  for (const tp of cmd.trackPts) {
    if (Math.abs(pt.x - tp.x) <= th) tx = tp.x;
    if (Math.abs(pt.y - tp.y) <= th) ty = tp.y;
  }
  if (tx != null) pt.x = tx;
  if (ty != null) pt.y = ty;
  if (tx != null || ty != null) { pt.trackX = tx; pt.trackY = ty; pt.type = 'track'; }
  return pt;
}
function computeActivePoint(sx, sy) {
  const raw = s2w(sx, sy);
  const anchor = orthoAnchor();
  let probe = raw;
  let polar = null;
  if (anchor && S.ortho) probe = applyAxis(anchor, raw);
  else if (anchor && S.polar) { const ps = polarSnap(anchor, raw, S.polarInc); if (ps) { probe = { x: ps.x, y: ps.y }; polar = ps.angDeg; } }
  let snap = null;
  if (S.snap) {
    const ps = w2s(probe.x, probe.y);
    snap = findOsnap(ps[0], ps[1], IS_TOUCH ? 22 : 13);
  }
  let pt;
  if (snap) pt = { x: snap.x, y: snap.y, type: snap.type, snap };
  else if (anchor && S.polar && !S.ortho) {
    const ps = polarSnap(anchor, raw, S.polarInc);
    pt = ps ? { x: ps.x, y: ps.y, type: 'polar', polar: ps.angDeg, polarAnchor: anchor } : { x: raw.x, y: raw.y, type: null };
  }
  else if (S.snap) { const { minor } = gridSteps(); pt = { x: Math.round(probe.x / minor) * minor, y: Math.round(probe.y / minor) * minor, type: 'grid' }; }
  else pt = { x: probe.x, y: probe.y, type: null };
  if (anchor && S.ortho) { const q = applyAxis(anchor, pt); pt.x = q.x; pt.y = q.y; if (pt.snap) pt.snap = { ...pt.snap, x: pt.x, y: pt.y }; }
  applyTracking(pt, snap, !snap);
  if (pt.polar != null && !pt.polarAnchor) pt.polarAnchor = anchor;
  return { raw, pt };
}
/* v4.0 롱프레스 이동 드래그 — 시작점을 기준으로 OSNAP·ORTHO·극좌표 추적 적용 */
function dragActivePoint(sx, sy) {
  const raw = s2w(sx, sy);
  const anchor = cmd.drag.start;
  let probe = raw, polar = null;
  if (S.ortho) probe = applyAxis(anchor, raw);
  else if (S.polar) { const ps = polarSnap(anchor, raw, S.polarInc); if (ps) { probe = { x: ps.x, y: ps.y }; polar = ps.angDeg; } }
  let snap = null;
  if (S.snap) {
    const ps = w2s(probe.x, probe.y);
    osnapExclude = new Set(cmd.drag.ids); // 이동 중인 객체 자신은 스냅 대상에서 제외
    try { snap = findOsnap(ps[0], ps[1], IS_TOUCH ? 22 : 13); } finally { osnapExclude = null; }
  }
  let pt;
  if (snap) pt = { x: snap.x, y: snap.y, snap };
  else if (S.ortho) pt = applyAxis(anchor, raw);
  else if (S.polar) { const ps = polarSnap(anchor, raw, S.polarInc); pt = ps ? { x: ps.x, y: ps.y, polar: ps.angDeg } : { x: raw.x, y: raw.y }; }
  else pt = { x: raw.x, y: raw.y };
  applyTracking(pt, snap, !snap);
  return pt;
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
  if (e.type === 'block') {
    for (const p of blockWorldEntities(e)) if (hitEntity(p, x, y, tol)) return true;
    return false;
  }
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
  if (e.type === 'hatch') return hatchHit(e, x, y, tol);
  if (e.type === 'text') { const b = ebbox(e); return b && x >= b.x0 - tol && x <= b.x1 + tol && y >= b.y0 - tol && y <= b.y1 + tol; }
  if (e.type === 'dim') {
    if (e.dimType && e.dimType !== 'linear' && e.dimType !== 'aligned') {
      const { prims } = advDimPrims(e, dimStyle());
      for (const p of prims) {
        if (p.k === 'line' && segDist(x, y, p.x1, p.y1, p.x2, p.y2) <= tol * 1.8) return true;
        if (p.k === 'arc') { const d = Math.hypot(x - p.cx, y - p.cy); if (Math.abs(d - p.r) <= tol * 1.8) return true; }
        if (p.k === 'text') { const b = primsBBox([p]); if (b && x >= b.x0 - tol && x <= b.x1 + tol && y >= b.y0 - tol && y <= b.y1 + tol) return true; }
      }
      return false;
    }
    const dg = dimGeom(e);
    if (segDist(x, y, dg.d1.x, dg.d1.y, dg.d2.x, dg.d2.y) <= tol * 1.6) return true;
    if (segDist(x, y, dg.p1.x, dg.p1.y, dg.d1.x, dg.d1.y) <= tol) return true;
    if (segDist(x, y, dg.p2.x, dg.p2.y, dg.d2.x, dg.d2.y) <= tol) return true;
    return Math.hypot(x - dg.tp.x, y - dg.tp.y) <= (e.h || 180) * 0.9 + tol;
  }
  return false;
}
function hitCircleOrArc(wx, wy, tol) {
  spatial.ensure(S.entities);
  const cand = spatial.query(wx - tol * 4, wy - tol * 4, wx + tol * 4, wy + tol * 4);
  cand.sort((a, b) => b - a);
  for (const i of cand) {
    const e = S.entities[i];
    if (!e || !isVisible(e) || isLocked(e)) continue;
    if (e.type !== 'circle' && e.type !== 'arc') continue;
    if (hitEntity(e, wx, wy, tol * 4)) return e;
  }
  return null;
}
function hitTest(wx, wy, tol) {
  spatial.ensure(S.entities);
  const cand = spatial.query(wx - tol, wy - tol, wx + tol, wy + tol);
  cand.sort((a, b) => b - a); // 위에 그려진(배열 뒤쪽) 객체 우선
  for (const i of cand) {
    const e = S.entities[i];
    if (!e || !isVisible(e) || isLocked(e)) continue;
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
  else if (e.type === 'block') { e.x += dx; e.y += dy; }
  else if (e.type === 'hatch') { e.pts.forEach(p => { p.x += dx; p.y += dy; }); hatchCache.delete(e); }
  else if (e.type === 'dim') {
    if (e.dimType === 'radius' || e.dimType === 'diameter') { e.cx += dx; e.cy += dy; }
    else if (e.dimType === 'angular') { e.cx += dx; e.cy += dy; e.x1 += dx; e.y1 += dy; e.x2 += dx; e.y2 += dy; }
    else if (e.dimType === 'leader') { e.x1 += dx; e.y1 += dy; e.x2 += dx; e.y2 += dy; }
    else { e.x1 += dx; e.y1 += dy; e.x2 += dx; e.y2 += dy; if (e.ey1 != null) e.ey1 += dy; if (e.ey2 != null) e.ey2 += dy; }
  }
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
  else if (e.type === 'block') { const q = rotatePoint(e.x, e.y, bx, by, a); e.x = q.x; e.y = q.y; e.rot = norm360((e.rot || 0) + d); }
  else if (e.type === 'hatch') { e.pts = e.pts.map(p => { const q = rotatePoint(p.x, p.y, bx, by, a); return { x: q.x, y: q.y }; }); hatchCache.delete(e); }
  else if (e.type === 'dim') {
    if (e.dimType === 'radius' || e.dimType === 'diameter') { const c = rotatePoint(e.cx, e.cy, bx, by, a); e.cx = c.x; e.cy = c.y; e.ang = (e.ang || 0) + d; }
    else if (e.dimType === 'angular') {
      const c = rotatePoint(e.cx, e.cy, bx, by, a); e.cx = c.x; e.cy = c.y;
      const p = rotatePoint(e.x1, e.y1, bx, by, a), q = rotatePoint(e.x2, e.y2, bx, by, a); e.x1 = p.x; e.y1 = p.y; e.x2 = q.x; e.y2 = q.y;
    } else if (e.dimType === 'leader') { const p = rotatePoint(e.x1, e.y1, bx, by, a), q = rotatePoint(e.x2, e.y2, bx, by, a); e.x1 = p.x; e.y1 = p.y; e.x2 = q.x; e.y2 = q.y; }
    else {
      const p = rotatePoint(e.x1, e.y1, bx, by, a), q = rotatePoint(e.x2, e.y2, bx, by, a); e.x1 = p.x; e.y1 = p.y; e.x2 = q.x; e.y2 = q.y;
      if (e.ey1 != null) { const p1 = rotatePoint(e.x1, e.ey1, bx, by, a); e.ey1 = p1.y; }
      if (e.ey2 != null) { const p2 = rotatePoint(e.x2, e.ey2, bx, by, a); e.ey2 = p2.y; }
    }
  }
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
    b.classList.toggle('active', id !== 'delete' && id !== 'autodim' && id !== 'array' && id === cmd.tool);
    if (id === 'delete') b.disabled = S.sel.size === 0;
  });
  const sm = $('shMeasure'); if (sm) sm.classList.toggle('on', cmd.tool === 'measure');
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
  if (id === 'autodim') { autoDimension(); return; }
  if (id === 'array') { openArrayModal(); return; }
  if (S.compare) exitCompare(true);
  if (id === 'hatch') {
    if (mode3d) toggle3D(false);
    if (applyHatchToSelection()) return;
  }
  if (mode3d) toggle3D(false);
  if (CREATE_TOOLS.includes(id)) {
    const L = curLayer();
    if (L.visible === false) { toast(`현재 레이어 '${L.name}'가 숨겨져 있습니다 — 표시하거나 다른 레이어를 선택하세요`); return; }
    if (L.locked) { toast(`현재 레이어 '${L.name}'가 잠겨 있습니다 — 잠금을 풀어 주세요`); return; }
  }
  if (SELECT_TOOLS.includes(id) && S.sel.size === 0) {
    toast('먼저 [선택] 도구로 객체를 선택하세요 (또는 명령어에서 Enter)');
    return;
  }
  const prevCursor = cmd.cursor, prevPt = cmd.pt;
  cmd = { tool: id, pts: [], result: null, cursor: prevCursor, pt: prevPt, lastDir: null, dist: S.offsetDist, targetId: null, mirrorMove: false, hatchPattern: S.hatchPattern, hatchSpacing: S.hatchSpacing,
    sides: null, elRx: null, xlMode: null, filletA: null, filletPending: false, chaPending: null, srcId: null, collecting: null, linePts: null, lineIds: null, refLen: 1000, zoomPrev: null, circleDiam: false,
    dimTarget: null, trackPts: [], brId: null, brP1: null, contBase: null, contPt: null, drag: null };
  if (CREATE_TOOLS.includes(id) || !SELECT_TOOLS.includes(id)) { S.sel.clear(); inspOpen = false; renderInspector(); }
  hideMeasureHud();
  lastTap = null;
  if (id !== 'block' && $('blockDrawer')) renderBlockGrid();
  updateToolButtons(); updatePrompt(); invalidate();
}

function deleteSelection() {
  const sel = selectedEntities().filter(e => !isLocked(e));
  if (!sel.length) { toast('삭제할 객체를 먼저 선택하세요'); return; }
  pushUndo();
  const ids = new Set(sel.map(e => e.id));
  S.entities = S.entities.filter(e => !ids.has(e.id));
  S.sel.clear(); inspOpen = false;
  spatial.markDirty(); updatePerfBadge();
  selectionChanged(); updatePrompt();
  toast(`${sel.length}개 객체를 삭제했습니다`);
}

function promptFor() {
  const t = cmd.tool, has = cmd.pts.length;
  switch (t) {
    case 'select': return cmd.collecting ? { txt: `(${cmd.collecting.toUpperCase()}) 객체를 탭하거나 영역 드래그로 선택 · ALL=전체 · Enter=다음`, ph: 'x,y' } : { txt: '객체를 탭해 선택 · 빈 곳 드래그 = 영역 선택', ph: '좌표 x,y' };
    case 'line': return has ? { txt: '다음 점 탭 · 숫자=길이(mm) · C=닫기 · U=직전 취소 · Enter=끝', ph: '길이 mm' } : { txt: '선 시작점을 탭하세요 · 숫자=길이 직접 입력', ph: '길이 mm' };
    case 'poly': return has ? { txt: `꼭짓점 ${cmd.pts.length}개 · 다음 점 탭 · C=닫기 · U=취소 · Enter=완료`, ph: '길이 mm' } : { txt: '폴리라인 시작점을 탭하세요', ph: '길이 mm' };
    case 'rect': return has ? { txt: '반대쪽 모서리를 탭하세요 (숫자=정사각형 변)', ph: '변 길이 mm' } : { txt: '사각형 첫 모서리를 탭하세요', ph: 'x,y' };
    case 'circle': return has ? { txt: cmd.circleDiam ? '지름 지점을 탭하거나 지름(mm) 숫자 입력 (D=반지름으로 전환)' : '반지름 지점을 탭하거나 숫자 입력 · D=지름 입력', ph: cmd.circleDiam ? '지름 mm' : '반지름 mm' } : { txt: '원 중심점을 탭하세요 (D=지름 모드)', ph: '중심 x,y' };
    case 'arc': return cmd.pts.length === 0 ? { txt: '호 시작점을 탭하세요', ph: 'x,y' } : cmd.pts.length === 1 ? { txt: '호가 지나는 중간점을 탭하세요', ph: 'x,y' } : { txt: '호 끝점을 탭하세요', ph: 'x,y' };
    case 'text': return { txt: '문자를 넣을 위치를 탭하세요', ph: 'x,y' };
    case 'dim': return cmd.pts.length === 0 ? { txt: '치수 첫 번째 점을 탭하세요', ph: 'x,y' } : cmd.pts.length === 1 ? { txt: '두 번째 점을 탭하세요', ph: 'x,y' } : { txt: '치수선 위치를 탭하세요', ph: 'x,y' };
    case 'move': return has ? { txt: '이동할 목적점을 탭하세요 (숫자=거리)', ph: '거리 mm' } : { txt: `기준점을 탭하세요 · 선택 ${S.sel.size}개`, ph: 'x,y' };
    case 'copy': return has ? { txt: '복사할 목적점을 탭하세요 (숫자=거리)', ph: '거리 mm' } : { txt: `기준점을 탭하세요 · 선택 ${S.sel.size}개`, ph: 'x,y' };
    case 'rotate': return has ? { txt: '회전할 각도점을 탭하거나 각도(°) 숫자 입력', ph: '각도 °' } : { txt: `회전 기준점을 탭하세요 · 선택 ${S.sel.size}개`, ph: 'x,y' };
    case 'measure': return cmd.pts.length === 1 ? { txt: '두 번째 점을 탭하면 거리를 측정합니다', ph: 'x,y' } : { txt: '거리 측정 — 시작점을 탭하세요', ph: 'x,y' };
    case 'area': return has ? { txt: `면적 정점 ${cmd.pts.length}개 · 다음 점 탭 · Enter/완료=계산`, ph: 'x,y' } : { txt: '면적 측정 — 첫 꼭짓점을 탭하세요', ph: 'x,y' };
    case 'offset': return cmd.targetId ? { txt: `오프셋 ${cmd.dist || S.offsetDist} mm — 복제할 방향을 탭하세요`, ph: '거리 mm' } : { txt: '오프셋 — 평행 복제할 객체(선·폴리선·원·호)를 탭하세요 · 숫자=거리(mm)', ph: '거리 mm' };
    case 'trim': return { txt: '트림 — 교차 구간 사이에서 잘라낼 구간을 탭하세요', ph: 'x,y' };
    case 'extend': return { txt: '연장 — 늘릴 끝 쪽을 탭하세요 (가장 가까운 경계선까지)', ph: 'x,y' };
    case 'mirror': return cmd.pts.length === 1 ? { txt: `${cmd.mirrorMove ? '대칭 이동' : '대칭 복사'} — 대칭축 두 번째 점을 탭하세요`, ph: 'x,y' } : { txt: `미러 — 대칭축 첫 번째 점을 탭하세요 · 선택 ${S.sel.size}개`, ph: 'x,y' };
    case 'hatch': return { txt: '해칭 — 닫힌 사각형·폴리라인 내부를 탭하세요 · 숫자=간격(mm) · 패턴 버튼으로 변경', ph: '간격 mm' };
    case 'block': { const d = BLOCK_MAP[cmd.block]; return { txt: d ? `[${d.name}] 배치 — 도면을 탭하세요 · R=90° 회전 · Esc=취소` : '블록을 선택하세요', ph: 'x,y' }; }
    case 'calib': return cmd.pts.length === 0 ? { txt: '밑그림 스케일 보정 — 기준점 ①을 탭하세요', ph: 'x,y' } : cmd.pts.length === 1 ? { txt: '밑그림 스케일 보정 — 기준점 ②를 탭하세요', ph: 'x,y' } : { txt: `실제 길이(mm)를 입력하고 Enter — 현재 ${fmtNum(Math.hypot(cmd.pts[1].x - cmd.pts[0].x, cmd.pts[1].y - cmd.pts[0].y), 0)} mm`, ph: '실제 길이 mm' };
    case 'umove': return { txt: '밑그림 이동 — 도면을 드래그하세요 · Esc=끝', ph: 'x,y' };
    case 'polygon': return !cmd.sides ? { txt: '다각형 — 변 개수(3~64)를 숫자로 입력하세요', ph: '변 개수' } : !has ? { txt: `정${cmd.sides}각형 — 중심점을 탭하세요 (또는 x,y 입력)`, ph: '중심 x,y' } : { txt: `정${cmd.sides}각형 — 반지름 지점을 탭하거나 숫자 입력`, ph: '반지름 mm' };
    case 'ellipse': return !has ? { txt: '타원 — 중심점을 탭하세요 (또는 x,y 입력)', ph: '중심 x,y' } : cmd.elRx == null ? { txt: '타원 — 가로 반지름(장축) 지점을 탭하거나 숫자 입력', ph: '가로 반지름 mm' } : { txt: `타원 — 세로 반지름(단축) 입력 · 가로 ${fmtNum(cmd.elRx, 0)} mm`, ph: '세로 반지름 mm' };
    case 'xline': return cmd.xlMode ? { txt: `${cmd.xlMode === 'H' ? '수평' : '수직'} 보조선 — 기준점을 탭하세요`, ph: 'x,y' } : !has ? { txt: '보조선 — 기준점 탭 · H=수평 · V=수직 (또는 두 점으로 방향)', ph: 'x,y' } : { txt: '보조선 — 두 번째 점을 탭하세요', ph: 'x,y' };
    case 'point': return { txt: '점 — 클릭 위치마다 점을 찍습니다 · Enter=끝', ph: 'x,y' };
    case 'scale': return !has ? { txt: `축척(배율) — 기준점을 탭하세요 · 선택 ${S.sel.size}개`, ph: '기준점 x,y' } : { txt: '배율 숫자(예: 2 = 2배 · 0.5 = 절반)를 입력하거나 1000mm 기준 거리 클릭', ph: '배율' };
    case 'fillet': return !cmd.filletA ? { txt: `필렛 — 반지름 R=${fmtNum(S.filletR || 0, 1)} (R=변경) · 첫 번째 선을 탭하세요`, ph: 'R=반지름' } : { txt: `필렛 R=${fmtNum(S.filletR || 0, 1)} — 두 번째 선을 탭하세요`, ph: 'x,y' };
    case 'chamfer': return !cmd.filletA ? { txt: `모따기 — 거리 d1=${fmtNum(S.chaD1 || 0, 1)}, d2=${fmtNum(S.chaD2 || 0, 1)} (D=변경) · 첫 번째 선을 탭하세요`, ph: 'D=거리' } : { txt: `모따기 d1=${fmtNum(S.chaD1 || 0, 1)} · d2=${fmtNum(S.chaD2 || 0, 1)} — 두 번째 선을 탭하세요`, ph: 'x,y' };
    case 'matchprop': return !cmd.srcId ? { txt: '특성복사 — 원본 객체(레이어·색·굵기 기준)를 탭하세요', ph: 'x,y' } : { txt: '특성복사 — 특성을 받을 대상을 탭하세요 · Enter=끝', ph: 'x,y' };
    case 'list': return { txt: '정보(LIST) — 좌표·길이·면적을 볼 객체를 탭하세요', ph: 'x,y' };
    case 'id': return { txt: '좌표(ID) — X,Y를 확인할 지점을 탭하세요', ph: 'x,y' };
    case 'zoom': return { txt: 'ZOOM — E 전체 범위 · A 전체 보기 · P 이전 뷰 · + 확대 · − 축소 · 숫자=배율', ph: 'E / A / P / + / − / 배율' };
    case 'dimaligned': return cmd.pts.length === 0 ? { txt: '정렬 치수(DAL) — 첫 번째 점을 탭하세요', ph: 'x,y' } : cmd.pts.length === 1 ? { txt: '정렬 치수 — 두 번째 점을 탭하세요', ph: 'x,y' } : { txt: '정렬 치수 — 치수선 위치를 탭하세요', ph: 'x,y' };
    case 'dimradius': return cmd.dimTarget ? { txt: '반지름 치수 — 화살표·문자 위치를 탭하세요', ph: 'x,y' } : { txt: '반지름 치수(DRA) — 원 또는 호를 탭하세요', ph: 'x,y' };
    case 'dimdiameter': return cmd.dimTarget ? { txt: '지름 치수 — 치수선 방향 위치를 탭하세요', ph: 'x,y' } : { txt: '지름 치수(DDI) — 원 또는 호를 탭하세요', ph: 'x,y' };
    case 'dimangular': return cmd.pts.length === 0 ? { txt: '각도 치수(DAN) — 꼭짓점을 탭하세요', ph: 'x,y' } : cmd.pts.length === 1 ? { txt: '각도 치수 — 첫 번째 변 위의 점을 탭하세요', ph: 'x,y' } : cmd.pts.length === 2 ? { txt: '각도 치수 — 두 번째 변 위의 점을 탭하세요', ph: 'x,y' } : { txt: '각도 치수 — 호 위치(반지름)를 탭하세요', ph: 'x,y' };
    case 'leader': return cmd.pts.length === 0 ? { txt: '지시선(LE) — 화살표 끝점을 탭하세요', ph: 'x,y' } : { txt: '지시선 — 꺾임점(문자 시작)을 탭하세요', ph: 'x,y' };
    case 'dimcont': return { txt: '연쇄 치수(DCO) — 이어서 기입할 점을 탭하세요 · Esc=끝', ph: 'x,y' };
    case 'stretch': return cmd.pts.length === 0 ? { txt: `신축(S) — 기준점을 탭하세요 · 선택 ${S.sel.size}개${S.selBox ? ' · 창 안 꼭짓점만 이동' : ''}`, ph: 'x,y' } : { txt: '신축 — 이동할 목적점을 탭하세요', ph: 'x,y' };
    case 'break': return cmd.brId ? { txt: '끊기(BR) — 끊을 구간의 두 번째 점을 탭하세요', ph: 'x,y' } : { txt: '끊기(BR) — 끊을 선·호·원·폴리선 위 첫 번째 점을 탭하세요', ph: 'x,y' };
    case 'align': return cmd.pts.length === 0 ? { txt: `정렬(AL) — 원본 첫 번째 점 · 선택 ${S.sel.size}개`, ph: 'x,y' } : cmd.pts.length === 1 ? { txt: '정렬 — 이동할 목표 첫 번째 점', ph: 'x,y' } : cmd.pts.length === 2 ? { txt: '정렬 — 원본 두 번째 점 (Enter=회전 없이 이동만)', ph: 'x,y' } : { txt: '정렬 — 목표 두 번째 점 (회전·축척)', ph: 'x,y' };
    case 'mtext': return { txt: '멀티텍스트(MT) — 문자를 넣을 위치를 탭하세요', ph: 'x,y' };
    case 'tableplace': return { txt: '표(TABLE) — 표의 좌상단 위치를 탭하세요', ph: 'x,y' };
    case 'insert': return { txt: `블록 삽입(I)${cmd.ins ? ' · ' + cmd.ins.name : ''} — 도면을 탭하세요`, ph: 'x,y' };
    case 'plotwin': return cmd.pts.length === 0 ? { txt: '플롯 윈도우 — 왼쪽 위 모서리를 탭하세요', ph: 'x,y' } : { txt: '플롯 윈도우 — 반대쪽 모서리를 탭하세요', ph: 'x,y' };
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
  cvs.classList.toggle('tool-place', cmd.tool === 'block' || cmd.tool === 'umove');
  if (cmdBar) {
    const active = cmd.tool !== 'select' || !!cmd.collecting;
    let label = 'Command:';
    if (cmd.collecting) label = `${String(cmd.collecting).toUpperCase()} ▸ 선택`;
    else if (cmd.tool !== 'select') label = `${cmd.tool.toUpperCase()} ▸`;
    cmdBar.setPrompt(label, active ? info.txt : '', active);
    const inp = $('cmdInput');
    if (inp) inp.placeholder = active && info.ph ? `입력: ${info.ph} · x,y · @dx,dy · @거리<각도` : '명령어 입력 · 예: L · REC · C · Z E · HELP';
  }
  const bar = $('blockBar');
  if (bar) {
    const show = cmd.tool === 'block' && !!BLOCK_MAP[cmd.block];
    bar.hidden = !show;
    if (show) {
      $('blockBarName').textContent = BLOCK_MAP[cmd.block].name;
      $('blockRotBtn').textContent = `↻ 90° (${Math.round(S.blockRot || 0)}°)`;
    }
  }
  const opt = $('optBtn');
  if (opt) {
    const hatchOpt = cmd.tool === 'hatch';
    opt.hidden = !((cmd.tool === 'mirror' && cmd.pts.length >= 1) || hatchOpt);
    if (hatchOpt) {
      const pdef = HATCH_PATTERNS.find(p => p.id === (cmd.hatchPattern || S.hatchPattern)) || HATCH_PATTERNS[0];
      opt.textContent = `패턴: ${pdef.name}`;
    } else opt.textContent = cmd.mirrorMove ? '모드: 대칭 이동' : '모드: 대칭 복사';
  }
}
function showMeasureHud(html) { const el = $('measureHud'); el.innerHTML = html; el.hidden = false; }
function hideMeasureHud() { const el = $('measureHud'); if (el) el.hidden = true; }

/* ───────────────────── 점 처리 ───────────────────── */
function handlePoint(p) {
  const t = cmd.tool, L = S.currentLayer;
  if (t === 'line') {
    if (!cmd.pts.length) { cmd.pts = [{ x: p.x, y: p.y }]; cmd.linePts = [{ x: p.x, y: p.y }]; cmd.lineIds = []; }
    else {
      const a = cmd.pts[cmd.pts.length - 1];
      if (Math.hypot(p.x - a.x, p.y - a.y) > 1e-6) {
        pushUndo();
        const ne = addEntity({ type: 'line', layer: L, color: null, lw: null, x1: a.x, y1: a.y, x2: p.x, y2: p.y });
        if (!cmd.linePts) cmd.linePts = [{ x: a.x, y: a.y }];
        if (!cmd.lineIds) cmd.lineIds = [];
        cmd.linePts.push({ x: p.x, y: p.y }); cmd.lineIds.push(ne.id);
        cmd.pts = [{ x: p.x, y: p.y }];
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
      const [a, b] = cmd.pts;
      const d = makeLinearDim(a, b, p, null, false);
      if (d) { pushUndo(); addEntity(d); }
      else toast('두 점이 치수 방향과 나란합니다 — 다른 위치를 탭하세요');
      cmd.pts = [];
    }
  } else if (t === 'dimaligned') {
    if (cmd.pts.length < 2) cmd.pts.push({ x: p.x, y: p.y });
    else {
      const [a, b] = cmd.pts; const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      if (len > 1e-6) {
        const off = (p.x - a.x) * (-dy / len) + (p.y - a.y) * (dx / len);
        pushUndo();
        addEntity({ type: 'dim', dimType: 'aligned', layer: L, color: null, lw: null, x1: a.x, y1: a.y, x2: b.x, y2: b.y, off, text: null, h: null });
      }
      cmd.pts = [];
    }
  } else if (t === 'dimradius' || t === 'dimdiameter') {
    if (!cmd.dimTarget) {
      const tol = (IS_TOUCH ? 20 : 12) / S.view.scale;
      const hit = hitCircleOrArc(p.x, p.y, tol);
      if (hit) { cmd.dimTarget = hit.id; toast('위치를 탭하면 치수가 기입됩니다'); }
      else toast('원·호를 탭하세요');
    } else {
      const tgt = S.entities.find(e => e.id === cmd.dimTarget);
      if (!tgt) { cmd.dimTarget = null; return; }
      const ang = deg(Math.atan2(p.y - tgt.cy, p.x - tgt.cx));
      pushUndo();
      addEntity({ type: 'dim', dimType: t === 'dimradius' ? 'radius' : 'diameter', layer: L, color: null, lw: null, cx: tgt.cx, cy: tgt.cy, r: tgt.r, ang, text: null, h: null });
      cmd.dimTarget = null;
    }
  } else if (t === 'dimangular') {
    cmd.pts.push({ x: p.x, y: p.y });
    if (cmd.pts.length === 4) {
      const [vx, p1, p2, loc] = cmd.pts;
      const rr = Math.hypot(loc.x - vx.x, loc.y - vx.y);
      if (rr > 1e-6) {
        pushUndo();
        addEntity({ type: 'dim', dimType: 'angular', layer: L, color: null, lw: null, cx: vx.x, cy: vx.y, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, rr, text: null, h: null });
      }
      cmd.pts = [];
    }
  } else if (t === 'leader') {
    if (!cmd.pts.length) { cmd.pts.push({ x: p.x, y: p.y }); }
    else {
      const tip = cmd.pts[0], shoulder = { x: p.x, y: p.y };
      cmd.pts = [];
      openTextModal(shoulder, (txt) => {
        if (!txt) return;
        pushUndo();
        addEntity({ type: 'dim', dimType: 'leader', layer: S.currentLayer, color: null, lw: null, x1: tip.x, y1: tip.y, x2: shoulder.x, y2: shoulder.y, text: txt, h: S.textH });
        afterDocChange(); updateHistoryButtons();
        toast('지시선 기입 완료');
      });
      return;
    }
  } else if (t === 'dimcont') {
    const base = cmd.contBase; if (!base) { setTool('select'); return; }
    const prev = cmd.contPt || { x: base.x2, y: base.ey2 != null ? base.ey2 : base.y2 };
    if (Math.hypot(p.x - prev.x, p.y - prev.y) > 1e-6) {
      pushUndo();
      addEntity({ type: 'dim', dimType: 'aligned', layer: L, color: null, lw: null, x1: prev.x, y1: prev.y, x2: p.x, y2: p.y, off: base.off || 0, text: null, h: null });
      cmd.contPt = { x: p.x, y: p.y };
      updateHistoryButtons();
    }
  } else if (t === 'stretch') {
    if (!cmd.pts.length) cmd.pts = [{ x: p.x, y: p.y }];
    else {
      const base = cmd.pts[0], dx = p.x - base.x, dy = p.y - base.y;
      const sel = selectedEntities().filter(e => !isLocked(e));
      if (sel.length && (Math.abs(dx) > 1e-9 || Math.abs(dy) > 1e-9)) {
        pushUndo();
        for (const e of sel) { const box = S.selBox || entBB(e); if (box) stretchEntity(e, box, dx, dy); if (e.type === 'hatch') hatchCache.delete(e); }
        spatial.markDirty();
        toast(`신축 완료 · ${sel.length}개 (ΔX ${fmtSigned(dx)} · ΔY ${fmtSigned(dy)})`);
      }
      cmd = { tool: 'select', pts: [], result: null, cursor: cmd.cursor, pt: cmd.pt, lastDir: null, trackPts: [] };
      afterDocChange(); updateToolButtons(); updatePrompt(); selectionChanged(); updateHistoryButtons(); invalidate();
      return;
    }
  } else if (t === 'break') {
    if (!cmd.brId) {
      const tol = (IS_TOUCH ? 20 : 11) / S.view.scale;
      const hit = hitTest(p.x, p.y, tol);
      if (!hit || !['line', 'arc', 'circle', 'poly'].includes(hit.type)) { toast('끊을 선·호·원·폴리선을 탭하세요'); return; }
      cmd.brId = hit.id; cmd.brP1 = { x: p.x, y: p.y };
      toast('끊을 구간의 두 번째 점을 탭하세요');
    } else {
      const e = S.entities.find(x => x.id === cmd.brId);
      if (!e) { cmd.brId = null; return; }
      const res = breakEntity(e, cmd.brP1, { x: p.x, y: p.y });
      if (res.error === 'break-zero') { toast('두 점이 너무 가깝습니다 — 다른 점을 탭하세요'); return; }
      if (res.error === 'unsupported') { toast('끊기는 선·호·원·열린 폴리선에서 사용할 수 있습니다'); cmd.brId = null; return; }
      if (res.error === 'break-out') { toast('호 위의 점을 탭하세요'); return; }
      pushUndo();
      const idx = S.entities.indexOf(e); if (idx >= 0) S.entities.splice(idx, 1);
      S.sel.delete(e.id);
      for (const pc of res.pieces) addEntity(pc);
      cmd.brId = null; cmd.brP1 = null;
      spatial.markDirty(); afterDocChange(); updateHistoryButtons();
      toast(res.pieces.length ? `끊기 완료 — ${res.pieces.length}조각 남음` : '끊기 완료 — 구간 삭제');
      return;
    }
  } else if (t === 'align') {
    cmd.pts.push({ x: p.x, y: p.y });
    if (cmd.pts.length === 4) { applyAlign(cmd.pts[0], cmd.pts[1], cmd.pts[2], cmd.pts[3]); cmd.pts = []; return; }
  } else if (t === 'mtext') {
    openMtextModal({ x: p.x, y: p.y });
    return;
  } else if (t === 'tableplace') {
    if (cmd.tableEnts && cmd.tableEnts.length) {
      pushUndo();
      for (const te of cmd.tableEnts) { const c = JSON.parse(JSON.stringify(te)); translateEntity(c, p.x, p.y); addEntity(c); }
      toast(`표 삽입 완료 · ${cmd.tableEnts.length}개 객체`);
      cmd.tableEnts = null;
      cmd = { tool: 'select', pts: [], result: null, cursor: cmd.cursor, pt: cmd.pt, lastDir: null, trackPts: [] };
      afterDocChange(); updateToolButtons(); updatePrompt(); updateHistoryButtons();
      if (autoTablePending) { autoTablePending = false; $('autoPanel').hidden = false; renderAutoPanel(); }
      return;
    }
  } else if (t === 'insert') {
    const ins = cmd.ins; const def = ins && blockDef(ins.name);
    if (!def) { toast('블록을 선택하세요'); return; }
    const lay = def.layer && BLOCK_MAP[def.id] ? ensureLayer(def.layer) : curLayer();
    if (lay.visible === false || lay.locked) { toast(`레이어 '${lay.name}'가 숨김/잠금 상태입니다 — 레이어에서 풀어 주세요`); return; }
    pushUndo();
    addEntity({ type: 'block', name: def.id, layer: lay.name, color: null, lw: null, x: p.x, y: p.y, rot: ins.rot || 0, sx: ins.sx || 1, sy: ins.sy || 1 });
    afterDocChange(); updateHistoryButtons();
    toast(`${def.name} 삽입 · ${Math.round(ins.rot || 0)}° · ${ins.sx || 1}×${ins.sy || 1}`);
    return;
  } else if (t === 'plotwin') {
    if (!cmd.pts.length) cmd.pts = [{ x: p.x, y: p.y }];
    else {
      const a = cmd.pts[0];
      S.plotWin = { x0: Math.min(a.x, p.x), y0: Math.min(a.y, p.y), x1: Math.max(a.x, p.x), y1: Math.max(a.y, p.y) };
      S.plot.area = 'window';
      cmd.pts = [];
      setTool('select');
      toast('플롯 윈도우 지정 완료');
      setTimeout(() => openPlot(), 60);
      return;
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
      spatial.markDirty(); updatePerfBadge();
      const pc = cmd.cursor, pp = cmd.pt;
      cmd = { tool: 'select', pts: [], result: null, cursor: pc, pt: pp, lastDir: null };
      updateToolButtons(); updatePrompt(); selectionChanged(); updateHistoryButtons(); invalidate();
      return;
    }
  } else if (t === 'rotate') {
    if (!cmd.pts.length) cmd.pts = [p];
    else { applyRotate(deg(Math.atan2(p.y - cmd.pts[0].y, p.x - cmd.pts[0].x)), cmd.pts[0]); return; }
  } else if (t === 'offset') {
    const cp = cmd.cursor && Number.isFinite(cmd.cursor.x) ? cmd.cursor : p;
    if (!cmd.targetId) {
      const tol = (IS_TOUCH ? 18 : 12) / S.view.scale;
      const hit = hitTest(cp.x, cp.y, tol);
      if (hit && ['line', 'poly', 'circle', 'arc'].includes(hit.type)) {
        cmd.targetId = hit.id;
        toast(`${TYPE_KO[hit.type] || '객체'} 선택 — 거리 ${fmtNum(cmd.dist || S.offsetDist, 0)} mm, 방향을 탭하세요`);
      } else toast('오프셋할 선·폴리선·원·호를 탭하세요');
    } else {
      const target = S.entities.find(e => e.id === cmd.targetId);
      if (!target) { cmd.targetId = null; return; }
      const dist = cmd.dist || S.offsetDist || 100;
      const ne = offsetEntity(target, cp, dist);
      if (!ne) { toast('오프셋 결과가 없습니다 — 거리를 확인하세요'); return; }
      pushUndo();
      addEntity(ne);
      cmd.targetId = null;
      toast(`오프셋 ${fmtNum(dist, 0)} mm 완료`);
      afterDocChange();
    }
  } else if (t === 'trim') {
    const cp = cmd.cursor && Number.isFinite(cmd.cursor.x) ? cmd.cursor : p;
    const tol = (IS_TOUCH ? 16 : 10) / S.view.scale;
    const hit = hitTest(cp.x, cp.y, tol);
    if (!hit) { toast('자를 선분·호·원을 탭하세요'); return; }
    if (!['line', 'arc', 'circle'].includes(hit.type)) { toast('트림은 선분·호·원에서만 사용할 수 있습니다'); return; }
    const res = trimEntity(hit, cp, S.entities);
    if (!res) { toast('자를 수 없는 객체입니다'); return; }
    if (res.error === 'no-cross') { toast('교차하는 경계선이 없어 자를 수 없습니다'); return; }
    pushUndo();
    const idx = S.entities.indexOf(hit);
    S.sel.delete(hit.id);
    if (idx >= 0) S.entities.splice(idx, 1);
    for (const pc of res.pieces) addEntity(pc);
    toast(res.pieces.length === 2 ? '트림 — 두 구간으로 나눴습니다' : '트림 완료');
    afterDocChange();
  } else if (t === 'extend') {
    const cp = cmd.cursor && Number.isFinite(cmd.cursor.x) ? cmd.cursor : p;
    const tol = (IS_TOUCH ? 16 : 10) / S.view.scale;
    const hit = hitTest(cp.x, cp.y, tol);
    if (!hit) { toast('연장할 선분을 탭하세요'); return; }
    if (hit.type !== 'line') { toast('연장은 선분에서만 사용할 수 있습니다'); return; }
    const res = extendEntity(hit, cp, S.entities);
    if (!res) { toast('연장할 경계선을 찾지 못했습니다'); return; }
    pushUndo();
    hit.x1 = res.entity.x1; hit.y1 = res.entity.y1; hit.x2 = res.entity.x2; hit.y2 = res.entity.y2;
    toast(`연장 +${fmtNum(res.added, 0)} mm`);
    afterDocChange();
  } else if (t === 'mirror') {
    if (!cmd.pts.length) {
      cmd.pts = [{ x: p.x, y: p.y }];
    } else {
      const a = cmd.pts[0];
      if (Math.hypot(p.x - a.x, p.y - a.y) < 1e-6) { toast('대칭축 두 점이 같습니다 — 다른 점을 탭하세요'); return; }
      const sel = selectedEntities().filter(e => !isLocked(e));
      if (!sel.length) { toast('먼저 [선택] 도구로 객체를 선택하세요'); setTool('select'); return; }
      pushUndo();
      if (cmd.mirrorMove) {
        for (const e of sel) { const m = mirrorEntity(e, a, p); Object.assign(e, m, { id: e.id }); }
        toast(`대칭 이동 완료 · ${sel.length}개`);
      } else {
        const copies = sel.map(e => { const m = mirrorEntity(e, a, p); m.id = S.nextId++; return m; });
        S.entities.push(...copies);
        S.sel = new Set(copies.map(c => c.id));
        toast(`대칭 복사 완료 · ${copies.length}개`);
      }
      const pc = cmd.cursor, pp = cmd.pt;
      cmd = { tool: 'select', pts: [], result: null, cursor: pc, pt: pp, lastDir: null };
      updateToolButtons(); updatePrompt(); selectionChanged(); updateHistoryButtons(); afterDocChange();
      return;
    }
  } else if (t === 'polygon') {
    const n = clamp(Math.round(cmd.sides || 4), 3, 64);
    if (!cmd.pts.length) cmd.pts = [{ x: p.x, y: p.y }];
    else {
      const c = cmd.pts[0], r = Math.hypot(p.x - c.x, p.y - c.y);
      if (r > 1e-6) { pushUndo(); addPolygonEnt(c, r, n, Math.atan2(p.y - c.y, p.x - c.x)); cmd.pts = []; }
    }
  } else if (t === 'ellipse') {
    if (!cmd.pts.length) { cmd.pts = [{ x: p.x, y: p.y }]; cmd.elRx = null; }
    else if (cmd.elRx == null) {
      const c = cmd.pts[0]; const rx = Math.abs(p.x - c.x) > 1e-6 ? Math.abs(p.x - c.x) : Math.hypot(p.x - c.x, p.y - c.y);
      if (rx > 1e-6) cmd.elRx = rx;
    } else {
      const c = cmd.pts[0]; const ry = Math.abs(p.y - c.y) > 1e-6 ? Math.abs(p.y - c.y) : Math.hypot(p.x - c.x, p.y - c.y);
      if (ry > 1e-6) { pushUndo(); addEllipseEnt(c, cmd.elRx, ry); cmd.pts = []; cmd.elRx = null; }
    }
  } else if (t === 'xline') {
    if (cmd.xlMode) {
      pushUndo(); addEntity({ type: 'xline', layer: L, color: null, lw: null, x: p.x, y: p.y, ang: cmd.xlMode === 'H' ? 0 : 90 }); cmd.xlMode = null;
    } else if (!cmd.pts.length) cmd.pts = [{ x: p.x, y: p.y }];
    else {
      const a = cmd.pts[0]; const ang = deg(Math.atan2(p.y - a.y, p.x - a.x));
      pushUndo(); addEntity({ type: 'xline', layer: L, color: null, lw: null, x: a.x, y: a.y, ang }); cmd.pts = [];
    }
  } else if (t === 'point') {
    pushUndo(); addEntity({ type: 'point', layer: L, color: null, lw: null, x: p.x, y: p.y });
  } else if (t === 'scale') {
    if (!cmd.pts.length) { cmd.pts = [{ x: p.x, y: p.y }]; cmd.refLen = 1000; }
    else { const b = cmd.pts[0]; applyScale(Math.hypot(p.x - b.x, p.y - b.y) / (cmd.refLen || 1000), b); return; }
  } else if (t === 'fillet' || t === 'chamfer') {
    const cp = (cmd.cursor && Number.isFinite(cmd.cursor.x)) ? cmd.cursor : p;
    const tol = (IS_TOUCH ? 18 : 11) / S.view.scale;
    const hit = hitTest(cp.x, cp.y, tol);
    if (!hit || hit.type !== 'line') { toast('선분을 탭하세요 — 필렛·모따기는 선 두 개만 사용합니다'); return; }
    if (!cmd.filletA) { cmd.filletA = hit.id; cmd.filletP = { x: cp.x, y: cp.y }; toast('첫 번째 선 선택 — 두 번째 선을 탭하세요'); return; }
    if (hit.id === cmd.filletA) { toast('서로 다른 두 선을 선택하세요'); return; }
    const a = S.entities.find(e => e.id === cmd.filletA);
    const pick1 = cmd.filletP || cp;
    cmd.filletA = null; cmd.filletP = null;
    if (!a) { return; }
    const res = t === 'fillet' ? filletTwoLines(a, pick1, hit, cp, S.filletR || 0) : chamferTwoLines(a, pick1, hit, cp, S.chaD1 || 0, S.chaD2 || 0);
    if (!res) return;
    if (res.error) { toast(res.error); return; }
    pushUndo();
    Object.assign(a, res.a); Object.assign(hit, res.b);
    if (res.arc) addEntity(res.arc);
    if (res.line) addEntity(res.line);
    spatial.markDirty(); afterDocChange();
    toast(t === 'fillet' ? ((S.filletR || 0) > 0 ? `필렛 R ${fmtNum(S.filletR, 1)} 완료` : '직각 코너 연결 완료') : '모따기 완료');
  } else if (t === 'matchprop') {
    const cp = (cmd.cursor && Number.isFinite(cmd.cursor.x)) ? cmd.cursor : p;
    const tol = (IS_TOUCH ? 18 : 11) / S.view.scale;
    const hit = hitTest(cp.x, cp.y, tol);
    if (!hit) { toast('객체를 탭하세요'); return; }
    if (!cmd.srcId) { cmd.srcId = hit.id; toast(`원본: ${TYPE_KO[hit.type] || '객체'} (${hit.layer}) — 특성을 받을 대상을 탭하세요`); return; }
    const src = S.entities.find(e => e.id === cmd.srcId); if (!src) { cmd.srcId = null; return; }
    if (hit.id === src.id) { toast('다른 대상을 탭하세요'); return; }
    pushUndo();
    hit.layer = src.layer; hit.color = src.color ?? null; hit.lw = src.lw ?? null;
    spatial.markDirty(); afterDocChange();
    toast(`특성 복사 — ${hit.layer} 레이어 · ${src.lw != null ? src.lw : '레이어 따름'} 굵기`);
  } else if (t === 'list') {
    const cp = (cmd.cursor && Number.isFinite(cmd.cursor.x)) ? cmd.cursor : p;
    const tol = (IS_TOUCH ? 18 : 11) / S.view.scale;
    const hit = hitTest(cp.x, cp.y, tol);
    if (!hit) { toast('객체를 탭하세요'); return; }
    showListInfo([hit]); setTool('select'); return;
  } else if (t === 'id') {
    const cp = (cmd.cursor && Number.isFinite(cmd.cursor.x)) ? cmd.cursor : p;
    setTool('select');
    cmd.result = null;
    showMeasureHud(`📍 좌표 <b>X ${fmtNum(cp.x, 1)}</b> · <b>Y ${fmtNum(cp.y, 1)}</b> · Z 0.0 mm`);
    toast(`ID — X ${fmtNum(cp.x, 1)} · Y ${fmtNum(cp.y, 1)} · Z 0.0 mm`);
    cmdLog(`ID 좌표: X ${fmtNum(cp.x, 1)} Y ${fmtNum(cp.y, 1)} Z 0`);
    return;
  } else if (t === 'block') {
    const def = BLOCK_MAP[cmd.block];
    if (!def) return;
    const lay = ensureLayer(def.layer);
    if (lay.visible === false || lay.locked) { toast(`레이어 '${def.layer}'가 숨김/잠금 상태입니다 — 레이어에서 풀어 주세요`); return; }
    pushUndo();
    addEntity({ type: 'block', name: def.id, layer: def.layer, color: null, lw: null, x: p.x, y: p.y, rot: S.blockRot || 0 });
    toast(`${def.name} 배치 · ${def.layer} 레이어`);
    renderBlockGrid(); afterDocChange();
  } else if (t === 'calib') {
    const cp = cmd.cursor && Number.isFinite(cmd.cursor.x) ? cmd.cursor : p;
    cmd.pts.push({ x: cp.x, y: cp.y });
    if (cmd.pts.length === 2) {
      toast('실제 길이(mm)를 입력하고 Enter를 누르세요');
      setTimeout(() => { const inp = $('numInput'); if (inp) { inp.focus(); } }, 40);
    }
  } else if (t === 'hatch') {
    const cp = cmd.cursor && Number.isFinite(cmd.cursor.x) ? cmd.cursor : p;
    const target = closedShapeAt(cp.x, cp.y);
    if (!target) { toast('해칭할 닫힌 사각형·폴리라인 안쪽을 탭하세요'); return; }
    applyHatchToShapes([target], cmd.hatchPattern || S.hatchPattern, cmd.hatchSpacing || S.hatchSpacing);
  }
  updatePrompt(); invalidate(); updateHistoryButtons();
}
function applyRotate(d, base) {
  const sel = selectedEntities().filter(e => !isLocked(e));
  if (sel.length && Math.abs(d) > 1e-6) { pushUndo(); sel.forEach(e => rotateEntity(e, d, base.x, base.y)); spatial.markDirty(); }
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
  else if (t === 'move' || t === 'copy' || t === 'rotate' || t === 'stretch' || t === 'align') {
    const pc = cmd.cursor, pp = cmd.pt;
    cmd = { tool: 'select', pts: [], result: null, cursor: pc, pt: pp, lastDir: null, trackPts: [] };
    updateToolButtons();
  }
  else if (t === 'dimcont') {
    const pc = cmd.cursor, pp = cmd.pt;
    cmd = { tool: 'select', pts: [], result: null, cursor: pc, pt: pp, lastDir: null, trackPts: [] };
    cmdLog('— 연쇄 치수 종료');
    updateToolButtons();
  }
  else if (t === 'dimradius' || t === 'dimdiameter') cmd.dimTarget = null;
  else if (t === 'break') { cmd.brId = null; cmd.brP1 = null; }
  else if (t === 'align' && cmd.pts.length === 2) {
    // Enter after 2 points = 이동만
    applyAlign(cmd.pts[0], cmd.pts[1], cmd.pts[0], cmd.pts[1]);
  }
  updatePrompt(); invalidate();
}

/* 직접 치수·좌표 입력 */
function applyNumInput(raw) {
  const s = String(raw || '').trim();
  if (!s) return false;
  const t = cmd.tool;
  if (t === 'select') { toast('도구를 먼저 선택하세요'); return false; }
  // ── 좌표 입력: 절대 x,y · 상대 @dx,dy · 극좌표 @거리<각도 ──
  if (s.includes(',') || s.includes('<')) {
    const base = cmd.pts && cmd.pts.length ? cmd.pts[cmd.pts.length - 1] : null;
    const cp = parsePolar(s, base);
    if (!cp) {
      if (s.startsWith('@') && !base) toast('기준점이 없습니다 — 먼저 점을 탭하거나 x,y로 입력하세요');
      else toast('좌표 형식: x,y · @dx,dy · @거리<각도');
      return false;
    }
    handlePoint({ x: cp.x, y: cp.y, type: 'num' });
    return true;
  }
  const up = s.toUpperCase();
  // ── 표준 서브옵션 ──
  if (t === 'line' && up === 'C') { closeLineLoop(); return true; }
  if (t === 'line' && up === 'U') { undoLineSeg(); return true; }
  if (t === 'poly' && up === 'C') { if (cmd.pts.length >= 3) { finishPoly(true); return true; } return false; }
  if (t === 'poly' && up === 'U') { if (cmd.pts.length) { cmd.pts.pop(); toast('직전 꼭짓점 취소'); return true; } return false; }
  if (t === 'circle' && up === 'D') { cmd.circleDiam = !cmd.circleDiam; updatePrompt(); toast(cmd.circleDiam ? '지름 모드 — 지름(mm) 입력' : '반지름 모드 — 반지름(mm) 입력'); return true; }
  if (t === 'xline' && (up === 'H' || up === 'V')) { cmd.xlMode = up; updatePrompt(); toast(up === 'H' ? '수평 보조선 — 기준점을 탭하세요' : '수직 보조선 — 기준점을 탭하세요'); return true; }
  if (t === 'fillet' && up === 'R') { cmd.filletPending = true; toast('필렛 반지름을 입력하세요 (0 = 직각 코너)'); return true; }
  if (t === 'chamfer' && up === 'D') { cmd.chaPending = 'd1'; toast('첫 번째 모따기 거리 d1을 입력하세요'); return true; }
  if (t === 'zoom') {
    if (up === 'E' || up === 'A') { fitView(); finishZoom(); toast('전체 범위 보기'); return true; }
    if (up === 'P') {
      const pv = cmd.zoomPrev || viewStack[viewStack.length - 1];
      if (pv) { S.view = { tx: pv.tx, ty: pv.ty, scale: pv.scale }; invalidate(); toast('이전 뷰'); }
      else toast('이전 뷰가 없습니다');
      finishZoom(); return true;
    }
    if (up === '+' || up === '=') { zoomAt(CW / 2, CH / 2, 1.25); finishZoom(); return true; }
    if (up === '-' || up === '_') { zoomAt(CW / 2, CH / 2, 0.8); finishZoom(); return true; }
  }
  const numv = parseFloat(s);
  if (!Number.isFinite(numv)) { toast('숫자를 입력하세요'); return false; }
  if (t === 'zoom') { if (!(numv > 0)) { toast('0보다 큰 배율을 입력하세요'); return false; } zoomAt(CW / 2, CH / 2, numv); finishZoom(); return true; }
  if (t === 'fillet' && cmd.filletPending) { if (numv < 0) return false; S.filletR = numv; cmd.filletPending = false; toast(`필렛 반지름 R=${fmtNum(numv, 1)} — 두 선을 차례로 탭하세요`); updatePrompt(); return true; }
  if (t === 'chamfer' && cmd.chaPending) {
    if (numv < 0) return false;
    if (cmd.chaPending === 'd1') { S.chaD1 = numv; cmd.chaPending = 'd2'; toast(`d1=${fmtNum(numv, 1)} — 두 번째 거리 d2를 입력하세요`); }
    else { S.chaD2 = numv; cmd.chaPending = null; toast(`모따기 거리 d1=${fmtNum(S.chaD1, 1)} · d2=${fmtNum(numv, 1)} — 두 선을 차례로 탭하세요`); }
    updatePrompt(); return true;
  }
  if (t === 'polygon') {
    if (!cmd.sides) {
      if (numv < 3 || numv > 64) { toast('변 개수는 3~64 사이로 입력하세요'); return false; }
      cmd.sides = Math.round(numv); updatePrompt(); toast(`정${cmd.sides}각형 — 중심점을 입력하세요`); return true;
    }
    if (!cmd.pts.length) { toast('먼저 중심점을 입력하세요 (x,y)'); return false; }
    if (!(numv > 0)) return false;
    // 숫자로 반지름을 입력하면 첫 꼭짓점은 오른쪽(0°) 기준 — 값이 재현 가능하도록 고정
    pushUndo(); addPolygonEnt(cmd.pts[0], numv, cmd.sides, 0); cmd.pts = []; updatePrompt(); invalidate(); updateHistoryButtons(); return true;
  }
  if (t === 'ellipse') {
    if (!cmd.pts.length) { toast('먼저 중심점을 입력하세요 (x,y)'); return false; }
    if (!(numv > 0)) return false;
    if (cmd.elRx == null) { cmd.elRx = numv; updatePrompt(); toast(`가로 반지름 ${fmtNum(numv, 0)} mm — 세로 반지름을 입력하세요`); return true; }
    pushUndo(); addEllipseEnt(cmd.pts[0], cmd.elRx, numv); cmd.pts = []; cmd.elRx = null; updatePrompt(); invalidate(); updateHistoryButtons(); return true;
  }
  if (t === 'scale') {
    if (!cmd.pts.length) { toast('먼저 기준점을 입력하세요 (x,y)'); return false; }
    if (!(numv > 0)) { toast('0보다 큰 배율을 입력하세요'); return false; }
    applyScale(numv, cmd.pts[0]); return true;
  }
  if (t === 'offset') {
    if (!(numv > 0)) { toast('0보다 큰 거리를 입력하세요'); return false; }
    S.offsetDist = numv; cmd.dist = numv;
    toast(cmd.targetId ? `오프셋 거리 ${fmtNum(numv, 0)} mm — 방향을 탭하세요` : `오프셋 거리 ${fmtNum(numv, 0)} mm — 객체를 탭하세요`);
    return true;
  }
  if (t === 'block') {
    S.blockRot = norm360(numv); toast(`블록 회전 ${Math.round(S.blockRot)}°`); updatePrompt(); invalidate(); return true;
  }
  if (t === 'hatch') {
    if (!(numv >= 20)) { toast('해칭 간격은 20mm 이상으로 입력하세요'); return false; }
    S.hatchSpacing = numv; cmd.hatchSpacing = numv;
    toast(`해칭 간격 ${fmtNum(numv, 0)} mm — 적용할 닫힌 도형을 탭하세요`); return true;
  }
  if (t === 'calib') {
    if (cmd.pts.length < 2) { toast('먼저 밑그림 위 두 점을 탭하세요'); return false; }
    if (!(numv > 0)) return false;
    if (!S.underlay) { toast('밑그림이 없습니다'); return false; }
    const a = cmd.pts[0], b = cmd.pts[1];
    const cur = Math.hypot(b.x - a.x, b.y - a.y);
    if (cur < 1e-6) return false;
    pushUndo();
    const k = numv / cur;
    const u = S.underlay;
    u.w *= k; u.h *= k;
    u.x = a.x + (u.x - a.x) * k; u.y = a.y + (u.y - a.y) * k;
    cmd.pts = [];
    updateUnderlayUI(); updatePrompt(); invalidate();
    toast(`스케일 보정 완료 · ${fmtNum(numv, 0)} mm 기준 (1 px = ${(u.w / u.pxW).toFixed(2)} mm)`);
    setTool('select');
    return true;
  }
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
    const c = cmd.pts[0]; const r = cmd.circleDiam ? numv / 2 : numv;
    pushUndo(); addEntity({ type: 'circle', layer: S.currentLayer, color: null, lw: null, cx: c.x, cy: c.y, r });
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

/* ═════════════════════ v3.1 신규 도형·편집 도구 헬퍼 ═════════════════════ */
function closeLineLoop() {
  if (!cmd.linePts || cmd.linePts.length < 3) { toast('닫으려면 점이 3개 이상 필요합니다'); return; }
  const a = cmd.linePts[cmd.linePts.length - 1], b = cmd.linePts[0];
  if (Math.hypot(a.x - b.x, a.y - b.y) > 1e-6) {
    pushUndo();
    addEntity({ type: 'line', layer: S.currentLayer, color: null, lw: null, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
  }
  cmd.pts = []; cmd.linePts = null; cmd.lineIds = null;
  spatial.markDirty(); updatePerfBadge();
  updatePrompt(); invalidate(); updateHistoryButtons();
  toast('선 닫기 완료 (C)');
  cmdLog('LINE — 닫기 완료 (C)');
}
function undoLineSeg() {
  if (!cmd.linePts || cmd.linePts.length < 2) { toast('취소할 선분이 없습니다'); return; }
  const id = cmd.lineIds && cmd.lineIds.pop();
  if (id != null) S.entities = S.entities.filter(e => e.id !== id);
  cmd.linePts.pop();
  const prev = cmd.linePts[cmd.linePts.length - 1];
  cmd.pts = [{ x: prev.x, y: prev.y }];
  spatial.markDirty(); updatePerfBadge(); updatePrompt(); invalidate();
  toast('직전 선분 취소 (U)');
}
function addPolygonEnt(c, r, sides, a0) {
  const pts = [];
  for (let i = 0; i < sides; i++) { const a = a0 + i * Math.PI * 2 / sides; pts.push({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, bulge: 0 }); }
  const e = addEntity({ type: 'poly', layer: S.currentLayer, color: null, lw: null, closed: true, pts, kind: 'polygon', sides });
  toast(`정${sides}각형 생성 · 반지름 ${fmtNum(r, 1)} mm`);
  return e;
}
function addEllipseEnt(c, rx, ry) {
  const N = 72; const pts = [];
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; pts.push({ x: c.x + Math.cos(a) * rx, y: c.y + Math.sin(a) * ry, bulge: 0 }); }
  addEntity({ type: 'poly', layer: S.currentLayer, color: null, lw: null, closed: true, pts, kind: 'ellipse', erx: rx, ery: ry });
  toast(`타원 생성 · 가로 ${fmtNum(rx, 1)} × 세로 ${fmtNum(ry, 1)} mm`);
}
function scaleEntity(e, k, bx, by) {
  const S2 = (x, y) => ({ x: bx + (x - bx) * k, y: by + (y - by) * k });
  if (e.type === 'line') { const a = S2(e.x1, e.y1), b = S2(e.x2, e.y2); e.x1 = a.x; e.y1 = a.y; e.x2 = b.x; e.y2 = b.y; }
  else if (e.type === 'poly') { e.pts.forEach(p => { const q = S2(p.x, p.y); p.x = q.x; p.y = q.y; }); }
  else if (e.type === 'hatch') { (e.pts || []).forEach(p => { const q = S2(p.x, p.y); p.x = q.x; p.y = q.y; }); if (e.spacing) e.spacing *= k; hatchCache.delete(e); }
  else if (e.type === 'circle' || e.type === 'arc') { const q = S2(e.cx, e.cy); e.cx = q.x; e.cy = q.y; e.r *= k; }
  else if (e.type === 'text') { const q = S2(e.x, e.y); e.x = q.x; e.y = q.y; e.h = (e.h || S.textH) * k; }
  else if (e.type === 'block') { const q = S2(e.x, e.y); e.x = q.x; e.y = q.y; e.sx = (e.sx == null ? 1 : e.sx) * k; e.sy = (e.sy == null ? 1 : e.sy) * k; }
  else if (e.type === 'point' || e.type === 'xline') { const q = S2(e.x, e.y); e.x = q.x; e.y = q.y; }
  else if (e.type === 'dim') {
    if (e.dimType === 'radius' || e.dimType === 'diameter') { const q = S2(e.cx, e.cy); e.cx = q.x; e.cy = q.y; e.r *= k; }
    else if (e.dimType === 'angular') { const q = S2(e.cx, e.cy); e.cx = q.x; e.cy = q.y; const a = S2(e.x1, e.y1), b = S2(e.x2, e.y2); e.x1 = a.x; e.y1 = a.y; e.x2 = b.x; e.y2 = b.y; if (e.rr) e.rr *= k; if (e.h) e.h *= k; }
    else if (e.dimType === 'leader') { const a = S2(e.x1, e.y1), b = S2(e.x2, e.y2); e.x1 = a.x; e.y1 = a.y; e.x2 = b.x; e.y2 = b.y; if (e.h) e.h *= k; }
    else { const a = S2(e.x1, e.y1), b = S2(e.x2, e.y2); e.x1 = a.x; e.y1 = a.y; e.x2 = b.x; e.y2 = b.y; e.off = (e.off || 0) * k; if (e.h) e.h *= k; if (e.ey1 != null) e.ey1 = S2(e.x1, e.ey1).y; if (e.ey2 != null) e.ey2 = S2(e.x2, e.ey2).y; }
  }
}
function applyScale(k, base) {
  const sel = selectedEntities().filter(e => !isLocked(e));
  if (!sel.length) { toast('선택된 객체가 없습니다'); setTool('select'); return; }
  if (!(k > 0)) { toast('0보다 큰 배율을 입력하세요'); return; }
  pushUndo();
  for (const e of sel) scaleEntity(e, k, base.x, base.y);
  spatial.markDirty(); updatePerfBadge();
  const pc = cmd.cursor, pp = cmd.pt;
  cmd = { tool: 'select', pts: [], result: null, cursor: pc, pt: pp, lastDir: null };
  toast(`축척 ${k.toFixed(3)}× 적용 · ${sel.length}개`);
  updateToolButtons(); updatePrompt(); selectionChanged(); updateHistoryButtons(); invalidate();
  if (mode3d) rebuild3D(true);
}

/* ── 필렛 · 모따기 기하 ── */
function lineIntersectP(e1, e2) {
  const d1x = e1.x2 - e1.x1, d1y = e1.y2 - e1.y1, d2x = e2.x2 - e2.x1, d2y = e2.y2 - e2.y1;
  const den = d1x * d2y - d1y * d2x;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((e2.x1 - e1.x1) * d2y - (e2.y1 - e1.y1) * d2x) / den;
  return { x: e1.x1 + t * d1x, y: e1.y1 + t * d1y };
}
function prepareCorner(e, pick, P) {
  const dx = e.x2 - e.x1, dy = e.y2 - e.y1, L = Math.hypot(dx, dy) || 1e-9;
  const ux = dx / L, uy = dy / L;
  const dot = (pick.x - P.x) * ux + (pick.y - P.y) * uy;
  const sgn = dot >= 0 ? 1 : -1;
  const u = { x: ux * sgn, y: uy * sgn };
  const d1 = Math.hypot(pick.x - e.x1, pick.y - e.y1), d2 = Math.hypot(pick.x - e.x2, pick.y - e.y2);
  return { u, far: d1 >= d2 ? '1' : '2' }; // 픽점에서 먼 끝점을 모서리/접점으로 교체
}
function cornerCoords(e, c, T) {
  return c.far === '1' ? { x1: T.x, y1: T.y, x2: e.x2, y2: e.y2 } : { x1: e.x1, y1: e.y1, x2: T.x, y2: T.y };
}
function filletTwoLines(e1, p1, e2, p2, R) {
  const P = lineIntersectP(e1, e2);
  if (!P) return { error: '두 선이 평행해 모서리를 만들 수 없습니다' };
  const c1 = prepareCorner(e1, p1, P), c2 = prepareCorner(e2, p2, P);
  if (!(R > 0)) return { a: cornerCoords(e1, c1, P), b: cornerCoords(e2, c2, P), arc: null };
  const dot = clamp(c1.u.x * c2.u.x + c1.u.y * c2.u.y, -1, 1);
  const th = Math.acos(dot);
  if (th < 0.01 || th > Math.PI - 0.01) return { error: '두 선이 평행하거나 일직선입니다' };
  const t = R / Math.tan(th / 2);
  const T1 = { x: P.x + c1.u.x * t, y: P.y + c1.u.y * t };
  const T2 = { x: P.x + c2.u.x * t, y: P.y + c2.u.y * t };
  let bx = c1.u.x + c2.u.x, by = c1.u.y + c2.u.y; const bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
  const distC = R / Math.sin(th / 2);
  const C = { x: P.x + bx * distC, y: P.y + by * distC };
  const aA = norm360(deg(Math.atan2(T1.y - C.y, T1.x - C.x))), aB = norm360(deg(Math.atan2(T2.y - C.y, T2.x - C.x)));
  let a0, a1;
  if (norm360(aB - aA) <= 180) { a0 = aA; a1 = aB; } else { a0 = aB; a1 = aA; }
  return {
    a: cornerCoords(e1, c1, T1), b: cornerCoords(e2, c2, T2),
    arc: { type: 'arc', layer: e1.layer, color: e1.color ?? null, lw: e1.lw ?? null, cx: C.x, cy: C.y, r: R, a0, a1 }
  };
}
function chamferTwoLines(e1, p1, e2, p2, d1, d2) {
  const P = lineIntersectP(e1, e2);
  if (!P) return { error: '두 선이 평행해 모따기를 만들 수 없습니다' };
  const c1 = prepareCorner(e1, p1, P), c2 = prepareCorner(e2, p2, P);
  if (!(d1 > 0) && !(d2 > 0)) return { a: cornerCoords(e1, c1, P), b: cornerCoords(e2, c2, P), line: null };
  const T1 = { x: P.x + c1.u.x * d1, y: P.y + c1.u.y * d1 };
  const T2 = { x: P.x + c2.u.x * d2, y: P.y + c2.u.y * d2 };
  return {
    a: cornerCoords(e1, c1, T1), b: cornerCoords(e2, c2, T2),
    line: { type: 'line', layer: e1.layer, color: e1.color ?? null, lw: e1.lw ?? null, x1: T1.x, y1: T1.y, x2: T2.x, y2: T2.y }
  };
}

/* ── 분해 · 결합 · 정리 · 재생성 ── */
function explodeSelection() {
  const targets = selectedEntities().filter(e => !isLocked(e) && (e.type === 'block' || e.type === 'poly'));
  if (!targets.length) { toast('분해할 블록·폴리선을 선택하세요'); return 0; }
  pushUndo();
  const ids = new Set(targets.map(e => e.id));
  S.entities = S.entities.filter(e => !ids.has(e.id));
  let made = 0;
  for (const e of targets) {
    if (e.type === 'block') {
      for (const p of blockWorldEntities(e)) { addEntity({ ...p, layer: e.layer, color: e.color ?? p.color ?? null, lw: e.lw ?? p.lw ?? null }); made++; }
    } else if (e.type === 'poly') {
      const pts = e.pts, n = pts.length, lim = e.closed ? n : n - 1;
      for (let i = 0; i < lim; i++) {
        const p = pts[i], q = pts[(i + 1) % n];
        if (p.bulge) {
          const midArr = bulgeArc(p, q, p.bulge);
          const mid = midArr[Math.floor(midArr.length / 2)];
          const arc = arcFrom3(p, mid, q);
          if (arc) { addEntity({ type: 'arc', layer: e.layer, color: e.color ?? null, lw: e.lw ?? null, ...arc }); made++; continue; }
        }
        addEntity({ type: 'line', layer: e.layer, color: e.color ?? null, lw: e.lw ?? null, x1: p.x, y1: p.y, x2: q.x, y2: q.y }); made++;
      }
    }
  }
  S.sel.clear(); spatial.markDirty(); afterDocChange(); updateHistoryButtons();
  toast(`분해 완료 — ${targets.length}개 객체 → ${made}개 생성`);
  cmdLog(`EXPLODE — ${targets.length}개 → ${made}개`);
  return made;
}
function joinSelection() {
  const lines = selectedEntities().filter(e => e.type === 'line' && !isLocked(e));
  if (lines.length < 2) { toast('결합할 선분을 2개 이상 선택하세요'); return 0; }
  const sb = selBounds(lines); const diag = sb ? Math.hypot(sb.x1 - sb.x0, sb.y1 - sb.y0) : 1000;
  const eps = Math.max(0.5, diag * 1e-5);
  const segs = lines.map(e => ({ e, a: { x: e.x1, y: e.y1 }, b: { x: e.x2, y: e.y2 }, used: false }));
  const eq = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) <= eps;
  const chains = [];
  for (let i = 0; i < segs.length; i++) {
    if (segs[i].used) continue;
    const pts = [segs[i].a, segs[i].b]; const used = [segs[i]]; segs[i].used = true;
    let ext = true;
    while (ext) {
      ext = false;
      for (const s of segs) {
        if (s.used) continue;
        const last = pts[pts.length - 1], first = pts[0];
        if (eq(last, s.a)) { pts.push(s.b); s.used = true; used.push(s); ext = true; break; }
        if (eq(last, s.b)) { pts.push(s.a); s.used = true; used.push(s); ext = true; break; }
        if (eq(first, s.b)) { pts.unshift(s.a); s.used = true; used.push(s); ext = true; break; }
        if (eq(first, s.a)) { pts.unshift(s.b); s.used = true; used.push(s); ext = true; break; }
      }
    }
    const closed = pts.length > 3 && eq(pts[0], pts[pts.length - 1]);
    if (closed) pts.pop();
    chains.push({ pts, closed, used });
  }
  const good = chains.filter(c => c.used.length >= 2 && (c.pts.length >= 3 || c.closed));
  if (!good.length) { toast('맞닿은 선분이 없어 결합할 수 없습니다'); return 0; }
  pushUndo();
  const removeIds = new Set(); for (const c of good) for (const s of c.used) removeIds.add(s.e.id);
  S.entities = S.entities.filter(e => !removeIds.has(e.id));
  const newIds = [];
  for (const c of good) {
    const first = c.used[0].e;
    const ne = addEntity({ type: 'poly', layer: first.layer, color: first.color ?? null, lw: first.lw ?? null, closed: !!c.closed, pts: c.pts.map(p => ({ x: p.x, y: p.y, bulge: 0 })) });
    newIds.push(ne.id);
  }
  S.sel = new Set(newIds);
  spatial.markDirty(); afterDocChange(); updateHistoryButtons();
  toast(`결합 완료 — 선분 ${removeIds.size}개 → 폴리선 ${newIds.length}개`);
  cmdLog(`JOIN — ${removeIds.size} → ${newIds.length}`);
  return newIds.length;
}
function purgeDoc() {
  const seen = new Set(); const out = [];
  let dup = 0, zero = 0, empty = 0;
  for (const e of S.entities) {
    if (e.type === 'line' && Math.hypot(e.x2 - e.x1, e.y2 - e.y1) < 1e-6) { zero++; continue; }
    if (e.type === 'poly' && (!e.pts || e.pts.length < 2)) { empty++; continue; }
    if (e.type === 'hatch' && (!e.pts || e.pts.length < 3)) { empty++; continue; }
    if (e.type === 'text' && !String(e.text || '').trim()) { empty++; continue; }
    const { id, ...rest } = e;
    const key = e.type + ':' + JSON.stringify(rest);
    if (seen.has(key)) { dup++; continue; }
    seen.add(key); out.push(e);
  }
  if (!dup && !zero && !empty) { toast('정리할 중복·빈 객체가 없습니다'); return 0; }
  pushUndo();
  S.entities = out; S.sel.clear();
  spatial.markDirty(); afterDocChange(); updateHistoryButtons();
  toast(`정리 완료 — 중복 ${dup} · 길이 0 ${zero} · 빈 객체 ${empty} 제거 (${out.length}개 남음)`);
  cmdLog(`PURGE — 중복 ${dup} · 길이 0 ${zero} · 빈 객체 ${empty} 제거`);
  return dup + zero + empty;
}
function regenView() {
  spatial.markDirty();
  spatial.ensure(S.entities);
  updatePerfBadge();
  invalidate();
  toast(`REGEN — 공간 인덱스 재작성 (${fmtNum(S.entities.length, 0)}개 · ${spatial.stats.lastBuildMs}ms)`);
  cmdLog(`REGEN — ${fmtNum(S.entities.length, 0)}개 · 인덱스 ${spatial.stats.lastBuildMs}ms`);
}

/* ── 객체 정보 (LIST) ── */
function fmtPt(p) { return `(${fmtNum(p.x, 1)}, ${fmtNum(p.y, 1)})`; }
function entityInfoHTML(e) {
  const L = layerOf(e.layer) || {};
  const kind = e.kind === 'ellipse' ? '타원(폴리선 근사)' : e.kind === 'polygon' ? `정${e.sides || ''}각형(폴리선)` : (TYPE_KO[e.type] || e.type);
  const rows = [['유형', kind], ['레이어', `${e.layer || '0'}${L.locked ? ' (잠금)' : ''}${L.visible === false ? ' (숨김)' : ''}`], ['색상', effColor(e)], ['선굵기', e.lw != null ? String(e.lw) : '레이어 따름']];
  const add = (k, v) => rows.push([k, String(v)]);
  if (e.type === 'line') { const len = Math.hypot(e.x2 - e.x1, e.y2 - e.y1); add('시작점', fmtPt({ x: e.x1, y: e.y1 })); add('끝점', fmtPt({ x: e.x2, y: e.y2 })); add('길이', `${fmtNum(len, 1)} mm`); add('각도', `${norm360(deg(Math.atan2(e.y2 - e.y1, e.x2 - e.x1))).toFixed(1)}°`); }
  else if (e.type === 'poly') { const n = e.pts.length; add('꼭짓점', `${n}개 · ${e.closed ? '닫힘' : '열림'}`); add('길이', `${fmtNum(polyLen(e), 1)} mm`); if (e.closed) { const ar = Math.abs(polyArea(e.pts)); add('면적', `${(ar / 1e6).toFixed(3)} ㎡ (${fmtNum(ar, 0)} mm²)`); } add('첫 점', fmtPt(e.pts[0])); }
  else if (e.type === 'circle') { add('중심', fmtPt(e)); add('반지름', `${fmtNum(e.r, 1)} mm`); add('지름', `${fmtNum(e.r * 2, 1)} mm`); add('둘레', `${fmtNum(2 * Math.PI * e.r, 1)} mm`); add('면적', `${(Math.PI * e.r * e.r / 1e6).toFixed(3)} ㎡`); }
  else if (e.type === 'arc') { const sw = norm360(e.a1 - e.a0) || 360; add('중심', fmtPt(e)); add('반지름', `${fmtNum(e.r, 1)} mm`); add('시작→끝 각', `${norm360(e.a0).toFixed(1)}° → ${norm360(e.a1).toFixed(1)}° (${sw.toFixed(1)}°)`); add('호 길이', `${fmtNum(e.r * rad(sw), 1)} mm`); }
  else if (e.type === 'text') { add('내용', String(e.text ?? '')); add('높이', `${fmtNum(e.h || S.textH, 1)} mm`); add('위치', fmtPt({ x: e.x, y: e.y })); add('회전', `${e.rot || 0}°`); }
  else if (e.type === 'dim') {
    if (e.dimType && e.dimType !== 'linear' && e.dimType !== 'aligned') {
      add('치수 유형', DIM_TYPES[e.dimType] || e.dimType); add('값', advDimValue(e, dimStyle()));
      if (e.dimType === 'radius' || e.dimType === 'diameter') { add('중심', fmtPt({ x: e.cx, y: e.cy })); add('반지름', `${fmtNum(e.r, 1)} mm`); add('각도', `${(e.ang || 0).toFixed(1)}°`); }
      else if (e.dimType === 'angular') { add('꼭짓점', fmtPt({ x: e.cx, y: e.cy })); add('호 반지름', `${fmtNum(e.rr || 0, 1)} mm`); }
      else if (e.dimType === 'leader') { add('화살표', fmtPt({ x: e.x1, y: e.y1 })); add('꺾임점', fmtPt({ x: e.x2, y: e.y2 })); add('문자', String(e.text || '')); }
    } else {
      const dg = dimGeom(e); add('측정 길이', `${fmtNum(dg.len, 1)} mm`); add('점1', fmtPt({ x: dg.p1.x, y: dg.p1.y })); add('점2', fmtPt({ x: dg.p2.x, y: dg.p2.y })); add('오프셋', `${fmtNum(e.off || 0, 1)} mm`);
    }
  }
  else if (e.type === 'block') { const def = BLOCK_MAP[e.name]; add('블록', def ? def.name : e.name); add('위치', fmtPt({ x: e.x, y: e.y })); add('회전', `${e.rot || 0}°`); }
  else if (e.type === 'hatch') { add('패턴', `${e.pattern || 'diag'} · 간격 ${fmtNum(e.spacing || 0, 0)} mm`); add('꼭짓점', `${(e.pts || []).length}개`); }
  else if (e.type === 'point') { add('좌표', `X ${fmtNum(e.x, 1)} · Y ${fmtNum(e.y, 1)} · Z 0`); }
  else if (e.type === 'xline') { add('기준점', fmtPt({ x: e.x, y: e.y })); add('방향', `${norm360(e.ang || 0).toFixed(1)}° (${Math.abs(e.ang || 0) < 1e-6 ? '수평' : Math.abs((e.ang || 0) - 90) < 1e-6 ? '수직' : '임의'})`); }
  return `<div class="info-item"><div class="info-head"><b>${esc(kind)}</b><span>#${e.id}</span></div><div class="info-rows">${rows.map(([k, v]) => `<div class="info-row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div></div>`;
}
function showListInfo(ents) {
  if (!ents || !ents.length) { toast('객체가 없습니다'); return; }
  $('infoTitle').textContent = `📋 객체 정보 (LIST) — ${ents.length}개`;
  $('infoBody').innerHTML = ents.map(entityInfoHTML).join('');
  $('infoModal').hidden = false;
  cmdLog(`LIST — ${ents.length}개 객체 정보 표시`);
}
function openHelp() { $('helpBody').innerHTML = cheatSheetHTML(); $('helpModal').hidden = false; cmdLog('HELP — 명령어 치트시트'); }
function closeHelp() { $('helpModal').hidden = true; }
function closeInfo() { $('infoModal').hidden = true; }

/* ═════════════════════ v3.1 명령어 커맨드라인 실행기 ═════════════════════ */
function cmdLog(text, cls) { if (cmdBar) cmdBar.log(text, cls); }
function enterCollect(id) {
  cmd = { tool: 'select', pts: [], result: null, collecting: id, cursor: cmd.cursor, pt: cmd.pt };
  toast('객체를 선택하고 Enter — 클릭/드래그 · ALL=전체');
  updatePrompt(); updateToolButtons(); invalidate();
}
function transitionCollect() {
  const c = cmd.collecting; if (!c) return;
  if (!S.sel.size) { toast('객체를 먼저 선택하세요'); return; }
  if (c === 'erase') { deleteSelection(); cmd.collecting = null; updatePrompt(); return; }
  if (c === 'explode') { cmd.collecting = null; explodeSelection(); updatePrompt(); return; }
  if (c === 'join') { cmd.collecting = null; joinSelection(); updatePrompt(); return; }
  if (c === 'array') { cmd.collecting = null; openArrayModal(); updatePrompt(); return; }
  startToolCommand(c);
}
function startToolCommand(id) {
  if (mode3d && id !== 'zoom') toggle3D(false);
  setTool(id);
  if (cmd.tool !== id) return; // setTool 거부(레이어 숨김 등)
  if (id === 'polygon') cmd.sides = null;
  if (id === 'zoom') cmd.zoomPrev = { ...S.view };
  const def = COMMANDS.find(c => c.id === id);
  if (def) cmdLog(`▸ ${def.aliases.slice(0, 3).join(' / ')} — ${def.desc}`);
  updatePrompt();
}
function finishZoom() { setTool('select'); updatePrompt(); }
function startDimContinue() {
  let base = null;
  for (let i = S.entities.length - 1; i >= 0; i--) {
    const e = S.entities[i];
    if (e.type === 'dim' && (!e.dimType || e.dimType === 'linear' || e.dimType === 'aligned')) { base = e; break; }
  }
  if (!base) { toast('먼저 선형(DLI) 또는 정렬(DAL) 치수를 하나 만드세요'); return; }
  if (mode3d) toggle3D(false);
  if (cmd.tool !== 'select') setTool('select');
  cmd = { tool: 'dimcont', pts: [], result: null, cursor: cmd.cursor, pt: cmd.pt, lastDir: null, trackPts: [], contBase: base, contPt: null };
  cmdLog('▸ DCO — 연쇄 치수: 이어서 기입할 점을 탭하세요 (Esc=종료)');
  updateToolButtons(); updatePrompt(); invalidate();
}
function finishActiveTool() {
  const t = cmd.tool;
  if (t === 'poly' && cmd.pts.length >= 2) finishPoly(false);
  else if (t === 'area' && cmd.pts.length >= 3) finishArea();
  if (cmd.tool !== 'select') setTool('select');
  updatePrompt();
  cmdLog('— 명령 종료 (Command:)');
}
function handleActiveToolInput(raw) {
  const t = cmd.tool;
  if (raw === '') { finishActiveTool(); return true; }
  if (t === 'text') return false;
  const up = raw.toUpperCase();
  const isNum = /^[-+]?[\d.]/.test(raw) || raw.includes(',') || raw.includes('<');
  const opt = ((t === 'line' || t === 'poly') && (up === 'C' || up === 'U')) || (t === 'circle' && up === 'D') ||
    (t === 'xline' && (up === 'H' || up === 'V')) || (t === 'fillet' && up === 'R') || (t === 'chamfer' && up === 'D') ||
    (t === 'zoom' && ['E', 'A', 'P', '+', '-', '='].includes(up));
  if (!isNum && !opt) {
    const def = lookupCommand(raw);
    if (def) { runCommand(def); return true; }
  }
  if (applyNumInput(raw)) return true;
  return false;
}
function runCommand(def) {
  lastCommand = def;
  const id = def.id;
  if (S.compare && id !== 'diff') exitCompare(true);
  if (mode3d && !['plot', 'est', 'diff', 'share', 'save', 'zoom', 'regen', 'layer', 'insert', 'help'].includes(id)) toggle3D(false);
  cmdLog(`▸ ${def.aliases.slice(0, 3).join(' / ')} — ${def.ko}`, 'run');
  switch (id) {
    case 'erase': if (S.sel.size) deleteSelection(); else enterCollect('erase'); break;
    case 'undo': undo(); break;
    case 'redo': redo(); break;
    case 'adim': autoDimension(); break;
    case 'purge': purgeDoc(); break;
    case 'regen': regenView(); break;
    case 'help': openHelp(); break;
    case 'layer': openLayers(); break;
    case 'insert': openInsertModal(); break;
    case 'plot': openPlot(); break;
    case 'sheet': openSheet(); break;
    /* v4.0 프로 완전체 */
    case 'properties': openProperties(); break;
    case 'dimaligned': startToolCommand('dimaligned'); break;
    case 'dimradius': startToolCommand('dimradius'); break;
    case 'dimdiameter': startToolCommand('dimdiameter'); break;
    case 'dimangular': startToolCommand('dimangular'); break;
    case 'leader': startToolCommand('leader'); break;
    case 'dimcont': startDimContinue(); break;
    case 'dimstyle': openDimStyleModal(); break;
    case 'stretch': if (S.sel.size) startToolCommand('stretch'); else enterCollect('stretch'); break;
    case 'break': startToolCommand('break'); break;
    case 'align': if (S.sel.size) startToolCommand('align'); else enterCollect('align'); break;
    case 'block': openBlockDefModal(); break;
    case 'mtext': startToolCommand('mtext'); break;
    case 'table': openTableModal(); break;
    case 'mep': runAutoMep(); break;
    case 'autoac': openAutoPanel('ac'); break;
    case 'autoelec': openAutoPanel('el'); break;
    case 'autopl': openAutoPanel('pl'); break;
    case 'equip': openAutoPanel('eq'); break;
    case 'est': openEstimateDrawer(); break;
    case 'diff': openCompareModal(); break;
    case 'share': openShareModal(); break;
    case 'save': saveJSON(); break;
    case 'list': if (S.sel.size) showListInfo(selectedEntities().filter(isVisible)); else startToolCommand('list'); break;
    case 'explode': if (S.sel.size) explodeSelection(); else enterCollect('explode'); break;
    case 'join': if (S.sel.size) joinSelection(); else enterCollect('join'); break;
    case 'array': if (S.sel.size) openArrayModal(); else enterCollect('array'); break;
    case 'move': case 'copy': case 'rotate': case 'mirror': case 'scale':
      if (S.sel.size) startToolCommand(id); else enterCollect(id);
      break;
    default: startToolCommand(id);
  }
  updatePrompt();
}
function executeCommandLine(raw) {
  const s = String(raw == null ? '' : raw).trim();
  // 1) 객체 선택 대기 (collecting) 중
  if (cmd.tool === 'select' && cmd.collecting) {
    if (!s) { transitionCollect(); return; }
    if (s.toUpperCase() === 'ALL') {
      S.sel = new Set(S.entities.filter(e => isVisible(e) && !isLocked(e)).map(e => e.id));
      selectionChanged(); updatePrompt();
      toast(`${S.sel.size}개 전체 선택 — Enter로 계속`); cmdLog(`ALL — ${S.sel.size}개 선택`);
      return;
    }
  }
  // 2) 활성 도구 입력 (옵션 · 좌표 · 숫자)
  if (cmd.tool !== 'select') {
    if (handleActiveToolInput(s)) return;
    const def2 = lookupCommand(s);
    if (def2) { runCommand(def2); return; }
    return;
  }
  // 3) 빈 Enter/Space = 직전 명령 반복
  if (!s) {
    if (lastCommand) { cmdLog(`↻ ${lastCommand.aliases[0]} — 직전 명령 반복`); runCommand(lastCommand); }
    else cmdLog('명령어를 입력하세요 — HELP=전체 명령어');
    return;
  }
  // 4) 명령 해석
  const def = lookupCommand(s);
  if (!def) {
    toast(`알 수 없는 명령: ${s} — HELP로 명령어 목록을 보세요`);
    cmdLog(`✗ 알 수 없는 명령: ${s} — HELP=명령어 목록`, 'err');
    return;
  }
  runCommand(def);
}
function cancelCommandLine() {
  if (cmd.tool !== 'select' || cmd.collecting) {
    S.sel.clear();
    cmd = { tool: 'select', pts: [], result: null, cursor: cmd.cursor, pt: cmd.pt };
    selectionChanged(); updatePrompt();
    cmdLog('Esc — 취소 (Command:)', 'warn');
    return;
  }
  if (S.sel.size) { S.sel.clear(); inspOpen = false; selectionChanged(); cmdLog('Esc — 선택 해제', 'warn'); }
  else cmdLog('Esc — 취소', 'warn');
  updatePrompt();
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

function segIntersectsBox(ax, ay, bx, by, x0, y0, x1, y1) {
  const inside = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  if (inside(ax, ay) || inside(bx, by)) return true;
  const edges = [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]];
  for (const [ex1, ey1, ex2, ey2] of edges) {
    const d = (bx - ax) * (ey2 - ey1) - (by - ay) * (ex2 - ex1);
    if (Math.abs(d) < 1e-12) continue;
    const t = ((ex1 - ax) * (ey2 - ey1) - (ey1 - ay) * (ex2 - ex1)) / d;
    const u = ((ex1 - ax) * (by - ay) - (ey1 - ay) * (bx - ax)) / d;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true;
  }
  return false;
}
/* v4.0 크로싱 선택 — 객체 형상이 선택 사각형에 걸치는지 */
function entityCrossesBox(e, x0, y0, x1, y1) {
  if (e.type === 'block') { for (const p of blockWorldEntities(e)) if (entityCrossesBox(p, x0, y0, x1, y1)) return true; return false; }
  if (e.type === 'line') return segIntersectsBox(e.x1, e.y1, e.x2, e.y2, x0, y0, x1, y1);
  if (e.type === 'poly') {
    const pts = e.pts || [], n = pts.length; if (!n) return false;
    const lim = e.closed ? n : n - 1;
    for (let i = 0; i < lim; i++) { const p = pts[i], q = pts[(i + 1) % n]; if (segIntersectsBox(p.x, p.y, q.x, q.y, x0, y0, x1, y1)) return true; }
    return e.closed && pointInPoly(x0, y0, pts);
  }
  if (e.type === 'circle') {
    const nx = Math.max(x0, Math.min(e.cx, x1)), ny = Math.max(y0, Math.min(e.cy, y1));
    return Math.hypot(e.cx - nx, e.cy - ny) <= e.r;
  }
  if (e.type === 'arc') {
    const sw = norm360(e.a1 - e.a0) || 360, N = 24;
    let prev = null;
    for (let k = 0; k <= N; k++) {
      const a = rad(e.a0 + sw * k / N);
      const p = { x: e.cx + e.r * Math.cos(a), y: e.cy + e.r * Math.sin(a) };
      if (prev && segIntersectsBox(prev.x, prev.y, p.x, p.y, x0, y0, x1, y1)) return true;
      prev = p;
    }
    return false;
  }
  return true; // text · dim · hatch · point · xline — 바운딩 박스 겹침으로 판정
}
function doBoxSelect(b, shift) {
  const a = s2w(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1));
  const c = s2w(Math.max(b.x0, b.x1), Math.max(b.y0, b.y1));
  const x0 = Math.min(a.x, c.x), x1 = Math.max(a.x, c.x), y0 = Math.min(a.y, c.y), y1 = Math.max(a.y, c.y);
  const isWindow = b.x1 >= b.x0; // 좌→우 파란 윈도우(완전 포함) · 우→좌 초록 크로싱(걸침 포함)
  if (!shift) S.sel.clear();
  let n = 0;
  spatial.ensure(S.entities);
  const cand = spatial.query(x0, y0, x1, y1);
  for (const i of cand) {
    const e = S.entities[i];
    if (!e || !isVisible(e) || isLocked(e)) continue;
    const bb = spatial.bb(e); if (!bb) continue;
    const hits = bb.x1 >= x0 && bb.x0 <= x1 && bb.y1 >= y0 && bb.y0 <= y1;
    if (!hits) continue;
    if (isWindow) {
      // 윈도우 선택: 객체 전체가 사각형 안에 완전히 포함된 경우만
      if (bb.x0 >= x0 && bb.x1 <= x1 && bb.y0 >= y0 && bb.y1 <= y1) { S.sel.add(e.id); n++; }
    } else {
      // 크로싱 선택: 경계에 걸친 객체 포함
      if (entityCrossesBox(e, x0, y0, x1, y1)) { S.sel.add(e.id); n++; }
    }
  }
  S.selBox = { x0, y0, x1, y1 }; S.selMode = isWindow ? 'window' : 'crossing';
  selectionChanged();
  if (n) toast(`${isWindow ? '윈도우 선택 — 완전 포함' : '크로싱 선택 — 걸침 포함'} · ${n}개 객체`);
  cmdLog(`${isWindow ? 'WINDOW' : 'CROSSING'} 선택 — ${n}개`);
}

function handleCanvasClick(sx, sy, shift) {
  if (S.compare) { toast('비교 모드 — [비교 종료] 후 편집할 수 있습니다'); return; }
  if (autoPickState.active) {
    const wp = s2w(sx, sy);
    placeAutoBlock(autoPickState.kind, wp);
    if (autoPickState.kind === 'indoor') { updateCursorFromScreen(sx, sy); return; } // 콕콕 계속 배치
    endAutoPick(true);
    return;
  }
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
      else if (cmd.collecting) { S.sel.add(hit.id); }
      else { S.sel.clear(); S.sel.add(hit.id); S.selBox = null; S.selMode = null; }
    } else if (!shift && !cmd.collecting) { S.sel.clear(); S.selBox = null; S.selMode = null; }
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
    if (panBtn) { captureFastView(); gesture = { type: 'pan', sx: pos.x, sy: pos.y, tx: S.view.tx, ty: S.view.ty, moved: false }; cvs.classList.add('panning'); return; }
    if (SHARE_VIEW && cmd.tool === 'select' && e.button === 0) { captureFastView(); gesture = { type: 'pan', sx: pos.x, sy: pos.y, tx: S.view.tx, ty: S.view.ty, moved: false }; cvs.classList.add('panning'); return; }
    if (e.pointerType === 'mouse' && e.button === 2) { gesture = null; return; }
    if (cmd.tool === 'umove' && S.underlay && !S.underlay.locked) {
      pushUndo();
      gesture = { type: 'umove', id: e.pointerId, x0: pos.x, y0: pos.y, ux: S.underlay.x, uy: S.underlay.y, moved: false };
      return;
    }
    gesture = { type: 'tap', id: e.pointerId, x0: pos.x, y0: pos.y, t: performance.now(), moved: false, box: null, lp: null, drag: null };
    // v4.0 롱프레스(350ms) → 드래그 이동 (선택 도구 · 객체 위)
    if (cmd.tool === 'select' && !cmd.collecting && !SHARE_VIEW && e.button === 0) {
      const raw = s2w(pos.x, pos.y);
      const tol = (IS_TOUCH ? 16 : 10) / S.view.scale;
      const hit = hitTest(raw.x, raw.y, tol);
      const gRef = gesture;
      if (hit) {
        gRef.lp = { hitId: hit.id, start: { x: raw.x, y: raw.y }, timer: 0 };
        gRef.lp.timer = setTimeout(() => beginLongPressDrag(gRef), 350);
      } else if (lockedHitAt(raw.x, raw.y, tol)) {
        gRef.lp = { locked: true, timer: 0 };
        gRef.lp.timer = setTimeout(() => { if (gesture === gRef && gRef.lp && gRef.lp.locked) { toast('🔒 잠긴 레이어의 객체는 이동할 수 없습니다 — 레이어 잠금을 먼저 풀어 주세요'); gRef.lp = null; } }, 350);
      }
    }
    updateCursorFromScreen(pos.x, pos.y);
  } else if (ptrs.size === 2) {
    // 2손가락 = 핀치 줌 — 롱프레스 타이머·이동 드래그 즉시 취소
    cancelLongPress();
    if (gesture && gesture.drag) abortDrag();
    captureFastView();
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
  if (gesture && gesture.type === 'umove' && had && gesture.id === e.pointerId && S.underlay) {
    S.underlay.x = gesture.ux + (pos.x - gesture.x0) / S.view.scale;
    S.underlay.y = gesture.uy - (pos.y - gesture.y0) / S.view.scale;
    gesture.moved = true; invalidate(); return;
  }
  if (gesture && gesture.type === 'tap' && had && gesture.id === e.pointerId) {
    if (gesture.lp) {
      if (Math.hypot(pos.x - gesture.x0, pos.y - gesture.y0) > 8) { clearTimeout(gesture.lp.timer); gesture.lp = null; gesture.moved = true; }
      else return; // 롱프레스 대기 중 미세 흔들림 무시
    }
    if (gesture.drag) {
      // 롱프레스 이동 중 — 실시간 이동 (OSNAP · ORTHO · 극좌표 추적 반영)
      const pt = dragActivePoint(pos.x, pos.y);
      const dx = pt.x - gesture.drag.start.x, dy = pt.y - gesture.drag.start.y;
      for (let i = 0; i < gesture.drag.ids.length; i++) {
        const ent = S.entities.find(x => x.id === gesture.drag.ids[i]);
        if (!ent) continue;
        const c2 = JSON.parse(JSON.stringify(gesture.drag.orig[i]));
        translateEntity(c2, dx, dy);
        Object.assign(ent, c2);
      }
      gesture.drag.dx = dx; gesture.drag.dy = dy;
      spatial.markDirty();
      if (cmd.drag) { cmd.drag.cur = { x: pt.x, y: pt.y }; }
      if (pt.snap) cmd.pt = { x: pt.x, y: pt.y, type: pt.snap.type, snap: pt.snap };
      updateCoord(pt.x, pt.y);
      invalidate();
      return;
    }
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
  if (gesture.type === 'pan') { cvs.classList.remove('panning'); gesture = null; scheduleFastEnd(90); return; }
  if (gesture.type === 'pinch') { if (ptrs.size < 2) { gesture = null; scheduleFastEnd(90); } return; }
  if (gesture.type === 'umove') { gesture = null; return; }
  if (gesture.type === 'tap' && gesture.id === e.pointerId) {
    const g0 = gesture; gesture = null;
    if (g0.aborted) return;
    if (g0.lp) { clearTimeout(g0.lp.timer); g0.lp = null; }
    if (g0.drag) { finishDrag(g0); return; }
    if (cmd.tool === 'select' && g0.box) { doBoxSelect(g0.box, e.shiftKey || !!cmd.collecting); return; }
    handleCanvasClick(pos.x, pos.y, e.shiftKey);
  }
});
cvs.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); cancelLongPress(); if (gesture && gesture.drag) abortDrag(); gesture = null; cvs.classList.remove('panning'); });

/* ── v4.0 롱프레스 드래그 이동 핸들러 ── */
function lockedHitAt(wx, wy, tol) {
  spatial.ensure(S.entities);
  const cand = spatial.query(wx - tol, wy - tol, wx + tol, wy + tol);
  for (const i of cand) {
    const e = S.entities[i];
    if (!e || !isVisible(e) || !isLocked(e)) continue;
    if (hitEntity(e, wx, wy, tol)) return true;
  }
  return false;
}
function cancelLongPress() {
  if (gesture && gesture.lp) { clearTimeout(gesture.lp.timer); gesture.lp = null; }
}
function beginLongPressDrag(g) {
  if (gesture !== g || !g.lp || g.lp.locked) return;
  const hit = S.entities.find(e => e.id === g.lp.hitId);
  if (!hit || isLocked(hit)) { toast('🔒 잠긴 레이어의 객체는 이동할 수 없습니다 — 레이어 잠금을 먼저 풀어 주세요'); g.lp = null; return; }
  if (!S.sel.has(hit.id)) { S.sel.clear(); S.sel.add(hit.id); S.selBox = null; inspOpen = false; selectionChanged(); }
  const sel = selectedEntities().filter(e => !isLocked(e));
  if (!sel.length) { toast('이동할 수 있는 객체가 없습니다'); g.lp = null; return; }
  pushUndo();
  g.drag = { start: { ...g.lp.start }, orig: sel.map(e => JSON.parse(JSON.stringify(e))), ids: sel.map(e => e.id), dx: 0, dy: 0 };
  g.lp = null;
  cmd.drag = { active: true, start: { ...g.drag.start }, cur: { ...g.drag.start } };
  try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) { /* noop */ }
  try { cvs.classList.add('moving'); } catch (e) { /* noop */ }
  toast('✥ 이동 중 — 손을 떼면 이 위치에 배치됩니다 (Esc=취소)');
  updatePrompt(); invalidate();
}
function abortDrag() {
  if (!gesture || !gesture.drag) return;
  const dr = gesture.drag;
  for (let i = 0; i < dr.ids.length; i++) {
    const ent = S.entities.find(x => x.id === dr.ids[i]);
    if (ent) Object.assign(ent, JSON.parse(JSON.stringify(dr.orig[i])));
  }
  if (S.undoStack.length) S.undoStack.pop();
  gesture.drag = null; gesture.aborted = true; cmd.drag = null;
  try { cvs.classList.remove('moving'); } catch (e) { /* noop */ }
  spatial.markDirty(); updateHistoryButtons(); invalidate();
}
function finishDrag(g) {
  const dx = g.drag.dx, dy = g.drag.dy;
  cmd.drag = null;
  try { cvs.classList.remove('moving'); } catch (e) { /* noop */ }
  spatial.markDirty();
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) {
    if (S.undoStack.length) S.undoStack.pop(); // 이동 없음 — Undo 1칸 회수
    updateHistoryButtons(); selectionChanged(); invalidate();
    toast('이동 없음 — 선택만 유지');
    return;
  }
  afterDocChange(); updateHistoryButtons(); selectionChanged();
  toast(`✥ 이동 완료 — ΔX ${fmtSigned(dx)} ΔY ${fmtSigned(dy)} · Undo 1단계에 기록`);
  cmdLog(`MOVE(롱프레스) — ${g.drag.ids.length}개 · ΔX ${fmtSigned(dx)} ΔY ${fmtSigned(dy)}`);
}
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
  captureFastView();
  zoomAt(sx, sy, f);
  updateCursorFromScreen(sx, sy);
  scheduleFastEnd(110);
}, { passive: false });

/* ───────────────────── 키보드 ───────────────────── */
const KEY_TOOL = { v: 'select', l: 'line', p: 'poly', r: 'rect', c: 'circle', a: 'arc', t: 'text', d: 'dim', m: 'move', k: 'copy', q: 'rotate', e: 'measure', g: 'area', o: 'offset', x: 'trim', j: 'extend', i: 'mirror', u: 'autodim', h: 'hatch', y: 'array' };
document.addEventListener('keydown', (ev) => {
  const tag = (ev.target && ev.target.tagName) || '';
  const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  const mod = ev.ctrlKey || ev.metaKey;
  if (mod && (ev.key === 'z' || ev.key === 'Z')) { ev.preventDefault(); if (inField) ev.target.blur(); if (ev.shiftKey) redo(); else undo(); return; }
  if (mod && (ev.key === 'y' || ev.key === 'Y')) { ev.preventDefault(); redo(); return; }
  if (mod && (ev.key === 's' || ev.key === 'S')) { ev.preventDefault(); saveJSON(); return; }
  if (ev.key === 'Escape') {
    if (cmd.drag && cmd.drag.active) { ev.preventDefault(); abortDrag(); return; }
    if (!$('textModal').hidden) { closeTextModal(); return; }
    if (!$('mtextModal').hidden) { closeMtextModal(); return; }
    if (!$('plotModal').hidden) { closePlot(); return; }
    if (!$('dimStyleModal').hidden) { closeDimStyleModal(); return; }
    if (!$('blockDefModal').hidden) { closeBlockDefModal(); return; }
    if (!$('insertModal').hidden) { closeInsertModal(); return; }
    if (!$('tableModal').hidden) { closeTableModal(); return; }
    if (!$('sheetModal').hidden) { closeSheet(); return; }
    if (!$('shareModal').hidden) { closeShareModal(); return; }
    if (!$('compareModal').hidden) { closeCompareModal(); return; }
    if (!$('arrayModal').hidden) { closeArrayModal(); return; }
    if (!$('fileMenu').hidden) { closeFileMenu(); return; }
    if (!$('layerDrawer').hidden) { closeLayers(); return; }
    if (!$('blockDrawer').hidden) { closeBlockDrawer(); return; }
    if (!$('underlayDrawer').hidden) { closeUnderlayDrawer(); return; }
    if (inField) { ev.target.blur(); return; }
    if (mode3d) return;
    if (cmd.collecting) { cmd.collecting = null; updatePrompt(); return; }
    if (cmd.tool !== 'select') { S.sel.clear(); cmd.pts = []; setTool('select'); selectionChanged(); updatePrompt(); return; }
    if (cmd.pts.length || cmd.result) { resetCmd(); return; }
    if (S.sel.size) { S.sel.clear(); inspOpen = false; selectionChanged(); }
    return;
  }
  if (inField) return;
  if (mode3d) return;
  if (SHARE_VIEW) {
    if (ev.key === 'f' || ev.key === 'F') fitView();
    else if (ev.key === 'Escape' && cmd.tool !== 'select') setTool('select');
    return;
  }
  if (ev.key === 'Enter') { ev.preventDefault(); genericFinish(); return; }
  if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); deleteSelection(); return; }
  if (ev.key === ' ') { spaceDown = true; ev.preventDefault(); cvs.classList.add('spacepan'); return; }
  if (ev.key === 'F3') { ev.preventDefault(); setToggle('snap', !S.snap); return; }
  if (ev.key === 'F7') { ev.preventDefault(); setToggle('grid', !S.grid); return; }
  if (ev.key === 'F8') { ev.preventDefault(); setToggle('ortho', !S.ortho); return; }
  if (ev.key === 'F10') { ev.preventDefault(); cyclePolar(); return; }
  if (ev.key === 'F11') { ev.preventDefault(); setToggle('track', !S.track); toast(S.track ? '객체 스냅 추적(OTRACK) ON — 스냅점에 잠시 머무르면 추적선이 생깁니다' : '객체 스냅 추적 OFF'); return; }
  if (ev.key === 'f' || ev.key === 'F') { fitView(); return; }
  if (ev.key.length === 1) {
    const k = ev.key.toLowerCase();
    if (/[0-9.\-@,]/.test(ev.key)) { ev.preventDefault(); const inp = $('numInput'); inp.focus(); inp.value = ev.key; return; }
    if (cmd.tool === 'poly' && k === 'c' && cmd.pts.length >= 3) { finishPoly(true); return; }
    if (cmd.tool === 'block' && k === 'r') { rotateBlockPreview(); return; }
    if (KEY_TOOL[k]) setTool(KEY_TOOL[k]);
  }
});
document.addEventListener('keyup', (ev) => { if (ev.key === ' ') { spaceDown = false; cvs.classList.remove('spacepan'); } });

/* ───────────────────── 토글 ───────────────────── */
function setToggle(name, val) {
  S[name] = !!val;
  if (name === 'ortho' && S.ortho && S.polar) { S.polar = false; const p = $('tgPolar'); if (p) p.classList.remove('on'); }
  if (name === 'polar' && S.polar && S.ortho) { S.ortho = false; $('tgOrtho').classList.remove('on'); }
  const id = name === 'snap' ? 'tgSnap' : name === 'ortho' ? 'tgOrtho' : name === 'grid' ? 'tgGrid' : name === 'polar' ? 'tgPolar' : 'tgTrack';
  const el = $(id); if (el) el.classList.toggle('on', S[name]);
  invalidate();
}
function updateTogglesUI() {
  $('tgSnap').classList.toggle('on', S.snap);
  $('tgOrtho').classList.toggle('on', S.ortho);
  $('tgGrid').classList.toggle('on', S.grid);
  const p = $('tgPolar'); if (p) p.classList.toggle('on', S.polar);
  const k = $('tgTrack'); if (k) k.classList.toggle('on', S.track);
}
const POLAR_INCS = [45, 30, 15, 90];
function cyclePolar() {
  if (!S.polar) { S.polar = true; S.polarInc = POLAR_INCS[0]; if (S.ortho) { S.ortho = false; $('tgOrtho').classList.remove('on'); } }
  else {
    const i = POLAR_INCS.indexOf(S.polarInc);
    if (i < POLAR_INCS.length - 1) S.polarInc = POLAR_INCS[i + 1];
    else S.polar = false;
  }
  const p = $('tgPolar'); if (p) p.classList.toggle('on', S.polar);
  toast(S.polar ? `극좌표 추적 ON · ${S.polarInc}° (F10 — 다시 누르면 증분 변경)` : '극좌표 추적 OFF (F10)');
  invalidate();
}

/* ───────────────────── 인스펙터 ───────────────────── */
function lwOptions(cur) {
  const list = LW_SELECT.slice();
  if (cur != null && !list.some(v => Math.abs(v - cur) < 0.005)) list.push(normLw(cur, 0.25));
  let out = `<option value="" ${cur == null ? 'selected' : ''}>레이어 따름</option>`;
  out += list.map(v => `<option value="${v}" ${cur != null && Math.abs(v - cur) < 0.005 ? 'selected' : ''}>${v.toFixed(2)} mm</option>`).join('');
  return out;
}
function ltOptions(cur) {
  let out = `<option value="" ${!cur ? 'selected' : ''}>레이어 따름</option>`;
  out += LINETYPES.map(t => `<option value="${t.id}" ${cur === t.id ? 'selected' : ''}>${t.name}</option>`).join('');
  return out;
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
  h += `<div class="fgrid"><label>레이어<select data-f="layer">${layerOpts}</select></label><label>선가중치<select data-f="lw">${lwOptions(first.lw)}</select></label></div>`;
  h += `<div class="fgrid"><label>선종류<select data-f="lt">${ltOptions(first.lt || null)}</select></label><div></div></div>`;
  h += `<div class="frow"><span class="flabel">색상</span><label class="chk"><input type="checkbox" data-f="colorOn" ${first.color == null ? 'checked' : ''}> 레이어 따름</label><div style="flex:1"></div><input type="color" data-f="color" value="${effColor(first)}"></div>`;
  if (single) {
    if (single.type === 'line') {
      h += `<div class="fgrid three"><label>X1<input type="number" step="1" data-f="x1" value="${round2(single.x1)}"></label><label>Y1<input type="number" step="1" data-f="y1" value="${round2(single.y1)}"></label><label>X2<input type="number" step="1" data-f="x2" value="${round2(single.x2)}"></label></div>`;
      h += `<div class="fgrid three"><label>Y2<input type="number" step="1" data-f="y2" value="${round2(single.y2)}"></label><div></div><div></div></div>`;
      const L = Math.hypot(single.x2 - single.x1, single.y2 - single.y1);
      const ang = deg(Math.atan2(single.y2 - single.y1, single.x2 - single.x1));
      h += `<div class="fgrid"><label>길이(mm)<input type="number" step="1" min="0.01" data-f="len" value="${round2(L)}"></label><label>각도(°)<input type="number" step="1" data-f="ang" value="${round2(ang)}"></label></div>`;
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
      if (String(single.text || '').includes('\n')) h += `<div class="frow frow-multi"><span class="flabel">내용</span><textarea data-f="text" rows="3">${esc(single.text)}</textarea></div>`;
      else h += `<div class="frow"><span class="flabel">내용</span><input type="text" data-f="text" value="${esc(single.text)}"></div>`;
      h += `<div class="fgrid three"><label>높이<input type="number" step="10" data-f="h" value="${round2(single.h)}"></label><label>회전 °<input type="number" step="1" data-f="rot" value="${round2(single.rot || 0)}"></label><label>X<input type="number" step="1" data-f="x" value="${round2(single.x)}"></label></div>`;
      h += `<div class="fgrid three"><label>Y<input type="number" step="1" data-f="y" value="${round2(single.y)}"></label><div></div><div></div></div>`;
    } else if (single.type === 'block') {
      const def = blockDef(single.name);
      h += `<div class="readout">${esc(def ? def.name : single.name)}${def && def.user ? ' (사용자 블록)' : ''} · ${esc(single.layer)}<br>회전 ${Math.round(single.rot || 0)}° · 축척 ${round2(single.sx == null ? 1 : single.sx)}×${round2(single.sy == null ? 1 : single.sy)}</div>`;
      h += `<div class="fgrid three"><label>X<input type="number" step="1" data-f="x" value="${round2(single.x)}"></label><label>Y<input type="number" step="1" data-f="y" value="${round2(single.y)}"></label><label>회전 °<input type="number" step="15" data-f="rot" value="${round2(single.rot || 0)}"></label></div>`;
      h += `<div class="fgrid three"><label>축척 X<input type="number" step="0.1" data-f="sx" value="${round2(single.sx == null ? 1 : single.sx)}"></label><label>축척 Y<input type="number" step="0.1" data-f="sy" value="${round2(single.sy == null ? 1 : single.sy)}"></label><div></div></div>`;
    } else if (single.type === 'hatch') {
      const pdef = HATCH_PATTERNS.find(p => p.id === single.pattern) || HATCH_PATTERNS[0];
      h += `<div class="readout">해칭 · ${esc(pdef.name)}<br>간격 ${fmtNum(single.spacing || HATCH_DEFAULT_SPACING, 0)} mm · 꼭짓점 ${(single.pts || []).length}개</div>`;
    } else if (single.type === 'dim') {
      if (single.dimType && single.dimType !== 'linear' && single.dimType !== 'aligned') {
        const dt = DIM_TYPES[single.dimType] || '치수';
        h += `<div class="readout">${esc(dt)} · ${esc(advDimValue(single, dimStyle()))}</div>`;
        if (single.dimType === 'radius' || single.dimType === 'diameter') {
          h += `<div class="fgrid three"><label>반지름<input type="number" step="1" min="0.01" data-f="r" value="${round2(single.r)}"></label><label>각도 °<input type="number" step="1" data-f="ang2" value="${round2(single.ang || 0)}"></label><label>문자 높이<input type="number" step="10" data-f="h" value="${round2(single.h || dimStyle().textH)}"></label></div>`;
        } else if (single.dimType === 'angular') {
          h += `<div class="fgrid"><label>호 반지름<input type="number" step="10" data-f="rr" value="${round2(single.rr || 0)}"></label><label>문자 높이<input type="number" step="10" data-f="h" value="${round2(single.h || dimStyle().textH)}"></label></div>`;
        } else if (single.dimType === 'leader') {
          h += `<div class="fgrid"><label>문자 높이<input type="number" step="10" data-f="h" value="${round2(single.h || S.textH)}"></label><div></div></div>`;
        }
        h += `<div class="frow"><span class="flabel">문자</span><input type="text" data-f="dimText" placeholder="비움 = 측정값 자동" value="${esc(single.text || '')}"></div>`;
      } else {
        const dg = dimGeom(single);
        h += `<div class="readout">${single.dimType === 'linear' ? '선형 치수' : '정렬 치수'} · 측정값 ${fmtNum(dg.len, 1)} mm · ${(dg.len / 1000).toFixed(2)} m</div>`;
        h += `<div class="fgrid"><label>치수선 오프셋<input type="number" step="10" data-f="off" value="${round2(single.off || 0)}"></label><label>문자 높이<input type="number" step="10" data-f="h" value="${round2(single.h || S.dimTextH)}"></label></div>`;
        h += `<div class="frow"><span class="flabel">문자</span><input type="text" data-f="dimText" placeholder="비움 = 측정값 자동" value="${esc(single.text || '')}"></div>`;
      }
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
  else if (f === 'lw') { pushUndo(); const val = t.value === '' ? null : normLw(parseFloat(t.value), 0.25); sel.forEach(e => { e.lw = val; }); }
  else if (f === 'lt') { pushUndo(); const val = t.value === '' ? null : t.value; sel.forEach(e => { e.lt = val; }); }
  else if (single) {
    if (f === 'closed') { pushUndo(); single.closed = t.checked; }
    else if (f === 'text') { pushUndo(); single.text = t.value; }
    else if (f === 'dimText') { pushUndo(); single.text = t.value.trim() || null; }
    else if (f === 'len' || f === 'ang') {
      const v = parseFloat(t.value);
      if (!Number.isFinite(v) || (f === 'len' && !(v > 0)) || single.type !== 'line') { renderInspector(); return; }
      pushUndo();
      const L = Math.hypot(single.x2 - single.x1, single.y2 - single.y1) || 1;
      const a = f === 'ang' ? rad(v) : Math.atan2(single.y2 - single.y1, single.x2 - single.x1);
      const len = f === 'len' ? v : L;
      single.x2 = single.x1 + Math.cos(a) * len; single.y2 = single.y1 + Math.sin(a) * len;
    }
    else {
      const v = parseFloat(t.value);
      if (!Number.isFinite(v)) { renderInspector(); return; }
      pushUndo();
      if (f === 'h') { single.h = Math.max(1, v); }
      else if (f === 'rot') single.rot = v;
      else if (f === 'off' && single.type === 'dim') single.off = v;
      else if (f === 'r') single.r = Math.max(0.01, v);
      else if (f === 'ang2') single.ang = v;
      else if (f === 'rr') single.rr = Math.max(1, v);
      else if (f === 'sx') single.sx = v || 1;
      else if (f === 'sy') single.sy = v || 1;
      else if (['cx', 'cy', 'a0', 'a1', 'x', 'y', 'x1', 'y1', 'x2', 'y2'].includes(f)) single[f] = v;
    }
  }
  spatial.markDirty();
  renderInspector(); updateHistoryButtons(); invalidate();
  if (mode3d) rebuild3D(true);
}

/* ───────────────────── 레이어 드로어 ───────────────────── */
const EYE_ON = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>';
const EYE_OFF = '<path d="M4 4l16 16"/><path d="M9.9 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.1 4M6.2 7.5A16.8 16.8 0 0 0 2.5 12S6 18.5 12 18.5c1.1 0 2.1-.2 3-.5"/>';
const LOCK_ON = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';
const LOCK_OFF = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-1.9"/>';
const FRZ_ON = '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.2 5l2.8 2.3L14.8 5M9.2 19l2.8-2.3L14.8 19"/>';
const FRZ_OFF = '<path d="M12 5v14M5.2 8.5l13.6 7M18.8 8.5l-13.6 7"/>';
let layerRenameIdx = -1;
function commitLayerRename(i, rawVal) {
  const L = S.layers[i]; if (!L) return;
  const name = String(rawVal || '').trim().slice(0, 24);
  layerRenameIdx = -1;
  if (!name || name === L.name) { renderLayers(); return; }
  if (S.layers.some(x => x.name === name)) { toast('같은 이름의 레이어가 이미 있습니다'); renderLayers(); return; }
  pushUndo();
  const old = L.name;
  S.entities.forEach(e => { if (e.layer === old) e.layer = name; });
  L.name = name;
  if (S.currentLayer === old) S.currentLayer = name;
  afterDocChange(); renderLayers(); selectionChanged();
  toast(`레이어 이름 변경 — '${old}' → '${name}'`);
}
function deleteLayerAt(i) {
  const L = S.layers[i]; if (!L) return;
  if (L.name === '0') { toast("레이어 '0'은 삭제할 수 없습니다"); return; }
  if (L.name === S.currentLayer) { toast('현재 레이어는 삭제할 수 없습니다 — 다른 레이어를 현재로 지정하세요'); return; }
  pushUndo();
  let moved = 0;
  S.entities.forEach(e => { if (e.layer === L.name) { e.layer = '0'; moved++; } });
  S.layers.splice(i, 1);
  afterDocChange(); renderLayers(); selectionChanged();
  toast(`레이어 '${L.name}' 삭제${moved ? ` — 객체 ${moved}개를 '0' 레이어로 이동` : ''}`);
}
function renderLayers() {
  const list = $('layerList'); if (!list) return;
  const counts = {};
  for (const e of S.entities) counts[e.layer] = (counts[e.layer] || 0) + 1;
  const ltOptsHtml = (cur) => LINETYPES.map(t => `<option value="${t.id}" ${cur === t.id ? 'selected' : ''}>${t.name}</option>`).join('');
  const lwOptsHtml = (cur) => {
    const c = cur == null ? 0.25 : cur;
    let h = LW_SELECT.map(v => `<option value="${v}" ${Math.abs(c - v) < 0.005 ? 'selected' : ''}>${v.toFixed(2)}</option>`).join('');
    if (!LW_SELECT.some(v => Math.abs(c - v) < 0.005)) h += `<option value="${c}" selected>${round2(c)}</option>`;
    return h;
  };
  list.innerHTML = S.layers.map((L, i) => {
    const cur = L.name === S.currentLayer;
    const renaming = layerRenameIdx === i;
    return `
    <div class="layer-row ${cur ? 'current' : ''} ${L.frozen ? 'frozen' : ''}" data-i="${i}">
      <input type="color" class="lcol" data-act="color" value="${L.color}" title="레이어 색상" aria-label="${esc(L.name)} 색상">
      ${renaming ? `<input type="text" class="lrename" data-i="${i}" value="${esc(L.name)}" maxlength="24">` : `<span class="lname" title="탭 = 현재 레이어 · ✎ = 이름 변경">${esc(L.name)}</span>`}
      <span class="lcount">${counts[L.name] || 0}</span>
      ${cur ? '<span class="lcur">현재</span>' : ''}
      <button type="button" class="lbtn ${L.visible !== false ? 'on' : 'off'}" data-act="vis" title="${L.visible !== false ? '숨기기' : '표시하기'}" aria-label="표시 토글"><svg viewBox="0 0 24 24">${L.visible !== false ? EYE_ON : EYE_OFF}</svg></button>
      <button type="button" class="lbtn ${L.locked ? 'on' : 'off'}" data-act="lock" title="${L.locked ? '잠금 해제' : '잠금'}" aria-label="잠금 토글"><svg viewBox="0 0 24 24">${L.locked ? LOCK_ON : LOCK_OFF}</svg></button>
      <button type="button" class="lbtn ${L.frozen ? 'on frz' : 'off'}" data-act="frz" title="${L.frozen ? '동결 해제' : '동결'}" aria-label="동결 토글"><svg viewBox="0 0 24 24">${L.frozen ? FRZ_ON : FRZ_OFF}</svg></button>
    </div>
    <div class="layer-opts" data-i="${i}">
      <span class="lo-lab">선종류</span><select class="llt" data-act="lt" aria-label="${esc(L.name)} 선종류">${ltOptsHtml(L.lt || 'solid')}</select>
      <span class="lo-lab">굵기</span><select class="llw" data-act="lw" aria-label="${esc(L.name)} 선가중치">${lwOptsHtml(L.lw)}</select>
      <button type="button" class="lbtn lmini" data-act="rename" title="이름 변경" aria-label="이름 변경">✎</button>
      <button type="button" class="lbtn lmini" data-act="del" title="레이어 삭제" aria-label="레이어 삭제">🗑</button>
    </div>`;
  }).join('');
  updateStatusLayerChip();
}
function openLayers() { $('layerDrawer').hidden = false; $('backdrop').hidden = !IS_MOBILE(); document.body.classList.add('layers-open'); renderLayers(); }
function closeLayers() { $('layerDrawer').hidden = true; $('backdrop').hidden = true; document.body.classList.remove('layers-open'); }

/* ───────────────────── 토스트 ───────────────────── */
let toastTimer = 0;
function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

/* ───────────────────── 문자 모달 ───────────────────── */
let textModalCb = null;
function openTextModal(p, cb) {
  textPlacePos = { x: p.x, y: p.y };
  textModalCb = cb || null;
  $('textModal').hidden = false;
  const inp = $('textModalInput'); inp.value = '';
  const ttl = $('textModal').querySelector('.modal-title'); if (ttl) ttl.textContent = cb ? '지시선 문자 입력' : '문자 입력';
  setTimeout(() => { try { inp.focus(); } catch (e) { /* noop */ } }, 40);
}
function closeTextModal() { $('textModal').hidden = true; textPlacePos = null; textModalCb = null; }
function confirmTextModal() {
  const v = $('textModalInput').value.trim();
  if (textModalCb) {
    const cb = textModalCb;
    closeTextModal();
    if (v) cb(v);
    cmd.pts = [];
    updatePrompt(); invalidate(); updateHistoryButtons();
    return;
  }
  if (v && textPlacePos) {
    pushUndo();
    addEntity({ type: 'text', layer: S.currentLayer, color: null, lw: null, x: textPlacePos.x, y: textPlacePos.y, text: v, h: S.textH, rot: 0 });
  }
  closeTextModal();
  cmd.pts = [];
  updatePrompt(); invalidate(); updateHistoryButtons();
}

/* ═════════════════════ v4.0 프로 완전체 — 신규 도구·패널 로직 ═════════════════════ */

/* 선형 치수(DLI) — 치수선 위치에서 수평/수직 자동 판별 (ey1/ey2 = 실제 측정점) */
function makeLinearDim(a, b, loc, colorOverride) {
  const midx = (a.x + b.x) / 2, midy = (a.y + b.y) / 2;
  const horiz = Math.abs(loc.y - midy) >= Math.abs(loc.x - midx);
  if (horiz) {
    if (Math.abs(b.x - a.x) < 1e-6) return null;
    const sx = b.x >= a.x ? 1 : -1;
    const off = (loc.y - a.y) * sx;
    return { type: 'dim', dimType: 'linear', layer: S.currentLayer, color: colorOverride || null, lw: null, x1: a.x, y1: a.y, x2: b.x, y2: a.y, off, ey1: a.y, ey2: b.y, text: null, h: null };
  }
  if (Math.abs(b.y - a.y) < 1e-6) return null;
  const sy = b.y >= a.y ? 1 : -1;
  const off = (a.x - loc.x) * sy;
  return { type: 'dim', dimType: 'linear', layer: S.currentLayer, color: colorOverride || null, lw: null, x1: a.x, y1: a.y, x2: a.x, y2: b.y, off, ey1: a.y, ey2: b.y, text: null, h: null };
}

/* 정렬(ALIGN) — 원본 두 점 → 목표 두 점 (이동 · 회전 · 축척) */
function applyAlign(s1, d1, s2, d2) {
  const sel = selectedEntities().filter(e => !isLocked(e));
  if (!sel.length) { toast('선택된 객체가 없습니다'); setTool('select'); return; }
  const dx = d1.x - s1.x, dy = d1.y - s1.y;
  const a1 = Math.atan2(s2.y - s1.y, s2.x - s1.x), a2 = Math.atan2(d2.y - d1.y, d2.x - d1.x);
  const rot = deg(a2 - a1);
  const l1 = Math.hypot(s2.x - s1.x, s2.y - s1.y), l2 = Math.hypot(d2.x - d1.x, d2.y - d1.y);
  const k = l1 > 1e-6 && l2 > 1e-6 ? l2 / l1 : 1;
  const hasRot = Math.abs(rot) > 1e-6, hasScale = Math.abs(k - 1) > 1e-6 && Number.isFinite(k);
  pushUndo();
  for (const e of sel) {
    const cp = JSON.parse(JSON.stringify(e));
    translateEntity(cp, dx, dy);
    if (hasRot) rotateEntity(cp, rot, d1.x, d1.y);
    if (hasScale) scaleEntity(cp, k, d1.x, d1.y);
    Object.assign(e, cp);
  }
  spatial.markDirty();
  const pc = cmd.cursor, pp = cmd.pt;
  cmd = { tool: 'select', pts: [], result: null, cursor: pc, pt: pp, lastDir: null, trackPts: [] };
  afterDocChange(); updateToolButtons(); updatePrompt(); selectionChanged(); updateHistoryButtons();
  const msg = `정렬 완료 — 이동 ${fmtNum(Math.hypot(dx, dy), 1)} mm · 회전 ${rot.toFixed(1)}° · 축척 ${k.toFixed(3)}×`;
  toast(msg); cmdLog(`ALIGN — ${msg}`);
}

/* PR / PROPERTIES — 속성 인스펙터 열기 */
function openProperties() {
  if (mode3d) toggle3D(false);
  if (!S.sel.size) { toast('속성(PR) — 먼저 객체를 탭하거나 드래그로 선택하세요'); return; }
  inspOpen = true; renderInspector();
  toast(`속성 패널 — ${S.sel.size}개 선택 (숫자를 고치면 즉시 반영)`);
  cmdLog(`▸ PR — 속성 패널 (${S.sel.size}개)`);
}

/* 치수 스타일 (DST) */
function openDimStyleModal() {
  if (mode3d) toggle3D(false);
  const d = dimStyle();
  $('dsArrow').value = d.arrow; $('dsTextH').value = d.textH; $('dsDec').value = String(d.dec);
  $('dimStyleModal').hidden = false;
}
function closeDimStyleModal() { $('dimStyleModal').hidden = true; }
function applyDimStyleForm() {
  const arrow = Math.max(10, parseFloat($('dsArrow').value) || 130);
  const textH = Math.max(20, parseFloat($('dsTextH').value) || 180);
  const dec = Math.max(0, Math.min(3, parseInt($('dsDec').value, 10) || 0));
  pushUndo();
  S.dimStyle = { arrow, textH, dec };
  S.dimTextH = textH;
  closeDimStyleModal(); afterDocChange(); updateHistoryButtons();
  toast(`치수 스타일 — 화살표 ${fmtNum(arrow, 0)}mm · 문자 ${fmtNum(textH, 0)}mm · 소수 ${dec}자리`);
  cmdLog(`DIMSTYLE — 화살표 ${arrow} · 문자 ${textH} · 소수 ${dec}자리`);
}

/* 블록 정의 (B) */
function openBlockDefModal() {
  if (mode3d) toggle3D(false);
  const sel = selectedEntities().filter(e => !isLocked(e));
  if (!sel.length) { toast('블록으로 묶을 객체를 먼저 선택하세요 (B)'); return; }
  const bb = selBounds(sel) || { x0: 0, y0: 0, x1: 0, y1: 0 };
  const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
  let i = 1, name;
  do { name = '블록' + (i++); } while (Object.values(getUserBlocks()).some(b => b.name === name) || BLOCKS.some(b => b.name === name));
  $('bdName').value = name; $('bdBaseX').value = Math.round(cx); $('bdBaseY').value = Math.round(cy);
  $('bdInfo').textContent = `선택 ${sel.length}개 객체 → 이름 있는 새 블록으로 정의 (기준점 기준 로컬 좌표 저장 · I 삽입 · X 분해)`;
  $('blockDefModal').hidden = false;
}
function closeBlockDefModal() { $('blockDefModal').hidden = true; }
function confirmBlockDef() {
  const sel = selectedEntities().filter(e => !isLocked(e));
  if (!sel.length) { toast('선택된 객체가 없습니다'); closeBlockDefModal(); return; }
  const name = ($('bdName').value || '').trim() || ('블록' + (Object.keys(getUserBlocks()).length + 1));
  const bx = parseFloat($('bdBaseX').value) || 0, by = parseFloat($('bdBaseY').value) || 0;
  const id = 'U_' + name.replace(/[^\w가-힣]+/g, '_');
  const local = sel.map(e => { const c = JSON.parse(JSON.stringify(e)); delete c.id; translateEntity(c, -bx, -by); return c; });
  pushUndo();
  registerUserBlock({ id, name, user: true, base: { x: bx, y: by }, entities: local, cat: 'user', layer: S.currentLayer });
  const ids = new Set(sel.map(e => e.id));
  S.entities = S.entities.filter(e => !ids.has(e.id));
  const be = addEntity({ type: 'block', name: id, layer: S.currentLayer, color: null, lw: null, x: bx, y: by, rot: 0, sx: 1, sy: 1 });
  S.sel = new Set([be.id]);
  closeBlockDefModal(); spatial.markDirty();
  afterDocChange(); selectionChanged(); updateHistoryButtons();
  toast(`블록 정의 '${name}' — ${sel.length}개 → 블록 1개 (I 삽입 · X 분해)`);
  cmdLog(`BLOCK — '${name}' 정의 (${sel.length}개 객체 → 1개)`);
}

/* 블록 삽입 (I) — 사용자 블록 + 라이브러리 13종, 축척·회전 지정 */
function openInsertModal() {
  if (mode3d) toggle3D(false);
  const ub = Object.values(getUserBlocks());
  let h = '';
  if (ub.length) h += `<optgroup label="사용자 블록">${ub.map(b => `<option value="${esc(b.id)}">${esc(b.name)} (사용자)</option>`).join('')}</optgroup>`;
  h += `<optgroup label="라이브러리 블록">${BLOCKS.map(b => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}</optgroup>`;
  $('insBlock').innerHTML = h;
  $('insSx').value = 1; $('insSy').value = 1; $('insRot').value = 0;
  $('insertModal').hidden = false;
}
function closeInsertModal() { $('insertModal').hidden = true; }
function confirmInsert() {
  const name = $('insBlock').value;
  const def = blockDef(name); if (!def) { toast('블록을 선택하세요'); return; }
  const sx = parseFloat($('insSx').value) || 1, sy = parseFloat($('insSy').value) || 1, rot = parseFloat($('insRot').value) || 0;
  closeInsertModal();
  if (mode3d) toggle3D(false);
  const pc = cmd.cursor, pp = cmd.pt;
  cmd = { tool: 'insert', pts: [], result: null, cursor: pc, pt: pp, lastDir: null, trackPts: [], ins: { name, sx, sy, rot } };
  if (S.sel.size) { S.sel.clear(); renderInspector(); }
  updateToolButtons(); updatePrompt(); invalidate();
  toast(`삽입(I) — ${def.name} · ${rot}° · ${sx}×${sy} — 도면을 탭하세요`);
  cmdLog(`▸ I — 블록 삽입 '${def.name}' (축척 ${sx}×${sy}, 회전 ${rot}°)`);
}

/* 멀티라인 텍스트 (MT) */
let mtextPos = null;
function openMtextModal(pos) {
  mtextPos = { x: pos.x, y: pos.y };
  $('mtextInput').value = '';
  $('mtextH').value = S.textH;
  $('mtextModal').hidden = false;
  setTimeout(() => { try { $('mtextInput').focus(); } catch (e) { /* noop */ } }, 40);
}
function closeMtextModal() { $('mtextModal').hidden = true; mtextPos = null; }
function confirmMtext() {
  const txt = $('mtextInput').value.replace(/\r/g, '').replace(/\s+$/, '');
  const h = Math.max(10, parseFloat($('mtextH').value) || S.textH);
  if (txt && mtextPos) {
    pushUndo();
    addEntity({ type: 'text', layer: S.currentLayer, color: null, lw: null, x: mtextPos.x, y: mtextPos.y, text: txt, h, rot: 0, multi: txt.includes('\n') });
    afterDocChange(); updateHistoryButtons();
    toast(`멀티텍스트 삽입 — ${txt.split('\n').length}줄 · ${fmtNum(h, 0)} mm`);
  }
  closeMtextModal(); cmd.pts = []; updatePrompt(); invalidate();
}

/* 도면 내 표 (TABLE) — 실별 면적표 · 물량표 · 사용자 표 */
function tablePresetRows(kind, customText) {
  if (kind === 'area') {
    const rows = [['번호', '영역', '면적(㎡)', '둘레(m)']];
    const shapes = S.entities.filter(e => e.type === 'poly' && e.closed && (e.pts || []).length >= 3 && isVisible(e));
    const list = shapes.map(e => ({ area: Math.abs(polyArea(e.pts)) / 1e6, per: polyLen(e) / 1000 })).sort((a, b) => b.area - a.area).slice(0, 30);
    if (!list.length) return null;
    list.forEach((s, i) => rows.push([String(i + 1), '영역 ' + (i + 1), s.area.toFixed(2), s.per.toFixed(2)]));
    rows.push(['', '합계', list.reduce((a, s) => a + s.area, 0).toFixed(2), '']);
    return rows;
  }
  if (kind === 'qty') {
    const q = computeQty();
    const est = computeEstimate(S.entities.filter(isVisible), S.estimate);
    const rows = [['구분', '항목', '수량', '단위']];
    for (const r of q.rows) rows.push(['블록', r.name, String(r.n), '개']);
    for (const r of est.qtyRows.slice(0, 40)) rows.push([r.cat, r.name, String(r.qty), r.unit]);
    if (rows.length === 1) return null;
    return rows;
  }
  const lines = String(customText || '').split('\n').map(l => l.trim()).filter(Boolean);
  if (!lines.length) return null;
  return lines.map(l => l.split(/[|,\t]/).map(c => c.trim()));
}
function openTableModal() {
  if (mode3d) toggle3D(false);
  $('tblPreset').value = 'area';
  $('tblCustom').value = '항목|수량\n배관|12\n덕트|8';
  $('tblTextH').value = 140; $('tblRowH').value = 320;
  $('tableModal').hidden = false;
}
function closeTableModal() { $('tableModal').hidden = true; }
function confirmTable() {
  const kind = $('tblPreset').value;
  const rows = tablePresetRows(kind, $('tblCustom').value);
  if (!rows) { toast(kind === 'area' ? '닫힌 폴리라인 영역이 없습니다 — 사각형·폴리선을 먼저 그려 주세요' : '표로 만들 항목이 없습니다'); return; }
  const textH = Math.max(20, parseFloat($('tblTextH').value) || 140);
  const rowH = Math.max(textH * 1.4, parseFloat($('tblRowH').value) || 320);
  ensureLayer('문자');
  const t = buildTableEntities({ x: 0, y: 0, rows, rowH, textH, layer: '문자' });
  closeTableModal();
  if (mode3d) toggle3D(false);
  cmd = { tool: 'tableplace', pts: [], result: null, cursor: cmd.cursor, pt: cmd.pt, lastDir: null, trackPts: [], tableEnts: t.entities };
  S.sel.clear(); renderInspector();
  updateToolButtons(); updatePrompt(); invalidate();
  toast(`표(TABLE) — ${rows.length}행 × ${Math.max(...rows.map(r => r.length))}열 · 좌상단 위치를 탭하세요`);
  cmdLog(`▸ TABLE — ${rows.length}행 표 (${kind === 'area' ? '실별 면적표' : kind === 'qty' ? '물량표' : '사용자 표'})`);
}

/* 플롯 (PLOT) — 용지·방향·축척·흑백·영역 + PDF 저장 */
let lastPlotInfo = null;
let plotPxPerMm = 4.2;
function openPlot() {
  if (mode3d) toggle3D(false);
  if (S.compare) exitCompare(true);
  closeBlockDrawer(); closeUnderlayDrawer(); closeLayers(); closeFileMenu(); closeEstimateDrawer();
  $('mepPanel').hidden = true;
  const p = S.plot;
  $('pltPaper').value = p.paper || 'A3';
  $('pltOrient').value = p.orient || 'landscape';
  $('pltScale').value = p.scale || 'fit';
  $('pltColor').value = p.mono ? 'mono' : 'color';
  $('pltArea').value = p.area === 'window' && S.plotWin ? 'window' : 'all';
  $('pltWinInfo').textContent = S.plotWin ? `윈도우: (${fmtNum(S.plotWin.x0, 0)}, ${fmtNum(S.plotWin.y0, 0)}) ~ (${fmtNum(S.plotWin.x1, 0)}, ${fmtNum(S.plotWin.y1, 0)})` : '윈도우 미지정 — [영역 지정]으로 도면에서 두 점을 탭하세요';
  $('plotModal').hidden = false;
  renderPlotPreview();
}
function closePlot() { $('plotModal').hidden = true; }
function plotOptsFromForm() {
  return {
    paper: $('pltPaper').value, orient: $('pltOrient').value, scale: $('pltScale').value,
    mono: $('pltColor').value === 'mono', area: $('pltArea').value, win: S.plotWin
  };
}
function plotDrawEntity(pxPerMm) {
  return (e, g, v, colOverride) => drawEntity(e, true, colOverride || printColor(effColor(e)), g, v, 0, pxPerMm * 0.16);
}
function renderPlotPreview() {
  const opts = plotOptsFromForm();
  S.plot = { ...S.plot, ...opts };
  plotPxPerMm = 4.2;
  const ents = expandBlocksForExport(S.entities.filter(isVisible));
  const info = renderPlot($('plotCanvas'), ents, opts, { pxPerMm: plotPxPerMm, drawEntity: plotDrawEntity(plotPxPerMm) });
  lastPlotInfo = info;
  $('pltRatioChip').textContent = info.ratioLabel;
  const note = $('pltNote');
  note.textContent = info.fits
    ? `용지 ${opts.paper} ${opts.orient === 'portrait' ? '세로' : '가로'} · 축척 ${info.ratioLabel} · ${opts.mono ? '흑백(CTB)' : '컬러'} · ${opts.area === 'window' ? '윈도우 영역' : '전체 영역'}`
    : `⚠ ${info.ratioLabel} 축척에서 도면 일부가 용지를 벗어납니다 — 맞춤 축척을 권장합니다`;
  note.style.color = info.fits ? '#6c7e9b' : '#ffb36b';
}
function buildPlotCanvas(pxPerMm) {
  const opts = plotOptsFromForm();
  const ents = expandBlocksForExport(S.entities.filter(isVisible));
  const cv = $('printCanvas');
  const info = renderPlot(cv, ents, opts, { pxPerMm, drawEntity: plotDrawEntity(pxPerMm) });
  cv.style.width = info.pw + 'mm'; cv.style.height = info.ph + 'mm';
  lastPlotInfo = info;
  return { info, opts };
}
function downloadPlotPdf() {
  const pw = lastPlotInfo ? lastPlotInfo.pw : 420;
  const pxPerMm = Math.min(200 / 25.4, 3200 / Math.max(pw, 1));
  const { info, opts } = buildPlotCanvas(pxPerMm);
  const cv = $('printCanvas');
  const url = cv.toDataURL('image/jpeg', 0.93);
  const bin = atob(url.split(',')[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const pdf = buildPdfFromJpeg(bytes, cv.width, cv.height, info.pw, info.ph);
  const fname = `${safeName()}_PLOT_${opts.paper}_${opts.orient === 'portrait' ? '세로' : '가로'}_${info.ratioLabel.replace(/[^\w:.-]+/g, '')}.pdf`;
  downloadBlob(new Blob([pdf], { type: 'application/pdf' }), fname);
  toast(`PDF 저장 완료 · ${fname}`);
  cmdLog(`PLOT — PDF ${fname} (${pdf.length.toLocaleString()} bytes)`);
  return { size: pdf.length, fname, info };
}
async function printPlot() {
  const { info } = buildPlotCanvas(200 / 25.4);
  $('printPageStyle').textContent = `@page{size:${info.pw}mm ${info.ph}mm;margin:0}`;
  await new Promise(r => setTimeout(r, 60));
  try { window.print(); } catch (e) { toast('인쇄를 열 수 없습니다'); return; }
  toast('인쇄 대화상자에서 「PDF로 저장」을 선택하세요');
}
function startPlotWindowPick() {
  closePlot();
  if (S.sel.size) { S.sel.clear(); renderInspector(); }
  cmd = { tool: 'plotwin', pts: [], result: null, cursor: cmd.cursor, pt: cmd.pt, lastDir: null, trackPts: [] };
  updateToolButtons(); updatePrompt(); invalidate();
  toast('플롯 윈도우 — 도면에서 왼쪽 위 → 오른쪽 아래 두 점을 탭하세요');
}

/* PWA 파일 연결 — .dwg/.dxf 를 도면ON 으로 열기 (launchQueue) */
let fileLaunchReady = false;
function setupFileLaunch() {
  if (!('launchQueue' in window) || !window.launchQueue || typeof window.launchQueue.setConsumer !== 'function') return false;
  try {
    window.launchQueue.setConsumer(async (launchParams) => {
      try {
        const files = (launchParams && launchParams.files) || [];
        if (!files.length) return;
        if (window.daonspaceCover && typeof window.daonspaceCover.close === 'function') window.daonspaceCover.close();
        const fh = files[0];
        const file = await fh.getFile();
        await onFilePicked(file);
        toast(`📎 ${file.name} 불러오기 완료`);
        cmdLog(`📎 파일 연결 열기 — ${file.name}`);
        updateDocName();
      } catch (err) {
        console.error(err);
        toast('파일을 열지 못했습니다: ' + (err && err.message ? err.message : err));
      }
    });
    fileLaunchReady = true;
    return true;
  } catch (e) { return false; }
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
  const vis = expandBlocksForExport(S.entities.filter(isVisible));
  const text = exportDxf({ entities: vis, layers: S.layers, dimTextH: S.dimTextH, dimStyle: dimStyle() });
  downloadBlob(new Blob([text], { type: 'application/dxf;charset=utf-8' }), safeName() + '.dxf');
  toast(`DXF 내보내기 완료 · 엔티티 ${vis.length}개`);
}
function saveJSON() {
  const data = { format: 'daoncad', version: 4, name: S.name, savedAt: new Date().toISOString(), units: 'mm', layers: S.layers, currentLayer: S.currentLayer, dimTextH: S.dimTextH, textH: S.textH, wallHeight: S.wallHeight, dimStyle: S.dimStyle, blocks: getUserBlocks(), view: S.view, sheet: S.sheet, estimate: S.estimate, entities: S.entities };
  downloadBlob(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), safeName() + '.json');
  toast('프로젝트(.json) 저장 완료');
}
function loadProject(d) {
  if (S.compare) exitCompare(true);
  return setDoc(d, { view: d.view, keepUnderlay: false });
}
function loadDxfText(text, name) {
  const parsed = parseDxfText(text);
  if (!parsed.entities.length && !parsed.layers.length) throw new Error('도면 엔티티를 찾지 못했습니다 (.dxf ASCII 형식인지 확인)');
  const dimH = parsed.header.dimtxt || 180;
  parsed.entities.forEach(e => { if (e.type === 'dim' && !e.h) e.h = dimH; });
  const layers = DEFAULT_LAYERS();
  for (const il of parsed.layers) {
    const ex = layers.find(l => l.name === il.name);
    const lt = il.lt && LT_MAP[il.lt] ? il.lt : 'solid';
    const lw = il.lw != null ? normLw(il.lw, 0.25) : 0.25;
    if (ex) { ex.color = il.color; ex.visible = il.visible; ex.locked = il.locked; ex.frozen = !!il.frozen; ex.lt = lt; ex.lw = lw; }
    else layers.push({ name: il.name, color: il.color, visible: il.visible, locked: il.locked, frozen: !!il.frozen, lt, lw });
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
      if (!d || d.format !== 'daoncad') throw new Error('도면ON 프로젝트 파일(.json)이 아닙니다');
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
  const ents = expandBlocksForExport(S.entities.filter(isVisible))
    .flatMap(e => (e.type === 'dim' && e.dimType && e.dimType !== 'linear' && e.dimType !== 'aligned') ? expandAdvDim(e, dimStyle()) : [e]);
  const bb = contentBBox() || { x0: 0, y0: 0, x1: 1000, y1: 1000 };
  const pad = Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0, 1000) * 0.05 + 120;
  const w = bb.x1 - bb.x0 + pad * 2, h = bb.y1 - bb.y0 + pad * 2;
  const X = (x) => fmtS(x), Y = (y) => fmtS(-y);
  const unit = Math.max(w, h) / 1200;
  const out = [];
  out.push('<?xml version="1.0" encoding="UTF-8"?>');
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X(bb.x0 - pad)} ${Y(bb.y1 + pad)} ${fmtS(w)} ${fmtS(h)}" width="${Math.round(w / unit)}" height="${Math.round(h / unit)}">`);
  out.push(`<title>${esc(S.name)} — 도면ON</title>`);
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
    } else if (e.type === 'hatch') {
      out.push(`<g stroke="${col}" stroke-width="${fmtS(Math.max(0.5, effLw(e) * 0.7) * unit)}" stroke-linecap="round">`);
      for (const s of explodeHatch(e)) out.push(`<line x1="${X(s.x1)}" y1="${Y(s.y1)}" x2="${X(s.x2)}" y2="${Y(s.y2)}"/>`);
      out.push('</g>');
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
        for (const p of [dg.p1, dg.p2]) {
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

/* ───────────────────── 블록 라이브러리 · 물량 집계 ───────────────────── */
const CAT_COLORS = { hvac: '#5fe0b0', opening: '#5cc8ff', furn: '#ffb38a' };
function openBlockDrawer() { closeUnderlayDrawer(); closeLayers(); $('blockDrawer').hidden = false; renderBlockGrid(); renderQty(); }
function closeBlockDrawer() { $('blockDrawer').hidden = true; }
function renderBlockCats() {
  const el = $('blockCats'); if (!el) return;
  el.innerHTML = BLOCK_CATS.map(c => `<button type="button" data-bcat="${c.id}" class="${(S.blockCat || 'all') === c.id ? 'on' : ''}">${esc(c.name)}</button>`).join('');
}
function renderBlockGrid() {
  const grid = $('blockGrid'); if (!grid) return;
  renderBlockCats();
  const counts = {};
  for (const e of S.entities) if (e.type === 'block') counts[e.name] = (counts[e.name] || 0) + 1;
  const cat = S.blockCat || 'all';
  const list = BLOCKS.filter(b => cat === 'all' || b.cat === cat);
  grid.innerHTML = list.map(b => {
    const n = counts[b.id] || 0;
    const on = cmd.tool === 'block' && cmd.block === b.id;
    return `<button type="button" class="btile${on ? ' on' : ''}" data-block="${b.id}" data-cat="${b.cat}" title="${esc(b.name)} — ${esc(b.layer)} 레이어">${blockSvg(b)}<span class="bname">${esc(b.name)}</span><span class="bcount${n ? '' : ' zero'}">${n}</span></button>`;
  }).join('');
}
function startBlockPlace(id) {
  const def = BLOCK_MAP[id];
  if (!def) return;
  ensureLayer(def.layer);
  if (mode3d) toggle3D(false);
  cmd = { tool: 'block', pts: [], result: null, cursor: cmd.cursor, pt: cmd.pt, lastDir: null, block: id };
  renderBlockGrid();
  updateToolButtons(); updatePrompt(); invalidate();
  if (IS_MOBILE()) closeBlockDrawer();
  toast(`${def.name} — 도면을 탭해 배치하세요`);
}
function rotateBlockPreview() {
  S.blockRot = norm360((S.blockRot || 0) + 90);
  updatePrompt(); invalidate();
  toast(`블록 회전 ${Math.round(S.blockRot)}°`);
}
function computeQty() {
  const counts = {};
  let total = 0, wallLen = 0;
  for (const e of S.entities) {
    if (!isVisible(e)) continue;
    if (e.type === 'block') {
      const def = BLOCK_MAP[e.name];
      if (!def) continue;
      if (!counts[e.name]) counts[e.name] = { id: e.name, name: def.name, cat: def.cat, layer: e.layer, n: 0 };
      counts[e.name].n++; total++;
    }
    if (layerKind(e.layer) === 'wall') {
      if (e.type === 'line') wallLen += Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
      else if (e.type === 'poly') wallLen += polyLen(e);
      else if (e.type === 'arc') { const sw = norm360(e.a1 - e.a0) || 360; wallLen += e.r * rad(sw); }
      else if (e.type === 'circle') wallLen += 2 * Math.PI * e.r;
    }
  }
  const order = BLOCKS.map(b => b.id);
  const rows = Object.values(counts).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return { rows, total, wallLenMm: wallLen, wallLenM: wallLen / 1000 };
}
function renderQty() {
  const tbl = $('qtyTable'); if (!tbl) return;
  const q = computeQty();
  lastQty = q;
  $('qtyTotal').textContent = `블록 ${q.total}개`;
  const badge = $('qtyTabBadge'); if (badge) badge.textContent = q.total;
  let h = '';
  if (q.rows.length) {
    h += `<table class="qty-table"><thead><tr><th>배치 블록</th><th class="num">수량(개)</th></tr></thead><tbody>`;
    for (const r of q.rows) {
      h += `<tr><td><span class="cat-dot" style="background:${CAT_COLORS[r.cat] || '#8ab4ff'}"></span>${esc(r.name)}<span class="qlayer">${esc(r.layer)}</span></td><td class="num">${r.n}</td></tr>`;
    }
    h += `</tbody></table>`;
  } else {
    h += `<div class="qty-empty">배치된 블록이 없습니다 — 위 블록을 골라 도면을 탭해 배치하세요.</div>`;
  }
  h += `<div class="qty-wall"><span>총 벽체 길이</span><b>${q.wallLenM.toFixed(2)} m</b></div>`;
  tbl.innerHTML = h;
}
function qtyCsvText(q) {
  const lines = ['구분,항목,레이어,수량,단위'];
  for (const r of q.rows) lines.push(`블록,${r.name},${r.layer},${r.n},개`);
  lines.push(`벽체,총 벽체 길이,벽체,${q.wallLenM.toFixed(2)},m`);
  lines.push(`합계,배치 블록,전체,${q.total},개`);
  return '\ufeff' + lines.join('\r\n') + '\r\n';
}
function downloadQtyCsv() {
  const q = computeQty();
  downloadBlob(new Blob([qtyCsvText(q)], { type: 'text/csv;charset=utf-8' }), safeName() + '_물량집계.csv');
  toast(`물량 집계 CSV 저장 완료 · 블록 ${q.total}개 · 벽체 ${q.wallLenM.toFixed(2)} m`);
}
async function copyQtyText() {
  const text = qtyCsvText(computeQty());
  try {
    await navigator.clipboard.writeText(text);
    toast('물량 집계를 클립보드에 복사했습니다');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    ta.remove();
    toast(ok ? '물량 집계를 클립보드에 복사했습니다' : '복사에 실패했습니다 — CSV 저장을 이용하세요');
  }
}

/* ───────────────────── 밑그림 (사진·PDF 트레이싱) ───────────────────── */
function openUnderlayDrawer() { closeBlockDrawer(); closeLayers(); $('underlayDrawer').hidden = false; updateUnderlayUI(); }
function closeUnderlayDrawer() { $('underlayDrawer').hidden = true; }
function updateUnderlayUI() {
  const empty = $('underlayEmpty'), info = $('underlayInfo');
  if (!empty || !info) return;
  const u = S.underlay;
  if (!u) { empty.hidden = false; info.hidden = true; return; }
  empty.hidden = true; info.hidden = false;
  $('ulName').textContent = u.name || '밑그림';
  const mmpp = u.pxW ? u.w / u.pxW : 0;
  $('ulMeta').innerHTML = `${u.pxW}×${u.pxH} px · 도면 크기 ${fmtNum(u.w, 0)}×${fmtNum(u.h, 0)} mm<br>축척 1 px = ${mmpp.toFixed(2)} mm · 회전 ${Math.round(u.rot || 0)}°`;
  const op = Math.round((u.opacity == null ? 0.55 : u.opacity) * 100);
  $('ulOpacity').value = op; $('ulOpacityVal').textContent = op + '%';
  $('ulRot').value = Math.max(-180, Math.min(180, Math.round(u.rot || 0)));
  $('ulRotVal').textContent = Math.round(u.rot || 0) + '°';
  $('ulVis').classList.toggle('on', u.visible !== false);
  $('ulVis').textContent = u.visible !== false ? '👁 표시 중' : '🚫 숨김';
  $('ulLock').classList.toggle('on', !!u.locked);
  $('ulLock').textContent = u.locked ? '🔒 잠김' : '🔓 잠금';
  $('ulMove').classList.toggle('on', cmd.tool === 'umove');
  $('ulCalib').classList.toggle('on', cmd.tool === 'calib');
}
function loadImageFromFile(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { res(img); setTimeout(() => URL.revokeObjectURL(url), 5000); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('이미지를 읽을 수 없습니다')); };
    img.src = url;
  });
}
async function renderPdfFirstPage(file) {
  const pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data, useSystemFonts: true }).promise;
  try {
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(2400 / Math.max(base.width, base.height), 3);
    const vp = page.getViewport({ scale });
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(vp.width)); cv.height = Math.max(1, Math.round(vp.height));
    const c2 = cv.getContext('2d');
    c2.fillStyle = '#ffffff'; c2.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: c2, viewport: vp }).promise;
    return { canvas: cv, w: cv.width, h: cv.height, pages: doc.numPages };
  } finally {
    try { doc.destroy(); } catch (e) { /* noop */ }
  }
}
function setUnderlayImage(img, pxW, pxH, name) {
  const vw = (CW * 0.72) / S.view.scale, vh = (CH * 0.62) / S.view.scale;
  const aspect = pxW / Math.max(1, pxH);
  let w = vw, h = w / aspect;
  if (h > vh) { h = vh; w = h * aspect; }
  const cx = (CW / 2 - S.view.tx) / S.view.scale;
  const cy = (S.view.ty - CH / 2) / S.view.scale;
  S.underlay = { name, pxW, pxH, w, h, x: cx, y: cy, rot: 0, opacity: 0.55, visible: true, locked: false, img };
  updateUnderlayUI(); invalidate();
}
async function onUnderlayFile(file) {
  if (!file) return;
  const name = file.name || '밑그림';
  const ext = (name.split('.').pop() || '').toLowerCase();
  try {
    let img, pxW, pxH;
    if (ext === 'pdf') {
      toast('PDF 1페이지를 밑그림으로 변환 중… (기기 안에서 처리)');
      const r = await renderPdfFirstPage(file);
      img = r.canvas; pxW = r.w; pxH = r.h;
    } else if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
      img = await loadImageFromFile(file);
      pxW = img.naturalWidth || img.width; pxH = img.naturalHeight || img.height;
    } else {
      toast('.png · .jpg · .webp · .pdf 파일만 불러올 수 있습니다');
      $('underlayInput').value = ''; return;
    }
    if (cmd.tool === 'block' || cmd.tool === 'calib' || cmd.tool === 'umove') setTool('select');
    setUnderlayImage(img, pxW, pxH, name);
    toast(`밑그림 로드 완료 · ${name} (${pxW}×${pxH}px)`);
  } catch (err) {
    console.error(err);
    toast('밑그림 불러오기 실패: ' + (err && err.message ? err.message : err));
  }
  $('underlayInput').value = '';
}
function removeUnderlay() {
  if (!S.underlay) return;
  S.underlay = null;
  if (cmd.tool === 'umove' || cmd.tool === 'calib') setTool('select');
  updateUnderlayUI(); invalidate();
  toast('밑그림을 제거했습니다');
}

/* ───────────────────── 도곡 · 축적 출력 ───────────────────── */
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function printColor(hex) {
  let h = String(hex || '#e6edf7').replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
  if (![r, g, b].every(Number.isFinite)) return '#1b2533';
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let l = (mx + mn) / 2, s = 0, hh = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) hh = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) hh = (b - r) / d + 2;
    else hh = (r - g) / d + 4;
    hh /= 6;
  }
  if (l > 0.8 && s < 0.3) return '#1b2533';
  l = clamp(l, 0.16, 0.42); s = Math.min(s, 0.7);
  const hue2rgb = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
  let rr, gg, bb;
  if (s === 0) { rr = gg = bb = l; } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    rr = hue2rgb(p, q, hh + 1 / 3); gg = hue2rgb(p, q, hh); bb = hue2rgb(p, q, hh - 1 / 3);
  }
  const to = (v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0');
  return '#' + to(rr) + to(gg) + to(bb);
}
function drawSheetEntity(e, g, v) {
  drawEntity(e, true, printColor(effColor(e)), g, v, 0, sheetPxPerMm * 0.16);
}
function sheetOptsFromForm() {
  return {
    paper: $('shPaper').value, orient: $('shOrient').value, scale: $('shScale').value,
    title: $('shTitle').value.trim(), project: $('shProject').value.trim(),
    designer: $('shDesigner').value.trim() || '다온소프트', date: $('shDate').value.trim(), no: $('shNo').value.trim()
  };
}
function fillSheetForm() {
  const s = S.sheet || (S.sheet = {});
  if (!s.title) s.title = S.name || '';
  if (!s.date) s.date = todayStr();
  $('shPaper').value = s.paper || 'A4'; $('shOrient').value = s.orient || 'landscape';
  $('shScale').value = s.scale || 'auto'; $('shTitle').value = s.title || '';
  $('shProject').value = s.project || ''; $('shDesigner').value = s.designer || '다온소프트';
  $('shDate').value = s.date || todayStr(); $('shNo').value = s.no || 'A-01';
}
function openSheet() {
  closeBlockDrawer(); closeUnderlayDrawer(); closeLayers(); closeFileMenu();
  if (mode3d) toggle3D(false);
  fillSheetForm();
  $('sheetModal').hidden = false;
  renderSheetPreview();
}
function closeSheet() { $('sheetModal').hidden = true; }
function renderSheetPreview() {
  const opts = sheetOptsFromForm();
  S.sheet = { ...opts };
  sheetPxPerMm = 5.5;
  const ents = expandBlocksForExport(S.entities.filter(isVisible));
  const info = renderSheet($('sheetCanvas'), ents, opts, { pxPerMm: sheetPxPerMm, drawEntity: drawSheetEntity });
  lastSheetInfo = info;
  $('sheetRatioChip').textContent = info.ratioLabel + (opts.scale === 'auto' ? ' 자동' : '');
  const note = $('shNote');
  note.textContent = info.fits
    ? `도면 영역에 맞음 · ${opts.paper} ${opts.orient === 'portrait' ? '세로' : '가로'} · ${info.ratioLabel}`
    : `⚠ ${info.ratioLabel} 축척에서는 도면 일부가 도면 영역을 벗어납니다 — 자동 맞춤을 권장합니다`;
  note.style.color = info.fits ? '#6c7e9b' : '#ffb36b';
}
function buildPrintCanvas(pxPerMm) {
  const opts = sheetOptsFromForm();
  const ents = expandBlocksForExport(S.entities.filter(isVisible));
  sheetPxPerMm = pxPerMm;
  const cv = $('printCanvas');
  const info = renderSheet(cv, ents, opts, { pxPerMm, drawEntity: drawSheetEntity });
  cv.style.width = info.pw + 'mm'; cv.style.height = info.ph + 'mm';
  lastSheetInfo = info;
  return info;
}
async function printSheet() {
  const info = buildPrintCanvas(200 / 25.4);
  $('printPageStyle').textContent = `@page{size:${info.pw}mm ${info.ph}mm;margin:0}`;
  await new Promise(r => setTimeout(r, 60));
  try { window.print(); } catch (e) { toast('인쇄를 열 수 없습니다'); return; }
  toast('인쇄 대화상자에서 「PDF로 저장」을 선택하세요');
}
function downloadSheetPdf() {
  const info = buildPrintCanvas(200 / 25.4);
  const cv = $('printCanvas');
  const url = cv.toDataURL('image/jpeg', 0.93);
  const bin = atob(url.split(',')[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const pdf = buildPdfFromJpeg(bytes, cv.width, cv.height, info.pw, info.ph);
  const opts = sheetOptsFromForm();
  const fname = `${safeName()}_${opts.paper}_${info.ratioLabel.replace(':', '-')}.pdf`;
  downloadBlob(new Blob([pdf], { type: 'application/pdf' }), fname);
  toast(`PDF 저장 완료 · ${fname}`);
}

/* ───────────────────── 3D 보기 ───────────────────── */
let last3dLimited = { limited: 0, shown: 0 };
function update3dHud(c) {
  const lim = last3dLimited.limited ? ` · ⚡ 대용량 보호: 주요 레이어 ${fmtNum(last3dLimited.shown, 0)}개만 표시 (${fmtNum(last3dLimited.limited, 0)}개 생략)` : '';
  $('v3dHud').textContent = `벽 ${c.walls} · 유리 ${c.glass} · 설비 ${c.equip}${c.furn ? ' · 가구 ' + c.furn : ''}${c.pipe ? ' · 배관 ' + c.pipe + '동' : ''}${c.duct ? ' · 덕트 ' + c.duct + '동' : ''} · 바닥선 ${c.ground}${lim} — 드래그 회전 · 핀치/휠 줌`;
}
const THREED_LIMIT = 8000;
function rebuild3D(keepView) {
  if (!v3d) return 0;
  let ents = S.entities, limited = 0;
  if (ents.length > THREED_LIMIT) {
    // v3.1 대용량 3D 보호: 벽체·유리·설비·배관·덕트·블록 등 주요 레이어 우선
    const filtered = ents.filter(e => e.type === 'block' || ['wall', 'opening', 'equip', 'refpipe', 'duct'].includes(layerKind(e.layer)));
    limited = ents.length - filtered.length;
    ents = filtered;
  }
  const scene = buildScene(ents, S.layers, { wallHeight: S.wallHeight });
  scene.limited = limited; scene.shown = ents.length;
  last3dLimited = { limited, shown: ents.length };
  v3d.setScene(scene, keepView);
  if (v3d.active) { v3d.resize(); v3d.dirty = true; }
  return limited;
}
function toggle3D(on) {
  if (!v3d) return;
  mode3d = on === undefined ? !mode3d : !!on;
  document.body.classList.toggle('mode3d', mode3d);
  $('btn3D').classList.toggle('on', mode3d);
  $('btn3D').setAttribute('aria-pressed', mode3d ? 'true' : 'false');
  if ($('sh3D')) { $('sh3D').classList.toggle('on', mode3d); $('sh3D').textContent = mode3d ? '2D 보기' : '3D'; }
  $('gl3d').hidden = !mode3d;
  $('view3dUI').hidden = !mode3d;
  closeFileMenu(); closeLayers(); $('inspector').hidden = true; $('selBar').hidden = true; hideMeasureHud();
  if (mode3d) {
    $('wallHSlider').value = S.wallHeight;
    $('wallHVal').textContent = fmtNum(S.wallHeight, 0);
    const lim = rebuild3D(false);
    v3d.setActive(true);
    v3d.setPreset('iso');
    v3d.resize(); v3d.draw();
    document.querySelectorAll('.v3d-presets button').forEach(b => b.classList.toggle('on', b.dataset.preset === 'iso'));
    if (lim) toast(`대용량 3D 보호 — 주요 레이어 ${fmtNum(S.entities.length - lim, 0)}개만 입체 표시 (${fmtNum(lim, 0)}개 생략)`);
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
  else if (act === 'plot') openPlot();
  else if (act === 'dxf') exportDxfFile();
  else if (act === 'svg') exportSVG();
  else if (act === 'png') exportPNG();
  else if (act === 'json') saveJSON();
}

/* ═════════════════════ v3.0 신규 5대 킬러 기능 ═════════════════════ */
let lastEst = null;

/* ───────── ① ⚡ 자동 배관·덕트 루팅 + 관경·풍량 계산 ───────── */
function ensureMepLayer(name, color) {
  const L = ensureLayer(name);
  if (!L.color || L.color.toUpperCase() === '#5FE0B0') L.color = color;
  L.visible = true; L.locked = false;
  return L;
}
function runAutoMep() {
  if (mode3d) toggle3D(false);
  if (S.compare) exitCompare(true);
  if (!hasMepBlocks(S.entities)) {
    toast('먼저 [블록]에서 실외기·실내기(또는 전열교환기·디퓨저)를 배치하세요');
    return false;
  }
  pushUndo();
  // 기존 자동 생성 배관·덕트는 지우고 다시 루팅 (실행취소 1회로 원복)
  S.entities = S.entities.filter(e => !(e.kind === 'refpipe' || e.kind === 'duct'));
  ensureMepLayer(REF_LAYER, REF_COLOR);
  ensureMepLayer(DUCT_LAYER, DUCT_COLOR);
  const { pipes, ducts } = routeMep(S.entities);
  for (const e of pipes) addEntity(e);
  for (const e of ducts) addEntity(e);
  afterDocChange(); updateHistoryButtons();
  const a = analyzeMep(S.entities.filter(isVisible));
  renderMepPanel();
  $('mepPanel').hidden = false;
  toast(`자동 배관·덕트 ${pipes.length + ducts.length}개 생성 · 냉매배관 ${a.pipeTotalM.toFixed(1)} m · 덕트 ${a.ductTotalM.toFixed(1)} m — 실행취소 1회로 되돌림`);
  return true;
}
function renderMepPanel() {
  const body = $('mepBody'); if (!body) return;
  const a = analyzeMep(S.entities.filter(isVisible));
  const pipeSizes = Object.entries(a.pipeBySizeM).filter(([, v]) => v > 0.05).map(([k, v]) => `${k} ${v.toFixed(1)} m`).join(' · ') || '—';
  const indoorTxt = Object.entries(a.indoorCounts).map(([k, v]) => `${MEP_INDOOR_SPEC[k].ko} ${v}대`).join(' · ') || '—';
  body.innerHTML =
    `<div class="mep-row"><span>실내기 · 실외기</span><b>${a.indoorTotal}대 · ${a.outdoor}대</b></div>` +
    `<div class="mep-row"><span>실내기 구성</span><b>${esc(indoorTxt)}</b></div>` +
    `<div class="mep-row"><span>냉매배관 총 길이</span><b class="mep-big">${a.pipeTotalM.toFixed(1)} m</b></div>` +
    `<div class="mep-row"><span>관경별 (액관)</span><b>${esc(pipeSizes)}</b></div>` +
    `<div class="mep-row"><span>추가 냉매 추정</span><b>≈ ${a.refrigerantKg.toFixed(2)} kg</b></div>` +
    `<div class="mep-row"><span>ERV · 디퓨저</span><b>${a.erv}대 · ${a.diffuser}개</b></div>` +
    `<div class="mep-row"><span>SA / RA 덕트</span><b>${a.ductByTypeM.SA.toFixed(1)} / ${a.ductByTypeM.RA.toFixed(1)} m <em>(총 ${a.ductTotalM.toFixed(1)} m)</em></b></div>` +
    `<div class="mep-row"><span>ERV 풍량 추정</span><b>${a.airflowCmh ? '≈ ' + fmtNum(a.airflowCmh, 0) + ' CMH' : '— (ERV·디퓨저 배치 시)'}</b></div>` +
    `<div class="mep-row"><span>권장 덕트 규격</span><b>${esc(a.ductSize || '—')}</b></div>`;
  const disc = $('mepDisc'); if (disc) disc.textContent = '※ 일반 기준 추정치 — ' + DISCLAIMER;
}

/* ───────── ② 💰 실시간 견적서 + 내부 실행내역서 ───────── */
function estMeta() { return { docName: S.name || '제목 없음', date: todayStr(), designer: (S.sheet && S.sheet.designer) || '다온소프트' }; }
function openEstimateDrawer() {
  if (mode3d) toggle3D(false);
  if (S.compare) exitCompare(true);
  closeBlockDrawer(); closeUnderlayDrawer(); closeLayers(); closeFileMenu();
  $('mepPanel').hidden = true;
  $('estimateDrawer').hidden = false;
  renderEstimate();
}
function closeEstimateDrawer() { $('estimateDrawer').hidden = true; }
function renderEstimate() {
  const drawer = $('estimateDrawer'); if (!drawer) return;
  const est = computeEstimate(S.entities.filter(isVisible), S.estimate);
  lastEst = est;
  $('estDocName').textContent = S.name || '';
  $('estTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.etab === estTab));
  const body = $('estBody'), foot = $('estTotals');
  const won = (v) => fmtNum(Math.round(v), 0);
  if (!est.hasAny) {
    body.innerHTML = `<div class="est-empty">도면에 설비·배관 물량이 없습니다.<br><b>[블록]</b>으로 실외기·실내기·ERV·디퓨저를 배치하고 <b>[배관]</b>을 누르면 물량이 자동 반영됩니다.</div>`;
  } else if (estTab === 'customer') {
    let h = `<table class="est-table"><thead><tr><th>항목</th><th class="num">수량</th><th class="num">단가(원)</th><th class="num">금액(원)</th></tr></thead><tbody>`;
    for (const l of est.lines) {
      h += `<tr><td><span class="est-cat">${esc(l.cat)}</span>${esc(l.name)}</td><td class="num">${l.qty} ${esc(l.unit)}</td>` +
        `<td class="num"><input class="est-price" type="number" min="0" step="1000" data-ekey="${l.key}" data-ef="price" value="${l.unitPrice}" aria-label="${esc(l.name)} 단가"></td>` +
        `<td class="num est-amt">${won(l.amount)}</td></tr>`;
    }
    h += '</tbody></table><div class="est-tip">단가를 직접 고쳐 쓸 수 있습니다 (자동으로 합계·부가세 재계산).</div>';
    body.innerHTML = h;
  } else if (estTab === 'internal') {
    let h = `<table class="est-table est-internal"><thead><tr><th>항목</th><th class="num">수량</th><th class="num">공급가</th><th class="num">원가율%</th><th class="num">원가</th><th class="num">이익</th><th class="num">마진%</th></tr></thead><tbody>`;
    for (const l of est.lines) {
      h += `<tr><td>${esc(l.name)}</td><td class="num">${l.qty}${esc(l.unit)}</td><td class="num">${won(l.amount)}</td>` +
        `<td class="num"><input class="est-price est-rate" type="number" min="0" max="100" step="1" data-ekey="${l.key}" data-ef="rate" value="${Math.round(l.costRate * 1000) / 10}" aria-label="${esc(l.name)} 원가율"></td>` +
        `<td class="num">${won(l.cost)}</td><td class="num est-profit">${won(l.profit)}</td><td class="num">${l.marginPct.toFixed(1)}</td></tr>`;
    }
    h += '</tbody></table><div class="est-tip">원가율(%)을 직접 고치면 원가·이익·마진율이 다시 계산됩니다. 내부용 자료입니다.</div>';
    body.innerHTML = h;
  } else {
    let h = `<table class="est-table"><thead><tr><th>구분</th><th>항목</th><th class="num">수량</th><th>비고</th></tr></thead><tbody>`;
    for (const r of est.qtyRows) h += `<tr><td><span class="est-cat">${esc(r.cat)}</span></td><td>${esc(r.name)}</td><td class="num">${r.qty} ${esc(r.unit)}</td><td class="est-note">${esc(r.note || '')}</td></tr>`;
    h += '</tbody></table>';
    body.innerHTML = h;
  }
  if (estTab === 'internal') {
    foot.innerHTML = `<div class="est-total-row"><span>총 원가</span><b>${won(est.totals.cost)}원</b></div>` +
      `<div class="est-total-row"><span>예상 순이익</span><b class="c-add">${won(est.totals.profit)}원</b></div>` +
      `<div class="est-total-row"><span>평균 마진율</span><b>${est.totals.marginPct.toFixed(1)}%</b></div>` +
      `<div class="est-total-row small"><span>공급가액 · 부가세 · 합계</span><b>${won(est.totals.supply)} · ${won(est.totals.vat)} · ${won(est.totals.total)}원</b></div>`;
  } else if (estTab === 'customer') {
    foot.innerHTML = `<div class="est-total-row"><span>공급가액</span><b>${won(est.totals.supply)}원</b></div>` +
      `<div class="est-total-row"><span>부가세 (10%)</span><b>${won(est.totals.vat)}원</b></div>` +
      `<div class="est-total-row grand"><span>합계 (VAT 포함)</span><b>${won(est.totals.total)}원</b></div>`;
  } else {
    foot.innerHTML = `<div class="est-total-row small"><span>물량 항목 ${est.qtyRows.length}개 · 냉매배관 ${est.mep.pipeTotalM.toFixed(1)} m · 덕트 ${est.mep.ductTotalM.toFixed(1)} m · 벽체 ${est.wallM.toFixed(1)} m</span><b>${est.mep.airflowCmh ? est.mep.airflowCmh + ' CMH' : ''}</b></div>`;
  }
  const disc = $('estDisc'); if (disc) disc.textContent = '※ 단가·원가는 일반 시장 참고 기준의 추정치 — ' + DISCLAIMER;
}
async function copyEstimateCsv() {
  const est = computeEstimate(S.entities.filter(isVisible), S.estimate);
  const text = estimateCsv(est, estMeta());
  try { await navigator.clipboard.writeText(text); toast('고객용 견적서 CSV를 클립보드에 복사했습니다'); }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    ta.remove();
    toast(ok ? '고객용 견적서 CSV를 클립보드에 복사했습니다' : '복사에 실패했습니다 — 엑셀 다운로드를 이용하세요');
  }
}
function downloadEstimateXlsx() {
  const est = computeEstimate(S.entities.filter(isVisible), S.estimate);
  const bytes = buildXlsx(est, estMeta());
  downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), safeName() + '_견적서.xlsx');
  toast(`엑셀 저장 완료 · 고객견적서 / 실행내역서 / 물량산출표 (${bytes.length.toLocaleString()} bytes)`);
}

/* ═════════════════════ v4.1 4대 설비 자동설계 · 장비일람표 ═════════════════════ */
let autoTab = 'ac';
let autoIndoorType = 'ac4way';
const autoPickState = { active: false, kind: null };
let autoElCircuits = null;
let autoEquipCache = null;
let autoTablePending = false;
const AUTO_MODELS_KEY = 'domyeonon_auto_models_v41';
function loadAutoModels() {
  try { const raw = localStorage.getItem(AUTO_MODELS_KEY); if (!raw) return {}; const d = JSON.parse(raw); return d && typeof d === 'object' ? d : {}; }
  catch (e) { return {}; }
}
let autoModels = loadAutoModels();
function saveAutoModels() { try { localStorage.setItem(AUTO_MODELS_KEY, JSON.stringify(autoModels)); } catch (e) { /* noop */ } }

function ensureAutoLayer(name) {
  const def = AUTO_LAYERS.find(l => l.name === name);
  const L = ensureLayer(name);
  if (def) { L.color = def.color; L.lt = def.lt || 'solid'; L.lw = def.lw != null ? def.lw : 0.35; }
  L.visible = true; L.locked = false; L.frozen = false;
  return L;
}
function autoCounts() {
  const c = { indoor: {}, indoorTotal: 0, outdoor: 0, db: 0, plsource: 0, light: 0, outlet: 0, switch: 0, erv: 0, diffuser: 0, fixtures: 0 };
  for (const e of S.entities) {
    if (!e || e.type !== 'block' || !isVisible(e)) continue;
    if (AC_INDOOR_SPEC[e.name]) { c.indoor[e.name] = (c.indoor[e.name] || 0) + 1; c.indoorTotal++; }
    else if (e.name === 'outdoor') c.outdoor++;
    else if (e.name === 'db') c.db++;
    else if (e.name === 'light') c.light++;
    else if (e.name === 'outlet') c.outlet++;
    else if (e.name === 'switch') c.switch++;
    else if (e.name === 'erv') c.erv++;
    else if (e.name === 'diffuser') c.diffuser++;
    else if (e.name === 'plsource') c.plsource++;
    else if (e.name === 'toilet' || e.name === 'urinal' || e.name === 'basin' || e.name === 'sink' || e.name === 'shower' || e.name === 'bath') c.fixtures++;
  }
  return c;
}
function closeAutoPanel() { endAutoPick(false); $('autoPanel').hidden = true; }
function openAutoPanel(tab) {
  if (mode3d) toggle3D(false);
  if (S.compare) exitCompare(true);
  closeBlockDrawer(); closeUnderlayDrawer(); closeLayers(); closeFileMenu(); closeEstimateDrawer(); closeCompareModal(); closeShareModal(); closePlot(); closeSheet();
  $('mepPanel').hidden = true;
  if (tab) autoTab = tab;
  $('autoPanel').hidden = false;
  renderAutoPanel();
}
function setAutoTab(tab) { autoTab = tab; renderAutoPanel(); }

function renderAutoPanel() {
  const tabs = $('autoTabs'); if (!tabs) return;
  tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.atab === autoTab));
  const body = $('autoBody'); if (!body) return;
  const c = autoCounts();
  const a = analyzeAuto(S.entities.filter(isVisible));
  if (autoTab === 'ac') {
    let h = '';
    h += `<div class="ad-sel"><span>실내기 타입</span><select id="autoIndoorSel">${Object.keys(AC_INDOOR_SPEC).map(k => `<option value="${k}"${k === autoIndoorType ? ' selected' : ''}>${esc(AC_INDOOR_SPEC[k].short)}</option>`).join('')}</select></div>`;
    const indTxt = Object.entries(c.indoor).map(([k, n]) => AC_INDOOR_SPEC[k].short + ' ' + n + '대').join(' · ') || '없음';
    h += `<div class="ad-row"><span>감지 실내기</span><b>${esc(indTxt)}</b></div>`;
    h += `<div class="ad-row"><span>감지 실외기</span><b>${c.outdoor}대</b></div>`;
    h += `<div class="ad-btns">` +
      `<button type="button" data-acpick="indoor">❄️ 실내기 위치 콕콕</button>` +
      `<button type="button" data-acpick="outdoor">🧊 실외기 위치 콕</button>` +
      `<button type="button" class="primary" data-acrun="ac">❄️ 자동 설계 실행</button></div>`;
    h += `<div class="ad-sect">자동 산출 (현재 도면)</div>`;
    h += `<div class="ad-row"><span>실내기 용량 합계</span><b>${a.ac.indoorCount ? a.ac.indoorKw.toFixed(1) + ' kW' : '—'}</b></div>`;
    h += `<div class="ad-row"><span>권장 실외기 용량</span><b class="big">${a.ac.recommendedHp ? a.ac.recommendedHp + ' HP (' + (a.ac.recommendedHp * 2.5).toFixed(1) + ' kW)' : '—'}</b></div>`;
    h += `<div class="ad-row"><span>냉매배관 총 길이</span><b class="big">${a.ac.pipeM.toFixed(1)} m</b></div>`;
    const dia = Object.entries(a.ac.pipeByDiaM).filter(([, v]) => v > 0.05).map(([k, v]) => k + ' ' + v.toFixed(1) + 'm').join(' · ') || '—';
    h += `<div class="ad-row"><span>관경별 (액관)</span><b>${esc(dia)}</b></div>`;
    h += `<div class="ad-row"><span>드레인 배관</span><b>${a.ac.drainM.toFixed(1)} m</b></div>`;
    h += `<div class="ad-row"><span>통신 · 제어선</span><b>${a.ac.commM.toFixed(1)} m</b></div>`;
    h += `<div class="ad-row"><span>Y 분지관</span><b>${a.ac.yCount}개</b></div>`;
    h += `<div class="ad-row"><span>추가 냉매 추정</span><b>≈ ${a.ac.refrigerantKg.toFixed(2)} kg</b></div>`;
    h += `<div class="ad-hint">실내기 위치를 콕콕 찍고 실외기 위치를 콕 찍은 뒤 <b>자동 설계 실행</b>을 누르면 냉매 메인·분기(Y)·드레인·통신 배관이 직교로 자동 생성됩니다 (실행취소 1회로 원복).</div>`;
    body.innerHTML = h;
  } else if (autoTab === 'el') {
    let h = '';
    h += `<div class="ad-row"><span>감지 분전함(DB)</span><b>${c.db}대</b></div>`;
    h += `<div class="ad-row"><span>부하 객체</span><b>조명 ${c.light} · 콘센트 ${c.outlet} · 스위치 ${c.switch} · 실내기 ${c.indoorTotal} · 실외기 ${c.outdoor} · ERV ${c.erv}</b></div>`;
    h += `<div class="ad-btns">` +
      `<button type="button" data-acpick="db">⚡ 분전함 위치 콕</button>` +
      `<button type="button" class="primary" data-acrun="el">⚡ 자동 설계 실행</button></div>`;
    if (autoElCircuits && autoElCircuits.length) {
      h += `<div class="ad-sect">회로별 부하 · 차단기 · 전선 (참고)</div>`;
      h += `<table class="ad-eq-table"><thead><tr><th>회로</th><th>구분</th><th class="num">kW</th><th class="num">A</th><th class="num">차단기</th><th>전선</th></tr></thead><tbody>`;
      for (const q of autoElCircuits) h += `<tr><td><b style="color:${q.color}">${esc(q.id)}</b></td><td>${esc(q.name)}</td><td class="num">${q.kw}</td><td class="num">${q.current}</td><td class="num">${q.breaker}A</td><td>${esc(q.wire)}</td></tr>`;
      h += `</tbody></table>`;
      h += `<div class="ad-row"><span>총 부하 · 회로 수</span><b>${autoElCircuits.reduce((s2, q) => s2 + q.kw, 0).toFixed(1)} kW · ${autoElCircuits.length}회로</b></div>`;
    } else {
      h += `<div class="ad-hint">분전함 위치를 찍고 <b>자동 설계 실행</b>을 누르면 전등/전열/냉난방/환기 회로를 자동 분리해 색상별 직교 전원 배선과 회로 번호를 그립니다.</div>`;
    }
    h += `<div class="ad-row"><span>EL-LIGHT 배선</span><b>${a.el.lightM.toFixed(1)} m</b></div>`;
    h += `<div class="ad-row"><span>EL-POWER 배선</span><b>${a.el.powerM.toFixed(1)} m</b></div>`;
    body.innerHTML = h;
  } else if (autoTab === 'pl') {
    let h = '';
    h += `<div class="ad-row"><span>감지 인입점(PD)</span><b>${c.plsource}개</b></div>`;
    h += `<div class="ad-row"><span>감지 위생기구</span><b>${c.fixtures}개</b></div>`;
    h += `<div class="ad-btns">` +
      `<button type="button" data-acpick="plsrc">🚿 인입 위치 콕</button>` +
      `<button type="button" class="primary" data-acrun="pl">🚿 자동 설계 실행</button></div>`;
    h += `<div class="ad-sect">자동 산출 (현재 도면)</div>`;
    const cwD = Object.entries(a.pl.cwByDiaM).filter(([, v]) => v > 0.05).map(([k, v]) => k + ' ' + v.toFixed(1) + 'm').join(' · ') || '—';
    const hwD = Object.entries(a.pl.hwByDiaM).filter(([, v]) => v > 0.05).map(([k, v]) => k + ' ' + v.toFixed(1) + 'm').join(' · ') || '—';
    const drD = Object.entries(a.pl.drByDiaM).filter(([, v]) => v > 0.05).map(([k, v]) => k + ' ' + v.toFixed(1) + 'm').join(' · ') || '—';
    h += `<div class="ad-row"><span>급수 PL-CW</span><b class="big">${a.pl.cwM.toFixed(1)} m</b></div><div class="ad-row"><span>관경별</span><b>${esc(cwD)}</b></div>`;
    h += `<div class="ad-row"><span>온수 PL-HW</span><b class="big">${a.pl.hwM.toFixed(1)} m</b></div><div class="ad-row"><span>관경별</span><b>${esc(hwD)}</b></div>`;
    h += `<div class="ad-row"><span>오수·배수 PL-DR</span><b class="big">${a.pl.drM.toFixed(1)} m</b></div><div class="ad-row"><span>관경별</span><b>${esc(drD)}</b></div>`;
    h += `<div class="ad-hint">인입점(입상관·PD)을 찍고 실행하면 양변기·소변기·세면대·샤워·욕조·싱크대를 자동 스캔해 급수(청색)·온수(적색)·오수/배수(갈색·녹색) 배관을 관경 라벨과 함께 그립니다.</div>`;
    body.innerHTML = h;
  } else {
    const eq = buildEquipList(S.entities.filter(isVisible), autoModels);
    autoEquipCache = eq;
    const mappedN = Object.keys(autoModels).length;
    let h = '';
    h += `<div class="ad-row"><span>집계 설비</span><b>${eq.types}종 · ${eq.totalQty}개</b></div>`;
    h += `<div class="ad-row"><span>모델표</span><b>${mappedN ? '사용자 모델표 ' + mappedN + '종 적용' : '공용 표준 규격'}</b></div>`;
    if (eq.rows.length) {
      h += `<div class="ad-eq-scroll"><table class="ad-eq-table"><thead><tr><th>장비명</th><th>모델명</th><th class="num">수량</th><th>용량</th><th>전원</th></tr></thead><tbody>`;
      for (const r of eq.rows) h += `<tr><td>${esc(r.name)}</td><td>${esc(r.model)}${r.mapped ? '<span class="ad-map">매핑</span>' : ''}</td><td class="num">${r.qty}${esc(r.unit)}</td><td>${esc(r.capText)}</td><td>${esc(r.power || '—')}</td></tr>`;
      h += `</tbody></table></div>`;
    } else {
      h += `<div class="ad-empty">도면에 설비 블록이 없습니다.<br>다른 탭에서 설비를 배치하거나 <b>✨ 원클릭 데모</b>를 눌러 보세요.</div>`;
    }
    h += `<div class="ad-btns">` +
      `<button type="button" class="primary" data-aceq="table">▦ 도면에 표 삽입</button>` +
      `<button type="button" data-aceq="xlsx">📥 엑셀(.xlsx) 내보내기</button>` +
      `<button type="button" class="ghost" data-aceq="pick">📂 사용자 모델표 불러오기 (.csv/.xlsx)</button>` +
      `<button type="button" data-aceq="sample">📄 샘플 CSV 양식</button>` +
      `<button type="button" data-aceq="csv">CSV 복사</button>` +
      (mappedN ? `<button type="button" data-aceq="reset">↺ 모델표 초기화</button>` : '') +
      `</div>`;
    h += `<div class="ad-hint">모델표 CSV 열: category, model, capacity_kw, hp, power, pipe_spec — 구분은 <b>ac4way·ac2way…</b> 또는 한글(<b>4WAY·변기·분전함</b>) 모두 인식합니다.</div>`;
    body.innerHTML = h;
  }
}

function startAutoPick(kind) {
  if (mode3d) toggle3D(false);
  if (S.compare) exitCompare(true);
  autoPickState.active = true; autoPickState.kind = kind;
  $('autoPanel').hidden = true;
  $('autoPickBar').hidden = false;
  const txt = kind === 'indoor' ? `❄️ ${AC_INDOOR_SPEC[autoIndoorType].short} 실내기 위치를 콕콕 탭하세요 (여러 개 · 완료/Esc)`
    : kind === 'outdoor' ? '🧊 실외기 위치를 탭하세요'
    : kind === 'db' ? '⚡ 분전함(DB) 위치를 탭하세요'
    : '🚿 급수·배수 인입(PD) 위치를 탭하세요';
  $('autoPickText').textContent = txt;
  if (cmd.tool !== 'select') setTool('select');
  S.sel.clear(); selectionChanged();
  toast(txt);
  cmdLog('▸ 자동설계 배치 — ' + txt);
}
function endAutoPick(reopen) {
  const was = autoPickState.active;
  autoPickState.active = false; autoPickState.kind = null;
  $('autoPickBar').hidden = true;
  if (reopen !== false) { $('autoPanel').hidden = false; renderAutoPanel(); }
  if (was) { updatePrompt(); invalidate(); }
}
function placeAutoBlock(kind, p) {
  const bid = kind === 'indoor' ? autoIndoorType : kind === 'outdoor' ? 'outdoor' : kind === 'db' ? 'db' : kind === 'plsrc' ? 'plsource' : null;
  const def = bid && blockDef(bid);
  if (!def) { toast('블록을 찾을 수 없습니다'); return false; }
  const lay = ensureLayer(def.layer); lay.visible = true; lay.locked = false; lay.frozen = false;
  pushUndo();
  addEntity({ type: 'block', name: def.id, layer: lay.name, color: null, lw: null, x: p.x, y: p.y, rot: 0, sx: 1, sy: 1 });
  afterDocChange(); updateHistoryButtons();
  toast(kind === 'indoor' ? `❄️ ${def.name} 배치 — 계속 콕콕 찍거나 [완료]/Esc` : `📍 ${def.name} 배치 완료`);
  return true;
}

function runAuto(kind) {
  if (mode3d) toggle3D(false);
  if (S.compare) exitCompare(true);
  const vis = S.entities.filter(isVisible);
  if (kind === 'ac') {
    const res = designAC(vis);
    if (!res.ok) { toast(res.msg); return false; }
    pushUndo();
    S.entities = S.entities.filter(e => e.auto !== 'ac');
    ensureAutoLayer('AC-PIPE'); ensureAutoLayer('AC-DRAIN'); ensureAutoLayer('AC-COMM');
    for (const e of res.entities) addEntity(e);
    afterDocChange(); updateHistoryButtons();
    const a = analyzeAuto(S.entities);
    toast(`❄️ 에어컨 자동설계 — 냉매 ${a.ac.pipeM.toFixed(1)}m · 드레인 ${a.ac.drainM.toFixed(1)}m · 통신 ${a.ac.commM.toFixed(1)}m · Y분지 ${a.ac.yCount} · 권장 ${a.ac.recommendedHp}HP (실행취소 1회로 원복)`);
    cmdLog(`AUTOAC — 실내기 ${res.stats.indoorCount}대 · ${res.stats.indoorKw.toFixed(1)}kW → ${res.stats.recommendedHp}HP 권장`);
    if (!$('autoPanel').hidden) renderAutoPanel();
    return true;
  }
  if (kind === 'el') {
    const res = designEL(vis);
    if (!res.ok) { toast(res.msg); return false; }
    pushUndo();
    S.entities = S.entities.filter(e => e.auto !== 'el');
    ensureAutoLayer('EL-POWER'); ensureAutoLayer('EL-LIGHT');
    for (const e of res.entities) addEntity(e);
    autoElCircuits = res.circuits;
    afterDocChange(); updateHistoryButtons();
    const a = analyzeAuto(S.entities);
    toast(`⚡ 전기 자동설계 — ${res.circuits.length}회로 · 총 ${res.stats.totalKw}kW · EL-LIGHT ${a.el.lightM.toFixed(1)}m · EL-POWER ${a.el.powerM.toFixed(1)}m`);
    cmdLog(`AUTOEL — ${res.circuits.map(q => q.id).join(', ')} (${res.circuits.length}회로)`);
    if (!$('autoPanel').hidden) renderAutoPanel();
    return true;
  }
  if (kind === 'pl') {
    const res = designPL(vis);
    if (!res.ok) { toast(res.msg); return false; }
    pushUndo();
    S.entities = S.entities.filter(e => e.auto !== 'pl');
    ensureAutoLayer('PL-CW'); ensureAutoLayer('PL-HW'); ensureAutoLayer('PL-DR');
    for (const e of res.entities) addEntity(e);
    afterDocChange(); updateHistoryButtons();
    const a = analyzeAuto(S.entities);
    toast(`🚿 위생·배관 자동설계 — 급수 ${a.pl.cwM.toFixed(1)}m · 온수 ${a.pl.hwM.toFixed(1)}m · 배수 ${a.pl.drM.toFixed(1)}m (기구 ${res.stats.fixtureCount}개)`);
    cmdLog(`AUTOPL — 위생기구 ${res.stats.fixtureCount}개 자동 스캔`);
    if (!$('autoPanel').hidden) renderAutoPanel();
    return true;
  }
  return false;
}

const AUTO_DEMO_TPL = [
  ['ac4way', 0.20, 0.86, 0], ['ac4way', 0.36, 0.44, 0], ['ac1way', 0.74, 0.84, 0], ['acwall', 0.66, 0.30, 0],
  ['outdoor', 1.07, 0.50, 0],
  ['erv', 0.62, 0.12, 0], ['diffuser', 0.28, 0.28, 0], ['diffuser', 0.55, 0.22, 0],
  ['db', 0.575, 0.05, 0],
  ['light', 0.12, 0.25, 0], ['light', 0.30, 0.12, 0], ['light', 0.30, 0.55, 0], ['light', 0.12, 0.66, 0], ['light', 0.77, 0.66, 0], ['light', 0.85, 0.42, 0], ['light', 0.465, 0.67, 0],
  ['outlet', 0.10, 0.45, 0], ['outlet', 0.60, 0.10, 0], ['outlet', 0.25, 0.58, 0], ['outlet', 0.90, 0.30, 0], ['outlet', 0.85, 0.57, 0],
  ['switch', 0.325, 0.59, 0], ['switch', 0.84, 0.59, 0], ['switch', 0.56, 0.07, 0],
  ['toilet', 0.45, 0.79, 0], ['basin', 0.54, 0.655, 0], ['urinal', 0.44, 0.71, 0], ['sink', 0.93, 0.45, 90],
  ['plsource', 0.88, 0.09, 0]
];
function autoDemoBox() {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const e of S.entities) {
    if (!isVisible(e) || layerKind(e.layer) !== 'wall') continue;
    const b = entBB(e); if (!b) continue;
    x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1);
  }
  if (!Number.isFinite(x0) || (x1 - x0) < 3000 || (y1 - y0) < 2500) return { x0: 0, y0: 0, x1: 11400, y1: 8600 };
  return { x0: x0, y0: y0, x1: x1, y1: y1 };
}
function runAutoDemo() {
  if (mode3d) toggle3D(false);
  if (S.compare) exitCompare(true);
  endAutoPick(false);
  pushUndo();
  if (S.entities.filter(e => isVisible(e) && layerKind(e.layer) === 'wall').length < 2) {
    const lay = ensureLayer('벽체'); lay.visible = true; lay.locked = false;
    addEntity({ type: 'poly', layer: '벽체', color: null, lw: null, closed: true, pts: [{ x: 0, y: 0, bulge: 0 }, { x: 11400, y: 0, bulge: 0 }, { x: 11400, y: 8600, bulge: 0 }, { x: 0, y: 8600, bulge: 0 }] });
  }
  const bb = autoDemoBox();
  const W = Math.max(1, bb.x1 - bb.x0), H = Math.max(1, bb.y1 - bb.y0);
  for (const t of AUTO_DEMO_TPL) {
    const def = blockDef(t[0]); if (!def) continue;
    const lay = ensureLayer(def.layer); lay.visible = true; lay.locked = false; lay.frozen = false;
    addEntity({ type: 'block', name: def.id, layer: lay.name, color: null, lw: null, x: Math.round(bb.x0 + W * t[1]), y: Math.round(bb.y0 + H * t[2]), rot: t[3] || 0, sx: 1, sy: 1 });
  }
  afterDocChange(); updateHistoryButtons();
  fitView();
  const r1 = runAuto('ac'); const r2 = runAuto('el'); const r3 = runAuto('pl');
  $('autoPanel').hidden = false;
  renderAutoPanel();
  toast(`✨ 데모 설비 ${AUTO_DEMO_TPL.length}개 배치 — 에어컨 ${r1 ? '✓' : '–'} · 전기 ${r2 ? '✓' : '–'} · 위생 ${r3 ? '✓' : '–'} 자동설계 완료`);
  cmdLog('데모 설비 배치 + 4대 자동설계 실행');
  return true;
}

function autoEquipNow() { const eq = buildEquipList(S.entities.filter(isVisible), autoModels); autoEquipCache = eq; return eq; }
function autoEquipInsertTable() {
  const eq = autoEquipNow();
  if (!eq.rows.length) { toast('도면에 설비가 없습니다 — 먼저 설비 블록을 배치하세요'); return false; }
  const rows = equipTableRows(eq.rows);
  ensureLayer('문자');
  const bb = autoDemoBox();
  const maxW = Math.max(1, bb.x1 - bb.x0);
  const base = buildTableEntities({ x: 0, y: 0, rows: rows, rowH: 400, textH: 170, layer: '문자' });
  let t = base;
  if (base.width > maxW * 1.45) {
    const k = (maxW * 1.45) / base.width;
    t = buildTableEntities({ x: 0, y: 0, rows: rows, rowH: Math.max(240, Math.round(400 * k)), textH: Math.max(110, Math.round(170 * k)), layer: '문자' });
  }
  endAutoPick(false);
  $('autoPanel').hidden = true;
  if (mode3d) toggle3D(false);
  cmd = { tool: 'tableplace', pts: [], result: null, cursor: cmd.cursor, pt: cmd.pt, lastDir: null, trackPts: [], tableEnts: t.entities };
  autoTablePending = true;
  S.sel.clear(); renderInspector();
  updateToolButtons(); updatePrompt(); invalidate();
  toast(`장비일람표 — ${rows.length - 1}행 × 8열 · 도면에서 좌상단 위치를 탭하세요`);
  cmdLog(`EQUIP — 장비일람표 ${rows.length - 1}행 도면 표 삽입 대기`);
  return true;
}
function autoEquipXlsx() {
  const eq = autoEquipNow();
  if (!eq.rows.length) { toast('도면에 설비가 없습니다'); return null; }
  const vis = S.entities.filter(isVisible);
  const a = analyzeAuto(vis);
  const mappedN = Object.keys(autoModels).length;
  const meta = { docName: S.name || '제목 없음', date: todayStr(), designer: (S.sheet && S.sheet.designer) || '다온소프트', modelNote: mappedN ? '사용자 모델표 ' + mappedN + '종 매핑' : '공용 표준 규격' };
  const bytes = buildEquipXlsx(eq.rows, meta, { auto: a, circuits: autoElCircuits, models: mappedN ? autoModels : null, entities: vis, mep: analyzeMep(vis) });
  downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), safeName() + '_장비일람표.xlsx');
  toast(`엑셀 저장 완료 · 장비일람표 ${eq.rows.length}종 + 자동설계 물량 (${bytes.length.toLocaleString()} bytes)`);
  cmdLog(`EQUIP — 엑셀 저장 (${bytes.length.toLocaleString()} bytes)`);
  return bytes.length;
}
async function autoEquipCsvCopy() {
  const eq = autoEquipNow();
  if (!eq.rows.length) { toast('도면에 설비가 없습니다'); return false; }
  const text = equipCsv(eq.rows);
  try { await navigator.clipboard.writeText(text); toast('장비일람표 CSV를 클립보드에 복사했습니다'); return true; }
  catch (e) { toast('복사에 실패했습니다 — 엑셀 다운로드를 이용하세요'); return false; }
}
function autoEquipSampleCsv() {
  downloadBlob(new Blob([equipSampleCsv()], { type: 'text/csv;charset=utf-8' }), '도면ON_모델표_샘플.csv');
  toast('샘플 모델표 CSV 양식 저장 완료 — category, model, capacity_kw, hp, power, pipe_spec');
}
async function onAutoModelFile(file) {
  if (!file) return;
  try {
    const name = file.name || '';
    let rows = [];
    if (/\.xlsx$/i.test(name)) rows = await parseModelXlsx(new Uint8Array(await file.arrayBuffer()));
    else rows = parseModelCsv(await file.text());
    if (!rows.length) { toast('모델표에서 읽을 행이 없습니다 — 샘플 CSV 양식을 확인하세요'); return; }
    const bm = buildModelMap(rows);
    autoModels = bm.map;
    saveAutoModels();
    autoTab = 'eq';
    $('autoPanel').hidden = false;
    renderAutoPanel();
    toast(`사용자 모델표 ${rows.length}행 불러오기 — ${bm.matched}종 장비에 매핑 적용`);
    cmdLog(`EQUIP — 사용자 모델표 ${rows.length}행 (${bm.matched}종 매핑)`);
  } catch (err) {
    console.error(err);
    toast('모델표 불러오기 실패: ' + (err && err.message ? err.message : err));
  }
  $('autoModelInput').value = '';
}
function onAutoEquipAction(act) {
  if (act === 'table') autoEquipInsertTable();
  else if (act === 'xlsx') autoEquipXlsx();
  else if (act === 'pick') $('autoModelInput').click();
  else if (act === 'sample') autoEquipSampleCsv();
  else if (act === 'csv') autoEquipCsvCopy();
  else if (act === 'reset') { autoModels = {}; saveAutoModels(); renderAutoPanel(); toast('사용자 모델표 초기화 — 공용 표준 규격으로 되돌림'); }
}

/* ───────── ④ 📏 자동 치수 · 해칭 · 배열 ───────── */
function autoDimension() {
  if (mode3d) toggle3D(false);
  if (S.compare) exitCompare(true);
  const res = autoDimDrafts(S.entities, S.sel, S.dimTextH);
  if (!res.drafts.length) { toast(S.sel.size ? '선택 객체에 새로 넣을 외곽 치수가 없습니다 (이미 있거나 도형이 없음)' : '치수를 넣을 객체가 없습니다'); return 0; }
  pushUndo();
  const lay = ensureLayer('치수'); lay.visible = true; lay.locked = false;
  for (const d of res.drafts) addEntity(d);
  afterDocChange(); updateHistoryButtons();
  toast(`자동 치수 ${res.drafts.length}개 생성 · ${S.sel.size ? '선택 객체' : '도면 전체'} 기준 (mm)`);
  return res.drafts.length;
}
function closedShapeAt(x, y) {
  for (let i = S.entities.length - 1; i >= 0; i--) {
    const e = S.entities[i];
    if (!isVisible(e) || isLocked(e)) continue;
    if (e.type === 'poly' && e.closed && e.pts.length >= 3 && pointInPoly(x, y, e.pts)) return e;
  }
  return null;
}
function applyHatchToShapes(shapes, pattern, spacing) {
  const list = (shapes || []).filter(e => e && e.type === 'poly' && e.closed && (e.pts || []).length >= 3 && !isLocked(e));
  if (!list.length) { toast('닫힌 사각형·폴리라인만 해칭할 수 있습니다'); return 0; }
  const pat = pattern || S.hatchPattern || 'diag';
  const sp = spacing || S.hatchSpacing || HATCH_DEFAULT_SPACING;
  pushUndo();
  for (const sh of list) {
    addEntity({ type: 'hatch', layer: sh.layer, color: null, lw: null, pattern: pat, spacing: sp, angle: 0, pts: sh.pts.map(p => ({ x: p.x, y: p.y })) });
  }
  afterDocChange(); updateHistoryButtons();
  const pdef = HATCH_PATTERNS.find(p => p.id === pat) || HATCH_PATTERNS[0];
  toast(`해칭 ${list.length}개 적용 · ${pdef.name} · 간격 ${fmtNum(sp, 0)} mm`);
  return list.length;
}
function applyHatchToSelection() {
  const shapes = selectedEntities().filter(e => e.type === 'poly' && e.closed && !isLocked(e));
  if (!shapes.length) return false;
  applyHatchToShapes(shapes, S.hatchPattern, S.hatchSpacing);
  return true;
}
function selBounds(sel) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const e of sel) { const b = entBB(e); if (!b) continue; x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1); }
  return Number.isFinite(x0) ? { x0, y0, x1, y1 } : null;
}
function openArrayModal() {
  if (mode3d) toggle3D(false);
  if (S.compare) exitCompare(true);
  const sel = selectedEntities().filter(e => !isLocked(e));
  if (!sel.length) { toast('먼저 [선택] 도구로 배열 복제할 객체를 선택하세요'); return; }
  arraySel = sel.map(e => e.id);
  const bb = selBounds(sel);
  const bw = bb ? bb.x1 - bb.x0 : 1000, bh = bb ? bb.y1 - bb.y0 : 1000;
  arrayMode = 'grid';
  $('arrayTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.atab === 'grid'));
  $('arrayGridPane').hidden = false; $('arrayPolarPane').hidden = true;
  $('arrRows').value = 2; $('arrCols').value = 3;
  $('arrDx').value = Math.max(100, Math.round((bw + 500) / 50) * 50);
  $('arrDy').value = Math.max(100, Math.round((bh + 500) / 50) * 50);
  $('arrCount').value = 6; $('arrAngle').value = 360;
  $('arrCx').value = bb ? Math.round((bb.x0 + bb.x1) / 2) : 0;
  $('arrCy').value = bb ? Math.round((bb.y0 + bb.y1) / 2) : 0;
  $('arrayTitle').textContent = `▦ 배열 (Array) — 선택 ${sel.length}개`;
  $('arrayNote').textContent = '원본은 그대로 두고 복제본을 추가합니다 · 직사각형: (행×열 − 1)개 · 원형: (개수 − 1)개';
  $('arrayModal').hidden = false;
}
function closeArrayModal() { $('arrayModal').hidden = true; }
function applyArray() {
  const sel = S.entities.filter(e => arraySel.includes(e.id) && !isLocked(e));
  if (!sel.length) { toast('선택 객체를 찾을 수 없습니다 — 다시 선택하세요'); closeArrayModal(); return 0; }
  let copies = [];
  if (arrayMode === 'grid') {
    const rows = clamp(parseInt($('arrRows').value, 10) || 1, 1, 50);
    const cols = clamp(parseInt($('arrCols').value, 10) || 1, 1, 50);
    const dx = parseFloat($('arrDx').value) || 0, dy = parseFloat($('arrDy').value) || 0;
    if (rows * cols <= 1) { toast('행 또는 열을 2 이상으로 입력하세요'); return 0; }
    if ((rows * cols - 1) * sel.length > 400) { toast('한 번에 최대 400개까지 배열할 수 있습니다'); return 0; }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (r === 0 && c === 0) continue;
      for (const e of sel) { const cp = JSON.parse(JSON.stringify(e)); cp.id = S.nextId++; translateEntity(cp, c * dx, r * dy); copies.push(cp); }
    }
  } else {
    const n = clamp(parseInt($('arrCount').value, 10) || 2, 2, 180);
    const totalDeg = clamp(parseFloat($('arrAngle').value) || 360, 1, 360);
    const cx = parseFloat($('arrCx').value) || 0, cy = parseFloat($('arrCy').value) || 0;
    if ((n - 1) * sel.length > 400) { toast('한 번에 최대 400개까지 배열할 수 있습니다'); return 0; }
    const stepDeg = totalDeg >= 360 ? 360 / n : totalDeg / Math.max(1, n - 1);
    for (let i = 1; i < n; i++) {
      for (const e of sel) { const cp = JSON.parse(JSON.stringify(e)); cp.id = S.nextId++; rotateEntity(cp, stepDeg * i, cx, cy); copies.push(cp); }
    }
  }
  pushUndo();
  S.entities.push(...copies);
  S.sel = new Set(copies.map(c => c.id));
  closeArrayModal();
  afterDocChange(); updateHistoryButtons(); selectionChanged();
  toast(`배열 복제 완료 · ${copies.length}개 생성 ${arrayMode === 'grid' ? '(직사각형)' : '(원형)'}`);
  return copies.length;
}

/* ───────── ③ 🔍 도면 신·구 비교 (Rev1 vs Rev2) ───────── */
function openCompareModal() {
  if (mode3d) toggle3D(false);
  closeBlockDrawer(); closeUnderlayDrawer(); closeLayers(); closeFileMenu(); closeEstimateDrawer();
  $('mepPanel').hidden = true;
  $('compareModal').hidden = false;
}
function closeCompareModal() { $('compareModal').hidden = true; }
function mergedLayers(ilayers) {
  const layers = DEFAULT_LAYERS();
  for (const il of ilayers || []) {
    const ex = layers.find(l => l.name === il.name);
    if (ex) { ex.color = il.color; ex.visible = il.visible !== false; ex.locked = !!il.locked; ex.frozen = !!il.frozen; ex.lt = il.lt || 'solid'; ex.lw = il.lw != null ? il.lw : 0.25; }
    else layers.push({ name: il.name, color: il.color, visible: il.visible !== false, locked: !!il.locked, frozen: !!il.frozen, lt: il.lt || 'solid', lw: il.lw != null ? il.lw : 0.25 });
  }
  return layers;
}
async function parseDocFile(file) {
  const name = file.name || '도면';
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (ext === 'json') {
    const d = JSON.parse(await file.text());
    if (!d || d.format !== 'daoncad') throw new Error('도면ON 프로젝트(.json)가 아닙니다');
    const nd = normalizeDoc(d);
    return { name: nd.name, entities: nd.entities, layers: nd.layers };
  }
  let text;
  if (ext === 'dxf') text = decodeDxfBuffer(await file.arrayBuffer());
  else if (ext === 'dwg') {
    let lib;
    try { lib = await ensureEngine(); } catch (e) { throw new Error('DWG 변환 엔진을 불러오지 못했습니다 — DXF로 저장해 열어 주세요'); }
    const buf = new Uint8Array(await file.arrayBuffer());
    let dxf = null;
    try { dxf = lib.dwg_write_dxf(buf); } catch (e) { dxf = null; }
    if (!dxf || !dxf.length) throw new Error('DWG 변환에 실패했습니다 — DXF로 저장해 열어 주세요');
    text = decodeDxfBuffer(dxf instanceof Uint8Array ? dxf : new Uint8Array(dxf));
  } else throw new Error('.dxf · .dwg · .json 파일만 비교할 수 있습니다');
  const parsed = parseDxfText(text);
  if (!parsed.entities.length) throw new Error('Rev2 도면 엔티티를 찾지 못했습니다 (.dxf ASCII 형식인지 확인)');
  const dimH = parsed.header.dimtxt || 180;
  parsed.entities.forEach(e => { if (e.type === 'dim' && !e.h) e.h = dimH; });
  return { name: name.replace(/\.(dxf|dwg)$/i, ''), entities: parsed.entities, layers: mergedLayers(parsed.layers) };
}
async function onCompareFile(file) {
  if (!file) return;
  try {
    toast('Rev2 파일 읽는 중… (기기 안에서 처리)');
    const rev2 = await parseDocFile(file);
    startCompare(rev2.entities, rev2.name);
  } catch (err) { console.error(err); toast('Rev2 불러오기 실패: ' + (err && err.message ? err.message : err)); }
  $('compareFile').value = '';
}
function startCompareDemo() {
  const demo = makeDemoRev2(S.entities);
  startCompare(demo.entities, '데모 Rev2');
  toast(`데모 비교 실행 (이동 ${demo.summary.changedN} · 삭제 ${demo.summary.removedN} · 추가 ${demo.summary.addedN})`);
}
function startCompare(rev2Entities, rev2Name) {
  if (mode3d) toggle3D(false);
  if (!S.entities.length) { toast('기준 도면(Rev1)이 비어 있습니다'); return; }
  if (cmd.tool !== 'select') setTool('select');
  const res = diffEntities(S.entities, rev2Entities);
  S.compare = { ...res, rev2Name: rev2Name || 'Rev2', rev2Entities };
  S.sel.clear(); inspOpen = false; hideMeasureHud();
  renderInspector(); updateToolButtons();
  closeCompareModal();
  $('compareBar').hidden = false;
  renderCompareBar();
  fitView();
  invalidate();
  toast(`비교 완료 · 추가 ${res.counts.added} · 삭제 ${res.counts.removed} · 변경 ${res.counts.changed} · 동일 ${res.counts.same}`);
}
function renderCompareBar() {
  const c = S.compare; if (!c) return;
  $('cmpAdd').textContent = c.counts.added; $('cmpDel').textContent = c.counts.removed;
  $('cmpChg').textContent = c.counts.changed; $('cmpSame').textContent = c.counts.same;
  $('cmpRevName').textContent = c.rev2Name || 'Rev2';
}
function exitCompare(silent) {
  if (!S.compare) return;
  S.compare = null;
  $('compareBar').hidden = true;
  fitView(); invalidate();
  if (!silent) toast('비교 모드 종료 — 원본 도면(Rev1)으로 복원했습니다');
}

/* ───────── ⑤ 🔗 현장 공유 링크 · QR + 읽기 전용 현장 뷰어 ───────── */
let shareSeq = 0;
async function openShareModal() {
  if (mode3d) toggle3D(false);
  if (S.compare) exitCompare(true);
  closeBlockDrawer(); closeUnderlayDrawer(); closeLayers(); closeFileMenu(); closeCompareModal(); closeEstimateDrawer();
  $('mepPanel').hidden = true;
  const seq = ++shareSeq;
  $('shareModal').hidden = false;
  $('shareLink').value = '도면을 압축해 링크를 만드는 중…';
  $('shareMeta').textContent = '';
  $('shareQrNote').textContent = 'QR 생성 중…';
  $('shareQr').hidden = true;
  $('shareQrSave').disabled = true;
  try {
    const enc = await encodeShare({ name: S.name, layers: S.layers, entities: S.entities, dimTextH: S.dimTextH, textH: S.textH, wallHeight: S.wallHeight });
    if (seq !== shareSeq) return;
    const prefix = location.origin + location.pathname + '#d=';
    const link = prefix + enc.payload;
    lastShareLink = link;
    $('shareLink').value = link;
    $('shareMeta').textContent = `링크 ${link.length.toLocaleString()}자 · 도면 데이터 ${enc.jsonBytes.toLocaleString()}자 → ${enc.mode}${enc.bytes ? ' (' + enc.bytes.toLocaleString() + ' bytes)' : ''}`;
    const q = renderQR($('shareQr'), prefix, enc.payload, { size: 480 });
    if (q.fits) {
      $('shareQr').hidden = false;
      $('shareQrNote').textContent = `QR v${Math.round((q.modules - 17) / 4)} · ${q.modules}×${q.modules} 모듈 — 스캔하면 바로 열립니다`;
      $('shareQrSave').disabled = false;
    } else {
      $('shareQr').hidden = true;
      $('shareQrNote').textContent = '도면 데이터가 커서 QR 용량을 넘었습니다 — [링크 복사]로 공유하세요';
    }
  } catch (err) {
    console.error(err);
    if (seq !== shareSeq) return;
    $('shareLink').value = '';
    $('shareQrNote').textContent = '공유 링크를 만들지 못했습니다: ' + (err && err.message ? err.message : err);
  }
}
function closeShareModal() { $('shareModal').hidden = true; shareSeq++; }
async function copyShareLink() {
  if (!lastShareLink) { toast('공유 링크가 아직 준비되지 않았습니다'); return; }
  try { await navigator.clipboard.writeText(lastShareLink); toast('현장 공유 링크를 복사했습니다'); }
  catch (e) {
    const ta = $('shareLink'); ta.focus(); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    toast(ok ? '현장 공유 링크를 복사했습니다' : '복사에 실패했습니다 — 링크를 길게 눌러 직접 복사하세요');
  }
}
function saveShareQr() {
  const cv = $('shareQr');
  if (cv.hidden) { toast('저장할 QR이 없습니다'); return; }
  cv.toBlob((blob) => {
    if (!blob) { toast('QR 이미지 생성 실패'); return; }
    downloadBlob(blob, safeName() + '_QR.png');
    toast('QR 이미지 저장 완료 (.png)');
  }, 'image/png');
}
function wireShareBar() {
  $('shFit').addEventListener('click', () => { fitView(); toast('전체 보기'); });
  $('shMeasure').addEventListener('click', () => {
    if (cmd.tool === 'measure') { setTool('select'); return; }
    setTool('measure');
    toast('두 점을 탭하면 두 점 실측 거리가 표시됩니다');
  });
  $('sh3D').addEventListener('click', () => toggle3D());
}
async function initShareFromHash() {
  const h = location.hash || '';
  if (!h.startsWith('#d=')) return false;
  try {
    const doc = await decodeShare(h.slice(3).replace(/%20/gi, ' '));
    SHARE_VIEW = true;
    document.body.classList.add('share-view');
    setDoc(doc);
    S.snap = false; updateTogglesUI(); // 현장 실측은 그리드 스냅 없이 자유 측정
    $('shareBar').hidden = false;
    $('shareDisclaimer').hidden = false;
    $('shareDocName').textContent = (S.name || '공유 도면') + ' · ' + S.entities.length + '개 객체';
    $('shareDisclaimer').textContent = '읽기 전용 현장 뷰어 — ' + DISCLAIMER;
    fitView();
    setTimeout(() => { resizeCanvas(); fitView(); }, 60);
    document.title = (S.name || '공유 도면') + ' — 도면ON 현장 공유(읽기 전용)';
    toast(`현장 공유 도면 열림 · 읽기 전용 · 객체 ${S.entities.length}개`);
    return true;
  } catch (err) {
    console.error(err);
    toast('공유 링크를 열 수 없습니다: ' + (err && err.message ? err.message : err));
    return false;
  }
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
  $('btnMep').addEventListener('click', runAutoMep);
  /* v4.1 자동설계 · 장비일람표 */
  $('btnAuto').addEventListener('click', () => { if ($('autoPanel').hidden) openAutoPanel(); else closeAutoPanel(); });
  $('autoHeadClose').addEventListener('click', closeAutoPanel);
  $('autoTabs').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-atab]'); if (b) setAutoTab(b.dataset.atab); });
  $('autoBody').addEventListener('change', (ev) => { if (ev.target && ev.target.id === 'autoIndoorSel') { autoIndoorType = ev.target.value; renderAutoPanel(); } });
  $('autoBody').addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.acpick) { startAutoPick(b.dataset.acpick); return; }
    if (b.dataset.acrun) { runAuto(b.dataset.acrun); return; }
    if (b.dataset.aceq) { onAutoEquipAction(b.dataset.aceq); return; }
  });
  $('autoDemo').addEventListener('click', runAutoDemo);
  $('autoPickDone').addEventListener('click', () => endAutoPick(true));
  $('autoModelInput').addEventListener('change', (ev) => { const f = ev.target.files && ev.target.files[0]; if (f) onAutoModelFile(f); });
  document.addEventListener('pointerdown', (e) => {
    if (!autoPickState.active) return;
    if (e.target && e.target.closest && e.target.closest('#topbar, #toolbarDesktop, #toolbarMobile, #cmdbar, #statusbar, #autoPickBar')) endAutoPick(true);
  }, true);
  $('btnEstimate').addEventListener('click', () => { $('estimateDrawer').hidden ? openEstimateDrawer() : closeEstimateDrawer(); });
  $('btnCompare').addEventListener('click', openCompareModal);
  $('btnShare').addEventListener('click', openShareModal);

  // 블록·물량
  $('btnBlocks').addEventListener('click', () => { $('blockDrawer').hidden ? openBlockDrawer() : closeBlockDrawer(); });
  $('blockClose').addEventListener('click', closeBlockDrawer);
  $('blockCats').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-bcat]'); if (!b) return; S.blockCat = b.dataset.bcat; renderBlockGrid(); });
  $('blockGrid').addEventListener('click', (ev) => { const b = ev.target.closest('.btile[data-block]'); if (!b) return; startBlockPlace(b.dataset.block); });
  $('blockTabs').addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-btab]'); if (!b) return;
    $('blockTabs').dataset.tab = b.dataset.btab;
    $('blockTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  });
  $('blockRotBtn').addEventListener('click', rotateBlockPreview);
  $('blockDoneBtn').addEventListener('click', () => setTool('select'));
  $('qtyCsv').addEventListener('click', downloadQtyCsv);
  $('qtyCopy').addEventListener('click', copyQtyText);

  // 밑그림
  $('btnUnderlay').addEventListener('click', () => { $('underlayDrawer').hidden ? openUnderlayDrawer() : closeUnderlayDrawer(); });
  $('underlayClose').addEventListener('click', closeUnderlayDrawer);
  $('underlayPick').addEventListener('click', () => $('underlayInput').click());
  $('ulReplace').addEventListener('click', () => $('underlayInput').click());
  $('underlayInput').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) onUnderlayFile(f); });
  $('ulOpacity').addEventListener('input', () => { if (!S.underlay) return; S.underlay.opacity = (parseInt($('ulOpacity').value, 10) || 55) / 100; $('ulOpacityVal').textContent = $('ulOpacity').value + '%'; invalidate(); });
  $('ulRot').addEventListener('input', () => { if (!S.underlay) return; S.underlay.rot = parseInt($('ulRot').value, 10) || 0; $('ulRotVal').textContent = S.underlay.rot + '°'; invalidate(); });
  $('ulVis').addEventListener('click', () => { if (!S.underlay) return; S.underlay.visible = S.underlay.visible === false; updateUnderlayUI(); invalidate(); });
  $('ulLock').addEventListener('click', () => { if (!S.underlay) return; S.underlay.locked = !S.underlay.locked; updateUnderlayUI(); });
  $('ulMove').addEventListener('click', () => {
    if (!S.underlay) return;
    if (S.underlay.locked) { toast('밑그림이 잠겨 있습니다 — 잠금을 풀어 주세요'); return; }
    if (cmd.tool === 'umove') { setTool('select'); return; }
    if (mode3d) toggle3D(false);
    setTool('umove');
    if (IS_MOBILE()) closeUnderlayDrawer();
    toast('밑그림 이동 — 도면을 드래그하세요');
  });
  $('ulCalib').addEventListener('click', () => {
    if (!S.underlay) return;
    if (S.underlay.visible === false) { toast('밑그림이 숨김 상태입니다 — 먼저 표시해 주세요'); return; }
    if (mode3d) toggle3D(false);
    setTool('calib');
    if (IS_MOBILE()) closeUnderlayDrawer();
    toast('밑그림 위 기준점 두 곳을 탭하세요');
  });
  $('ulRemove').addEventListener('click', removeUnderlay);

  // 출력 (도곡·축적 PDF)
  $('btnSheet').addEventListener('click', openSheet);
  $('sheetClose').addEventListener('click', closeSheet);
  ['shPaper', 'shOrient', 'shScale'].forEach(id => $(id).addEventListener('change', renderSheetPreview));
  ['shTitle', 'shProject', 'shDesigner', 'shDate', 'shNo'].forEach(id => $(id).addEventListener('input', renderSheetPreview));
  $('shPrint').addEventListener('click', printSheet);
  $('shPdf').addEventListener('click', downloadSheetPdf);
  $('sheetModal').addEventListener('pointerdown', (e) => { if (e.target === $('sheetModal')) closeSheet(); });
  $('optBtn').addEventListener('click', () => {
    if (cmd.tool === 'mirror') { cmd.mirrorMove = !cmd.mirrorMove; updatePrompt(); invalidate(); }
    else if (cmd.tool === 'hatch') {
      const i = HATCH_PATTERNS.findIndex(p => p.id === (cmd.hatchPattern || S.hatchPattern));
      const next = HATCH_PATTERNS[(i + 1) % HATCH_PATTERNS.length];
      S.hatchPattern = next.id; cmd.hatchPattern = next.id;
      updatePrompt(); toast(`해칭 패턴: ${next.name}`);
    }
  });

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
    const host = ev.target.closest('.layer-row') || ev.target.closest('.layer-opts');
    if (!host) return;
    const i = parseInt(host.dataset.i, 10);
    const L = S.layers[i]; if (!L) return;
    const btn = ev.target.closest('button[data-act]');
    if (btn) {
      const act = btn.dataset.act;
      if (act === 'rename') { layerRenameIdx = i; renderLayers(); const inp = $('layerList').querySelector('input.lrename'); if (inp) { inp.focus(); inp.select(); } return; }
      if (act === 'del') { deleteLayerAt(i); return; }
      if (act === 'frz' && L.name === S.currentLayer) { toast('현재 레이어는 동결할 수 없습니다 — 다른 레이어를 현재로 지정하세요'); return; }
      pushUndo();
      if (act === 'vis') L.visible = !(L.visible !== false);
      else if (act === 'lock') L.locked = !L.locked;
      else if (act === 'frz') L.frozen = !L.frozen;
      renderLayers(); renderInspector(); invalidate();
      if (mode3d) rebuild3D(true);
      return;
    }
    if (ev.target.closest('input,select')) return;
    if (ev.target.closest('.layer-opts')) return;
    S.currentLayer = L.name;
    if (L.visible === false) toast(`'${L.name}' 레이어는 숨김 상태입니다 — 눈 아이콘으로 표시하세요`);
    if (L.frozen) toast(`'${L.name}' 레이어는 동결 상태입니다 — ❄ 아이콘으로 해제하세요`);
    renderLayers(); updatePrompt();
    toast(`현재 레이어: ${L.name}`);
  });
  $('layerList').addEventListener('change', (ev) => {
    const t = ev.target;
    const host = t.closest('.layer-row') || t.closest('.layer-opts');
    if (!host) return;
    const i = parseInt(host.dataset.i, 10);
    const L = S.layers[i]; if (!L) return;
    if (t.matches('input.lcol')) { pushUndo(); L.color = t.value.toUpperCase(); invalidate(); renderLayers(); if (mode3d) rebuild3D(true); return; }
    if (t.matches('input.lrename')) { commitLayerRename(i, t.value); return; }
    if (t.matches('select.llt')) { pushUndo(); L.lt = LT_MAP[t.value] ? t.value : 'solid'; renderLayers(); invalidate(); if (mode3d) rebuild3D(true); toast(`레이어 '${L.name}' 선종류: ${ltOf(L.lt).name}`); return; }
    if (t.matches('select.llw')) { pushUndo(); L.lw = normLw(parseFloat(t.value), 0.25); renderLayers(); invalidate(); if (mode3d) rebuild3D(true); toast(`레이어 '${L.name}' 선가중치: ${L.lw.toFixed(2)} mm`); return; }
  });
  $('layerList').addEventListener('keydown', (ev) => {
    if (ev.target.matches && ev.target.matches('input.lrename')) {
      if (ev.key === 'Enter') { ev.preventDefault(); ev.target.blur(); ev.stopPropagation(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); layerRenameIdx = -1; renderLayers(); ev.stopPropagation(); }
    }
  });
  $('addLayerBtn').addEventListener('click', () => {
    const name = $('newLayerName').value.trim(); const color = $('newLayerColor').value.toUpperCase();
    if (!name) { toast('레이어 이름을 입력하세요'); return; }
    if (S.layers.some(l => l.name === name)) { toast('같은 이름의 레이어가 이미 있습니다'); return; }
    pushUndo();
    S.layers.push({ name, color, visible: true, locked: false, frozen: false, lt: 'solid', lw: 0.35 });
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

  // ── v3.0: MEP 패널 · 견적 · 비교 · 배열 · 공유 ──
  $('mepUndo').addEventListener('click', () => { undo(); });
  $('mepToEst').addEventListener('click', openEstimateDrawer);
  $('mepClose').addEventListener('click', () => { $('mepPanel').hidden = true; });
  $('mepHeadClose').addEventListener('click', () => { $('mepPanel').hidden = true; });
  $('estClose').addEventListener('click', closeEstimateDrawer);
  $('estTabs').addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-etab]'); if (!b) return;
    estTab = b.dataset.etab; renderEstimate();
  });
  $('estBody').addEventListener('change', (ev) => {
    const inp = ev.target.closest('input[data-ekey]'); if (!inp) return;
    const key = inp.dataset.ekey; const it = ITEM_MAP[key]; if (!it) return;
    const v = parseFloat(inp.value);
    if (!Number.isFinite(v) || v < 0) { toast('0 이상의 숫자를 입력하세요'); renderEstimate(); return; }
    if (inp.dataset.ef === 'price') { S.estimate.prices[key] = Math.round(v); toast(`단가 ${fmtNum(Math.round(v), 0)}원 적용`); }
    else if (inp.dataset.ef === 'rate') { const pct = Math.min(100, v); S.estimate.rates[key] = Math.round(pct * 10) / 1000; toast(`원가율 ${pct}% 적용`); }
    renderEstimate();
  });
  $('estXlsx').addEventListener('click', downloadEstimateXlsx);
  $('estCsv').addEventListener('click', copyEstimateCsv);
  $('cmpPickRev2').addEventListener('click', () => $('compareFile').click());
  $('cmpDemo').addEventListener('click', startCompareDemo);
  $('cmpCancel').addEventListener('click', closeCompareModal);
  $('cmpExit').addEventListener('click', () => exitCompare(false));
  $('compareFile').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) onCompareFile(f); });
  $('compareModal').addEventListener('pointerdown', (e) => { if (e.target === $('compareModal')) closeCompareModal(); });
  $('arrayTabs').addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-atab]'); if (!b) return;
    arrayMode = b.dataset.atab;
    $('arrayTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    $('arrayGridPane').hidden = arrayMode !== 'grid';
    $('arrayPolarPane').hidden = arrayMode !== 'polar';
  });
  $('arrayCancel').addEventListener('click', closeArrayModal);
  $('arrayOk').addEventListener('click', applyArray);
  $('arrayModal').addEventListener('pointerdown', (e) => { if (e.target === $('arrayModal')) closeArrayModal(); });
  $('shareClose').addEventListener('click', closeShareModal);
  $('shareCopy').addEventListener('click', copyShareLink);
  $('shareQrSave').addEventListener('click', saveShareQr);
  $('shareOpen').addEventListener('click', () => { if (lastShareLink) window.open(lastShareLink, '_blank', 'noopener'); });
  $('shareModal').addEventListener('pointerdown', (e) => { if (e.target === $('shareModal')) closeShareModal(); });
  $('shareLink').addEventListener('click', () => { try { $('shareLink').select(); } catch (e) { /* noop */ } });
  wireShareBar();

  // ── v4.0 모달 · 토글 · 패널 연결 ──
  const onEv = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
  onEv('dsOk', 'click', applyDimStyleForm);
  onEv('dsCancel', 'click', closeDimStyleModal);
  onEv('dimStyleModal', 'pointerdown', (e) => { if (e.target === $('dimStyleModal')) closeDimStyleModal(); });
  onEv('bdOk', 'click', confirmBlockDef);
  onEv('bdCancel', 'click', closeBlockDefModal);
  onEv('blockDefModal', 'pointerdown', (e) => { if (e.target === $('blockDefModal')) closeBlockDefModal(); });
  onEv('insOk', 'click', confirmInsert);
  onEv('insCancel', 'click', closeInsertModal);
  onEv('insertModal', 'pointerdown', (e) => { if (e.target === $('insertModal')) closeInsertModal(); });
  onEv('mtOk', 'click', confirmMtext);
  onEv('mtCancel', 'click', closeMtextModal);
  onEv('mtextModal', 'pointerdown', (e) => { if (e.target === $('mtextModal')) closeMtextModal(); });
  onEv('tblOk', 'click', confirmTable);
  onEv('tblCancel', 'click', closeTableModal);
  onEv('tableModal', 'pointerdown', (e) => { if (e.target === $('tableModal')) closeTableModal(); });
  ['pltPaper', 'pltOrient', 'pltScale', 'pltColor', 'pltArea'].forEach(id => onEv(id, 'change', renderPlotPreview));
  onEv('pltWinPick', 'click', startPlotWindowPick);
  onEv('pltPdf', 'click', downloadPlotPdf);
  onEv('pltPrint', 'click', printPlot);
  onEv('pltClose', 'click', closePlot);
  onEv('plotModal', 'pointerdown', (e) => { if (e.target === $('plotModal')) closePlot(); });
  onEv('tgPolar', 'click', cyclePolar);
  onEv('tgTrack', 'click', () => { setToggle('track', !S.track); toast(S.track ? '객체 스냅 추적(OTRACK) ON — 스냅점에 머물면 추적선이 생깁니다 (F11)' : '객체 스냅 추적 OFF (F11)'); });
  onEv('mtextInput', 'keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); closeMtextModal(); e.stopPropagation(); } });

  // 리사이즈
  window.addEventListener('resize', () => { resizeCanvas(); if (mode3d && v3d) { v3d.resize(); v3d.dirty = true; } });
  if (window.ResizeObserver) new ResizeObserver(() => resizeCanvas()).observe($('stage'));
}

/* ───────────────────── 초기화 ───────────────────── */
function init() {
  buildToolbars();
  wireUI();
  // v3.1 명령어 커맨드라인
  cmdBar = new CommandBar({
    root: $('cmdbar'), input: $('cmdInput'), auto: $('cmdAuto'), log: $('cmdLog'), label: $('cmdLabel'), hint: $('cmdHint'),
    chev: $('cmdChev'), foldBtn: $('cmdFoldBtn'), fab: $('cmdFab'), runBtn: $('cmdRun'), helpBtn: $('cmdHelp'),
    onRun: executeCommandLine, onCancel: cancelCommandLine,
    isActive: () => cmd.tool !== 'select' || !!cmd.collecting,
  });
  $('helpClose').addEventListener('click', closeHelp);
  $('helpModal').addEventListener('pointerdown', (e) => { if (e.target === $('helpModal')) closeHelp(); });
  $('infoClose').addEventListener('click', closeInfo);
  $('infoOk').addEventListener('click', closeInfo);
  $('infoModal').addEventListener('pointerdown', (e) => { if (e.target === $('infoModal')) closeInfo(); });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (autoPickState.active) { endAutoPick(true); return; }
      if (!$('helpModal').hidden) { closeHelp(); return; }
      if (!$('infoModal').hidden) { closeInfo(); return; }
    }
    if (ev.key === '/' && !mode3d && !(ev.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ev.target.tagName))) {
      ev.preventDefault();
      if (window.matchMedia('(max-width: 820px)').matches) document.body.classList.add('cmd-open');
      cmdBar.focus();
    }
  });
  resizeCanvas();
  v3d = new View3D($('gl3d'), { onHud: update3dHud });
  updateTogglesUI();
  updatePerfBadge();
  setDoc(sampleApartment());
  setupFileLaunch(); // v4.0 PWA 파일 연결 — .dwg/.dxf 를 도면ON 으로 바로 열기
  if (location.hash && location.hash.startsWith('#d=')) initShareFromHash();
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
  get qty() { return computeQty(); },
  get sheetInfo() { return lastSheetInfo; },
  get compare() { return S.compare; },
  get est() { return lastEst; },
  get share() { return { view: SHARE_VIEW, link: lastShareLink }; },
  setTool, fitView, toggle3D, exportDxfFile, exportSVG, exportPNG, saveJSON,
  zoomAt, loadProject, onFilePicked,
  startBlockPlace, openBlockDrawer, closeBlockDrawer, rotateBlockPreview,
  openUnderlayDrawer, onUnderlayFile, setUnderlayImage, openSheet, closeSheet, renderSheetPreview, printSheet, downloadSheetPdf,
  computeQty, printColor,
  // v3.0
  runAutoMep, analyzeMep, renderMepPanel, openEstimateDrawer, closeEstimateDrawer, renderEstimate, downloadEstimateXlsx, copyEstimateCsv,
  autoDimension, applyHatchToShapes, applyHatchToSelection, openArrayModal, closeArrayModal, applyArray,
  openCompareModal, closeCompareModal, startCompare, startCompareDemo, exitCompare, diffEntities,
  openShareModal, closeShareModal, encodeShare, decodeShare, initShareFromHash, copyShareLink, saveShareQr,
  computeEstimate, buildXlsx, DISCLAIMER,
  // v3.1 성능 · 명령어
  spatial, executeCommandLine, runCommandText: executeCommandLine, cancelCommandLine, COMMANDS, lookupCommand, parsePolar,
  get cmdBar() { return cmdBar; }, get lastCommand() { return lastCommand; },
  addPolygonEnt, addEllipseEnt, scaleEntity, filletTwoLines, chamferTwoLines, purgeDoc, regenView,
  explodeSelection, joinSelection, showListInfo, entityInfoHTML, openHelp, closeHelp, closeInfo,
  get perf() { return { entities: S.entities.length, index: { ...spatial.stats, cell: spatial.cell, cells: spatial.cells.size, large: spatial.large.length, bbox: spatial.bbox } }; },
  _drawNow: () => { rafId = 0; draw(); },
  _renderOnce: () => { draw(); },
  // v4.0 프로 완전체
  openProperties, openDimStyleModal, closeDimStyleModal, applyDimStyleForm,
  openBlockDefModal, closeBlockDefModal, confirmBlockDef, openInsertModal, closeInsertModal, confirmInsert,
  openMtextModal, closeMtextModal, confirmMtext, openTableModal, closeTableModal, confirmTable,
  openPlot, closePlot, renderPlotPreview, downloadPlotPdf, printPlot, startPlotWindowPick,
  cyclePolar, setupFileLaunch, doBoxSelect, tablePresetRows, applyAlign, startDimContinue, makeLinearDim,
  blockDef, getUserBlocks, ltDash, lwToPx, advDimPrims, advDimValue,
  pushUndo, undo, redo, hitTest, findOsnapCandidates: null, isLockedEnt: isLocked, selBounds, entityCrossesBox,
  get v4() {
    return {
      dimStyle: dimStyle(), blocks: getUserBlocks(), plotInfo: lastPlotInfo, plotWin: S.plotWin, plot: S.plot,
      fileLaunch: fileLaunchReady, polar: S.polar, polarInc: S.polarInc, track: S.track,
      selBox: S.selBox, selMode: S.selMode || null, drag: cmd.drag || null, trackPts: cmd.trackPts || [],
      ltNames: LINETYPES.map(t => t.id), commands: COMMANDS.length
    };
  },
  get plotInfo() { return lastPlotInfo; },
  // v4.1 자동설계 · 장비일람표
  openAutoPanel, closeAutoPanel, setAutoTab, renderAutoPanel, startAutoPick, endAutoPick, runAuto, runAutoDemo,
  autoEquipInsertTable, autoEquipXlsx, autoEquipCsvCopy, autoEquipSampleCsv, onAutoModelFile, onAutoEquipAction,
  get auto() {
    return {
      tab: autoTab, indoorType: autoIndoorType, pick: autoPickState.active ? autoPickState.kind : null,
      models: autoModels, circuits: autoElCircuits, equip: autoEquipCache, elCircuits: autoElCircuits,
      stats: analyzeAuto(S.entities.filter(isVisible)), counts: autoCounts()
    };
  },
  analyzeAuto, buildEquipList, designAC, designEL, designPL, AC_INDOOR_SPEC, AUTO_DISCLAIMER,
};
