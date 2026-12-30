/* =====================================================================
   다온스페이스 — v3.0 🔗 현장 공유 링크 (서버 전송 0 · URL 해시에 도면 압축 저장)
   - 도면을 초경량 배열 형식으로 압축(JSON → 좌표 0.1mm 반올림 → deflate-raw
     → Base45)해 URL 해시 `#d=1.<payload>`에 담는다.
   - Base45는 QR 알파뉴메릭 모드 문자셋과 같아 QR 용량을 최대로 쓸 수 있다.
   - 압축(CompressionStream) 미지원 환경은 `#d=0.<base64url>` 무압축으로 자동 대체.
   ===================================================================== */

const B45 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
const B45_MAP = (() => { const m = {}; for (let i = 0; i < B45.length; i++) m[B45[i]] = i; return m; })();

export function toBase45(u8) {
  let s = '';
  let i = 0;
  for (; i + 1 < u8.length; i += 2) {
    const n = u8[i] * 256 + u8[i + 1];
    s += B45[n % 45] + B45[Math.floor(n / 45) % 45] + B45[Math.floor(n / 2025)];
  }
  if (i < u8.length) {
    const n = u8[i];
    s += B45[n % 45] + B45[Math.floor(n / 45)];
  }
  return s;
}
export function fromBase45(str) {
  const s = String(str || '').toUpperCase();
  const out = [];
  let i = 0;
  for (; i + 2 < s.length; i += 3) {
    const c = B45_MAP[s[i]], d = B45_MAP[s[i + 1]], e = B45_MAP[s[i + 2]];
    if (c == null || d == null || e == null) throw new Error('잘못된 공유 데이터 (Base45)');
    const n = c + d * 45 + e * 2025;
    if (n > 0xFFFF) throw new Error('잘못된 공유 데이터');
    out.push((n >> 8) & 0xFF, n & 0xFF);
  }
  const rem = s.length - i;
  if (rem === 2) {
    const c = B45_MAP[s[i]], d = B45_MAP[s[i + 1]];
    if (c == null || d == null) throw new Error('잘못된 공유 데이터 (Base45)');
    const n = c + d * 45;
    if (n > 0xFF) throw new Error('잘못된 공유 데이터');
    out.push(n);
  } else if (rem === 1) throw new Error('잘못된 공유 데이터 (길이)');
  return new Uint8Array(out);
}

const b64url = {
  enc(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  },
  dec(str) {
    const b = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b.length % 4 ? '='.repeat(4 - (b.length % 4)) : '';
    const s = atob(b + pad);
    const u8 = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    return u8;
  }
};

const r1 = (v) => Math.round((Number(v) || 0) * 10) / 10;

/* 도면 → 초경량 배열 형식 */
export function compactDoc(doc) {
  const layers = (doc.layers || []).map(l => [
    String(l.name || '0'), String(l.color || '#FFFFFF').replace('#', '').toUpperCase(),
    l.visible === false ? 0 : 1, l.locked ? 1 : 0, r1(l.lw || 1.4)
  ]);
  const li = new Map(layers.map((l, i) => [l[0], i]));
  const hex = (c) => (c ? String(c).replace('#', '').toUpperCase() : null);
  const ents = [];
  for (const e of doc.entities || []) {
    if (!e || !e.type) continue;
    const L = li.has(e.layer) ? li.get(e.layer) : 0;
    const c = hex(e.color), w = e.lw != null ? e.lw : null;
    if (e.type === 'line') ents.push(['l', L, c, w, r1(e.x1), r1(e.y1), r1(e.x2), r1(e.y2)]);
    else if (e.type === 'poly') {
      const flat = [];
      let hasBulge = false;
      for (const p of e.pts || []) { flat.push(r1(p.x), r1(p.y)); if (p.bulge) hasBulge = true; }
      const rec = ['p', L, c, w, e.closed ? 1 : 0, flat];
      if (hasBulge) rec.push((e.pts || []).map(p => p.bulge ? Math.round(p.bulge * 1000) / 1000 : 0));
      ents.push(rec);
    }
    else if (e.type === 'circle') ents.push(['c', L, c, w, r1(e.cx), r1(e.cy), r1(e.r)]);
    else if (e.type === 'arc') ents.push(['a', L, c, w, r1(e.cx), r1(e.cy), r1(e.r), r1(e.a0), r1(e.a1)]);
    else if (e.type === 'text') ents.push(['t', L, c, w, r1(e.x), r1(e.y), r1(e.h || 150), r1(e.rot || 0), String(e.text == null ? '' : e.text)]);
    else if (e.type === 'dim') ents.push(['d', L, c, w, r1(e.x1), r1(e.y1), r1(e.x2), r1(e.y2), r1(e.off || 0), r1(e.h || 180), e.text || null]);
    else if (e.type === 'block') ents.push(['b', L, c, w, r1(e.x), r1(e.y), r1(e.rot || 0), e.name]);
    else if (e.type === 'hatch') {
      const pts = [];
      for (const p of e.pts || []) pts.push(r1(p.x), r1(p.y));
      ents.push(['h', L, c, w, e.pattern || 'diag', r1(e.spacing || 200), r1(e.angle || 0), pts]);
    }
  }
  return {
    v: 1, n: doc.name || '공유 도면', h: doc.wallHeight || 2800, dt: doc.dimTextH || 180, th: doc.textH || 220,
    l: layers, e: ents
  };
}

/* 초경량 배열 형식 → 도면 */
export function expandDoc(c) {
  if (!c || c.v !== 1 || !Array.isArray(c.e)) throw new Error('공유 도면 형식이 아닙니다');
  const layers = (c.l || []).map(l => ({
    name: String(l[0] || '0'), color: '#' + String(l[1] || 'E6EDF7').toUpperCase(),
    visible: l[2] !== 0, locked: !!l[3], lw: Number(l[4]) || 1.4
  }));
  if (!layers.length) layers.push({ name: '0', color: '#E6EDF7', visible: true, locked: false, lw: 1.2 });
  let id = 1;
  const entities = [];
  for (const a of c.e || []) {
    const layer = (layers[a[1]] || layers[0]).name;
    const base = { layer, color: a[2] ? '#' + a[2] : null, lw: a[3] != null ? a[3] : null, id: id++ };
    if (a[0] === 'l') entities.push({ ...base, type: 'line', x1: a[4], y1: a[5], x2: a[6], y2: a[7] });
    else if (a[0] === 'p') {
      const flat = a[5] || [], bul = a[6] || null, pts = [];
      for (let i = 0; i + 1 < flat.length; i += 2) pts.push({ x: flat[i], y: flat[i + 1], bulge: bul && bul[i / 2] ? bul[i / 2] : 0 });
      entities.push({ ...base, type: 'poly', closed: a[4] === 1, pts });
    }
    else if (a[0] === 'c') entities.push({ ...base, type: 'circle', cx: a[4], cy: a[5], r: a[6] });
    else if (a[0] === 'a') entities.push({ ...base, type: 'arc', cx: a[4], cy: a[5], r: a[6], a0: a[7], a1: a[8] });
    else if (a[0] === 't') entities.push({ ...base, type: 'text', x: a[4], y: a[5], h: a[6], rot: a[7], text: a[8] });
    else if (a[0] === 'd') entities.push({ ...base, type: 'dim', x1: a[4], y1: a[5], x2: a[6], y2: a[7], off: a[8], h: a[9], text: a[10] || null });
    else if (a[0] === 'b') entities.push({ ...base, type: 'block', x: a[4], y: a[5], rot: a[6], name: a[7] });
    else if (a[0] === 'h') {
      const flat = a[7] || [], pts = [];
      for (let i = 0; i + 1 < flat.length; i += 2) pts.push({ x: flat[i], y: flat[i + 1] });
      entities.push({ ...base, type: 'hatch', pattern: a[4], spacing: a[5], angle: a[6], pts });
    }
  }
  return { name: c.n || '공유 도면', layers, entities, currentLayer: layers[0].name, dimTextH: c.dt || 180, textH: c.th || 220, wallHeight: c.h || 2800 };
}

async function deflateRaw(u8) {
  if (typeof CompressionStream === 'undefined') throw new Error('no-compression');
  const cs = new CompressionStream('deflate-raw');
  const w = cs.writable.getWriter();
  w.write(u8); w.close();
  const buf = await new Response(cs.readable).arrayBuffer();
  return new Uint8Array(buf);
}
async function inflateRaw(u8) {
  const ds = new DecompressionStream('deflate-raw');
  const w = ds.writable.getWriter();
  w.write(u8); w.close();
  const buf = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(buf);
}

/* 도면 → 공유 payload 문자열 ('1.' + Base45(압축) 또는 '0.' + base64url) */
export async function encodeShare(doc) {
  const json = JSON.stringify(compactDoc(doc));
  const bytes = new TextEncoder().encode(json);
  try {
    const z = await deflateRaw(bytes);
    return { payload: '1.' + toBase45(z), mode: 'deflate+base45', bytes: z.length, jsonBytes: bytes.length };
  } catch (e) {
    return { payload: '0.' + b64url.enc(bytes), mode: 'raw+base64', bytes: bytes.length, jsonBytes: bytes.length };
  }
}

/* 공유 payload → 도면 */
export async function decodeShare(payload) {
  const s = String(payload || '').trim();
  if (s.startsWith('1.')) {
    const z = fromBase45(s.slice(2));
    const raw = await inflateRaw(z);
    return expandDoc(JSON.parse(new TextDecoder().decode(raw)));
  }
  if (s.startsWith('0.')) {
    return expandDoc(JSON.parse(new TextDecoder().decode(b64url.dec(s.slice(2)))));
  }
  throw new Error('공유 링크 형식을 알아볼 수 없습니다');
}
