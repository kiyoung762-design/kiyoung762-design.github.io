/* ============================================================================
 * 현장견적 PRO — export.js
 * 견적서·거래명세서 A4(210×297mm) 문서를 Canvas에 직접 그려 PNG로 내보낸다.
 *  - 화면 미리보기(.paper)와 같은 서식: 머리글·공급자/공급받는자·품목표·합계·조건·서명·직인
 *  - 해상도 1240×1754 (약 150dpi) — 카톡으로 보내도 또렷한 이미지
 * ==========================================================================*/
(function () {
  'use strict';
  window.GJ = window.GJ || {};

  var W = 1240, H = 1754;
  var k = W / 210;                       // px per mm
  var P = function (v) { return v * k; };
  var PT = function (v) { return v * 0.352778 * k; };  // pt → px

  var C = {
    ink: '#19212f', navy: '#10224b', blue: '#2563eb', muted: '#5f6c82',
    line: '#c6d1e3', lineSoft: '#dee5ef', zebra: '#f6f8fc', soft: '#eef3fb', white: '#ffffff'
  };
  var FAM = "'Pretendard Variable','Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  GJ.renderDocCanvas = async function (doc, settings) {
    var T = GJ.calcTotals(doc);
    var c = (settings && settings.company) || {};
    var st = (settings && settings.stamp) || {};
    var isQ = doc.type !== 'statement';

    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* ignore */ }
    var stampImg = null;
    if (st.enabled) stampImg = await loadImage(GJ.stampDataURL(settings));

    /* ---------- 그리기 도우미 ---------- */
    function font(sizePt, weight) { return (weight || 400) + ' ' + PT(sizePt) + 'px ' + FAM; }
    function rr(x, y, w, h, r) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(P(x), P(y), P(w), P(h), Array.isArray(r) ? r.map(P) : P(r || 0));
      else ctx.rect(P(x), P(y), P(w), P(h));
    }
    function text(str, x, y, o) {
      o = o || {};
      ctx.font = font(o.pt || 8, o.w || 400);
      ctx.fillStyle = o.color || C.ink;
      ctx.textAlign = o.align || 'left';
      ctx.textBaseline = o.baseline || 'alphabetic';
      ctx.fillText(String(str == null ? '' : str), P(x), P(y));
    }
    function fit(str, maxMm, pt, w) {
      str = String(str == null ? '' : str);
      ctx.font = font(pt, w || 400);
      var maxPx = P(maxMm);
      if (ctx.measureText(str).width <= maxPx) return str;
      var s = str;
      while (s.length > 1 && ctx.measureText(s + '…').width > maxPx) s = s.slice(0, -1);
      return s + '…';
    }
    function drawRight(str, xRight, cy, pt, weight, color, maxMm) {
      str = String(str == null ? '' : str);
      ctx.font = font(pt, weight);
      var wpx = ctx.measureText(str).width, maxPx = P(maxMm);
      if (wpx > maxPx) ctx.font = font(pt * maxPx / wpx, weight);
      ctx.fillStyle = color; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(str, P(xRight), P(cy));
    }
    function wrap(str, maxMm, pt, w, maxLines) {
      str = String(str == null ? '' : str);
      ctx.font = font(pt, w || 400);
      var maxPx = P(maxMm);
      var lines = [], cur = '';
      for (var i = 0; i < str.length; i++) {
        var ch = str[i];
        if (cur && ctx.measureText(cur + ch).width > maxPx) {
          lines.push(cur);
          if (lines.length === maxLines - 1) {
            var rest = str.slice(i);
            while (rest.length > 1 && ctx.measureText(rest + '…').width > maxPx) rest = rest.slice(0, -1);
            lines.push(rest + (rest.length < str.slice(i).length ? '…' : ''));
            return lines;
          }
          cur = ch;
        } else cur += ch;
      }
      if (cur) lines.push(cur);
      return lines.length ? lines : [''];
    }
    function spaced(str, cx, baseY, pt, w, color, gapMm) {
      ctx.font = font(pt, w); ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      var chars = Array.from(String(str));
      var ws = chars.map(function (ch) { return ctx.measureText(ch).width; });
      var gap = P(gapMm);
      var total = ws.reduce(function (a, b) { return a + b; }, 0) + gap * (chars.length - 1);
      var x = P(cx) - total / 2;
      chars.forEach(function (ch, i) { ctx.fillText(ch, x, P(baseY)); x += ws[i] + gap; });
    }

    /* ---------- 배경 & 상단 띠 ---------- */
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    var g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#10224b'); g.addColorStop(0.55, '#1d47a8'); g.addColorStop(1, '#3b82f6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, P(2.2));

    /* ---------- 머리글 ---------- */
    var logoX = 15, logoY = 11.8, logoS = 10;
    g = ctx.createLinearGradient(P(logoX), P(logoY), P(logoX + logoS), P(logoY + logoS));
    g.addColorStop(0, '#132a5e'); g.addColorStop(1, '#2f6ae0');
    ctx.fillStyle = g; rr(logoX, logoY, logoS, logoS, 2.4); ctx.fill();
    ctx.fillStyle = '#fff'; rr(logoX + 2.5, logoY + 1.8, logoS - 5, logoS - 3.6, 0.7); ctx.fill();
    ctx.fillStyle = '#2f6ae0';
    ctx.fillRect(P(logoX + 3.5), P(logoY + 3.8), P(3.6), P(0.6));
    ctx.fillRect(P(logoX + 3.5), P(logoY + 5.3), P(3.6), P(0.6));
    ctx.fillRect(P(logoX + 3.5), P(logoY + 6.8), P(2.4), P(0.6));

    var coName = String(c.name || '').trim() || '회사명';
    text(fit(coName, 100, 14, 800), 27.6, 17.2, { pt: 14, w: 800, color: C.navy });
    if (c.tagline) text(fit(c.tagline, 100, 7.2, 400), 27.6, 22.6, { pt: 7.2, color: C.muted });

    // 메타 표 (오른쪽)
    var mx = 135, my = 11.8, mw = 60, mrh = 4.5;
    rr(mx, my, mw, mrh * 3, 1.8); ctx.fillStyle = '#f7f9fd'; ctx.fill(); ctx.strokeStyle = '#d5deeb'; ctx.lineWidth = P(0.25); ctx.stroke();
    ctx.strokeStyle = '#dde5ef'; ctx.lineWidth = P(0.2);
    for (var mi = 1; mi < 3; mi++) { ctx.beginPath(); ctx.moveTo(P(mx), P(my + mrh * mi)); ctx.lineTo(P(mx + mw), P(my + mrh * mi)); ctx.stroke(); }
    var vu = GJ.validUntil(doc);
    var metaRows = isQ
      ? [['견적번호', doc.number || '—'], ['작성일', doc.date || '—'], ['유효기간', vu ? vu + '까지' : '—']]
      : [['명세서번호', doc.number || '—'], ['작성일', doc.date || '—'], ['합계금액', '₩ ' + GJ.won(T.total)]];
    metaRows.forEach(function (row, i) {
      var cy = my + mrh * i + mrh / 2;
      text(row[0], mx + 2.4, cy, { pt: 7, color: C.muted, baseline: 'middle' });
      text(fit(row[1], 42, 8, 700), mx + mw - 2.4, cy, { pt: 8, w: 700, color: C.navy, align: 'right', baseline: 'middle' });
    });

    ctx.fillStyle = C.navy; ctx.fillRect(P(15), P(27.0), P(180), P(0.55));

    /* ---------- 제목 ---------- */
    spaced(isQ ? '견적서' : '거래명세서', 105, 38.0, 22, 800, C.navy, 2.6);

    /* ---------- 공급받는자 / 공급자 ---------- */
    function drawParty(x, y, w, h, tag, tagColor, rows, addr) {
      rr(x, y, w, h, 1.8); ctx.fillStyle = '#fbfcfe'; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = P(0.28); ctx.stroke();
      ctx.font = font(6.9, 700);
      var pillW = ctx.measureText(tag).width / k + 4.6;
      rr(x + 2.6, y + 2.5, pillW, 4.7, 1.0); ctx.fillStyle = tagColor; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      ctx.fillText(tag, P(x + 2.6 + pillW / 2), P(y + 2.5 + 2.4));
      var labelX = x + 3.3, valX = x + 19.4, valMax = w - 19.4 - 3.2;
      var centers = [10.6, 14.65, 18.7, 22.75];
      ['상호', '대표자', '사업자번호', '연락처'].forEach(function (lb, i) {
        var cy = y + centers[i];
        text(lb, labelX, cy, { pt: 6.9, color: C.muted, baseline: 'middle' });
        text(fit(rows[i] || '—', valMax, i === 0 ? 8.6 : 7.9, i === 0 ? 700 : 500), valX, cy, { pt: i === 0 ? 8.6 : 7.9, w: i === 0 ? 700 : 500, color: C.ink, baseline: 'middle' });
      });
      // 주소 (2줄, 작게)
      text('주소', labelX, y + 27.0, { pt: 6.9, color: C.muted, baseline: 'middle' });
      var addLines = wrap(addr || '—', valMax, 6.3, 500, 2);
      addLines.forEach(function (ln, i) {
        text(ln, valX, y + 26.9 + i * 3.05, { pt: 6.3, w: 500, color: C.ink, baseline: 'middle' });
      });
    }
    var cust = doc.customer || {};
    drawParty(15, 42.0, 87.5, 33, '공급받는자', C.blue,
      [cust.name, cust.ceo, cust.bizNo, cust.phone], cust.address);
    drawParty(107.5, 42.0, 87.5, 33, '공급자', C.navy,
      [c.name, c.ceo, c.bizNo, c.phone], c.address);

    /* ---------- 안내 문구 ---------- */
    ctx.fillStyle = C.blue; ctx.fillRect(P(15), P(77.9), P(1.1), P(3.9));
    text(isQ ? '아래와 같이 견적합니다.' : '아래와 같이 거래명세서를 발행합니다.', 18.2, 81.0, { pt: 8.8, w: 700, color: C.navy });

    /* ---------- 품목 표 ---------- */
    var tX = 15, tY = 83.6, tH = 7.6, tW = 180;
    var colW = [7, 49, 27, 11, 30, 31, 25];
    var cx = [15]; for (var ci = 0; ci < colW.length; ci++) cx.push(cx[ci] + colW[ci]);
    var heads = ['No.', '품명', '규격', '수량', '단가', '공급가액', '비고'];

    rr(tX, tY, tW, tH, [1.6, 1.6, 0, 0]); ctx.fillStyle = C.navy; ctx.fill();
    heads.forEach(function (hd, i) {
      text(hd, (cx[i] + cx[i + 1]) / 2, tY + tH / 2, { pt: 7.5, w: 700, color: '#ffffff', align: 'center', baseline: 'middle' });
    });

    var items = doc.items || [];
    var rowsData = items.map(function (it) {
      var lines = wrap(it.name || '품목', 45.6, 8.1, 600, 2);
      return { it: it, lines: lines, h: 7.5 + (lines.length - 1) * 3.4 };
    });
    var bodyH = rowsData.reduce(function (s, r) { return s + r.h; }, 0);
    if (!rowsData.length) { rowsData = [{ it: null, lines: [''], h: 11 }]; bodyH = 11; }

    var totRows = GJ.totalsRows(doc, T);
    var grandH = 7.4, smallH = 4.35;
    var totalsH = smallH * totRows.length + grandH;
    var afterH = Math.max(17.2, totalsH);
    var termsH = 17.6;
    var footerH = 8.2;
    var rowsBottomLimit = 251.5;
    var avail = rowsBottomLimit - (tY + tH) - footerH - 3.2 - afterH - 3.2 - termsH;

    var fScale = 1;
    if (bodyH > avail && bodyH > 0) {
      fScale = Math.max(0.8, Math.min(1, Math.sqrt(avail / bodyH)));
      var prH = Math.max(4.4, avail / rowsData.length);
      rowsData.forEach(function (r) { r.h = Math.min(r.h, prH); });
    }
    var namePt = 8.1 * fScale, cellPt = 8.1 * fScale, hdPt = 7.5 * fScale;

    var y = tY + tH;
    rowsData.forEach(function (r, idx) {
      var rh = r.h, mid = y + rh / 2;
      if (idx % 2 === 1) { ctx.fillStyle = C.zebra; ctx.fillRect(P(tX), P(y), P(tW), P(rh)); }
      ctx.strokeStyle = C.lineSoft; ctx.lineWidth = Math.max(1, P(0.2));
      ctx.beginPath(); ctx.moveTo(P(tX), P(y + rh)); ctx.lineTo(P(tX + tW), P(y + rh)); ctx.stroke();

      if (!r.it) {
        text('품목이 없습니다', (cx[0] + cx[7]) / 2, mid, { pt: 8, color: '#98a2b3', align: 'center', baseline: 'middle' });
        y += rh; return;
      }
      var it = r.it;
      text(String(idx + 1), (cx[0] + cx[1]) / 2, mid, { pt: 7.6 * fScale, color: C.muted, align: 'center', baseline: 'middle' });
      if (r.lines.length === 1) {
        text(fit(r.lines[0], 45.6, namePt, 600), cx[1] + 1.7, mid, { pt: namePt, w: 600, color: C.ink, baseline: 'middle' });
      } else {
        var lh = Math.min(3.5, rh - 3.2);
        text(r.lines[0], cx[1] + 1.7, mid - lh / 2, { pt: namePt, w: 600, color: C.ink, baseline: 'middle' });
        text(r.lines[1], cx[1] + 1.7, mid + lh / 2, { pt: namePt, w: 600, color: C.ink, baseline: 'middle' });
      }
      text(fit(it.spec || '', 24.2, 7.4 * fScale, 500), cx[2] + 1.5, mid, { pt: 7.4 * fScale, w: 500, color: '#4d5a70', baseline: 'middle' });
      drawRight(GJ.fmtQty(it.qty), cx[4] - 1.5, mid, cellPt, 400, C.ink, 8.2);
      drawRight(GJ.won(it.price), cx[5] - 1.5, mid, cellPt, 400, C.ink, 27.0);
      drawRight(GJ.won(Math.round((Number(it.qty) || 0) * (Number(it.price) || 0))), cx[6] - 1.5, mid, cellPt, 700, C.ink, 28.0);
      text(fit(it.note || '', 22, 7.2 * fScale, 500), cx[6] + 1.5, mid, { pt: 7.2 * fScale, w: 500, color: C.muted, baseline: 'middle' });
      y += rh;
    });

    // 세로줄
    ctx.strokeStyle = C.line; ctx.lineWidth = P(0.22);
    for (var vc = 1; vc < 7; vc++) {
      ctx.beginPath(); ctx.moveTo(P(cx[vc]), P(tY + tH)); ctx.lineTo(P(cx[vc]), P(y + footerH)); ctx.stroke();
    }
    ctx.strokeStyle = '#aebbd0'; ctx.lineWidth = P(0.3);
    ctx.beginPath(); ctx.moveTo(P(tX), P(tY)); ctx.lineTo(P(tX), P(y + footerH)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(P(tX + tW), P(tY)); ctx.lineTo(P(tX + tW), P(y + footerH)); ctx.stroke();

    // 합계 줄 (앞 5칸 병합)
    ctx.fillStyle = '#eaf0fa'; ctx.fillRect(P(cx[0]), P(y), P(cx[5] - cx[0]), P(footerH));
    ctx.fillStyle = '#f1f6fd'; ctx.fillRect(P(cx[5]), P(y), P(cx[7] - cx[5]), P(footerH));
    ctx.fillStyle = C.navy; ctx.fillRect(P(tX), P(y), P(tW), P(0.42));
    ctx.strokeStyle = '#9fb0cb'; ctx.lineWidth = P(0.3);
    ctx.beginPath(); ctx.moveTo(P(tX), P(y + footerH)); ctx.lineTo(P(tX + tW), P(y + footerH)); ctx.stroke();
    text('합계', cx[5] - 1.9, y + footerH / 2 + 0.1, { pt: 8.2, w: 700, color: C.navy, align: 'right', baseline: 'middle' });
    drawRight(GJ.won(T.itemSum), cx[6] - 1.5, y + footerH / 2 + 0.1, 8.8, 800, C.navy, 28.0);
    var tableBottom = y + footerH;

    /* ---------- 금액 · 합계 블록 ---------- */
    var ay = tableBottom + 3.2;
    var amtX = 15, amtW = 91, totX = 121, totW = 74;

    rr(amtX, ay, amtW, afterH, 1.8); ctx.fillStyle = '#f7faff'; ctx.fill(); ctx.strokeStyle = '#c9d8ee'; ctx.lineWidth = P(0.28); ctx.stroke();
    var aoff = Math.max(0, (afterH - 17.2) / 2);
    text('금액', amtX + 3.4, ay + 4.4 + aoff, { pt: 6.8, color: C.muted });
    text(fit(GJ.wonToKorean(T.total), amtW - 6.8, 11.6, 800), amtX + 3.4, ay + 10.7 + aoff, { pt: 11.6, w: 800, color: C.navy });
    text(fit('₩ ' + GJ.won(T.total) + '  ·  ' + GJ.vatNote(doc, T), amtW - 6.8, 7.4, 500), amtX + 3.4, ay + 15.5 + aoff, { pt: 7.4, w: 500, color: C.muted });

    // 합계 표
    rr(totX, ay, totW, totalsH, 1.8); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = P(0.28); ctx.stroke();
    var ty = ay;
    totRows.forEach(function (r) {
      text(r.k, totX + 4, ty + smallH / 2, { pt: 7.8, color: C.muted, baseline: 'middle' });
      text(r.v, totX + totW - 4, ty + smallH / 2, { pt: 8.0, w: 600, color: C.ink, align: 'right', baseline: 'middle' });
      ctx.strokeStyle = '#e3e9f2'; ctx.lineWidth = P(0.2);
      ctx.beginPath(); ctx.moveTo(P(totX), P(ty + smallH)); ctx.lineTo(P(totX + totW), P(ty + smallH)); ctx.stroke();
      ty += smallH;
    });
    rr(totX, ty, totW, grandH, [0, 0, 1.8, 1.8]); ctx.fillStyle = C.navy; ctx.fill();
    text('합계금액', totX + 4, ty + grandH / 2, { pt: 8.4, w: 700, color: '#ffffff', baseline: 'middle' });
    text(GJ.won(T.total) + '원', totX + totW - 4, ty + grandH / 2, { pt: 11, w: 800, color: '#ffffff', align: 'right', baseline: 'middle' });

    /* ---------- 조건 · 계좌 · 비고 ---------- */
    var termY = ay + afterH + 3.2;
    rr(15, termY, 180, termsH, 1.8); ctx.fillStyle = '#fbfcfe'; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = P(0.28); ctx.stroke();
    var bankText = [c.bank, c.account, (c.bank || c.account) && c.holder ? '예금주 ' + c.holder : ''].filter(Boolean).join(' ');
    var terms = [['결제조건', doc.paymentTerms || '협의'], ['입금계좌', bankText || '—'], ['비고', doc.memo || '—']];
    terms.forEach(function (tr, i) {
      var cy = termY + (i + 0.5) * (termsH / 3);
      text(tr[0], 18.4, cy, { pt: 6.9, w: 700, color: '#6a768b', baseline: 'middle' });
      text(fit(tr[1], 159.4, 8, 500), 32.0, cy, { pt: 8, w: 500, color: C.ink, baseline: 'middle' });
    });

    /* ---------- 서명 · 직인 ---------- */
    var leadLine = isQ ? '위 금액을 견적합니다.' : '위와 같이 계산합니다.';
    var dateLine = GJ.dateKR(doc.date);
    var supLine = '공급자 : ' + (c.name || '') + (c.ceo ? '  대표 ' + c.ceo : '');

    text(leadLine, 105, 262.0, { pt: 9.2, w: 600, color: '#2b3547', align: 'center' });
    text(dateLine, 105, 271.6, { pt: 10, w: 800, color: C.navy, align: 'center' });

    ctx.font = font(10.4, 800);
    var supW = ctx.measureText(supLine).width / k;
    var stampSize = 20.4;
    var stampGap = 3.2;
    var totalW = supW + (stampImg ? stampGap + stampSize : 0);
    var sx = 105 - totalW / 2;
    text(fit(supLine, 150, 10.4, 800), sx, 282.0, { pt: 10.4, w: 800, color: C.ink });
    if (stampImg) {
      var scx = sx + supW + stampGap + stampSize / 2;
      var scy = 282.0 - 5.2;
      ctx.save();
      ctx.globalAlpha = 0.93;
      ctx.translate(P(scx), P(scy));
      ctx.rotate(-6 * Math.PI / 180);
      ctx.drawImage(stampImg, -P(stampSize / 2), -P(stampSize / 2), P(stampSize), P(stampSize));
      ctx.restore();
    }

    /* ---------- 맨 아래 안내 ---------- */
    var foot = (isQ
      ? '본 견적서는 작성일로부터 ' + (Number(doc.validDays) || 0) + '일간 유효합니다.'
      : '본 거래명세서는 작성일 기준으로 발행되었습니다.')
      + (c.phone ? '   ·   문의 ' + c.phone : '');
    text(fit(foot, 180, 6.6, 400), 105, 291.4, { pt: 6.6, color: '#8892a4', align: 'center' });

    return cv;
  };
})();
