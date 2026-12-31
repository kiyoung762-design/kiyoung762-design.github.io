/* 떠나YO v17 — 금박 나침반 · 지구본 경위선 정지 워터마크 (순수 SVG · 외부 이미지 0 · filter 0)
   · v14의 회전 아우라(바깥 22s 순회전 · 안쪽 30s 역회전)에서 회전·호흡 애니메이션을
     v17에서 전면 제거. 표지(#splash)·히어로 배경 아우라는 삭제했고,
     이 스크립트는 홈 배경·상세/지도 시트 뒤의 은은한 정지 워터마크(opacity .06~.07)만 만든다.
   · 바깥 링: 동심원 + 360° 방위 눈금 + N·E·S·W + BON VOYAGE · EXPLORE · DISCOVER 각인 + 비행기 실루엣
   · 안쪽 링: 경위선 지구본 메쉬 + 미세 별자리 점 + 중앙 나침반 장미(로즈)·✈ 워터마크
   · [data-aura] 컨테이너에 1회 주입. pointer-events:none. 애니메이션 없음(정지). */
(function () {
  'use strict';
  if (window.TTEONAYO_AURA) return;
  var uid = 0;
  var SERIF = "Georgia,'Times New Roman','Noto Serif KR','Noto Serif CJK KR',serif";
  var GOLD = '#d9b66a', GOLD2 = '#f3d98f', GOLD3 = '#ffe19a';
  function f(n) { return Math.round(n * 10) / 10; }
  function polar(cx, cy, r, deg) { var a = (deg - 90) * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
  function P(p) { return f(p[0]) + ' ' + f(p[1]); }

  /* ── 바깥 링: 금박 나침반 ── */
  function outerSvg() {
    var s = '<svg viewBox="0 0 400 400" aria-hidden="true" focusable="false">';
    /* 동심원 — 극세 금박 헤어라인 */
    s += '<circle cx="200" cy="200" r="194" fill="none" stroke="'+GOLD+'" stroke-width=".85" opacity=".6"/>';
    s += '<circle cx="200" cy="200" r="188.5" fill="none" stroke="'+GOLD2+'" stroke-width=".55" stroke-dasharray=".9 3.4" opacity=".46"/>';
    s += '<circle cx="200" cy="200" r="169" fill="none" stroke="'+GOLD+'" stroke-width=".55" opacity=".36"/>';
    /* 360° 방위 눈금: 2° 미세 · 10° 중간 · 30° 주 눈금 */
    for (var d = 0; d < 360; d += 2) {
      var major = d % 30 === 0, mid = d % 10 === 0;
      var r1 = major ? 170 : (mid ? 176 : 181);
      var op = major ? .72 : (mid ? .5 : .27);
      var sw = major ? 1.05 : (mid ? .75 : .55);
      var a = polar(200, 200, r1, d), b = polar(200, 200, 188.5, d);
      s += '<line x1="'+f(a[0])+'" y1="'+f(a[1])+'" x2="'+f(b[0])+'" y2="'+f(b[1])+'" stroke="'+(major ? GOLD2 : GOLD)+'" stroke-width="'+sw+'" opacity="'+op+'"/>';
    }
    /* 45° 대각 방위 — 작은 마름모 */
    for (var q = 45; q < 360; q += 90) {
      var c = polar(200, 200, 179, q);
      s += '<path d="M'+f(c[0])+' '+f(c[1]-3.2)+' L'+f(c[0]+2.4)+' '+f(c[1])+' L'+f(c[0])+' '+f(c[1]+3.2)+' L'+f(c[0]-2.4)+' '+f(c[1])+' Z" fill="'+GOLD2+'" opacity=".55"/>';
    }
    /* N · E · S · W */
    var card = [['N', 0], ['E', 90], ['S', 180], ['W', 270]];
    for (var k = 0; k < card.length; k++) {
      s += '<g transform="rotate('+card[k][1]+' 200 200)"><text x="200" y="60" text-anchor="middle" font-family="'+SERIF+'" font-size="14" font-weight="700" letter-spacing="1" fill="'+GOLD2+'" opacity=".94">'+card[k][0]+'</text></g>';
    }
    /* 각인: BON VOYAGE · EXPLORE · DISCOVER (원형 텍스트패스) */
    var pid = 'ttAuraPath' + (++uid);
    s += '<defs><path id="'+pid+'" d="M200,200 m-134,0 a134,134 0 1,1 268,0 a134,134 0 1,1 -268,0"/></defs>';
    s += '<text font-family="'+SERIF+'" font-size="7.6" font-weight="600" letter-spacing="2.2" fill="'+GOLD+'" opacity=".74"><textPath href="#'+pid+'" startOffset="0" textLength="842" lengthAdjust="spacing">BON VOYAGE · EXPLORE · DISCOVER · BON VOYAGE · EXPLORE · DISCOVER ·</textPath></text>';
    /* 비행기 실루엣 궤적 호 (r=151 · 200°→318°) */
    var s0 = polar(200, 200, 151, 202), e0 = polar(200, 200, 151, 318);
    s += '<path d="M'+P(s0)+' A151 151 0 0 1 '+P(e0)+'" fill="none" stroke="'+GOLD2+'" stroke-width=".85" stroke-dasharray="2.4 6.2" stroke-linecap="round" opacity=".55"/>';
    s += '<circle cx="'+f(s0[0])+'" cy="'+f(s0[1])+'" r="1.7" fill="'+GOLD2+'" opacity=".6"/>';
    var pe = polar(200, 200, 151, 318);
    s += '<g transform="translate('+f(pe[0])+' '+f(pe[1])+') rotate(318)">' +
         '<path d="M-10 -4.6 L11 0 L-10 4.6 L-6.4 0 Z" fill="'+GOLD3+'" opacity=".95"/>' +
         '<path d="M-10 -4.6 L-6.4 0 L-10 4.6 Z" fill="'+GOLD+'" opacity=".8"/>' +
         '<path d="M-1 -1.2 L3.6 -5.4 L1.4 -1.2 Z M-1 1.2 L3.6 5.4 L1.4 1.2 Z" fill="'+GOLD3+'" opacity=".85"/></g>';
    s += '</svg>';
    return s;
  }

  /* ── 안쪽 링: 경위선 지구본 + 별자리 + 나침반 장미(로즈)·✈ ── */
  function innerSvg() {
    var s = '<svg viewBox="0 0 400 400" aria-hidden="true" focusable="false">';
    var cy = 200, cx = 200;
    /* 경위선 지구본 메쉬 (r=168) */
    s += '<circle cx="200" cy="200" r="168" fill="none" stroke="'+GOLD+'" stroke-width=".8" opacity=".52"/>';
    s += '<circle cx="200" cy="200" r="172.5" fill="none" stroke="'+GOLD2+'" stroke-width=".5" stroke-dasharray=".8 4" opacity=".34"/>';
    var lats = [15, 30, 45, 60, 75];
    for (var i = 0; i < lats.length; i++) {
      var t = lats[i] * Math.PI / 180;
      /* 경선(세로 타원) */
      s += '<ellipse cx="200" cy="200" rx="'+f(168 * Math.cos(t))+'" ry="168" fill="none" stroke="'+GOLD+'" stroke-width=".55" opacity="'+(i % 2 ? .34 : .4)+'"/>';
      /* 위선(가로 타원) */
      s += '<ellipse cx="200" cy="200" rx="168" ry="'+f(168 * Math.sin(t))+'" fill="none" stroke="'+GOLD+'" stroke-width=".55" opacity="'+(i % 2 ? .3 : .36)+'"/>';
    }
    /* 적도·본초 자오선 — 살짝 밝게 */
    s += '<ellipse cx="200" cy="200" rx="168" ry="168" fill="none" stroke="none"/>';
    s += '<line x1="32" y1="200" x2="368" y2="200" stroke="'+GOLD2+'" stroke-width=".6" opacity=".42"/>';
    s += '<line x1="200" y1="32" x2="200" y2="368" stroke="'+GOLD2+'" stroke-width=".6" opacity=".42"/>';
    /* 미세 별자리 점 + 연결선 */
    var cons = [
      [[-112, -64], [-92, -52], [-74, -58], [-58, -40], [-44, -46], [-32, -30], [-52, -26]],
      [[74, -96], [92, -84], [104, -96], [118, -76]],
      [[96, 58], [112, 70], [128, 62], [136, 84]],
      [[-128, 48], [-112, 62], [-96, 54], [-86, 72]],
      [[-20, 108], [0, 96], [18, 108], [36, 100]]
    ];
    for (var c = 0; c < cons.length; c++) {
      var pts = cons[c], d = '';
      for (var p = 0; p < pts.length; p++) d += (p ? 'L' : 'M') + f(200 + pts[p][0]) + ' ' + f(200 + pts[p][1]);
      s += '<path d="'+d+'" fill="none" stroke="'+GOLD+'" stroke-width=".65" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/>';
      for (var p2 = 0; p2 < pts.length; p2++) s += '<circle cx="'+f(200 + pts[p2][0])+'" cy="'+f(200 + pts[p2][1])+'" r="1.5" fill="'+GOLD2+'" opacity=".8"/>';
    }
    /* 흩뿌린 미세 별 */
    var stars = [[-150, -30], [150, -34], [-140, 86], [144, 92], [-60, -140], [54, -142], [-8, 150], [40, 140], [-156, 26], [158, 30], [-96, -116], [110, -112], [100, 118], [-104, 114]];
    for (var st = 0; st < stars.length; st++) {
      s += '<circle cx="'+f(200 + stars[st][0])+'" cy="'+f(200 + stars[st][1])+'" r="'+(st % 3 === 0 ? 1.3 : .9)+'" fill="'+GOLD2+'" opacity="'+(st % 2 ? .45 : .65)+'"/>';
    }
    /* 안쪽 고리 */
    s += '<circle cx="200" cy="200" r="108" fill="none" stroke="'+GOLD+'" stroke-width=".7" opacity=".48"/>';
    s += '<circle cx="200" cy="200" r="101" fill="none" stroke="'+GOLD2+'" stroke-width=".5" stroke-dasharray="1 4" opacity=".38"/>';
    /* 나침반 장미(로즈) — 4방위 긴 침 · 대각 짧은 침 */
    for (var r = 0; r < 4; r++) {
      s += '<g transform="rotate('+(r * 90)+' 200 200)">' +
           '<path d="M200 132 L208.5 197 L200 200 Z" fill="'+GOLD2+'" opacity=".55"/>' +
           '<path d="M200 132 L191.5 197 L200 200 Z" fill="none" stroke="'+GOLD2+'" stroke-width=".7" opacity=".8"/></g>';
    }
    for (var r2 = 0; r2 < 4; r2++) {
      s += '<g transform="rotate('+(r2 * 90 + 45)+' 200 200)">' +
           '<path d="M200 158 L205.5 197.5 L200 200 Z" fill="'+GOLD+'" opacity=".42"/>' +
           '<path d="M200 158 L194.5 197.5 L200 200 Z" fill="none" stroke="'+GOLD+'" stroke-width=".55" opacity=".66"/></g>';
    }
    /* 중앙 ✈ 워터마크 (위를 향한 실루엣) */
    s += '<circle cx="200" cy="200" r="19" fill="rgba(15,21,32,.72)" stroke="'+GOLD2+'" stroke-width=".8" opacity=".92"/>';
    s += '<path d="M200 187 L203.6 197 L213.5 200.6 L213.5 203.2 L203.6 202 L203.6 207 L207.6 209.8 L207.6 211.6 L200 210.4 L192.4 211.6 L192.4 209.8 L196.4 207 L196.4 202 L186.5 203.2 L186.5 200.6 L196.4 197 Z" fill="'+GOLD3+'" opacity=".92"/>';
    s += '</svg>';
    return s;
  }

  function build() {
    var els = document.querySelectorAll('[data-aura]');
    var n = 0;
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.getAttribute('data-aura-done') === '1') continue;
      el.innerHTML = '<span class="aura-glow"></span>' +
        '<div class="aura-rot aura-rot-out">' + outerSvg() + '</div>' +
        '<div class="aura-rot aura-rot-in">' + innerSvg() + '</div>';
      el.setAttribute('data-aura-done', '1');
      n++;
    }
    window.TTEONAYO_AURA = { version: '17', built: n, total: els.length };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
