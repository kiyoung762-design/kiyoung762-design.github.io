/* ============================================================================
 * 현장견적 PRO — stamp.js
 * 자동 직인(원형 · 사각) SVG 생성 및 이미지 데이터 변환
 *  - 회사명(위 호) · 대표자 이름(가운데) · "대표이사" 로 도장을 그립니다.
 *  - 같은 SVG 데이터를 화면 미리보기(<img>)와 이미지 저장(Canvas) 양쪽에 씁니다.
 * ==========================================================================*/
(function () {
  'use strict';
  window.GJ = window.GJ || {};
  var RED = '#d1332e';
  var FONT = "Pretendard, 'Noto Sans KR', 'Noto Sans CJK KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

  function escAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function arcChars(text, cx, cy, radius, fs, startAngleDeg) {
    // 각 글자를 원 위에 하나씩 배치 (글자마다 회전). startAngleDeg: 첫 글자 위치(도, 위쪽=-90)
    var n = text.length;
    if (!n) return '';
    var stepRad = (fs * 1.08 + 0.9) / radius;      // 글자 간격(라디안)
    var out = '';
    for (var i = 0; i < n; i++) {
      var a = startAngleDeg + (i - (n - 1) / 2) * stepRad * 180 / Math.PI;
      out += '<text x="' + cx + '" y="' + cy + '" transform="rotate(' + a.toFixed(2) + ' ' + cx + ' ' + cy + ') translate(0 ' + (-radius) + ')" ' +
        'text-anchor="middle" dominant-baseline="central" font-size="' + fs + '" font-weight="800" fill="' + RED + '" font-family="' + FONT + '">' + escAttr(text[i]) + '</text>';
    }
    return out;
  }

  function circleSvg(co, ceo) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">';
    s += '<circle cx="50" cy="50" r="46.2" fill="none" stroke="' + RED + '" stroke-width="3.3"/>';
    s += '<circle cx="50" cy="50" r="40.2" fill="none" stroke="' + RED + '" stroke-width="1.15"/>';
    if (co) {
      var n = co.length;
      var fs = n <= 3 ? 17 : n <= 4 ? 16 : n <= 5 ? 14.6 : n <= 6 ? 13.2 : n <= 7 ? 12 : 10.8;
      // 글자가 많으면 원호 반지름을 조금 키워 자리가 겹치지 않게
      var r = 31.5 + Math.min(n, 8) * 0.25;
      s += arcChars(co, 50, 50, r, fs, -90);
    }
    if (ceo) {
      var cf = ceo.length <= 2 ? 24 : ceo.length <= 3 ? 20.5 : ceo.length <= 4 ? 16.5 : 13.5;
      s += '<text x="50" y="52" text-anchor="middle" dominant-baseline="central" font-size="' + cf + '" font-weight="800" fill="' + RED + '" font-family="' + FONT + '" letter-spacing="-0.5">' + escAttr(ceo) + '</text>';
      s += '<text x="50" y="72.5" text-anchor="middle" dominant-baseline="central" font-size="7.6" font-weight="700" fill="' + RED + '" font-family="' + FONT + '" letter-spacing="1.6">대표이사</text>';
    } else {
      s += '<text x="50" y="52" text-anchor="middle" dominant-baseline="central" font-size="30" font-weight="800" fill="' + RED + '" font-family="' + FONT + '">인</text>';
    }
    s += '</svg>';
    return s;
  }

  function squareSvg(co, ceo) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">';
    s += '<rect x="5.2" y="5.2" width="89.6" height="89.6" rx="6" fill="none" stroke="' + RED + '" stroke-width="3.3"/>';
    s += '<rect x="11.4" y="11.4" width="77.2" height="77.2" rx="3.2" fill="none" stroke="' + RED + '" stroke-width="1.15"/>';
    if (co) {
      var n = co.length;
      var fs = Math.min(15.5, 66 / Math.max(1, n * 0.95));
      s += '<text x="50" y="33" text-anchor="middle" dominant-baseline="central" font-size="' + fs.toFixed(1) + '" font-weight="800" fill="' + RED + '" font-family="' + FONT + '">' + escAttr(co) + '</text>';
    }
    if (ceo) {
      var cf = ceo.length <= 2 ? 25 : ceo.length <= 3 ? 22.5 : ceo.length <= 4 ? 18 : 14.5;
      s += '<text x="50" y="57" text-anchor="middle" dominant-baseline="central" font-size="' + cf + '" font-weight="800" fill="' + RED + '" font-family="' + FONT + '" letter-spacing="-0.5">' + escAttr(ceo) + '</text>';
      s += '<text x="50" y="80" text-anchor="middle" dominant-baseline="central" font-size="8" font-weight="700" fill="' + RED + '" font-family="' + FONT + '" letter-spacing="1.5">대표이사</text>';
    } else {
      s += '<text x="50" y="57" text-anchor="middle" dominant-baseline="central" font-size="30" font-weight="800" fill="' + RED + '" font-family="' + FONT + '">인</text>';
    }
    s += '</svg>';
    return s;
  }

  /* 자동 직인 SVG 문자열 (px: 출력 크기 속성) */
  GJ.stampSVGString = function (settings, px) {
    var c = (settings && settings.company) || {};
    var st = (settings && settings.stamp) || {};
    var co = String(c.name || '').trim();
    var ceo = String(c.ceo || '').trim();
    var svg = st.style === 'square' ? squareSvg(co, ceo) : circleSvg(co, ceo);
    if (px) svg = svg.replace('<svg ', '<svg width="' + px + '" height="' + px + '" ');
    return svg;
  };

  /* 화면에 넣을 <img> HTML (data URL) — 업로드한 도장 이미지가 있으면 그것을 우선 */
  GJ.stampHTML = function (settings) {
    var st = (settings && settings.stamp) || {};
    if (st.image) return '<img class="stamp-img" alt="직인" src="' + escAttr(st.image) + '">';
    var svg = GJ.stampSVGString(settings, 240);
    return '<img class="stamp-img" alt="직인" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '">';
  };

  GJ.stampDataURL = function (settings) {
    var st = (settings && settings.stamp) || {};
    if (st.image) return st.image;
    var svg = GJ.stampSVGString(settings, 240);
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
})();
