/* ═══════════════════════════════════════════════════════════════
   단지ON — 기본 자료(내장 도면 · 파일럿 단지 · 기본 점검표)
   -----------------------------------------------------------------
   · 내장 도면 2종(SVG 벡터): 「단지 조감도」 · 「동 내부 공용부·평면도」
     → 도면 위 라벨은 HTML로 겹쳐 그려 한글 폰트가 어디서나 똑같이 보인다.
   · 파일럿 단지: 중흥3구역 제일풍경채 (1,566세대 · 광주 북구) — 코드 JH3156
   · 모든 샘플 문서는 id가 고정돼 있어 여러 번 불러도 중복되지 않는다.
   ═══════════════════════════════════════════════════════════════ */
window.AptSeed = (function () {
  'use strict';

  var PILOT_CODE = 'JH3156';
  var PILOT_PIN_HASH = 'b6b6cd178032e1652b63ceea38d9bc330430a35ec840da23497dbc3cdee90739'; // SHA-256('apton:JH3156:1800')
  var PILOT_NAME = '중흥3구역 제일풍경채';
  var PILOT_UNITS = 1566;
  var PILOT_ADDR = '광주광역시 북구 · 1,566세대';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dayStr(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function addDays(base, n) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(base || ''));
    var d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
    d.setDate(d.getDate() + (Number(n) || 0));
    return dayStr(d);
  }

  /* ── 내장 도면 1: 단지 조감도 ───────────────────────────────────── */
  var SITE_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
      '<rect width="400" height="300" rx="14" fill="#EDF6EE"/>' +
      '<rect x="0" y="105" width="400" height="16" fill="#DFE5EB"/>' +
      '<rect x="176" y="0" width="16" height="300" fill="#DFE5EB"/>' +
      '<path d="M0 113h176M192 113h208M184 0v300" stroke="#fff" stroke-width="1.6" stroke-dasharray="8 7"/>' +
      '<g stroke-width="1.6">' +
        '<g fill="#D6E7F7" stroke="#7FA6CF">' +
          '<rect x="22" y="18" width="64" height="74" rx="7"/><rect x="94" y="18" width="64" height="74" rx="7"/>' +
          '<rect x="210" y="18" width="64" height="74" rx="7"/><rect x="282" y="18" width="64" height="74" rx="7"/>' +
          '<rect x="22" y="132" width="64" height="72" rx="7"/><rect x="94" y="132" width="64" height="72" rx="7"/>' +
        '</g>' +
        '<g fill="#5B87B8">' +
          '<rect x="44" y="86" width="20" height="6" rx="2"/><rect x="116" y="86" width="20" height="6" rx="2"/>' +
          '<rect x="232" y="86" width="20" height="6" rx="2"/><rect x="304" y="86" width="20" height="6" rx="2"/>' +
          '<rect x="44" y="198" width="20" height="6" rx="2"/><rect x="116" y="198" width="20" height="6" rx="2"/>' +
        '</g>' +
        '<g fill="#fff" opacity=".78">' +
          '<rect x="30" y="28" width="12" height="9" rx="2"/><rect x="48" y="28" width="12" height="9" rx="2"/><rect x="66" y="28" width="12" height="9" rx="2"/>' +
          '<rect x="102" y="28" width="12" height="9" rx="2"/><rect x="120" y="28" width="12" height="9" rx="2"/><rect x="138" y="28" width="12" height="9" rx="2"/>' +
          '<rect x="218" y="28" width="12" height="9" rx="2"/><rect x="236" y="28" width="12" height="9" rx="2"/><rect x="254" y="28" width="12" height="9" rx="2"/>' +
          '<rect x="290" y="28" width="12" height="9" rx="2"/><rect x="308" y="28" width="12" height="9" rx="2"/><rect x="326" y="28" width="12" height="9" rx="2"/>' +
          '<rect x="30" y="142" width="12" height="9" rx="2"/><rect x="48" y="142" width="12" height="9" rx="2"/><rect x="66" y="142" width="12" height="9" rx="2"/>' +
          '<rect x="102" y="142" width="12" height="9" rx="2"/><rect x="120" y="142" width="12" height="9" rx="2"/><rect x="138" y="142" width="12" height="9" rx="2"/>' +
        '</g>' +
        '<rect x="210" y="132" width="64" height="54" rx="7" fill="#FDE8C8" stroke="#E0AC57"/>' +
        '<rect x="232" y="164" width="20" height="22" rx="2" fill="#C98A2E"/>' +
        '<rect x="282" y="132" width="94" height="78" rx="12" fill="#FBEBC2" stroke="#E4C87A"/>' +
        '<path d="M298 196l16-32h12l-16 32z" fill="#F28C5B"/>' +
        '<rect x="310" y="160" width="4" height="36" fill="#B07A4A"/>' +
        '<circle cx="342" cy="186" r="9" fill="none" stroke="#5B9BD5" stroke-width="3"/>' +
        '<path d="M328 186h28" stroke="#5B9BD5" stroke-width="3"/>' +
        '<rect x="22" y="218" width="136" height="68" rx="10" fill="#E7ECF3" stroke="#B3C1D2"/>' +
        '<path d="M22 234h136M22 250h136M22 266h136" stroke="#fff" stroke-width="2"/>' +
        '<text x="29" y="246" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="13" fill="#6B7C93">P</text>' +
        '<text x="29" y="262" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="13" fill="#6B7C93">P</text>' +
        '<rect x="210" y="196" width="64" height="90" rx="12" fill="#DCEFDC" stroke="#A9D3A9"/>' +
        '<circle cx="228" cy="222" r="10" fill="#7FC08B"/><circle cx="254" cy="238" r="12" fill="#6DB37C"/><circle cx="232" cy="262" r="9" fill="#8BCB95"/>' +
        '<rect x="282" y="218" width="94" height="68" rx="10" fill="#E4EFF7" stroke="#9FC0D8"/>' +
        '<rect x="294" y="234" width="16" height="30" rx="3" fill="#4C9A6A"/>' +
        '<rect x="318" y="234" width="16" height="30" rx="3" fill="#3C7BB5"/>' +
        '<rect x="342" y="234" width="16" height="30" rx="3" fill="#C9803C"/>' +
        '<path d="M176 288h16M184 274l-6 11h12z" stroke="#0F3D5C" stroke-width="3" fill="#0F3D5C" stroke-linejoin="round"/>' +
      '</g>' +
    '</svg>';

  var SITE_LABELS = [
    { t: '101동', x: 13.5, y: 18 }, { t: '102동', x: 31.5, y: 18 }, { t: '103동', x: 60.5, y: 18 }, { t: '104동', x: 78.5, y: 18 },
    { t: '105동', x: 13.5, y: 56 }, { t: '106동', x: 31.5, y: 56 },
    { t: '관리사무소', x: 60.5, y: 53 }, { t: '놀이터', x: 82, y: 57 },
    { t: '주차장', x: 22.5, y: 83 }, { t: '정원', x: 60.5, y: 80 }, { t: '분리수거장', x: 82, y: 84 },
    { t: '정문', x: 46, y: 96 }
  ];

  /* ── 내장 도면 2: 동 내부 공용부·평면도 ─────────────────────────── */
  var FLOOR_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
      '<rect width="400" height="300" rx="14" fill="#F7F9FC"/>' +
      '<g stroke="#8FB086" stroke-width="1.6">' +
        '<rect x="20" y="20" width="130" height="100" rx="6" fill="#EAF2E6"/>' +
        '<rect x="20" y="180" width="130" height="100" rx="6" fill="#EAF2E6"/>' +
        '<rect x="250" y="20" width="130" height="100" rx="6" fill="#EAF2E6"/>' +
        '<rect x="250" y="180" width="130" height="100" rx="6" fill="#EAF2E6"/>' +
      '</g>' +
      '<g stroke="#B7D2AF" stroke-width="1.4" stroke-dasharray="4 4">' +
        '<path d="M60 20v100M100 20v100M20 70h60"/>' +
        '<path d="M60 180v100M100 180v100M20 230h60"/>' +
        '<path d="M290 20v100M330 20v100M310 70h70"/>' +
        '<path d="M290 180v100M330 180v100M310 230h70"/>' +
      '</g>' +
      '<rect x="20" y="122" width="360" height="56" fill="#E9EEF4"/>' +
      '<path d="M150 122v56M250 122v56" stroke="#C4D0DD" stroke-width="1.6"/>' +
      '<rect x="150" y="104" width="100" height="92" rx="8" fill="#DCE6F1" stroke="#7E9BB8" stroke-width="1.8"/>' +
      '<g stroke="#4E6B88" stroke-width="1.6">' +
        '<rect x="160" y="112" width="34" height="34" rx="4" fill="#B8C9DC"/>' +
        '<rect x="206" y="112" width="34" height="34" rx="4" fill="#B8C9DC"/>' +
      '</g>' +
      '<path d="M177 112v34M223 112v34" stroke="#4E6B88" stroke-width="1.2"/>' +
      '<rect x="160" y="154" width="80" height="34" rx="4" fill="#EDE3D2" stroke="#A88B5E" stroke-width="1.6"/>' +
      '<path d="M166 176h66M166 170h66M166 182h66" stroke="#A88B5E" stroke-width="1.4"/>' +
      '<rect x="150" y="206" width="100" height="74" rx="8" fill="#FFF3D6" stroke="#D9B766" stroke-width="1.8"/>' +
      '<g fill="#D9B766">' +
        '<rect x="160" y="216" width="14" height="10" rx="2"/><rect x="178" y="216" width="14" height="10" rx="2"/><rect x="196" y="216" width="14" height="10" rx="2"/><rect x="214" y="216" width="14" height="10" rx="2"/>' +
        '<rect x="160" y="230" width="14" height="10" rx="2"/><rect x="178" y="230" width="14" height="10" rx="2"/><rect x="196" y="230" width="14" height="10" rx="2"/><rect x="214" y="230" width="14" height="10" rx="2"/>' +
      '</g>' +
      '<rect x="182" y="256" width="36" height="18" rx="3" fill="#C99B3D"/>' +
    '</svg>';

  var FLOOR_LABELS = [
    { t: '101호', x: 21, y: 23 }, { t: '102호', x: 21, y: 77 }, { t: '103호', x: 79, y: 23 }, { t: '104호', x: 79, y: 77 },
    { t: '엘리베이터', x: 50, y: 43 }, { t: '비상계단', x: 50, y: 57 }, { t: '공동현관·우편함', x: 50, y: 84 }
  ];

  function dataUrl(svg) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }

  var MAPS = [
    { id: 'builtin-site', title: '단지 조감도', desc: '동·주차장·놀이터·관리사무소', kind: 'builtin', src: dataUrl(SITE_SVG), labels: SITE_LABELS, order: 1 },
    { id: 'builtin-floor', title: '동 내부 공용부·평면도', desc: '엘리베이터·복도·공동현관·세대', kind: 'builtin', src: dataUrl(FLOOR_SVG), labels: FLOOR_LABELS, order: 2 }
  ];

  /* ── 시설·안전 정기점검 기본 항목 ──────────────────────────────── */
  function defaultChecks(now) {
    var today = dayStr(new Date(now));
    function item(id, name, category, cycle, agoDays, status, memo) {
      var last = addDays(today, -agoDays);
      return {
        col: 'checks', id: id,
        data: {
          name: name, category: category, cycle: cycle,
          lastDate: last, nextDate: addDays(last, cycle),
          status: status || '완료', memo: memo || '', updatedAt: now,
          history: [{ date: last, result: status || '완료', memo: memo || '' }]
        }
      };
    }
    return [
      item('check-elevator', '승강기 월간 정기점검', '승강기', 30, 20, '완료', '전 동 정상 운행'),
      item('check-fire', '소방설비 점검 (소화기·감지기)', '소방', 90, 60, '완료', '소화기 압력 정상, 감지기 시험 통과'),
      item('check-water', '저수조 청소·수질검사', '수질', 180, 170, '완료', '수질검사 적합 판정'),
      item('check-power', '전기실·기계실 점검', '전기·기계', 30, 28, '완료', ''),
      item('check-park', '지하주차장 배수·환기 점검', '주차장', 90, 85, '완료', ''),
      item('check-cctv', '공동현관·CCTV 점검', '건축·외벽', 30, 10, '완료', '녹화 정상'),
      item('check-play', '어린이놀이터 안전점검', '놀이터', 30, 40, '이상', '미끄럼틀 손잡이 파손 — 교체 요청'),
      item('check-wall', '옥상·외벽 안전점검', '건축·외벽', 180, 60, '완료', '')
    ];
  }

  /* ── 우리 단지 실거래가 — 국토교통부 실거래가 공개시스템 신고 자료(2026-12-19 조회 기준) ──
     파일럿 단지(중흥3구역 제일풍경채 = 제일풍경채센트럴파크 1단지 + 2단지)의 실제 신고 내역을
     공개 집계 자료로 교차 확인해 옮겨 적었다. 금액 단위: 만원 (57000 = 5억 7,000만원).
     [거래유형, 계약일, 전용면적(㎡), 층, 금액(만원), 월세(만원), 단지] */
  var PILOT_TRADES = [
    /* 1단지 — 제일풍경채센트럴파크 1단지 (광주 북구 중흥동 836 · 1,070세대 · 2022년 준공) */
    ['매매', '2026-12-12', 84.92, 18, 57000, 0, '1단지'],
    ['매매', '2026-12-06', 84.88, 23, 52800, 0, '1단지'],
    ['매매', '2026-12-06', 84.88, 20, 53900, 0, '1단지'],
    ['매매', '2026-12-05', 84.88, 25, 56000, 0, '1단지'],
    ['매매', '2026-12-05', 84.88, 8, 54500, 0, '1단지'],
    ['매매', '2026-12-03', 84.88, 11, 53000, 0, '1단지'],
    ['매매', '2026-11-28', 84.88, 13, 53000, 0, '1단지'],
    ['매매', '2026-11-21', 84.88, 21, 53500, 0, '1단지'],
    ['매매', '2026-11-19', 84.92, 16, 58000, 0, '1단지'],
    ['매매', '2026-11-15', 84.92, 2, 52500, 0, '1단지'],
    ['매매', '2026-11-08', 84.88, 22, 56700, 0, '1단지'],
    ['매매', '2026-11-05', 84.88, 5, 54000, 0, '1단지'],
    ['매매', '2026-10-28', 84.88, 2, 51500, 0, '1단지'],
    ['매매', '2026-10-16', 84.88, 21, 52800, 0, '1단지'],
    ['매매', '2026-10-13', 84.88, 8, 54500, 0, '1단지'],
    ['매매', '2026-09-22', 84.88, 22, 55000, 0, '1단지'],
    ['매매', '2026-08-30', 84.88, 6, 54000, 0, '1단지'],
    ['매매', '2026-08-11', 84.88, 17, 59000, 0, '1단지'],
    ['매매', '2026-08-10', 84.88, 11, 52000, 0, '1단지'],
    ['매매', '2026-07-28', 84.88, 17, 57700, 0, '1단지'],
    ['매매', '2026-06-29', 84.88, 5, 55200, 0, '1단지'],
    ['매매', '2026-08-29', 109.79, 18, 75000, 0, '1단지'],
    ['매매', '2026-07-13', 109.79, 9, 69000, 0, '1단지'],
    ['매매', '2026-06-24', 109.79, 14, 70000, 0, '1단지'],
    ['매매', '2026-06-20', 109.79, 18, 67800, 0, '1단지'],
    ['전세', '2026-12-14', 84.92, 20, 27000, 0, '1단지'],
    ['전세', '2026-12-12', 84.92, 16, 30000, 0, '1단지'],
    ['전세', '2026-11-22', 84.92, 14, 38000, 0, '1단지'],
    ['전세', '2026-11-22', 84.88, 6, 36000, 0, '1단지'],
    ['전세', '2026-11-19', 84.92, 3, 34000, 0, '1단지'],
    ['전세', '2026-11-18', 84.92, 7, 37000, 0, '1단지'],
    ['전세', '2026-11-01', 84.88, 10, 34000, 0, '1단지'],
    ['전세', '2026-09-21', 109.79, 20, 48000, 0, '1단지'],
    ['전세', '2026-08-03', 109.79, 13, 45500, 0, '1단지'],
    ['월세', '2026-12-04', 84.92, 18, 6000, 130, '1단지'],
    ['월세', '2026-11-14', 84.92, 22, 3000, 135, '1단지'],
    ['월세', '2026-11-13', 84.92, 1, 3000, 140, '1단지'],
    ['월세', '2026-09-14', 109.79, 11, 7500, 150, '1단지'],
    /* 2단지 — 제일풍경채센트럴파크 2단지 (광주 북구 중흥동 847 · 486세대 · 2022년 준공) */
    ['매매', '2026-12-02', 59.98, 3, 34900, 0, '2단지'],
    ['매매', '2026-11-21', 59.98, 15, 38400, 0, '2단지'],
    ['매매', '2026-11-19', 59.98, 4, 36000, 0, '2단지'],
    ['매매', '2026-11-07', 59.98, 18, 39200, 0, '2단지'],
    ['매매', '2026-10-26', 59.98, 13, 37000, 0, '2단지'],
    ['매매', '2026-10-17', 59.98, 13, 37700, 0, '2단지'],
    ['매매', '2026-09-27', 59.98, 22, 37000, 0, '2단지'],
    ['매매', '2026-09-05', 59.98, 13, 36500, 0, '2단지'],
    ['매매', '2026-07-21', 59.98, 11, 37200, 0, '2단지'],
    ['매매', '2026-07-17', 59.98, 21, 37300, 0, '2단지'],
    ['매매', '2026-07-03', 59.98, 11, 35500, 0, '2단지'],
    ['매매', '2026-07-01', 59.98, 18, 33000, 0, '2단지'],
    ['매매', '2026-06-14', 59.98, 12, 37500, 0, '2단지'],
    ['매매', '2026-04-26', 74.99, 10, 46500, 0, '2단지'],
    ['매매', '2026-04-23', 74.99, 16, 46700, 0, '2단지'],
    ['전세', '2026-12-18', 39.99, 15, 19000, 0, '2단지'],
    ['전세', '2026-12-17', 39.99, 6, 19550, 0, '2단지'],
    ['전세', '2026-12-15', 39.99, 3, 18700, 0, '2단지'],
    ['전세', '2026-12-15', 39.99, 8, 19550, 0, '2단지'],
    ['전세', '2026-11-30', 39.99, 11, 19500, 0, '2단지'],
    ['전세', '2026-11-25', 39.99, 17, 20230, 0, '2단지'],
    ['전세', '2026-11-20', 39.99, 13, 19890, 0, '2단지'],
    ['전세', '2026-11-12', 39.99, 20, 19500, 0, '2단지'],
    ['전세', '2026-11-07', 74.99, 22, 32000, 0, '2단지'],
    ['전세', '2026-11-06', 59.98, 9, 28000, 0, '2단지'],
    ['월세', '2026-12-17', 59.98, 14, 3000, 100, '2단지'],
    ['월세', '2026-11-24', 59.98, 20, 5000, 90, '2단지'],
    ['월세', '2026-09-29', 59.98, 18, 5000, 90, '2단지'],
    ['월세', '2026-07-26', 59.98, 6, 5000, 90, '2단지'],
    ['월세', '2026-06-23', 59.98, 5, 10000, 60, '2단지'],
    ['월세', '2026-02-27', 74.99, 18, 8000, 80, '2단지'],
    ['월세', '2026-03-08', 59.98, 9, 4000, 90, '2단지'],
    ['월세', '2026-02-14', 59.98, 23, 5000, 84, '2단지']
  ];

  function pilotTrades(now) {
    var ts = now || Date.now();
    return PILOT_TRADES.map(function (t, i) {
      return { col: 'trades', id: 'seed-trade-' + (i + 1), data: {
        kind: t[0], date: t[1], area: t[2], floor: t[3], price: t[4], rent: t[5], block: t[6],
        source: '국토부 실거래', createdAt: ts + i, updatedAt: ts + i, sample: true
      } };
    });
  }

  /* ── 파일럿 단지(중흥3구역 제일풍경채) ─────────────────────────── */
  function pilotMeta(now) {
    return {
      name: PILOT_NAME, units: PILOT_UNITS, address: PILOT_ADDR,
      adminPin: PILOT_PIN_HASH, createdAt: now, updatedAt: now, schema: 1
    };
  }

  function pilotDocs(now) {
    var d = new Date(now);
    var today = dayStr(d);
    var hour = 3600 * 1000, day = 24 * hour;
    var out = [];

    /* 공지·일정 */
    var notices = [
      ['sample-n-1', '긴급', true, '⚡ 단지 정전 안내 (12/22 09:00~12:00)',
        '한전 변압기 교체 공사로 12월 22일(월) 09:00~12:00 사이 전 단지에 약 30분간 정전이 있습니다.\n\n· 승강기 운행이 멈추오니 해당 시간대 이용을 피해 주세요.\n· 냉장고·컴퓨터 등 전자제품은 미리 전원을 꺼 주세요.\n· 문의: 관리사무소 (061-000-0000)', now - 5 * hour],
      ['sample-n-2', '점검', true, '🛗 승강기 정기점검 안내 (101·102동 12/21 10:00~15:00)',
        '12월 21일(일) 10:00~15:00 101동·102동 승강기 정기점검을 진행합니다.\n점검 중 1대만 운행되오니 계단 이용에 유의해 주세요.', now - 20 * hour],
      ['sample-n-3', '소독', false, '🧴 12월 방역소독 일정 안내 (12/23)',
        '12월 23일(화) 10:00~16:00 전 동 공용부(로비·복도·계단·지하주차장·놀이터) 방역소독을 실시합니다.\n소독 후 1시간 정도 환기를 부탁드립니다.', now - 1 * day - 2 * hour],
      ['sample-n-4', '분리수거', false, '♻️ 재활용 분리배출 요일 안내',
        '· 매주 화·금요일 20:00~24:00: 일반·재활용 배출\n· 매주 일요일: 대형폐기물 신고 후 배출\n분리수거장이 아닌 복도·계단에 쓰레기를 두면 과태료 대상입니다.', now - 2 * day],
      ['sample-n-5', '일정', false, '📅 입주민 대표회의 정기회의 (12/27 19:00)',
        '12월 27일(토) 19:00 관리사무소 2층 회의실에서 입주민 대표회의를 엽니다.\n안건: 2027년 관리비 예산(안), 지하주차장 LED 조명 교체, 전기차 충전기 설치.', now - 3 * day],
      ['sample-n-6', '일반', false, '❄️ 겨울철 수도계량기 동파 예방 안내',
        '기온이 영하로 떨어지면 외부에 노출된 수도계량기를 헌 옷·보온재로 감싸 주세요.\n장기 외출 시에는 수도꼭지를 조금 틀어 물을 흐르게 하는 것도 좋은 방법입니다.', now - 4 * day]
    ];
    notices.forEach(function (n) {
      out.push({ col: 'notices', id: n[0], data: { category: n[1], pinned: n[2], title: n[3], body: n[4], author: '관리사무소', createdAt: n[5], updatedAt: n[5] } });
    });

    /* 입주민 투표 */
    out.push({ col: 'polls', id: 'sample-poll-led', data: {
      title: '지하주차장 LED 조명 교체 방식 투표', desc: '노후 형광등을 LED로 교체하는 방식 두 가지 중 하나를 골라 주세요.',
      options: [{ id: 'o1', text: '전체 일괄 교체 (예산 3,200만원, 2주 완료)' }, { id: 'o2', text: '층별 순차 교체 (예산 절감, 3개월 소요)' }],
      status: 'open', closesAt: addDays(today, 7), createdAt: now - 2 * day, closedAt: null, sample: true
    } });
    out.push({ col: 'polls', id: 'sample-poll-ev', data: {
      title: '단지 내 전기차 충전기 추가 설치 의견', desc: '지하주차장 2곳에 전기차 충전기를 추가로 설치하는 데 대한 의견을 모읍니다.',
      options: [{ id: 'o1', text: '찬성' }, { id: 'o2', text: '반대' }, { id: 'o3', text: '보류' }],
      status: 'closed', closesAt: addDays(today, -1), createdAt: now - 9 * day, closedAt: now - 1 * day, sample: true
    } });

    var led = [['101-901', 'o1'], ['101-1102', 'o1'], ['102-503', 'o1'], ['102-1201', 'o1'], ['103-704', 'o1'], ['103-1502', 'o1'],
      ['104-306', 'o1'], ['104-1105', 'o1'], ['105-802', 'o1'], ['105-1001', 'o1'], ['106-602', 'o1'],
      ['101-304', 'o2'], ['102-707', 'o2'], ['103-1203', 'o2'], ['104-902', 'o2'], ['105-501', 'o2'], ['106-1304', 'o2'], ['106-1501', 'o2']];
    led.forEach(function (v, i) {
      var u = v[0].split('-');
      out.push({ col: 'votes', id: 'sample-poll-led__' + v[0], data: { pollId: 'sample-poll-led', optionId: v[1], dong: u[0], ho: u[1], unitKey: v[0], createdAt: now - day + i * 60000, sample: true } });
    });
    var ev = [['101-502', 'o1'], ['102-1004', 'o1'], ['103-301', 'o1'], ['103-1402', 'o1'], ['104-806', 'o1'], ['105-1201', 'o1'], ['105-303', 'o1'], ['106-1102', 'o1'], ['101-1005', 'o1'],
      ['102-201', 'o2'], ['104-1501', 'o2'], ['105-704', 'o2'], ['106-402', 'o2'], ['103-905', 'o3']];
    ev.forEach(function (v, i) {
      var u = v[0].split('-');
      out.push({ col: 'votes', id: 'sample-poll-ev__' + v[0], data: { pollId: 'sample-poll-ev', optionId: v[1], dong: u[0], ho: u[1], unitKey: v[0], createdAt: now - 3 * day + i * 60000, sample: true } });
    });

    /* 민원·하자 + 도면 핀 지적 샘플 */
    out.push({ col: 'complaints', id: 'sample-c-1', data: {
      type: '민원', category: '누수', title: '101동 1층 엘리베이터 앞 천장 누수',
      detail: '엘리베이터 버튼 위 천장에서 물방울이 떨어집니다. 바닥이 젖어 미끄러울 수 있어요.',
      dong: '101', ho: '902', unitKey: '101-902', status: '처리중', assignee: '시설팀', memo: '배관 보수 자재 발주',
      reply: '확인했습니다. 배관 점검 후 밀폐 보수를 진행 중이며 12/20(토) 마무리 예정입니다.',
      planId: 'builtin-floor', px: 50, py: 41, pinLabel: '엘리베이터 버튼 위 천장',
      createdAt: now - 2 * day, updatedAt: now - 5 * hour
    } });
    out.push({ col: 'complaints', id: 'sample-c-2', data: {
      type: '민원', category: '누수', title: '주차장 진입로 맨홀 주변 물 고임',
      detail: '비 올 때마다 주차장 입구 맨홀 주변에 물이 고여 보행이 불편합니다.',
      dong: '103', ho: '1105', unitKey: '103-1105', status: '접수', assignee: '', memo: '', reply: '',
      planId: 'builtin-site', px: 22, py: 84, pinLabel: '주차장 입구 쪽',
      createdAt: now - 6 * hour, updatedAt: now - 6 * hour
    } });
    out.push({ col: 'complaints', id: 'sample-c-3', data: {
      type: '민원', category: '공용시설', title: '어린이 놀이터 미끄럼틀 손잡이 파손',
      detail: '미끄럼틀 손잡이가 흔들리고 부러져 아이들이 다칠 수 있습니다.',
      dong: '104', ho: '603', unitKey: '104-603', status: '완료', assignee: '시설팀', memo: '', reply: '손잡이를 새 부품으로 교체 완료했습니다. 이용에 불편을 드려 죄송합니다.',
      planId: 'builtin-site', px: 82, py: 57, pinLabel: '놀이터 미끄럼틀 옆',
      createdAt: now - 4 * day, updatedAt: now - 1 * day
    } });
    out.push({ col: 'complaints', id: 'sample-c-4', data: {
      type: '민원', category: '소음', title: '102동 705호 복도 배관에서 밤마다 소음',
      detail: '밤 11시 이후 배관에서 웅웅거리는 소리가 반복됩니다.',
      dong: '102', ho: '705', unitKey: '102-705', status: '접수', assignee: '', memo: '', reply: '',
      createdAt: now - 3 * hour, updatedAt: now - 3 * hour
    } });
    out.push({ col: 'complaints', id: 'sample-c-5', data: {
      type: '신고', reportType: '🚗 무단·이중주차', category: '🚗 무단·이중주차', title: '🚗 무단·이중주차 신고',
      detail: '103동 지하주차장 2열 통로에 흰색 차량이 이중주차되어 있어 통행이 안 됩니다.',
      locationNote: '103동 지하주차장 B1 12번 기둥 앞', anonymous: false,
      dong: '103', ho: '402', unitKey: '103-402', status: '접수', urgent: false, assignee: '', memo: '', reply: '',
      createdAt: now - 50 * 60000, updatedAt: now - 50 * 60000
    } });

    /* 방문차량 샘플 */
    var visitors = [
      ['sample-v-1', '38나7412', today, '손님', '102', '704', '예약', '방문객 1명 · 2시간 주차'],
      ['sample-v-2', '12가3456', today, '배달·택배', '101', '1101', '입차', '가구 배송'],
      ['sample-v-3', '광주88바0099', today, '작업·시공', '104', '502', '출차', '욕실 타일 시공']
    ];
    visitors.forEach(function (v) {
      out.push({ col: 'visitors', id: v[0], data: { plate: v[1], date: v[2], purpose: v[3], dong: v[4], ho: v[5], unitKey: v[4] + '-' + v[5], status: v[6], memo: v[7], createdAt: now - 2 * hour, updatedAt: now - 2 * hour } });
    });

    /* 인테리어 공사 샘플 */
    var renos = [
      ['sample-r-1', '101', '903', addDays(today, -1), addDays(today, 4), '09:00~17:00', '도배·장판', '거실 도배 및 전체 장판 교체', '010-1234-5678', '리모델링 공사로 소음이 있을 수 있습니다. 양해 부탁드립니다.', '승인', '엘리베이터 보양 확인 완료. 폐기물은 지정 장소에 배출해 주세요.', now - 2 * day],
      ['sample-r-2', '104', '502', today, addDays(today, 3), '10:00~16:00', '욕실·타일', '욕실 타일 및 변기 교체', '010-2222-3333', '짧은 공사 기간 동안 양해 부탁드립니다.', '승인', '', now - 1 * day],
      ['sample-r-3', '102', '1101', addDays(today, 2), addDays(today, 9), '09:00~18:00', '철거·소음 큰 공사', '주방·거실 철거 후 전체 리모델링', '010-4444-5555', '며칠간 소음이 큰 공사가 예정되어 있습니다. 양해 부탁드립니다.', '신청', '', now - 3 * hour]
    ];
    renos.forEach(function (r) {
      out.push({ col: 'renovations', id: r[0], data: {
        dong: r[1], ho: r[2], unitKey: r[1] + '-' + r[2], startDate: r[3], endDate: r[4], workTime: r[5],
        kind: r[6], detail: r[7], contact: r[8], message: r[9], status: r[10], adminNote: r[11],
        createdAt: r[12], updatedAt: r[12]
      } });
    });

    /* 시설·안전 정기점검 */
    defaultChecks(now).forEach(function (c) { out.push(c); });

    /* 우리 단지 실거래가(국토부 실거래 신고 자료) */
    pilotTrades(now).forEach(function (t) { out.push(t); });

    return out;
  }

  /* 새 단지에 깔아 주는 환영 공지 */
  function welcomeNotice(now, name) {
    return { col: 'notices', id: 'welcome-1', data: {
      category: '일반', pinned: true, title: '단지ON을 시작합니다 — 우리 단지 소식을 이곳에서',
      body: name + ' 입주민 여러분, 안녕하세요.\n\n이 앱에서 공지·일정, 민원·하자 접수, 도면 위 문제 지적, 방문차량 등록, 입주민 투표, 인테리어 공사 안내를 한 곳에서 확인하실 수 있습니다.',
      author: '관리사무소', createdAt: now, updatedAt: now
    } };
  }

  return {
    PILOT_CODE: PILOT_CODE, PILOT_NAME: PILOT_NAME, PILOT_UNITS: PILOT_UNITS,
    MAPS: MAPS, defaultChecks: defaultChecks, pilotMeta: pilotMeta, pilotDocs: pilotDocs,
    pilotTrades: pilotTrades, welcomeNotice: welcomeNotice, addDays: addDays, dayStr: dayStr
  };
})();
