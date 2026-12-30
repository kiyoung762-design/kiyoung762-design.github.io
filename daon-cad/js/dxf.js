import { explodeHatch } from './hatch.js';
import { LINETYPES, LT_MAP, ltByName, lwToDxf, lwFromDxf, dxfDashArray } from './linetypes.js';
import { advDimPrims, expandAdvDim } from './dimx.js';

/* =====================================================================
   도면ON — DXF 입출력 엔진 (외부 의존성 0, 100% 브라우저 로컬)
   - 지원 엔티티: LINE · LWPOLYLINE · POLYLINE/VERTEX · CIRCLE · ARC ·
     TEXT · MTEXT · DIMENSION · INSERT(블록 펼치기) · LAYER · ACI 색상
   - 내보내기: AC1021(2007) UTF-8 ASCII DXF (레이어·색상·선굵기·치수 포함)
   ===================================================================== */

/* ───────────────────── ACI 색상 팔레트 (ACI ↔ HEX) ───────────────────── */
const ACI_BASE = {
  1: '#FF0000', 2: '#FFFF00', 3: '#00FF00', 4: '#00FFFF', 5: '#0000FF',
  6: '#FF00FF', 7: '#FFFFFF', 8: '#808080', 9: '#C0C0C0',
  250: '#333333', 251: '#505050', 252: '#696969', 253: '#828282', 254: '#BEBEBE', 255: '#FFFFFF'
};
const LEVELS = [1.0, 0.78, 0.56, 0.36, 0.2];
function hsl2hex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
  const hx = v => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + hx(r) + hx(g) + hx(b);
}
const _palette = {};
export function aciHex(aci) {
  let n = Math.abs(parseInt(aci, 10) || 7);
  if (_palette[n]) return _palette[n];
  let hex;
  if (ACI_BASE[n]) hex = ACI_BASE[n];
  else if (n >= 10 && n <= 249) {
    const idx = n - 10, hueIdx = Math.floor(idx / 10) % 24, rem = idx % 10;
    const level = LEVELS[Math.floor(rem / 2) % 5], sat = (rem % 2 === 0) ? 1 : 0.45;
    hex = hsl2hex(hueIdx * 15, sat, Math.max(0.08, level * 0.5));
  } else hex = '#FFFFFF';
  _palette[n] = hex.toUpperCase();
  return _palette[n];
}
export function hexToAci(hex) {
  const h = String(hex || '').trim().toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(h)) return 7;
  const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
  let best = 7, bestD = Infinity;
  const test = (n) => {
    const c = aciHex(n);
    const rr = parseInt(c.slice(1, 3), 16), gg = parseInt(c.slice(3, 5), 16), bb = parseInt(c.slice(5, 7), 16);
    const d = (rr - r) ** 2 * 0.3 + (gg - g) ** 2 * 0.59 + (bb - b) ** 2 * 0.11;
    if (d < bestD - 0.01) { bestD = d; best = n; }
  };
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 250, 251, 252, 253, 254, 255].forEach(test);
  if (bestD > 1) for (let n = 10; n <= 249; n++) test(n);
  return best;
}

/* ───────────────────── 인코딩 디코딩 ───────────────────── */
export function decodeDxfBuffer(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  if (u8.length >= 3 && u8[0] === 0xEF && u8[1] === 0xBB && u8[2] === 0xBF) return new TextDecoder('utf-8').decode(u8.subarray(3));
  if (u8.length >= 2 && u8[0] === 0xFF && u8[1] === 0xFE) return new TextDecoder('utf-16le').decode(u8.subarray(2));
  try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) { /* → 코드페이지 시도 */ }
  const head = new TextDecoder('latin1').decode(u8.subarray(0, Math.min(u8.length, 60000)));
  const m = head.match(/\$DWGCODEPAGE\s*\r?\n\s*3\s*\r?\n\s*([A-Za-z0-9_]+)/);
  const map = { '949': 'euc-kr', '936': 'gbk', '932': 'shift_jis', '950': 'big5', '1250': 'windows-1250', '1251': 'windows-1251', '1252': 'windows-1252', '1253': 'windows-1253', '1254': 'windows-1254', '1255': 'windows-1255', '1256': 'windows-1256', '1257': 'windows-1257', '1258': 'windows-1258', '874': 'windows-874', '65001': 'utf-8' };
  const key = String(m ? m[1] : 'ANSI_949').toUpperCase().replace(/^ANSI_/, '');
  try { return new TextDecoder(map[key] || 'euc-kr').decode(u8); } catch (e) { return new TextDecoder('utf-8').decode(u8); }
}

function decodeEscapes(s) {
  return String(s == null ? '' : s)
    .replace(/\\U\+([0-9A-Fa-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/%%([dDcCpP])/g, (_, c) => ({ d: '°', D: '°', c: 'Ø', C: 'Ø', p: '±', P: '±' }[c] || _))
    .replace(/\\[AaCcFfHhQqTtWw][^;]*;/g, '')
    .replace(/\\P/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\\~/g, ' ')
    .replace(/\\[LlOoKk]/g, '')
    .trim();
}
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const hexOf = (tc) => '#' + (tc & 0xFFFFFF).toString(16).padStart(6, '0').toUpperCase();

/* ───────────────────── 내부 엔티티 변환 헬퍼 ───────────────────── */
function applyM(m, x, y) { return { x: m[0] * x + m[1] * y + m[2], y: m[3] * x + m[4] * y + m[5] }; }
function mulM(m, n) {
  return [m[0] * n[0] + m[1] * n[3], m[0] * n[1] + m[1] * n[4], m[0] * n[2] + m[1] * n[5] + m[2],
          m[3] * n[0] + m[4] * n[3], m[3] * n[1] + m[4] * n[4], m[3] * n[2] + m[4] * n[5] + m[5]];
}
function insertMatrix(e, base) {
  const r = (e.rot || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  const t = [1, 0, e.x, 0, 1, e.y];
  const rot = [c, -s, 0, s, c, 0];
  const sc = [e.sx, 0, 0, 0, e.sy, 0];
  const tb = [1, 0, -(base.x || 0), 0, 1, -(base.y || 0)];
  return mulM(mulM(mulM(t, rot), sc), tb);
}
function transformEntity(e, m, inheritedLayer) {
  const det = m[0] * m[4] - m[1] * m[3];
  const sc = Math.sqrt(Math.abs(det)) || 1;
  const rotDeg = Math.atan2(m[3], m[0]) * 180 / Math.PI;
  const layer = inheritedLayer || e.layer || '0';
  const base = { layer, color: e.color != null ? e.color : null, lw: e.lw != null ? e.lw : null };
  if (e.type === 'line') {
    const a = applyM(m, e.x1, e.y1), b = applyM(m, e.x2, e.y2);
    return { ...base, type: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  }
  if (e.type === 'poly') {
    const pts = e.pts.map(p => { const q = applyM(m, p.x, p.y); return { x: q.x, y: q.y, bulge: (det < 0 ? -1 : 1) * (p.bulge || 0) }; });
    return { ...base, type: 'poly', pts, closed: !!e.closed };
  }
  if (e.type === 'circle') {
    const c = applyM(m, e.cx, e.cy);
    return { ...base, type: 'circle', cx: c.x, cy: c.y, r: e.r * sc };
  }
  if (e.type === 'arc') {
    const c = applyM(m, e.cx, e.cy);
    let a0 = e.a0, a1 = e.a1;
    if (det < 0) { const t = a0; a0 = rotDeg - a1; a1 = rotDeg - t; } else { a0 += rotDeg; a1 += rotDeg; }
    return { ...base, type: 'arc', cx: c.x, cy: c.y, r: e.r * sc, a0, a1 };
  }
  if (e.type === 'text') {
    const p = applyM(m, e.x, e.y);
    return { ...base, type: 'text', x: p.x, y: p.y, text: e.text, h: e.h * sc, rot: (e.rot || 0) + (det < 0 ? -rotDeg : rotDeg) };
  }
  if (e.type === 'dim') {
    const dx = e.x2 - e.x1, dy = e.y2 - e.y1, L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const d1 = { x: e.x1 + nx * e.off, y: e.y1 + ny * e.off };
    const p1 = applyM(m, e.x1, e.y1), p2 = applyM(m, e.x2, e.y2), dd1 = applyM(m, d1.x, d1.y);
    const dx2 = p2.x - p1.x, dy2 = p2.y - p1.y, L2 = Math.hypot(dx2, dy2) || 1;
    const n2x = -dy2 / L2, n2y = dx2 / L2;
    const off = (dd1.x - p1.x) * n2x + (dd1.y - p1.y) * n2y;
    return { ...base, type: 'dim', x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, off, text: e.text || null };
  }
  return null;
}

/* ───────────────────── DXF 파서 ───────────────────── */
export function parseDxfText(text) {
  const rawLines = String(text).split(/\r\n|\r|\n/);
  const pairs = [];
  for (let i = 0; i + 1 < rawLines.length;) {
    const cs = rawLines[i].trim();
    if (!/^[-+]?\d+$/.test(cs)) { i++; continue; }
    pairs.push([parseInt(cs, 10), rawLines[i + 1]]);
    i += 2;
  }

  const out = {
    header: { insunits: null, dimtxt: null, version: '' },
    layers: [], entities: [], blocks: {},
    stats: { unsupported: 0, raw: 0, expanded: 0 }
  };

  const readRec = (start) => {
    const type = pairs[start][1].trim().toUpperCase();
    const raw = [];
    let j = start + 1;
    while (j < pairs.length && pairs[j][0] !== 0) { raw.push(pairs[j]); j++; }
    return { type, raw, next: j };
  };
  const g1 = (raw, code, dflt) => { const p = raw.find(p => p[0] === code); return p ? p[1] : dflt; };
  const gn = (raw, code, dflt) => { const p = raw.find(p => p[0] === code); return p ? num(p[1]) : dflt; };

  const buildEntity = (rec, verts) => {
    const t = rec.type, raw = rec.raw;
    const e = { type: '', layer: '0', color: null, lw: null, raw };
    const lay = String(g1(raw, 8, '0')).trim();
    e.layer = lay || '0';
    // 색상: 420(true color) 우선, 그 다음 62(ACI). 256(ByLayer)·0(ByBlock)은 null
    if (g1(raw, 420) !== undefined) e.color = hexOf(parseInt(g1(raw, 420), 10));
    else if (g1(raw, 62) !== undefined) {
      const c = parseInt(g1(raw, 62), 10);
      if (Number.isFinite(c) && c !== 256 && c !== 0) e.color = aciHex(Math.abs(c));
    }
    if (g1(raw, 370) !== undefined) e.lw = lwFromDxf(parseInt(g1(raw, 370), 10));
    // v4.0 선종류(6) — BYLAYER/BYBLOCK 은 레이어 따름(null)
    const ltRaw = g1(raw, 6);
    if (ltRaw !== undefined) { const ltN = String(ltRaw).trim().toUpperCase(); if (ltN && ltN !== 'BYLAYER' && ltN !== 'BYBLOCK') e.lt = ltByName(ltN); }

    if (t === 'LINE') {
      e.type = 'line'; e.x1 = gn(raw, 10, 0); e.y1 = gn(raw, 20, 0); e.x2 = gn(raw, 11, 0); e.y2 = gn(raw, 21, 0);
    } else if (t === 'LWPOLYLINE') {
      e.type = 'poly';
      const vs = []; let px = null;
      for (const [c, v] of raw) {
        if (c === 10) px = num(v);
        else if (c === 20 && px !== null) { vs.push({ x: px, y: num(v), bulge: 0 }); px = null; }
        else if (c === 42 && vs.length) vs[vs.length - 1].bulge = num(v);
      }
      e.pts = vs; e.closed = (parseInt(g1(raw, 70, '0'), 10) & 1) === 1;
    } else if (t === 'POLYLINE') {
      e.type = 'poly'; e.pts = verts || []; e.closed = (parseInt(g1(raw, 70, '0'), 10) & 1) === 1;
    } else if (t === 'CIRCLE') {
      e.type = 'circle'; e.cx = gn(raw, 10, 0); e.cy = gn(raw, 20, 0); e.r = gn(raw, 40, 0);
    } else if (t === 'ARC') {
      e.type = 'arc'; e.cx = gn(raw, 10, 0); e.cy = gn(raw, 20, 0); e.r = gn(raw, 40, 0); e.a0 = gn(raw, 50, 0); e.a1 = gn(raw, 51, 0);
    } else if (t === 'TEXT') {
      e.type = 'text'; e.x = gn(raw, 10, 0); e.y = gn(raw, 20, 0); e.h = gn(raw, 40, 120); e.rot = gn(raw, 50, 0); e.text = decodeEscapes(g1(raw, 1, ''));
    } else if (t === 'MTEXT') {
      let s = ''; for (const [c, v] of raw) if (c === 3) s += v; s += g1(raw, 1, '');
      e.type = 'text'; e.x = gn(raw, 10, 0); e.y = gn(raw, 20, 0); e.h = gn(raw, 40, 120); e.rot = gn(raw, 50, 0);
      e.text = s.split(/\\P/i).map(x => decodeEscapes(x)).join('\n'); e.multi = s.indexOf('\\P') >= 0 || undefined;
    } else if (t === 'DIMENSION') {
      e.type = 'dim';
      e.x1 = gn(raw, 13, 0); e.y1 = gn(raw, 23, 0); e.x2 = gn(raw, 14, 0); e.y2 = gn(raw, 24, 0);
      const px = gn(raw, 10, e.x1), py = gn(raw, 20, e.y1);
      const dx = e.x2 - e.x1, dy = e.y2 - e.y1, L = Math.hypot(dx, dy) || 1;
      e.off = (px - e.x1) * (-dy / L) + (py - e.y1) * (dx / L);
      const tx = String(g1(raw, 1, '')).trim();
      e.text = (tx && tx !== '<>') ? decodeEscapes(tx) : null;
    } else if (t === 'INSERT') {
      e.type = 'insert'; e.name = String(g1(raw, 2, '')).trim();
      e.x = gn(raw, 10, 0); e.y = gn(raw, 20, 0); e.sx = gn(raw, 41, 1) || 1; e.sy = gn(raw, 42, 1) || 1; e.rot = gn(raw, 50, 0);
    } else return null;
    delete e.raw;
    return e;
  };

  let section = '', i = 0;
  let curBlock = null;
  while (i < pairs.length) {
    const [c, v] = pairs[i];
    const vt = v.trim(), up = vt.toUpperCase();
    if (c === 0) {
      if (up === 'SECTION') { section = ''; i++; continue; }
      if (up === 'ENDSEC') { section = ''; curBlock = null; i++; continue; }
      if (up === 'TABLE') { i++; continue; }
      if (up === 'ENDTAB') { i++; continue; }
      if (up === 'EOF') break;

      if (section === 'TABLES') {
        if (up === 'LAYER') {
          const rec = readRec(i);
          const L = { name: String(g1(rec.raw, 2, '')).trim(), color: 7, hex: null, visible: true, locked: false };
          const ci = g1(rec.raw, 62) !== undefined ? parseInt(g1(rec.raw, 62), 10) : 7;
          if (ci < 0) L.visible = false;
          L.color = Math.abs(ci) || 7;
          L.flags = parseInt(g1(rec.raw, 70, '0'), 10) || 0;
          L.locked = (L.flags & 4) === 4;
          L.frozen = (L.flags & 1) === 1;
          if (g1(rec.raw, 420) !== undefined) L.hex = hexOf(parseInt(g1(rec.raw, 420), 10));
          else L.hex = aciHex(L.color);
          // v4.0 레이어 선종류(6) · 선가중치(370)
          const ltN = String(g1(rec.raw, 6, 'CONTINUOUS')).trim();
          L.lt = ltByName(ltN);
          const lwRaw = g1(rec.raw, 370);
          L.lw = lwRaw !== undefined ? lwFromDxf(parseInt(lwRaw, 10)) : null;
          if (L.name) out.layers.push({ name: L.name, color: L.hex, visible: L.visible, locked: L.locked, frozen: L.frozen, lt: L.lt, lw: L.lw });
          i = rec.next; continue;
        }
        if (up === 'DIMSTYLE') {
          const rec = readRec(i);
          const dt = g1(rec.raw, 140) !== undefined ? num(g1(rec.raw, 140)) : null;
          if (dt && dt > 0 && out.header.dimtxt == null) out.header.dimtxt = dt;
          i = rec.next; continue;
        }
        i++; continue;
      }
      if (section === 'BLOCKS') {
        if (up === 'BLOCK') {
          const rec = readRec(i);
          curBlock = { name: String(g1(rec.raw, 2, '')).trim(), base: { x: gn(rec.raw, 10, 0), y: gn(rec.raw, 20, 0) }, entities: [] };
          i = rec.next; continue;
        }
        if (up === 'ENDBLK') {
          if (curBlock && curBlock.name && !/^\*(MODEL|PAPER)_SPACE/i.test(curBlock.name)) out.blocks[curBlock.name] = curBlock;
          curBlock = null; i = readRec(i).next; continue;
        }
        if (curBlock) {
          const rec = readRec(i);
          if (rec.type === 'POLYLINE') {
            let k = rec.next; const vs = [];
            while (k < pairs.length && pairs[k][0] === 0) {
              const tt = pairs[k][1].trim().toUpperCase();
              if (tt === 'VERTEX') {
                const vr = readRec(k);
                vs.push({ x: gn(vr.raw, 10, 0), y: gn(vr.raw, 20, 0), bulge: gn(vr.raw, 42, 0) });
                k = vr.next; continue;
              }
              if (tt === 'SEQEND') { k = readRec(k).next; break; }
              break;
            }
            const pe = buildEntity(rec, vs); if (pe) curBlock.entities.push(pe);
            i = k; continue;
          }
          if (!['VERTEX', 'SEQEND', 'ATTRIB', 'ATTDEF'].includes(rec.type)) {
            const be = buildEntity(rec); if (be) curBlock.entities.push(be);
          }
          i = rec.next; continue;
        }
        i++; continue;
      }
      if (section === 'ENTITIES') {
        const rec = readRec(i);
        out.stats.raw++;
        if (rec.type === 'VERTEX' || rec.type === 'SEQEND' || rec.type === 'ATTRIB' || rec.type === 'ATTDEF') { i = rec.next; continue; }
        if (rec.type === 'POLYLINE') {
          let k = rec.next; const vs = [];
          while (k < pairs.length && pairs[k][0] === 0) {
            const tt = pairs[k][1].trim().toUpperCase();
            if (tt === 'VERTEX') {
              const vr = readRec(k);
              vs.push({ x: gn(vr.raw, 10, 0), y: gn(vr.raw, 20, 0), bulge: gn(vr.raw, 42, 0) });
              k = vr.next; continue;
            }
            if (tt === 'SEQEND') { k = readRec(k).next; break; }
            break;
          }
          const pe = buildEntity(rec, vs); if (pe) out.entities.push(pe);
          i = k; continue;
        }
        if (rec.type === 'INSERT') {
          const ins = buildEntity(rec);
          let k = rec.next;
          // 뒤따르는 ATTRIB 시퀀스 건너뛰기
          if (k < pairs.length && pairs[k][0] === 0 && pairs[k][1].trim().toUpperCase() === 'ATTRIB') {
            while (k < pairs.length) {
              const tt = pairs[k][1].trim().toUpperCase();
              if (tt === 'SEQEND') { k = readRec(k).next; break; }
              k = readRec(k).next;
            }
          }
          if (ins) out.entities.push(ins);
          i = k; continue;
        }
        const e = buildEntity(rec);
        if (e) out.entities.push(e); else if (rec.type !== '') out.stats.unsupported++;
        i = rec.next; continue;
      }
      i++; continue;
    }
    // 속성 코드
    if (c === 9) {
      if (vt === '$INSUNITS') {
        // 다음 70 코드
        for (let k = i + 1; k < Math.min(i + 4, pairs.length); k++) if (pairs[k][0] === 70) { out.header.insunits = parseInt(pairs[k][1], 10); break; }
      } else if (vt === '$DIMTXT') {
        for (let k = i + 1; k < Math.min(i + 4, pairs.length); k++) if (pairs[k][0] === 40) { const d = num(pairs[k][1]); if (d > 0) out.header.dimtxt = d; break; }
      } else if (vt === '$ACADVER') {
        for (let k = i + 1; k < Math.min(i + 4, pairs.length); k++) if (pairs[k][0] === 1) { out.header.version = pairs[k][1].trim(); break; }
      }
    } else if (c === 2 && section === '') {
      if (['HEADER', 'TABLES', 'BLOCKS', 'ENTITIES', 'CLASSES', 'OBJECTS'].includes(up)) section = up;
    } else if (c === 2 && section === 'TABLES') {
      // table name — 무시
    }
    i++;
  }

  // ── INSERT 블록 펼치기 ──
  const expanded = [];
  let depthGuard = 0;
  const emit = (e, m, inherited) => {
    if (!e) return;
    if (e.type === 'insert') {
      const blk = out.blocks[e.name];
      if (!blk || depthGuard > 6 || !blk.entities.length) return;
      const im = insertMatrix(e, blk.base);
      const m2 = mulM(m, im);
      const layer = inherited ? inherited.layer : e.layer;
      const color = e.color != null ? e.color : (inherited ? inherited.color : null);
      depthGuard++;
      out.stats.expanded++;
      for (const be of blk.entities) emit(be, m2, { layer, color });
      depthGuard--;
      return;
    }
    const layer = inherited ? ((e.layer === '0' || !e.layer) ? inherited.layer : e.layer) : e.layer;
    let te = transformEntity(e, m, layer);
    if (!te) return;
    if (inherited && e.color == null) te.color = inherited.color;
    expanded.push(te);
  };
  const I = [1, 0, 0, 0, 1, 0];
  for (const e of out.entities) emit(e, I, null);
  out.entities = expanded;
  delete out.blocks;
  return out;
}

function lwFromDxfLegacy(h) {
  if (!Number.isFinite(h)) return null;
  return lwFromDxf(h);
}

/* ───────────────────── DXF 내보내기 (AC1021 · UTF-8) ───────────────────── */
export function exportDxf(doc) {
  const entities = doc.entities || [];
  const layers = doc.layers || [];
  const fmt = (v) => { const r = Math.round((Number(v) || 0) * 1e4) / 1e4; return String(r); };
  const L = [];
  const add = (code, val) => { L.push(String(code)); L.push(String(val)); };
  let hid = 0x100;
  const H = () => (hid++).toString(16).toUpperCase();

  // bbox
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
  for (const e of entities) {
    const pts = ebbox(e);
    if (!pts) continue;
    minx = Math.min(minx, pts.x0); miny = Math.min(miny, pts.y0); maxx = Math.max(maxx, pts.x1); maxy = Math.max(maxy, pts.y1);
  }
  if (!Number.isFinite(minx)) { minx = 0; miny = 0; maxx = 1000; maxy = 1000; }

  const dimtxt = Number(doc.dimTextH) || 180;
  const modelRec = '1F', paperRec = '20', blockTable = '1B';

  // ── HEADER ──
  add(0, 'SECTION'); add(2, 'HEADER');
  add(9, '$ACADVER'); add(1, 'AC1021');
  add(9, '$DWGCODEPAGE'); add(3, 'ANSI_949');
  add(9, '$INSUNITS'); add(70, 4);
  add(9, '$DIMTXT'); add(40, fmt(dimtxt));
  add(9, '$EXTMIN'); add(10, fmt(minx)); add(20, fmt(miny)); add(30, '0.0');
  add(9, '$EXTMAX'); add(10, fmt(maxx)); add(20, fmt(maxy)); add(30, '0.0');
  add(0, 'ENDSEC');

  // ── CLASSES ──
  add(0, 'SECTION'); add(2, 'CLASSES'); add(0, 'ENDSEC');

  // ── TABLES ──
  add(0, 'SECTION'); add(2, 'TABLES');
  // LTYPE — v4.0 실선·점선·중심선·은선
  add(0, 'TABLE'); add(2, 'LTYPE'); add(5, '10'); add(330, '0'); add(100, 'AcDbSymbolTable'); add(70, LINETYPES.length);
  for (const lt of LINETYPES) {
    const segs = dxfDashArray(lt.id);
    const tot = segs.reduce((a, v) => a + Math.abs(v), 0);
    add(0, 'LTYPE'); add(5, H()); add(330, '10'); add(100, 'AcDbSymbolTableRecord'); add(100, 'AcDbLinetypeTableRecord');
    add(2, lt.dxf); add(70, 0); add(3, lt.desc); add(72, 65); add(73, segs.length); add(40, fmt(tot));
    for (const v of segs) add(49, fmt(v));
  }
  add(0, 'ENDTAB');
  // LAYER
  add(0, 'TABLE'); add(2, 'LAYER'); add(5, '12'); add(330, '0'); add(100, 'AcDbSymbolTable'); add(70, layers.length);
  for (const lay of layers) {
    const h = H();
    add(0, 'LAYER'); add(5, h); add(330, '12'); add(100, 'AcDbSymbolTableRecord'); add(100, 'AcDbLayerTableRecord');
    add(2, lay.name);
    add(70, (lay.frozen ? 1 : 0) | (lay.locked ? 4 : 0));
    const aci = hexToAci(lay.color);
    add(62, lay.visible === false ? -aci : aci);
    add(420, parseInt(String(lay.color || '#FFFFFF').replace('#', ''), 16) || 0);
    add(6, (LT_MAP[lay.lt] || LT_MAP.solid).dxf);
    add(370, lwToDxf(lay.lw || 0.25));
    add(390, 'F');
  }
  add(0, 'ENDTAB');
  // STYLE
  add(0, 'TABLE'); add(2, 'STYLE'); add(5, '13'); add(330, '0'); add(100, 'AcDbSymbolTable'); add(70, 1);
  add(0, 'STYLE'); add(5, '14'); add(330, '13'); add(100, 'AcDbSymbolTableRecord'); add(100, 'AcDbTextStyleTableRecord');
  add(2, 'STANDARD'); add(70, 0); add(40, '0.0'); add(41, '1.0'); add(50, '0.0'); add(71, 0); add(42, '2.5'); add(3, 'txt'); add(4, '');
  add(0, 'ENDTAB');
  // VIEW / UCS
  add(0, 'TABLE'); add(2, 'VIEW'); add(5, '15'); add(330, '0'); add(100, 'AcDbSymbolTable'); add(70, 0); add(0, 'ENDTAB');
  add(0, 'TABLE'); add(2, 'UCS'); add(5, '16'); add(330, '0'); add(100, 'AcDbSymbolTable'); add(70, 0); add(0, 'ENDTAB');
  // APPID
  add(0, 'TABLE'); add(2, 'APPID'); add(5, '17'); add(330, '0'); add(100, 'AcDbSymbolTable'); add(70, 1);
  add(0, 'APPID'); add(5, '18'); add(330, '17'); add(100, 'AcDbSymbolTableRecord'); add(100, 'AcDbRegAppTableRecord'); add(2, 'ACAD'); add(70, 0);
  add(0, 'ENDTAB');
  // DIMSTYLE
  add(0, 'TABLE'); add(2, 'DIMSTYLE'); add(5, '19'); add(330, '0'); add(100, 'AcDbSymbolTable'); add(70, 1);
  add(100, 'AcDbDimStyleTable'); add(71, 1);
  add(0, 'DIMSTYLE'); add(105, '1A'); add(330, '19'); add(100, 'AcDbSymbolTableRecord'); add(100, 'AcDbDimStyleTableRecord');
  add(2, 'STANDARD'); add(70, 0); add(40, '1.0'); add(140, fmt(dimtxt)); add(41, '2.5');
  add(0, 'ENDTAB');
  // BLOCK_RECORD
  add(0, 'TABLE'); add(2, 'BLOCK_RECORD'); add(5, blockTable); add(330, '0'); add(100, 'AcDbSymbolTable'); add(70, 2);
  add(0, 'BLOCK_RECORD'); add(5, modelRec); add(330, blockTable); add(100, 'AcDbSymbolTableRecord'); add(100, 'AcDbBlockTableRecord'); add(2, '*Model_Space');
  add(0, 'BLOCK_RECORD'); add(5, paperRec); add(330, blockTable); add(100, 'AcDbSymbolTableRecord'); add(100, 'AcDbBlockTableRecord'); add(2, '*Paper_Space');
  add(0, 'ENDTAB');
  add(0, 'ENDSEC');

  // ── BLOCKS ──
  add(0, 'SECTION'); add(2, 'BLOCKS');
  add(0, 'BLOCK'); add(5, '21'); add(330, modelRec); add(100, 'AcDbEntity'); add(8, '0'); add(100, 'AcDbBlockBegin');
  add(2, '*Model_Space'); add(70, 0); add(10, '0.0'); add(20, '0.0'); add(30, '0.0'); add(3, '*Model_Space'); add(1, '');
  add(0, 'ENDBLK'); add(5, '22'); add(330, modelRec); add(100, 'AcDbEntity'); add(8, '0'); add(100, 'AcDbBlockEnd');
  add(0, 'BLOCK'); add(5, '23'); add(330, paperRec); add(100, 'AcDbEntity'); add(8, '0'); add(100, 'AcDbBlockBegin');
  add(2, '*Paper_Space'); add(70, 0); add(10, '0.0'); add(20, '0.0'); add(30, '0.0'); add(3, '*Paper_Space'); add(1, '');
  add(0, 'ENDBLK'); add(5, '24'); add(330, paperRec); add(100, 'AcDbEntity'); add(8, '0'); add(100, 'AcDbBlockEnd');
  add(0, 'ENDSEC');

  // ── ENTITIES ──
  add(0, 'SECTION'); add(2, 'ENTITIES');
  const hdr = (e) => {
    add(5, H()); add(330, modelRec); add(100, 'AcDbEntity'); add(8, e.layer || '0');
    if (e.color) { add(62, hexToAci(e.color)); add(420, parseInt(e.color.replace('#', ''), 16)); }
    if (e.lt) add(6, (LT_MAP[e.lt] || LT_MAP.solid).dxf);
    if (e.lw != null) add(370, lwToDxf(e.lw));
  };
  for (const e0 of entities) {
    const list = (e0.type === 'dim' && e0.dimType && e0.dimType !== 'linear' && e0.dimType !== 'aligned')
      ? expandAdvDim(e0, doc.dimStyle) : [e0];
    for (const e of list) {
    if (e.type === 'line') {
      add(0, 'LINE'); hdr(e); add(100, 'AcDbLine');
      add(10, fmt(e.x1)); add(20, fmt(e.y1)); add(30, '0.0'); add(11, fmt(e.x2)); add(21, fmt(e.y2)); add(31, '0.0');
    } else if (e.type === 'poly') {
      add(0, 'LWPOLYLINE'); hdr(e); add(100, 'AcDbPolyline'); add(90, e.pts.length); add(70, e.closed ? 1 : 0); add(43, '0.0');
      for (const p of e.pts) {
        add(10, fmt(p.x)); add(20, fmt(p.y));
        if (p.bulge) add(42, fmt(p.bulge));
      }
    } else if (e.type === 'circle') {
      add(0, 'CIRCLE'); hdr(e); add(100, 'AcDbCircle');
      add(10, fmt(e.cx)); add(20, fmt(e.cy)); add(30, '0.0'); add(40, fmt(e.r));
    } else if (e.type === 'arc') {
      add(0, 'ARC'); hdr(e); add(100, 'AcDbCircle');
      add(10, fmt(e.cx)); add(20, fmt(e.cy)); add(30, '0.0'); add(40, fmt(e.r));
      add(100, 'AcDbArc'); add(50, fmt(e.a0)); add(51, fmt(e.a1));
    } else if (e.type === 'text') {
      if (String(e.text || '').includes('\n')) {
        add(0, 'MTEXT'); hdr(e); add(100, 'AcDbMText');
        add(10, fmt(e.x)); add(20, fmt(e.y)); add(30, '0.0'); add(40, fmt(e.h || 150)); add(71, 1); add(72, 1);
        add(1, String(e.text).replace(/\r/g, '').replace(/\n/g, '\\P')); add(7, 'STANDARD'); add(50, fmt(e.rot || 0));
      } else {
        add(0, 'TEXT'); hdr(e); add(100, 'AcDbText');
        add(10, fmt(e.x)); add(20, fmt(e.y)); add(30, '0.0'); add(40, fmt(e.h || 150));
        add(1, String(e.text == null ? '' : e.text).replace(/[\r\n]+/g, ' '));
        add(50, fmt(e.rot || 0)); add(7, 'STANDARD');
      }
    } else if (e.type === 'dim') {
      const g = dimGeom(e);
      add(0, 'DIMENSION'); hdr(e); add(100, 'AcDbDimension');
      add(10, fmt(g.d1.x)); add(20, fmt(g.d1.y)); add(30, '0.0');
      add(11, fmt(g.tp.x)); add(21, fmt(g.tp.y)); add(31, '0.0');
      add(70, 33); add(71, 5); add(42, fmt(g.len)); add(3, 'STANDARD');
      if (e.text) add(1, String(e.text).replace(/[\r\n]+/g, ' '));
      add(100, 'AcDbAlignedDimension');
      add(13, fmt(e.x1)); add(23, fmt(e.y1)); add(33, '0.0');
      add(14, fmt(e.x2)); add(24, fmt(e.y2)); add(34, '0.0');
      add(50, fmt(g.angDeg));
      add(100, 'AcDbRotatedDimension');
    } else if (e.type === 'hatch') {
      // 해칭은 채우기 선분을 LINE으로 펼쳐 내보낸다 (어떤 도면 뷰어에서도 그대로 보임)
      for (const s of explodeHatch(e)) {
        add(0, 'LINE'); hdr(e); add(100, 'AcDbLine');
        add(10, fmt(s.x1)); add(20, fmt(s.y1)); add(30, '0.0'); add(11, fmt(s.x2)); add(21, fmt(s.y2)); add(31, '0.0');
      }
    }
    }
  }
  add(0, 'ENDSEC');

  // ── OBJECTS ──
  add(0, 'SECTION'); add(2, 'OBJECTS');
  add(0, 'DICTIONARY'); add(5, 'C'); add(330, '0'); add(100, 'AcDbDictionary'); add(281, 1); add(3, 'ACAD_GROUP'); add(350, 'D');
  add(0, 'DICTIONARY'); add(5, 'D'); add(330, 'C'); add(100, 'AcDbDictionary'); add(281, 1);
  add(0, 'ENDSEC');
  add(0, 'EOF');
  return L.join('\r\n') + '\r\n';
}

/* ───────────────────── 기하 헬퍼 (내보내기·앱 공용) ───────────────────── */
export function bulgeArc(p1, p2, bulge) {
  const dx = p2.x - p1.x, dy = p2.y - p1.y, chord = Math.hypot(dx, dy);
  if (!bulge || chord < 1e-9) return [p2];
  const theta = 4 * Math.atan(Math.abs(bulge));
  const r = chord / (2 * Math.sin(theta / 2));
  const h = r * Math.cos(theta / 2) * (bulge >= 0 ? 1 : -1);
  const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
  const nx = -dy / chord, ny = dx / chord;
  const cx = mx + nx * h, cy = my + ny * h;
  const a0 = Math.atan2(p1.y - cy, p1.x - cx);
  let sweep = Math.atan2(p2.y - cy, p2.x - cx) - a0;
  if (bulge > 0) { while (sweep <= 0) sweep += Math.PI * 2; } else { while (sweep >= 0) sweep -= Math.PI * 2; }
  const steps = Math.max(2, Math.ceil(theta / (Math.PI / 18)));
  const pts = [];
  for (let i = 1; i <= steps; i++) {
    const a = a0 + sweep * (i / steps);
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return pts;
}

export function dimGeom(e) {
  const dx = e.x2 - e.x1, dy = e.y2 - e.y1;
  const len = Math.hypot(dx, dy) || 1e-9;
  const ux = dx / len, uy = dy / len;
  const nx = -uy, ny = ux;
  const off = e.off || 0;
  const d1 = { x: e.x1 + nx * off, y: e.y1 + ny * off };
  const d2 = { x: e.x2 + nx * off, y: e.y2 + ny * off };
  // v4.0 선형 치수(ey1/ey2): 보조선 시작점은 실제 측정점
  const p1 = { x: e.x1, y: e.ey1 != null ? e.ey1 : e.y1 };
  const p2 = { x: e.x2, y: e.ey2 != null ? e.ey2 : e.y2 };
  const h = e.h || 180;
  let angDeg = Math.atan2(dy, dx) * 180 / Math.PI;
  let tw = ((angDeg % 360) + 360) % 360;
  if (tw > 90 && tw <= 270) angDeg += 180;
  const sign = off >= 0 ? 1 : -1;
  const mid = { x: (d1.x + d2.x) / 2, y: (d1.y + d2.y) / 2 };
  const tp = { x: mid.x + nx * sign * h * 0.35, y: mid.y + ny * sign * h * 0.35 };
  return { d1, d2, p1, p2, nx, ny, ux, uy, len, angDeg, h, tp, mid, sign };
}

export function ebbox(e) {
  const P = (x, y) => [x, y];
  let xs = [], ys = [];
  const push = (x, y) => { xs.push(x); ys.push(y); };
  if (e.type === 'line') { push(e.x1, e.y1); push(e.x2, e.y2); }
  else if (e.type === 'point') { push(e.x, e.y); }
  else if (e.type === 'xline') { return { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 }; }
  else if (e.type === 'poly') { for (const p of e.pts) push(p.x, p.y); }
  else if (e.type === 'circle') { push(e.cx - e.r, e.cy - e.r); push(e.cx + e.r, e.cy + e.r); }
  else if (e.type === 'arc') {
    const a0 = e.a0, a1 = e.a1, s = ((a1 - a0) % 360 + 360) % 360;
    push(e.cx + e.r * Math.cos(a0 * Math.PI / 180), e.cy + e.r * Math.sin(a0 * Math.PI / 180));
    push(e.cx + e.r * Math.cos(a1 * Math.PI / 180), e.cy + e.r * Math.sin(a1 * Math.PI / 180));
    for (let k = 0; k < 4; k++) {
      const a = k * 90, d = ((a - a0) % 360 + 360) % 360;
      if (d <= s + 1e-6) push(e.cx + e.r * Math.cos(a * Math.PI / 180), e.cy + e.r * Math.sin(a * Math.PI / 180));
    }
  }
  else if (e.type === 'text') {
    const lines = String(e.text || '').split('\n');
    const h = e.h || 150, lh = h * 1.45;
    const w = h * 0.62 * Math.max(1, ...lines.map(l => l.length));
    const H = lh * lines.length;
    const r = (e.rot || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    for (const [lx, ly] of [[0, -h * 0.25], [w, -h * 0.25], [w, H], [0, H]]) push(e.x + lx * c - ly * s, e.y + lx * s + ly * c);
  }
  else if (e.type === 'hatch') { for (const p of e.pts || []) push(p.x, p.y); }
  else if (e.type === 'dim') {
    if (e.dimType && e.dimType !== 'linear' && e.dimType !== 'aligned') {
      const b = advDimPrims(e, e._st || { dec: 1, arrow: 130, textH: 180 }).bbox;
      if (!b) return null;
      return b;
    }
    const g = dimGeom(e);
    const ext = g.h * 1.4;
    push(e.x1, g.p1.y); push(e.x2, g.p2.y); push(g.d1.x + g.nx * g.sign * ext, g.d1.y + g.ny * g.sign * ext); push(g.d2.x + g.nx * g.sign * ext, g.d2.y + g.ny * g.sign * ext);
    push(g.d1.x - g.nx * g.sign * g.h, g.d1.y - g.ny * g.sign * g.h); push(g.d2.x - g.nx * g.sign * g.h, g.d2.y - g.ny * g.sign * g.h);
    push(g.tp.x, g.tp.y);
  } else return null;
  if (!xs.length) return null;
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
