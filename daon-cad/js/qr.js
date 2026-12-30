/* =====================================================================
   다온스페이스 — v3.0 QR 코드 (100% 로컬 · 외부 QR API 전송 0)
   - vendor/qrcode/qrcode.js (MIT · Kazuhiko Arase)로 모듈 행렬을 만들고
     캔버스에 직접 그린다.
   - 공유 URL은 [접두 URL(Byte 모드)] + [Base45 payload(Alphanumeric 모드)]
     두 세그먼트로 나눠 QR v40-L 용량(약 4,200 알파뉴메릭 문자)까지 담는다.
   ===================================================================== */

const V40_L_MAX_BITS = 2956 * 8; // QR v40-L 데이터 코드워드 2956개

/* 세그먼트 총 비트 수 추정 (접두 Byte + payload Alphanumeric) */
export function qrCapacity(prefix, rest) {
  const bytes = new TextEncoder().encode(prefix).length;
  const alnumBits = Math.ceil(rest.length * 5.5);
  const bits = 4 + 16 + 8 * bytes + 4 + 13 + alnumBits;
  return { bits, maxBits: V40_L_MAX_BITS, fits: bits <= V40_L_MAX_BITS };
}

/* canvas에 QR 렌더링. 성공 시 {fits:true, modules, size}, 실패 시 {fits:false} */
export function renderQR(canvas, prefix, rest, opts) {
  const o = opts || {};
  const qc = (typeof window !== 'undefined') ? window.qrcode : null;
  if (!qc) return { fits: false, reason: 'no-lib' };
  try { if (qc.stringToBytesFuncs && qc.stringToBytesFuncs['UTF-8']) qc.stringToBytes = qc.stringToBytesFuncs['UTF-8']; } catch (e) { /* noop */ }
  const cap = qrCapacity(prefix, rest || '');
  if (!cap.fits) return { fits: false, reason: 'too-large', ...cap };
  let qr;
  try {
    qr = qc(0, 'L');
    qr.addData(prefix, 'Byte');
    if (rest) qr.addData(rest, 'Alphanumeric');
    qr.make();
  } catch (e) {
    return { fits: false, reason: 'overflow', ...cap };
  }
  const n = qr.getModuleCount();
  const quiet = 4;
  const total = n + quiet * 2;
  const size = Math.max(120, Math.round(o.size || 480));
  canvas.width = size; canvas.height = size;
  const g = canvas.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, size, size);
  const cell = size / total;
  g.fillStyle = '#0b0f17';
  const inset = cell * 0.04;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c)) continue;
      const x = (c + quiet) * cell, y = (r + quiet) * cell;
      g.fillRect(x - inset, y - inset, cell + inset * 2, cell + inset * 2);
    }
  }
  return { fits: true, modules: n, total, size };
}
