/* =====================================================================
   도면ON — v3.0 💰 실시간 견적서 + 내부 실행내역서 + 물량산출표 · .xlsx 생성
   - 도면의 벽체·블록(에어컨·실외기·ERV·디퓨저)·자동 배관·덕트 물량을 실시간 연동
   - 고객용 견적서(자재·시공·장비·경비·VAT) / 내부 실행내역서(원가·예상 순이익·마진율)
   - 외부 라이브러리 없이 멀티시트 .xlsx(ZIP 저장 방식)를 직접 생성 (HTTP 200 · 오프라인 보장)
   ※ 단가·원가율은 일반 시장 참고 기준의 추정치이며 실제 견적은 현장 실측·전문가 검토 필요.
   ===================================================================== */
import { BLOCK_MAP } from './blocks.js';
import { layerKind } from './view3d.js';
import { analyzeMep } from './mep.js';

export const DISCLAIMER = '참고용 초안이며 실제 시공·발주·인허가 전 전문가 검토 및 현장 실측이 필요합니다.';

/* 항목 정의 — from: 물량 산출원, price: 기본 단가(원), costRate: 원가율(0~1) */
export const ITEM_TABLE = [
  { key: 'eq_ac4way', cat: '장비', name: '시스템에어컨 4WAY', unit: '대', price: 1250000, costRate: 0.76, from: 'block:ac4way' },
  { key: 'eq_ac2way', cat: '장비', name: '시스템에어컨 2WAY', unit: '대', price: 1150000, costRate: 0.76, from: 'block:ac2way' },
  { key: 'eq_ac1way', cat: '장비', name: '시스템에어컨 1WAY', unit: '대', price: 850000, costRate: 0.76, from: 'block:ac1way' },
  { key: 'eq_ac360', cat: '장비', name: '시스템에어컨 원형 360', unit: '대', price: 1650000, costRate: 0.76, from: 'block:ac360' },
  { key: 'eq_outdoor', cat: '장비', name: '실외기 (단일)', unit: '대', price: 3200000, costRate: 0.78, from: 'block:outdoor' },
  { key: 'eq_erv', cat: '장비', name: '전열교환기 (ERV)', unit: '대', price: 1450000, costRate: 0.76, from: 'block:erv' },
  { key: 'eq_diffuser', cat: '장비', name: '급배기 디퓨저', unit: '개', price: 85000, costRate: 0.70, from: 'block:diffuser' },
  { key: 'mt_pipe9', cat: '자재', name: '냉매배관 Ø9.52 (액관)', unit: 'm', price: 12000, costRate: 0.70, from: 'pipe:main' },
  { key: 'mt_pipe6', cat: '자재', name: '냉매배관 Ø6.35 (액관)', unit: 'm', price: 10000, costRate: 0.70, from: 'pipe:small' },
  { key: 'mt_insul', cat: '자재', name: '배관 보온재', unit: 'm', price: 3500, costRate: 0.65, from: 'pipe:ALL' },
  { key: 'mt_duct', cat: '자재', name: '덕트 자재 (SA/RA)', unit: 'm', price: 22000, costRate: 0.70, from: 'duct:ALL' },
  { key: 'lb_indoor', cat: '시공', name: '실내기 설치', unit: '대', price: 250000, costRate: 0.62, from: 'indoor:ALL' },
  { key: 'lb_outdoor', cat: '시공', name: '실외기 설치', unit: '대', price: 450000, costRate: 0.60, from: 'block:outdoor' },
  { key: 'lb_erv', cat: '시공', name: '전열교환기 설치', unit: '대', price: 350000, costRate: 0.60, from: 'block:erv' },
  { key: 'lb_diffuser', cat: '시공', name: '디퓨저 설치', unit: '개', price: 45000, costRate: 0.58, from: 'block:diffuser' },
  { key: 'lb_pipe', cat: '시공', name: '냉매배관 시공', unit: 'm', price: 18000, costRate: 0.58, from: 'pipe:ALL' },
  { key: 'lb_duct', cat: '시공', name: '덕트 시공', unit: 'm', price: 26000, costRate: 0.58, from: 'duct:ALL' },
  { key: 'ex_carry', cat: '경비', name: '운반·양중비', unit: '식', price: 380000, costRate: 0.85, from: 'fixed:any' },
  { key: 'ex_safety', cat: '경비', name: '안전관리·시운전비', unit: '식', price: 250000, costRate: 0.80, from: 'fixed:any' }
];
export const ITEM_MAP = Object.fromEntries(ITEM_TABLE.map(t => [t.key, t]));

const r1 = (v) => Math.round((Number(v) || 0) * 10) / 10;

export function wallLengthMm(entities) {
  let L = 0;
  for (const e of entities) {
    if (!e || layerKind(e.layer) !== 'wall') continue;
    if (e.type === 'line') L += Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
    else if (e.type === 'poly') {
      const pts = e.pts || [], n = pts.length, lim = e.closed ? n : n - 1;
      for (let i = 0; i < lim; i++) { const a = pts[i], b = pts[(i + 1) % n]; L += Math.hypot(b.x - a.x, b.y - a.y); }
    } else if (e.type === 'circle') L += 2 * Math.PI * e.r;
    else if (e.type === 'arc') { const sw = ((e.a1 - e.a0) % 360 + 360) % 360 || 360; L += e.r * sw * Math.PI / 180; }
  }
  return L;
}

/* 도면 엔티티 → 물량 컨텍스트 */
export function buildQtyContext(entities) {
  const blocks = {};
  for (const e of entities) if (e && e.type === 'block') blocks[e.name] = (blocks[e.name] || 0) + 1;
  const mep = analyzeMep(entities);
  const wallM = wallLengthMm(entities) / 1000;
  const hasAny = mep.indoorTotal + mep.outdoor + mep.erv + mep.diffuser > 0 || mep.pipeTotalM > 0.05 || mep.ductTotalM > 0.05;
  return { blocks, mep, wallM, hasAny };
}

function qtyFromSource(src, ctx) {
  const [kind, arg] = src.split(':');
  if (kind === 'block') return ctx.blocks[arg] || 0;
  if (kind === 'indoor') return ctx.mep.indoorTotal;
  if (kind === 'pipe') {
    if (arg === 'ALL') return r1(ctx.mep.pipeTotalM);
    const by = ctx.mep.pipeBySizeM || {};
    let small = 0, main = 0;
    for (const k in by) { if (k === 'Ø6.35') small += by[k]; else main += by[k]; }
    return arg === 'small' ? r1(small) : r1(main);
  }
  if (kind === 'duct') return r1(ctx.mep.ductTotalM);
  if (kind === 'fixed') return ctx.hasAny ? 1 : 0;
  return 0;
}

/* 견적 계산: overrides = { prices:{key:number}, rates:{key:0..1} } */
export function computeEstimate(entities, overrides) {
  const ov = overrides || {};
  const prices = ov.prices || {}, rates = ov.rates || {};
  const ctx = buildQtyContext(entities);
  const lines = [];
  for (const it of ITEM_TABLE) {
    const qty = qtyFromSource(it.from, ctx);
    if (!(qty > 0)) continue;
    const unitPrice = Number.isFinite(prices[it.key]) && prices[it.key] >= 0 ? prices[it.key] : it.price;
    const costRate = Number.isFinite(rates[it.key]) && rates[it.key] >= 0 && rates[it.key] <= 1 ? rates[it.key] : it.costRate;
    const amount = Math.round(qty * unitPrice);
    const cost = Math.round(amount * costRate);
    const profit = amount - cost;
    lines.push({
      key: it.key, cat: it.cat, name: it.name, unit: it.unit, qty, unitPrice, amount,
      costRate, cost, profit, marginPct: amount > 0 ? profit / amount * 100 : 0
    });
  }
  const supply = lines.reduce((s, l) => s + l.amount, 0);
  const cost = lines.reduce((s, l) => s + l.cost, 0);
  const profit = supply - cost;
  const vat = Math.round(supply * 0.1);
  const totals = {
    supply, vat, total: supply + vat, cost, profit,
    marginPct: supply > 0 ? profit / supply * 100 : 0,
    costRatePct: supply > 0 ? cost / supply * 100 : 0
  };
  // 물량 산출표
  const qtyRows = [];
  for (const b of Object.values(BLOCK_MAP)) {
    const n = ctx.blocks[b.id] || 0;
    if (n > 0) qtyRows.push({ cat: b.cat === 'hvac' ? '장비(공조·환기)' : b.cat === 'opening' ? '문·창' : '가구·위생', name: b.name, qty: n, unit: '개', note: b.layer + ' 레이어' });
  }
  if (ctx.wallM > 0.005) qtyRows.push({ cat: '건축', name: '총 벽체 길이', qty: r1(ctx.wallM), unit: 'm', note: '벽체 레이어' });
  const pb = ctx.mep.pipeBySizeM || {};
  for (const k of Object.keys(pb).sort()) if (pb[k] > 0.05) qtyRows.push({ cat: '냉매배관', name: `냉매배관 ${k} (액관)`, qty: r1(pb[k]), unit: 'm', note: '자동 루팅·도면 물량' });
  if (ctx.mep.pipeTotalM > 0.05) qtyRows.push({ cat: '냉매배관', name: '냉매배관 합계', qty: r1(ctx.mep.pipeTotalM), unit: 'm', note: `추가 냉매 추정 ${ctx.mep.refrigerantKg.toFixed(2)} kg` });
  if (ctx.mep.ductByTypeM.SA > 0.05) qtyRows.push({ cat: '덕트', name: 'SA 급기 덕트', qty: r1(ctx.mep.ductByTypeM.SA), unit: 'm', note: 'ERV → 디퓨저' });
  if (ctx.mep.ductByTypeM.RA > 0.05) qtyRows.push({ cat: '덕트', name: 'RA 배기 덕트', qty: r1(ctx.mep.ductByTypeM.RA), unit: 'm', note: '디퓨저 → ERV' });
  if (ctx.mep.ductByTypeM['기타'] > 0.05) qtyRows.push({ cat: '덕트', name: '덕트 (구분 없음)', qty: r1(ctx.mep.ductByTypeM['기타']), unit: 'm', note: '덕트 레이어' });
  if (ctx.mep.ductTotalM > 0.05) qtyRows.push({ cat: '덕트', name: '덕트 합계', qty: r1(ctx.mep.ductTotalM), unit: 'm', note: ctx.mep.airflowCmh ? `ERV 풍량 ≈ ${ctx.mep.airflowCmh} CMH · 권장 덕트 ${ctx.mep.ductSize || '-'}` : '' });
  if (ctx.mep.erv > 0 && ctx.mep.diffuser > 0) qtyRows.push({ cat: '환기 계산', name: 'ERV 풍량 추정', qty: ctx.mep.airflowCmh, unit: 'CMH', note: `디퓨저 ${ctx.mep.diffuser}개 × 170 CMH · 권장 덕트 ${ctx.mep.ductSize || '-'}` });
  if (ctx.mep.pipeTotalM > 0.05) qtyRows.push({ cat: '냉매 계산', name: '추가 냉매 충전량 추정', qty: ctx.mep.refrigerantKg, unit: 'kg', note: '액관 길이 × 관경별 일반 기준' });
  return { lines, totals, qtyRows, mep: ctx.mep, blocks: ctx.blocks, wallM: ctx.wallM, hasAny: ctx.hasAny };
}

/* 고객용 견적서 CSV 텍스트 (클립보드 복사용) */
export function estimateCsv(est, meta) {
  const rows = [];
  rows.push(['견적서(고객용)']);
  rows.push(['도면명', (meta && meta.docName) || '']);
  rows.push(['견적일', (meta && meta.date) || '']);
  rows.push(['분류', '항목', '수량', '단위', '단가(원)', '금액(원)']);
  for (const l of est.lines) rows.push([l.cat, l.name, l.qty, l.unit, l.unitPrice, l.amount]);
  rows.push(['', '', '', '', '공급가액', est.totals.supply]);
  rows.push(['', '', '', '', '부가세(10%)', est.totals.vat]);
  rows.push(['', '', '', '', '합계(VAT 포함)', est.totals.total]);
  rows.push([DISCLAIMER]);
  return '\ufeff' + rows.map(r => r.map(c => {
    const s = String(c == null ? '' : c);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\r\n') + '\r\n';
}

/* ───────────────────── 최소 ZIP(무압축 저장) 작성기 ───────────────────── */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
export function zipStore(files) {
  const enc = new TextEncoder();
  const now = new Date();
  const dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
  const dosDate = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
  const local = [], central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const crc = crc32(data);
    const lh = new Uint8Array(30 + name.length);
    const dv = new DataView(lh.buffer);
    dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0, true); dv.setUint16(8, 0, true);
    dv.setUint16(10, dosTime, true); dv.setUint16(12, dosDate, true);
    dv.setUint32(14, crc, true); dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true);
    dv.setUint16(26, name.length, true); dv.setUint16(28, 0, true);
    lh.set(name, 30);
    local.push(lh, data);
    const ch = new Uint8Array(46 + name.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0, true); cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true); cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true);
    ch.set(name, 46);
    central.push(ch);
    offset += lh.length + data.length;
  }
  const cdSize = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(4, 0, true); ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true); ev.setUint16(20, 0, true);
  const out = new Uint8Array(offset + cdSize + 22);
  let p = 0;
  for (const b of local) { out.set(b, p); p += b.length; }
  for (const b of central) { out.set(b, p); p += b.length; }
  out.set(end, p);
  return out;
}

/* ───────────────────── XLSX 시트 XML ───────────────────── */
function xesc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]))
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
}
function colRef(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
export function sheetXml(rows, widths) {
  let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  x += '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
  if (widths && widths.length) {
    x += '<cols>' + widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>';
  }
  x += '<sheetData>';
  rows.forEach((row, ri) => {
    x += `<row r="${ri + 1}">`;
    (row || []).forEach((cell, ci) => {
      if (cell == null || cell === '') return;
      const ref = colRef(ci) + (ri + 1);
      if (typeof cell === 'object' && cell !== null) {
        const s = cell.bold ? ' s="1"' : '';
        if (typeof cell.v === 'number' && Number.isFinite(cell.v)) x += `<c r="${ref}"${s}><v>${cell.v}</v></c>`;
        else x += `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${xesc(cell.v)}</t></is></c>`;
      } else if (typeof cell === 'number' && Number.isFinite(cell)) {
        x += `<c r="${ref}"><v>${cell}</v></c>`;
      } else {
        x += `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xesc(cell)}</t></is></c>`;
      }
    });
    x += '</row>';
  });
  x += '</sheetData></worksheet>';
  return x;
}

/* 멀티시트 XLSX 생성 → Uint8Array (고객견적서 / 실행내역서 / 물량산출표) */
export function buildXlsx(est, meta) {
  const m = meta || {};
  const docName = m.docName || '제목 없음';
  const date = m.date || '';
  const designer = m.designer || '다온소프트';

  // ① 고객용 견적서
  const s1 = [];
  s1.push([{ v: '견적서 (고객용)', bold: true }]);
  s1.push(['도면명', docName, '', '견적일', date]);
  s1.push(['작성', designer]);
  s1.push([]);
  s1.push([{ v: '분류', bold: true }, { v: '항목', bold: true }, { v: '규격', bold: true }, { v: '수량', bold: true }, { v: '단위', bold: true }, { v: '단가(원)', bold: true }, { v: '금액(원)', bold: true }]);
  for (const l of est.lines) {
    const spec = l.key === 'eq_erv' && est.mep.airflowCmh ? `${est.mep.airflowCmh} CMH` : l.cat === '경비' ? '1식' : '';
    s1.push([l.cat, l.name, spec, l.qty, l.unit, l.unitPrice, l.amount]);
  }
  s1.push([]);
  s1.push(['', '', '', '', '', '공급가액', est.totals.supply]);
  s1.push(['', '', '', '', '', '부가세 (10%)', est.totals.vat]);
  s1.push(['', '', '', '', '', { v: '합계 (VAT 포함)', bold: true }, { v: est.totals.total, bold: true }]);
  s1.push([]);
  s1.push([DISCLAIMER]);

  // ② 내부 실행내역서
  const s2 = [];
  s2.push([{ v: '실행내역서 (내부용 · 원가·마진)', bold: true }]);
  s2.push(['도면명', docName, '', '작성일', date]);
  s2.push([]);
  s2.push([{ v: '분류', bold: true }, { v: '항목', bold: true }, { v: '수량', bold: true }, { v: '단위', bold: true }, { v: '단가(원)', bold: true }, { v: '공급가액(원)', bold: true }, { v: '원가율(%)', bold: true }, { v: '원가(원)', bold: true }, { v: '예상 이익(원)', bold: true }, { v: '마진율(%)', bold: true }]);
  for (const l of est.lines) {
    s2.push([l.cat, l.name, l.qty, l.unit, l.unitPrice, l.amount, Math.round(l.costRate * 1000) / 10, l.cost, l.profit, Math.round(l.marginPct * 10) / 10]);
  }
  s2.push([]);
  s2.push(['합계', '', '', '', '', est.totals.supply, Math.round(est.totals.costRatePct * 10) / 10, est.totals.cost, est.totals.profit, Math.round(est.totals.marginPct * 10) / 10]);
  s2.push(['부가세(10%)', '', '', '', '', est.totals.vat]);
  s2.push(['합계(VAT 포함)', '', '', '', '', est.totals.total]);
  s2.push([]);
  s2.push([DISCLAIMER]);

  // ③ 물량산출표
  const s3 = [];
  s3.push([{ v: '물량 산출표', bold: true }]);
  s3.push(['도면명', docName, '', '작성일', date]);
  s3.push([]);
  s3.push([{ v: '구분', bold: true }, { v: '항목', bold: true }, { v: '수량', bold: true }, { v: '단위', bold: true }, { v: '비고', bold: true }]);
  for (const r of est.qtyRows) s3.push([r.cat, r.name, r.qty, r.unit, r.note]);
  s3.push([]);
  s3.push([DISCLAIMER]);

  const files = [
    {
      name: '[Content_Types].xml',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '</Types>'
    },
    {
      name: '_rels/.rels',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>'
    },
    {
      name: 'xl/workbook.xml',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        '<sheet name="고객견적서" sheetId="1" r:id="rId1"/><sheet name="실행내역서" sheetId="2" r:id="rId2"/><sheet name="물량산출표" sheetId="3" r:id="rId3"/>' +
        '</sheets></workbook>'
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>' +
        '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>' +
        '<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '</Relationships>'
    },
    {
      name: 'xl/styles.xml',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<fonts count="2"><font><sz val="10"/><name val="Malgun Gothic"/></font><font><b/><sz val="10"/><name val="Malgun Gothic"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>' +
        '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf></cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
        '</styleSheet>'
    },
    { name: 'xl/worksheets/sheet1.xml', data: sheetXml(s1, [8, 30, 14, 9, 7, 14, 16]) },
    { name: 'xl/worksheets/sheet2.xml', data: sheetXml(s2, [8, 28, 9, 7, 13, 15, 11, 14, 15, 10]) },
    { name: 'xl/worksheets/sheet3.xml', data: sheetXml(s3, [16, 30, 11, 8, 34]) }
  ];
  return zipStore(files);
}
