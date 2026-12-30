/* =====================================================================
   다온스페이스 — 도곽(타이틀 블록) · 축척 출력 (A4/A3 · 인쇄용 캔버스 · PDF 저장)
   - renderSheet(canvas, entities, opts, env): 흰 종이 + 표준 테두리 + 우하단 타이틀 블록
   - buildPdfFromJpeg(): 1페이지 PDF 직접 생성 (JPEG DCTDecode 내장 · 외부 라이브러리 0)
   ===================================================================== */
import { ebbox } from './dxf.js';

export const SHEET_PAPER = { A4: { w: 297, h: 210 }, A3: { w: 420, h: 297 } };
export const SHEET_SCALES = ['auto', '50', '100', '200'];
const AUTO_RATIOS = [20, 30, 40, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000];

const INK = '#17202e';
const INK2 = '#33445c';
const MUTED = '#5c6d84';
const LABELBG = '#eef1f6';
const FF = "'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif";

function contentBBox(entities) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const e of entities) {
    const b = ebbox(e);
    if (!b) continue;
    x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1);
  }
  if (!Number.isFinite(x0)) return null;
  return { x0, y0, x1, y1 };
}

export function computeSheetLayout(entities, opts) {
  const paper = SHEET_PAPER[opts.paper] || SHEET_PAPER.A4;
  const portrait = opts.orient === 'portrait';
  const pw = portrait ? Math.min(paper.w, paper.h) : Math.max(paper.w, paper.h);
  const ph = portrait ? Math.max(paper.w, paper.h) : Math.min(paper.w, paper.h);
  const frame = { x0: 20, y0: 10, x1: pw - 10, y1: ph - 10 };
  const tbh = 44;
  const tbw = Math.round(Math.max(140, Math.min(190, pw * 0.58)));
  const tb = { x0: frame.x1 - tbw, y0: frame.y1 - tbh, x1: frame.x1, y1: frame.y1, w: tbw, h: tbh };
  const area = { x0: frame.x0 + 5, y0: frame.y0 + 5, x1: frame.x1 - 5, y1: frame.y1 - tbh - 4 };
  const bb = contentBBox(entities);
  const availW = area.x1 - area.x0, availH = area.y1 - area.y0;
  let ratio, fits = true;
  if (opts.scale === 'auto') {
    if (!bb) ratio = 100;
    else {
      const bw = Math.max(bb.x1 - bb.x0, 1), bh = Math.max(bb.y1 - bb.y0, 1);
      ratio = AUTO_RATIOS.find(r => bw / r <= availW && bh / r <= availH);
      if (!ratio) ratio = Math.ceil(Math.max(bw / availW, bh / availH) / 100) * 100;
    }
  } else {
    ratio = parseFloat(opts.scale) || 100;
    if (bb) {
      const bw = bb.x1 - bb.x0, bh = bb.y1 - bb.y0;
      fits = bw / ratio <= availW + 0.01 && bh / ratio <= availH + 0.01;
    }
  }
  const ratioLabel = '1:' + (Math.round(ratio * 100) / 100);
  return { pw, ph, frame, tb, area, bbox: bb, ratio, ratioLabel, fits, availW, availH };
}

function fitFont(g, text, maxW, size, weight) {
  const s = String(text == null ? '' : text);
  let fs = size;
  g.font = `${weight || 700} ${fs}px ${FF}`;
  const w = g.measureText(s).width;
  if (w > maxW && w > 0) {
    fs = Math.max(size * 0.5, size * maxW / w);
    g.font = `${weight || 700} ${fs}px ${FF}`;
  }
  return fs;
}

/* canvas: 종이 크기 × pxPerMm. env: { pxPerMm, drawEntity(e, g, v) } */
export function renderSheet(canvas, entities, opts, env) {
  const { pxPerMm } = env;
  const L = computeSheetLayout(entities, opts);
  const M = (v) => v * pxPerMm;
  const cw = Math.max(1, Math.round(L.pw * pxPerMm));
  const ch = Math.max(1, Math.round(L.ph * pxPerMm));
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, cw, ch);
  g.lineCap = 'round'; g.lineJoin = 'round';

  const rect = (x0, y0, x1, y1, lw, col) => {
    g.strokeStyle = col || INK; g.lineWidth = M(lw);
    g.strokeRect(M(x0), M(y0), M(x1 - x0), M(y1 - y0));
  };
  const line = (x1, y1, x2, y2, lw, col) => {
    g.strokeStyle = col || INK; g.lineWidth = M(lw);
    g.beginPath(); g.moveTo(M(x1), M(y1)); g.lineTo(M(x2), M(y2)); g.stroke();
  };
  const text = (s, x, y, size, weight, col, align) => {
    g.font = `${weight || 600} ${M(size)}px ${FF}`;
    g.fillStyle = col || INK;
    g.textAlign = align || 'left'; g.textBaseline = 'alphabetic';
    g.fillText(String(s == null ? '' : s), M(x), M(y));
  };

  // ── 1. 도면 (클립: 도면 영역) ──
  g.save();
  g.beginPath(); g.rect(M(L.area.x0), M(L.area.y0), M(L.area.x1 - L.area.x0), M(L.area.y1 - L.area.y0)); g.clip();
  if (L.bbox && env.drawEntity) {
    const bcx = (L.bbox.x0 + L.bbox.x1) / 2, bcy = (L.bbox.y0 + L.bbox.y1) / 2;
    const pcx = (L.area.x0 + L.area.x1) / 2, pcy = (L.area.y0 + L.area.y1) / 2;
    const s = pxPerMm / L.ratio;
    const v = { scale: s, tx: pxPerMm * (pcx - bcx / L.ratio), ty: pxPerMm * (pcy + bcy / L.ratio) };
    for (const e of entities) env.drawEntity(e, g, v);
  } else if (!L.bbox) {
    g.fillStyle = MUTED; g.font = `600 ${M(4.2)}px ${FF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('도면이 비어 있습니다 — 2D 화면에서 도면을 먼저 그려 주세요', M((L.area.x0 + L.area.x1) / 2), M((L.area.y0 + L.area.y1) / 2));
  }
  g.restore();

  // ── 2. 테두리 (외곽 5mm 얇은 선 + 도곽: 좌 20mm · 그 외 10mm) ──
  rect(5, 5, L.pw - 5, L.ph - 5, 0.3, INK2);
  rect(L.frame.x0, L.frame.y0, L.frame.x1, L.frame.y1, 0.65, INK);

  // 도면 영역 구분 (얇은 점선) — 미리보기 가독성용
  g.save();
  g.strokeStyle = 'rgba(23,32,46,0.16)'; g.lineWidth = M(0.2); g.setLineDash([M(1.6), M(1.4)]);
  g.strokeRect(M(L.area.x0), M(L.area.y0), M(L.area.x1 - L.area.x0), M(L.area.y1 - L.area.y0));
  g.restore();

  // ── 3. 축척 막대 (좌하단, 도곽 안) ──
  const barCand = [1000, 2000, 5000, 10000, 20000, 50000];
  let barL = barCand[0];
  for (const c of barCand) if (c / L.ratio <= 46) barL = c;
  const barMM = barL / L.ratio;
  const bx = L.frame.x0 + 8, by = L.frame.y1 - 7.5;
  g.fillStyle = INK; g.fillRect(M(bx), M(by), M(barMM / 2), M(1.6));
  g.strokeStyle = INK; g.lineWidth = M(0.25);
  g.strokeRect(M(bx), M(by), M(barMM), M(1.6));
  for (let k = 0; k <= 4; k++) line(bx + barMM * k / 4, by - 0.9, bx + barMM * k / 4, by + (k % 2 === 0 ? 0 : 0.9), 0.25, INK);
  text('0', bx, by - 1.8, 2.5, 600, INK, 'center');
  text((barL / 1000) + ' m', bx + barMM, by - 1.8, 2.5, 600, INK, 'center');
  text('축척 ' + L.ratioLabel, bx, by + 4.6, 2.7, 700, INK, 'left');

  // ── 4. 타이틀 블록 (우하단) ──
  const tb = L.tb;
  const c1 = 24, c3 = 22, c4 = Math.min(40, tb.w * 0.26);
  const c2 = tb.w - c1 - c3 - c4;
  const rows = [13, 11, 11, 9];
  const colX = [tb.x0, tb.x0 + c1, tb.x0 + c1 + c2, tb.x0 + c1 + c2 + c3, tb.x1];
  const rowY = [tb.y0];
  for (const r of rows) rowY.push(rowY[rowY.length - 1] + r);

  // 라벨 셀 배경
  g.fillStyle = LABELBG;
  const labelCells = [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2], [2, 3]];
  for (const [ci, ri] of labelCells) {
    g.fillRect(M(colX[ci]), M(rowY[ri]), M(colX[ci + 1] - colX[ci]), M(rowY[ri + 1] - rowY[ri]));
  }
  g.fillRect(M(colX[0]), M(rowY[3]), M(colX[2] - colX[0]), M(rowY[4] - rowY[3]));

  // 그리드 선
  for (let i = 1; i < 4; i++) line(colX[i], tb.y0, colX[i], tb.y1, 0.25, INK2);
  for (let i = 1; i < 4; i++) line(tb.x0, rowY[i], tb.x1, rowY[i], 0.25, INK2);
  rect(tb.x0, tb.y0, tb.x1, tb.y1, 0.65, INK);

  const cellText = (ci0, ci1, ri, label) => text(label, colX[ci0] + 2.4, (rowY[ri] + rowY[ri + 1]) / 2 + 0.9, 2.35, 700, MUTED, 'left');
  const valText = (ci0, ci1, ri, val, size, weight) => {
    const maxW = M(colX[ci1] - colX[ci0] - 4.8);
    g.textBaseline = 'alphabetic';
    fitFont(g, val, maxW, M(size), weight || 700);
    g.fillStyle = INK; g.textAlign = 'left';
    g.fillText(String(val == null || val === '' ? '—' : val), M(colX[ci0] + 2.4), M((rowY[ri] + rowY[ri + 1]) / 2 + size * 0.36));
  };

  cellText(0, 1, 0, '도면명');
  valText(1, 2, 0, opts.title, 4.6, 800);
  cellText(2, 3, 0, '도면번호');
  valText(3, 4, 0, opts.no, 4.2, 800);

  cellText(0, 1, 1, '공사명');
  valText(1, 2, 1, opts.project, 3.0, 600);
  cellText(2, 3, 1, '날짜');
  valText(3, 4, 1, opts.date, 2.9, 600);

  cellText(0, 1, 2, '설계자');
  valText(1, 2, 2, opts.designer, 3.2, 700);
  cellText(2, 3, 2, '축척');
  valText(3, 4, 2, L.ratioLabel + (opts.scale === 'auto' ? '  자동' : ''), 3.0, 700);

  // 4행: 소프트웨어 표기 + 페이지
  g.font = `800 ${M(3.2)}px ${FF}`; g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText('다온스페이스', M(colX[0] + 2.4), M((rowY[3] + rowY[4]) / 2 + 0.1));
  g.font = `600 ${M(2.2)}px ${FF}`; g.fillStyle = MUTED;
  g.fillText('웹 2D 도면 · 100% 로컬 처리', M(colX[0] + 27), M((rowY[3] + rowY[4]) / 2 + 0.2));
  text('페이지', (colX[2] + colX[3]) / 2, (rowY[3] + rowY[4]) / 2 + 0.9, 2.35, 700, MUTED, 'center');
  g.font = `700 ${M(2.9)}px ${FF}`; g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('1 / 1', M((colX[3] + colX[4]) / 2), M((rowY[3] + rowY[4]) / 2 + 0.1));

  // 도면 영역이 용지를 벗어난 경우(고정 축척) 표시 — 종이에는 넣지 않고 미리보기에만 안내
  if (!L.fits) {
    g.font = `700 ${M(2.6)}px ${FF}`; g.fillStyle = '#b23a2e'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
    g.fillText('※ 현재 축척에서 도면 일부가 도면 영역을 벗어납니다', M(L.area.x1 - 2), M(L.area.y0 + 3.6));
  }

  // 면책 문구 (도곽 하단 고정 — 인쇄·PDF 항상 포함)
  g.font = `600 ${M(2.15)}px ${FF}`; g.fillStyle = MUTED; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText('※ 참고용 초안이며 실제 시공·발주·인허가 전 전문가 검토 및 현장 실측이 필요합니다.', M((L.frame.x0 + L.frame.x1) / 2), M(L.ph - 3.9));

  return L;
}

/* ───────────────────── PDF 직접 생성 (JPEG 1페이지) ───────────────────── */
export function buildPdfFromJpeg(jpegBytes, pxW, pxH, paperWmm, paperHmm) {
  const W = (paperWmm * 72 / 25.4).toFixed(2), H = (paperHmm * 72 / 25.4).toFixed(2);
  const enc = new TextEncoder();
  const parts = []; let pos = 0;
  const add = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); pos += b.length; };
  const off = {};
  add('%PDF-1.4\n');
  off[1] = pos; add('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  off[2] = pos; add('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  off[3] = pos; add(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 5 0 R >> /ProcSet [/PDF /ImageC] >> /Contents 4 0 R >>\nendobj\n`);
  const content = `q\n${W} 0 0 ${H} 0 0 cm\n/Im0 Do\nQ\n`;
  off[4] = pos; add(`4 0 obj\n<< /Length ${content.length} >>\nstream\n`); add(content); add('endstream\nendobj\n');
  off[5] = pos; add(`5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`);
  add(jpegBytes); add('\nendstream\nendobj\n');
  const xref = pos;
  add('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) add(String(off[i]).padStart(10, '0') + ' 00000 n \n');
  add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(pos);
  let p = 0;
  for (const b of parts) { out.set(b, p); p += b.length; }
  return out;
}
