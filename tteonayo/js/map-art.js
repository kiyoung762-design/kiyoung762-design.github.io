/* 떠나YO — 여행지 수채화 그림지도 아트 (AI 수채화·구아슈 일러스트 8종 · 글자 0 · 핀/라벨은 HTML 오버레이)
   기존 손코딩 SVG 아트를 고해상도 WebP 수채화 일러스트(assets/maps/<key>.webp · 1080×756 · 10:7)로 전면 교체.
   핀 좌표(data/maps.json x·y %)는 그대로 — 그림 속 명소 위치에 맞춰 구도된 8장. */
(function () {
  'use strict';
  var A = {};
  var MAPS = [
    ['osaka', '오사카'],
    ['tokyo', '도쿄'],
    ['fukuoka', '후쿠오카'],
    ['danang', '다낭'],
    ['bangkok', '방콕'],
    ['taipei', '타이베이'],
    ['paris', '파리'],
    ['jeju', '제주']
  ];
  MAPS.forEach(function (m) {
    A[m[0]] = '<img class="map-art-img" src="assets/maps/' + m[0] + '.webp" width="1080" height="756" alt="" decoding="async" draggable="false" data-map-art="' + m[0] + '" data-map-name="' + m[1] + '">';
  });
  window.TTEONAYO_MAP_ART = A;
})();
