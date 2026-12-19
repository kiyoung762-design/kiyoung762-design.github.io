/* ═══════════════════════════════════════════════════════════════
   단지ON — 입주민 올인원 아파트 관리앱
   · 입주민: 공지·일정 / 민원·하자 / 주민신고 / 도면 핀 지적 / 방문차량 / 투표 / 공사 안내 / 공동구매
   · 관리사무소: 오늘의 현황 / 민원·신고 보드 / 도면 핀 관제 / 공사 승인 / 시설·안전 점검 / 공지·투표 / 방문차량 / 초대·QR·PIN
   · 자료는 Firestore(apt_complexes/{단지코드}/…) 실시간 동기화 — js/cloud.js
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var PILOT_CODE = AptSeed.PILOT_CODE;
  var DEFAULT_PIN = '1800';
  var APP_BASE = 'https://kiyoung762-design.github.io/apt/';
  var AIRPASS_BASE = 'https://kiyoung762-design.github.io/airpass/';
  var LS_SEL = 'apton_sel_v1';
  var SS_ADMIN = 'apton_admin';
  var TABS = ['home', 'complaints', 'map', 'cars', 'polls', 'trades'];
  var ADM_TABS = [
    ['dash', '📊 현황'], ['verify', '🪪 입주 승인'], ['complaints', '📋 민원·신고'], ['map', '🗺️ 도면 관제'], ['reno', '🔨 공사 관리'],
    ['checks', '🔧 시설·안전'], ['trades', '📊 실거래가'], ['notices', '📢 공지·투표'], ['cars', '🚗 방문차량'], ['settings', '🔑 초대·설정']
  ];
  var TRADE_KINDS = ['매매', '전세', '월세'];
  var TRADE_OFFICIAL_URL = 'https://rt.molit.go.kr/';
  var TRADE_SOURCE_NOTE = '출처: 국토교통부 실거래가 공개시스템(rt.molit.go.kr) 신고 자료 · 2026-12-19 조회 기준 · 신고 지연(최대 30일)·정정으로 실제와 다를 수 있는 참고 정보입니다.';
  var NOTICE_CATS = ['긴급', '점검', '소독', '분리수거', '일정', '일반'];
  var COMP_CATS = ['조명', '누수', '균열', '소음', '주차', '승강기', '냉난방', '공용시설', '기타'];
  var REPORT_CATS = ['🚗 무단·이중주차', '🔊 층간소음', '🚬 실내·복도 흡연', '🗑️ 쓰레기 무단투기', '⚠️ 긴급 안전·누수', '기타'];
  var PIN_TYPES = ['누수', '균열', '조명', '승강기', '주차', '기타'];
  var RENO_KINDS = ['도배·장판', '욕실·타일', '주방', '철거·소음 큰 공사', '기타'];
  var CHECK_CATS = ['승강기', '소방', '수질', '전기·기계', '주차장', '건축·외벽', '놀이터', '기타'];
  var CAR_PURPOSES = ['손님', '배달·택배', '작업·시공', '기타'];
  var AIRPASS_FALLBACK = { 'JH3156': 'c444' };
  /* ── 입주자 코드 신청(모바일 신분증·전월세 서류 + 카톡 인증) ── */
  var VERIFY_TYPES = [['자가', '🏠', '소유주'], ['전세·월세', '📄', '세입자']];
  var VERIFY_METHODS = [['서류', '🪪 모바일 신분증·서류 제출'], ['카톡', '💬 카카오톡 확인 요청']];
  var VERIFY_DOC = {
    '자가': '모바일 신분증 · 등기사항증명서 · 관리비 고지서 중 하나',
    '전세·월세': '전월세 확인서 · 임대차계약서 사본 (필수)'
  };
  var VERIFY_PRIVACY = {
    '자가': '주민등록번호 뒷자리는 가리고 올려 주세요. 관리자 승인·반려 즉시 사진은 자동 삭제됩니다.',
    '전세·월세': '보증금·주민등록번호 뒷자리는 가리고 올려 주세요. 승인 즉시 사진은 자동 삭제됩니다.'
  };
  var LS_MYVERIFY = 'apton_myverify_v1';

  /* ── 상태 ─────────────────────────────────────────────────────── */
  var S = {
    booted: false,
    route: 'onboarding',
    code: '', name: '', units: 0, address: '', adminPinHash: '',
    dong: '', ho: '', unitKey: '',
    connected: false, connecting: false, unsub: null,
    airpassId: '',
    myReportIds: [],
    notices: [], complaints: [], visitors: [], polls: [], votes: [], checks: [], plans: [], renovations: [],
    /* 📊 우리 단지 실거래가 */
    trades: [], trKind: '전체', trArea: '전체',
    /* 입주민 화면 */
    noticeCat: '전체',
    compTab: 'complaint',
    mapPlan: 'builtin-site', mapPins: true, mapFilter: '전체',
    pendingPin: null,
    pollChoice: {},
    /* 입주자 코드 신청 */
    verifications: [],
    vfType: '자가', vfMethod: '서류',
    vfCode: '', vfName: '', vfDong: '', vfHo: '', vfPhone: '', vfKakao: '',
    vfPhoto: '', vfDocLabel: '', vfLookup: '', vfLookupName: '', vfLookupDong: '', vfLookupHo: '',
    vfFocus: '', myTickets: [], purgedCode: '',
    verifyMode: '개별', kakaoUrl: '', kakaoKey: '',
    admVfFilter: '대기',
    /* 관리자 화면 */
    admin: false, adminTab: 'dash',
    admCompType: '전체', admCompStatus: '전체', admCompQ: '',
    admCheckF: '전체', admRenoF: '전체',
    admCarF: '전체', admCarQ: '',
    admMapPlan: 'builtin-site', admMapFilter: '전체',
    admSub: 'notice'
  };
  window.__APTON = S;

  /* ── 작은 도우미 ──────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function addDays(s, n) { return AptSeed.addDays(s, n); }
  function fmtMD(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? Number(m[2]) + '/' + Number(m[3]) : ''; }
  function fmtYMD(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? m[1] + '.' + m[2] + '.' + m[3] : ''; }
  function daysFromToday(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null;
    var a = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    var t = new Date(); var b = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    return Math.round((a - b) / 86400000);
  }
  function ddayTxt(s) {
    var n = daysFromToday(s); if (n == null) return '';
    if (n === 0) return 'D-Day';
    return n > 0 ? ('D-' + n) : ('D+' + Math.abs(n));
  }
  function ddayCls(s) {
    var n = daysFromToday(s); if (n == null) return '';
    if (n < 0) return 'is-over';
    if (n <= 3) return 'is-soon';
    return 'is-ok';
  }
  function ago(ms) {
    if (!ms) return '';
    var s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (s < 60) return '방금 전';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    if (s < 86400 * 2) return '어제';
    var d = new Date(ms); return (d.getMonth() + 1) + '/' + d.getDate();
  }
  function excerpt(s, n) {
    var t = String(s || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n) + '…' : t;
  }
  function byNew(a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }
  function statusKey(s) { return s === '완료' ? 'done' : (s === '처리중' ? 'prog' : 'recv'); }
  function catClass(c) {
    return ({ '긴급': 'c-red', '점검': 'c-blue', '소독': 'c-green', '분리수거': 'c-amber', '일정': 'c-purple', '일반': 'c-gray' })[c] || 'c-gray';
  }
  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('is-on'); }, 2600);
  }
  function uid(prefix) { return AptCloud.newId(prefix); }

  /* ── 입주자 코드: 신청번호 · 내 신청 보관 · 카톡 문구 ───────────── */
  function ticketNo(code) {
    var t = AptCloud.randomCode(4);
    return (code || S.code || '') + '-' + t;
  }
  function myTickets() {
    try { return JSON.parse(localStorage.getItem(LS_MYVERIFY) || '[]') || []; } catch (e) { return []; }
  }
  function saveMyTicket(code, ticket) {
    var arr = myTickets().filter(function (t) { return t.ticket !== ticket; });
    arr.unshift({ code: code, ticket: ticket, at: Date.now() });
    S.myTickets = arr.slice(0, 8);
    try { localStorage.setItem(LS_MYVERIFY, JSON.stringify(S.myTickets)); } catch (e) { }
  }
  function forgetMyTicket(ticket) {
    var arr = myTickets().filter(function (t) { return t.ticket !== ticket; });
    S.myTickets = arr;
    try { localStorage.setItem(LS_MYVERIFY, JSON.stringify(arr)); } catch (e) { }
  }
  function verifyById(id) { return S.verifications.filter(function (v) { return v.id === id; })[0] || null; }
  function verifyByTicket(ticket) {
    var t = String(ticket || '').trim().toUpperCase();
    if (!t) return null;
    return S.verifications.filter(function (v) { return String(v.ticket || '').toUpperCase() === t; })[0] || null;
  }
  function verifyByUnit(code, dong, ho) {
    if (!code || code !== S.code) return null;
    return S.verifications.filter(function (v) {
      return String(v.dong) === String(dong) && String(v.ho) === String(ho);
    }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); })[0] || null;
  }
  function verifyStatusKey(v) {
    if (v.status === '승인') return 'done';
    if (v.status === '반려') return 'bad';
    return 'prog';
  }
  /* 사진 필드를 뺀 사본 — 승인·반려 때 통째로 덮어써 신분증 사진을 지운다 */
  function verifyWithoutPhoto(v) {
    var out = {};
    Object.keys(v).forEach(function (k) { if (k !== 'id' && k !== 'photo') out[k] = v[k]; });
    out.photo = '';
    return out;
  }
  function entryLink(code, dong, ho) {
    return APP_BASE + '?c=' + encodeURIComponent(code) + (dong && ho ? '&u=' + encodeURIComponent(dong + '-' + ho) : '');
  }
  function kakaoAskText(complexName, dong, ho, name) {
    return '[단지ON 입주 인증 요청]\n' +
      '단지명: ' + (complexName || S.name || '') + '\n' +
      '동·호수: ' + (dong || '') + '동 ' + (ho || '') + '호\n' +
      '성명: ' + (name || '') + '\n' +
      '위 내용으로 입주자 코드 발급을 확인해 주세요.';
  }
  function kakaoCodeText(v, complexName) {
    return '[단지ON] ' + (v.dong || '') + '동 ' + (v.ho || '') + '호 입주 승인이 완료되었습니다.\n' +
      '입주자 코드: ' + (v.issuedCode || '') + '\n' +
      '바로 입장: ' + entryLink(S.code, v.dong, v.ho) + '\n' +
      '(' + (complexName || S.name || '') + ' 관리사무소)';
  }
  /* 카톡 공유 — 카카오 JS 키가 있으면 SDK, 없으면 폰 공유창, 그것도 없으면 복사 */
  var kakaoP = null;
  function ensureKakao(key) {
    if (!key) return Promise.reject(new Error('nokey'));
    if (window.Kakao && window.Kakao.Share) {
      try { if (!window.Kakao.isInitialized()) window.Kakao.init(key); return Promise.resolve(window.Kakao); } catch (e) { return Promise.reject(e); }
    }
    if (kakaoP) return kakaoP;
    kakaoP = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js';
      s.async = true;
      s.onload = function () {
        try { if (!window.Kakao.isInitialized()) window.Kakao.init(key); resolve(window.Kakao); }
        catch (e) { kakaoP = null; reject(e); }
      };
      s.onerror = function () { kakaoP = null; reject(new Error('sdk')); };
      document.head.appendChild(s);
    });
    return kakaoP;
  }
  function kakaoShare(text, linkUrl) {
    return ensureKakao(S.kakaoKey).then(function (K) {
      return K.Share.sendDefault({
        objectType: 'text',
        text: text,
        link: { mobileWebUrl: linkUrl, webUrl: linkUrl },
        buttonTitle: '단지ON 바로 입장',
        buttons: [{ title: '단지ON 바로 입장', link: { mobileWebUrl: linkUrl, webUrl: linkUrl } }]
      }).then(function () { return 'kakao'; });
    });
  }
  /* 공유: 카카오 SDK → 폰 공유창(카톡 선택 가능) → 클립보드 복사 */
  function shareToKakao(text, linkUrl, okCopyMsg) {
    return kakaoShare(text, linkUrl).catch(function () {
      if (navigator.share) {
        return navigator.share({ title: '단지ON', text: text + (linkUrl ? '\n' + linkUrl : '') })
          .then(function () { return 'share'; })
          .catch(function (e) {
            if (e && e.name === 'AbortError') return 'cancel';
            throw e;
          });
      }
      throw new Error('noshare');
    }).catch(function () {
      copyText(text + (linkUrl ? '\n' + linkUrl : ''), okCopyMsg || '카톡에 붙여넣을 문구를 복사했어요. 카톡 대화방에 붙여 넣어 주세요.');
      return 'copy';
    });
  }

  /* ── PIN 해시 ────────────────────────────────────────────────── */
  function hashPin(code, pin) {
    var txt = 'apton:' + code + ':' + pin;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      });
    }
    var h = 5381; for (var i = 0; i < txt.length; i++) h = ((h * 33) ^ txt.charCodeAt(i)) >>> 0;
    return Promise.resolve('fb' + h.toString(16));
  }

  /* ── localStorage ────────────────────────────────────────────── */
  function loadSel() { try { return JSON.parse(localStorage.getItem(LS_SEL) || 'null'); } catch (e) { return null; } }
  function saveSel() { try { localStorage.setItem(LS_SEL, JSON.stringify({ code: S.code, dong: S.dong, ho: S.ho })); } catch (e) { } }
  function clearSel() { try { localStorage.removeItem(LS_SEL); } catch (e) { } }
  function loadMyReports() { try { S.myReportIds = JSON.parse(localStorage.getItem('apton_myreports_' + S.code) || '[]') || []; } catch (e) { S.myReportIds = []; } }
  function addMyReport(id) { S.myReportIds.push(id); try { localStorage.setItem('apton_myreports_' + S.code, JSON.stringify(S.myReportIds)); } catch (e) { } }

  /* ── 모달 ────────────────────────────────────────────────────── */
  function openModal(opts) {
    var root = $('modalRoot');
    root.innerHTML = '<div class="modal-ov" data-act="modal-ov">' +
      '<div class="modal ' + (opts.cls || '') + '" role="dialog" aria-modal="true">' +
        '<div class="modal-head"><b>' + esc(opts.title || '') + '</b>' +
          '<button type="button" class="modal-x" data-act="modal-close" aria-label="닫기">✕</button></div>' +
        '<div class="modal-body" id="modalBody">' + (opts.html || '') + '</div>' +
        (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') +
      '</div></div>';
    document.body.classList.add('modal-open');
    if (opts.onOpen) opts.onOpen(root);
  }
  function closeModal() {
    var hadPending = !!S.pendingPin;
    $('modalRoot').innerHTML = '';
    document.body.classList.remove('modal-open');
    S.pendingPin = null;
    if (hadPending && !S.admin) render();
  }
  function confirmModal(title, msg, okLabel, act, data) {
    var attrs = Object.keys(data || {}).map(function (k) { return ' data-' + k + '="' + esc(data[k]) + '"'; }).join('');
    openModal({
      title: title,
      html: '<p class="modal-desc">' + msg + '</p>',
      foot: '<div class="row"><button type="button" class="btn btn-soft" data-act="modal-close">취소</button>' +
        '<button type="button" class="btn btn-danger" data-act="' + act + '"' + attrs + '>' + okLabel + '</button></div>'
    });
  }

  /* ── 클라우드: 단지 열기 · 실시간 구독 ─────────────────────────── */
  function applyMeta(meta) {
    if (!meta) return;
    S.name = meta.name || ''; S.units = Number(meta.units) || 0; S.address = meta.address || ''; S.adminPinHash = meta.adminPin || '';
    S.verifyMode = (meta.verifyMode === '공용' ? '공용' : '개별');
    S.kakaoUrl = meta.kakaoUrl || '';
    S.kakaoKey = meta.kakaoKey || '';
    var sub = $('brandSub');
    if (sub) sub.textContent = S.admin ? ('관리자 모드 · ' + S.name) : (S.name || '우리 아파트 입주민 올인원');
  }
  function stopListen() { if (S.unsub) { try { S.unsub(); } catch (e) { } S.unsub = null; } S.connected = false; }
  function startListen() {
    stopListen();
    S.connecting = true;
    var code = S.code;
    AptCloud.listen(code, {
      onMeta: function (meta) { if (meta && code === S.code) { applyMeta(meta); render(); } },
      onCol: function (col, arr) {
        if (code !== S.code) return;
        S[col] = arr;
        if (col === 'verifications') purgeVerifyPhotos();
        render();
      },
      onStatus: function (ok) { S.connected = ok; S.connecting = !ok; },
      onError: function (e) {
        console.warn('[apton] listen error', e);
        toast('실시간 연결에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.');
      }
    }).then(function (unsub) {
      if (code !== S.code) { try { unsub(); } catch (e) { } return; }
      S.unsub = unsub;
    }).catch(function (e) {
      console.warn('[apton] listen failed', e);
      toast('서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.');
    });
  }

  /* 승인·반려된 서류 사진, 3일 넘은 대기 신청 사진을 자동 삭제(관리자 화면이 열릴 때) */
  function purgeVerifyPhotos() {
    if (!S.code || !S.admin || S.purgedCode === S.code) return;
    if (!S.verifications.length) return;
    S.purgedCode = S.code;
    var now = Date.now();
    S.verifications.forEach(function (v) {
      if (!v.photo) return;
      var decided = (v.status === '승인' || v.status === '반려');
      var stale = now - (v.createdAt || 0) > 72 * 3600 * 1000;
      if (!decided && !stale) return;
      AptCloud.setDoc(S.code, 'verifications', v.id, verifyWithoutPhoto(v)).catch(function () { });
    });
  }

  function ensurePilotSeeded() {
    return AptCloud.getMeta(PILOT_CODE).then(function (m) {
      if (m.exists) return m;
      var now = Date.now();
      return AptCloud.createComplex(PILOT_CODE, AptSeed.pilotMeta(now)).then(function () {
        return AptCloud.setMany(PILOT_CODE, AptSeed.pilotDocs(now));
      }).then(function () { return { exists: true, data: AptSeed.pilotMeta(now) }; });
    });
  }

  function resetComplexState() {
    stopListen();
    S.code = ''; S.name = ''; S.units = 0; S.address = ''; S.adminPinHash = '';
    S.dong = ''; S.ho = ''; S.unitKey = '';
    S.notices = []; S.complaints = []; S.visitors = []; S.polls = []; S.votes = []; S.checks = []; S.plans = []; S.renovations = [];
    S.trades = []; S.trKind = '전체'; S.trArea = '전체';
    S.verifications = []; S.purgedCode = ''; S.vfFocus = ''; S.vfLookupResult = '';
    S.admin = false; S.adminTab = 'dash'; S.route = 'onboarding';
    S.mapPlan = 'builtin-site'; S.pendingPin = null; S.pollChoice = {};
    S.airpassId = ''; S.myReportIds = [];
    [S.mapFilter, S.admMapFilter] = ['전체', '전체'];
  }

  function enterComplex(rawCode, opts) {
    opts = opts || {};
    var code = AptCloud.normCode(rawCode);
    if (code.length !== 6) { toast('단지 코드 6자리를 입력해 주세요.'); return Promise.resolve(false); }
    if (opts.fromAdmin && S.admin) S.admin = false;
    var p = (code === PILOT_CODE ? ensurePilotSeeded() : AptCloud.getMeta(code));
    return p.then(function (m) {
      if (!m || !m.exists) { toast('그 단지 코드를 찾을 수 없어요. 코드를 다시 확인해 주세요.'); return false; }
      S.code = code;
      applyMeta(m.data || {});
      saveSel();
      loadMyReports();
      resolveAirpass();
      var saved = loadSel();
      if (saved && saved.code === code && saved.dong && saved.ho) {
        S.dong = saved.dong; S.ho = saved.ho; S.unitKey = S.dong + '-' + S.ho; S.route = 'home';
      } else {
        S.route = 'unit';
      }
      startListen();
      render();
      return true;
    }).catch(function (e) {
      console.warn('[apton] enter failed', e);
      toast('서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.');
      return false;
    });
  }

  /* ── 자료 도우미 ──────────────────────────────────────────────── */
  function planById(id) {
    var b = AptSeed.MAPS.filter(function (m) { return m.id === id; })[0];
    if (b) return b;
    var p = S.plans.filter(function (x) { return x.id === id; })[0];
    if (p) return { id: p.id, title: p.title, desc: p.desc || '', kind: 'custom', src: p.src, labels: [] };
    return null;
  }
  function allPlans() {
    var custom = S.plans.slice().sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); }).map(function (p) {
      return { id: p.id, title: p.title, desc: p.desc || '', kind: 'custom', src: p.src, labels: [] };
    });
    return AptSeed.MAPS.concat(custom);
  }
  function planTitle(id) { var p = planById(id); return p ? p.title : '도면'; }
  function pinEmoji(c) {
    var m = { '누수': '💧', '균열': '🧱', '조명': '💡', '승강기': '🛗', '주차': '🚗' };
    return m[c.category] || '📍';
  }
  function getComplaint(id) { return S.complaints.filter(function (c) { return c.id === id; })[0] || null; }
  function votesFor(pollId) { return S.votes.filter(function (v) { return v.pollId === pollId; }); }
  function pollStats(poll) {
    var vs = votesFor(poll.id);
    var optCount = {}; var units = {};
    vs.forEach(function (v) { optCount[v.optionId] = (optCount[v.optionId] || 0) + 1; units[v.unitKey] = 1; });
    var voters = Object.keys(units).length;
    var total = vs.length;
    var max = 1; (poll.options || []).forEach(function (o) { if ((optCount[o.id] || 0) > max) max = optCount[o.id]; });
    return { vs: vs, optCount: optCount, voters: voters, total: total, max: max, my: vs.filter(function (v) { return v.unitKey === S.unitKey; })[0] || null };
  }
  function myComplaints() {
    return S.complaints.filter(function (c) { return c.unitKey === S.unitKey || (c.type === '신고' && S.myReportIds.indexOf(c.id) >= 0); }).sort(byNew);
  }
  function approvedRenos() {
    var today = todayStr();
    return S.renovations.filter(function (r) { return r.status === '승인' && r.endDate >= addDays(today, -1); }).sort(function (a, b) { return (a.startDate || '').localeCompare(b.startDate || ''); });
  }
  function renoState(r) {
    var t = todayStr();
    if (r.status === '완료') return { k: 'done', t: '공사 완료' };
    if (r.status === '반려') return { k: 'no', t: '반려' };
    if (r.status === '신청') return { k: 'wait', t: '승인 대기' };
    if (t < r.startDate) return { k: 'soon', t: '공사 예정' };
    if (t > r.endDate) return { k: 'done', t: '공사 종료' };
    return { k: 'live', t: '공사 중' };
  }
  function checkNeed(c) {
    var n = daysFromToday(c.nextDate);
    return c.status === '이상' || (n != null && n <= 0);
  }

  /* ── 에어패스(공동구매) 링크 ───────────────────────────────────── */
  function airpassHref() { return AIRPASS_BASE + (S.airpassId ? '?apt=' + encodeURIComponent(S.airpassId) : ''); }
  function updateAirpassBanner() {
    var a = $('airpassBanner'); if (a) a.href = airpassHref();
    var a2 = $('airpassBanner2'); if (a2) a2.href = airpassHref();
  }
  function resolveAirpass() {
    S.airpassId = AIRPASS_FALLBACK[S.code] || '';
    if (S.airpassId) { updateAirpassBanner(); return; }
    var nm = S.name; if (!nm) return;
    fetch('../airpass/data/complexes.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var items = (d && d.items) || [];
      var toks = nm.replace(/\s+/g, ' ').split(' ').filter(function (t) { return t.length >= 2; });
      var best = null, bs = 0;
      items.forEach(function (it) {
        var n = String(it.name || '').replace(/\s+/g, '');
        if (toks.length && n.indexOf(toks[0].slice(0, 3)) < 0) return;
        var sc = 0;
        toks.forEach(function (t) { if (n.indexOf(t.slice(0, 3)) >= 0) sc++; });
        if (sc > bs) { bs = sc; best = it; }
      });
      if (best && bs >= 2) { S.airpassId = best.id; updateAirpassBanner(); }
    }).catch(function () { });
  }

  /* ── 입주민 화면: 진입/단지/단위 ───────────────────────────────── */
  function onboardingHtml() {
    return '<div class="onb">' +
      '<div class="onb-hero">' +
        '<div class="onb-logo" aria-hidden="true">🏢</div>' +
        '<h1>우리 아파트, 한 손에</h1>' +
        '<p>공지·민원·방문차량·투표·도면 지적·공사 안내까지<br>입주민도, 관리사무소도 함께 쓰는 우리 단지 앱</p>' +
      '</div>' +
      '<div class="card onb-card">' +
        '<label class="lbl" for="obCode"><b>우리 단지 코드 6자리</b></label>' +
        '<div class="row">' +
          '<input id="obCode" class="inp inp-code" maxlength="6" placeholder="예) JH3156" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="단지 코드 6자리">' +
          '<button type="button" class="btn btn-primary" data-act="ob-enter" id="obEnter">입장</button>' +
        '</div>' +
        '<p class="hint">관리사무소에서 안내받은 6자리 코드를 입력하세요.</p>' +
        '<button type="button" class="btn btn-soft btn-block" data-act="ob-pilot" id="obPilot">🐯 체험해 보기 — 중흥3구역 제일풍경채 (1,566세대)</button>' +
      '</div>' +
      '<div class="card onb-card onb-vf" id="obVerifyCard">' +
        '<div class="vf-onb-head"><span class="vf-onb-ico" aria-hidden="true">🪪</span>' +
          '<div><b>단지 코드가 없으신가요?</b><span>모바일 신분증 · 전월세 서류를 올리면 관리사무소 확인 후 <b class="vf-strong">입주자 코드</b>를 받아요</span></div></div>' +
        '<button type="button" class="btn btn-primary btn-block" data-act="verify-new" id="obVerify">🪪 입주자 코드 신청 (모바일 신분증 제출)</button>' +
        '<div class="vf-onb-row">' +
          '<button type="button" class="btn btn-soft btn-sm" data-act="verify-check" id="obVerifyCheck">내 신청 결과 · 코드 받기</button>' +
          '<button type="button" class="btn btn-kakao btn-sm" data-act="verify-kakao" id="obKakao">💬 카톡으로 코드 문의</button>' +
        '</div>' +
        '<p class="hint">자가 · 전세·월세 모두 신청할 수 있어요. 승인되면 코드가 바로 나오고, 신분증·계약서 사진은 즉시 삭제됩니다.</p>' +
      '</div>' +
      '<div class="onb-foot">' +
        '<button type="button" class="linkbtn" data-act="admin-gate" id="obAdmin">관리사무소이신가요? 관리자 모드</button>' +
        '<span aria-hidden="true">·</span>' +
        '<button type="button" class="linkbtn" data-act="ob-create" id="obCreate">새 단지 만들기</button>' +
      '</div>' +
    '</div>';
  }

  function unitHtml() {
    return '<div class="unit-step">' +
      '<div class="card unit-card">' +
        '<div class="eyebrow">단지 확인됨</div>' +
        '<h2>' + esc(S.name) + '</h2>' +
        '<p class="sub">' + (S.units ? S.units.toLocaleString('ko-KR') + '세대' : '') + (S.address ? ' · ' + esc(S.address) : '') + '</p>' +
        '<p class="unit-lead">동·호수를 알려주세요. 이 기기에만 저장되고, 앱에 표시됩니다.</p>' +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="uDong">동</label><input id="uDong" class="inp inp-num" inputmode="numeric" maxlength="4" placeholder="101"></div>' +
          '<div class="fld"><label class="lbl" for="uHo">호</label><input id="uHo" class="inp inp-num" inputmode="numeric" maxlength="5" placeholder="1203"></div>' +
        '</div>' +
        '<button type="button" class="btn btn-primary btn-block" data-act="unit-save" id="unitSave">입장하기</button>' +
        '<button type="button" class="linkbtn" data-act="change-complex">다른 단지 코드 입력</button>' +
      '</div>' +
    '</div>';
  }

  /* ── 입주민: 입주자 코드 신청(모바일 신분증·전월세 서류 + 카톡) ─── */
  function vfKnownHtml() {
    var code = S.vfCode || S.code || '';
    if (!code) return '<span class="vf-known-t">단지 코드를 입력하고 <b>단지 확인</b>을 눌러 주세요.</span>';
    if (S.vfComplexName) return '<span class="vf-known-ok">✅ ' + esc(S.vfComplexName) + ' · ' + esc(code) + '</span>';
    return '<span class="vf-known-t">코드 <b>' + esc(code) + '</b> — 신청할 때 단지 이름을 확인해 드려요.</span>';
  }
  function vfPill(type) {
    return VERIFY_TYPES.map(function (t) {
      var on = S.vfType === t[0];
      return '<button type="button" class="vf-pill' + (on ? ' is-on' : '') + '" data-act="vf-type" data-t="' + esc(t[0]) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="vf-pill-ico" aria-hidden="true">' + t[1] + '</span>' +
        '<b>' + esc(t[0]) + '</b><span>' + esc(t[2]) + '</span></button>';
    }).join('');
  }
  function vfMethodPill() {
    return VERIFY_METHODS.map(function (m) {
      var on = S.vfMethod === m[0];
      var ico = m[0] === '서류' ? '🪪' : '💬';
      var sub = m[0] === '서류' ? '신분증·고지서·계약서 사진' : '사진 없이 카톡으로 확인';
      return '<button type="button" class="vf-pill' + (on ? ' is-on' : '') + '" data-act="vf-method" data-m="' + esc(m[0]) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="vf-pill-ico" aria-hidden="true">' + ico + '</span>' +
        '<b>' + (m[0] === '서류' ? '서류 제출' : '카톡 확인') + '</b><span>' + sub + '</span></button>';
    }).join('');
  }
  function vfNeedsPhoto() { return S.vfType === '전세·월세' || S.vfMethod === '서류'; }
  function verifyFormHtml() {
    var code = S.vfCode || S.code || '';
    var needPhoto = vfNeedsPhoto();
    var docLabel = S.vfType === '전세·월세' ? '전월세 확인서 · 임대차계약서 사본' : '모바일 신분증 · 등기사항증명서 · 관리비 고지서';
    var privacy = VERIFY_PRIVACY[S.vfType] || VERIFY_PRIVACY['자가'];
    return '<div class="vf-page">' +
      '<div class="vf-nav"><button type="button" class="linkbtn" data-act="vf-back" id="vfBack">← 처음으로</button>' +
        '<span class="vf-nav-tag">🪪 입주자 코드 신청</span></div>' +
      '<h1 class="vf-h1">입주자 코드 신청</h1>' +
      '<p class="vf-sub">신분증이나 전월세 서류를 올리면 관리사무소가 확인하고 <b>입주자 코드</b>를 발급해요. 승인되면 앱에서 바로 코드를 받아 입장할 수 있어요.</p>' +

      '<section class="card vf-card">' +
        '<div class="vf-card-h"><b>1. 어느 단지인가요?</b></div>' +
        '<div class="vf-code-row">' +
          '<input id="vfCode" class="inp inp-code" maxlength="6" value="' + esc(code) + '" placeholder="예) JH3156" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="단지 코드 6자리">' +
          '<button type="button" class="btn btn-soft btn-sm" data-act="vf-resolve" id="vfResolve">단지 확인</button>' +
        '</div>' +
        '<div class="vf-known" id="vfKnown">' + vfKnownHtml() + '</div>' +
        '<div class="chips chips-inline vf-quick">' +
          '<button type="button" class="chip chip-sm" data-act="vf-pick" data-code="' + esc(PILOT_CODE) + '" id="vfPickPilot">🐯 중흥3구역 제일풍경채 (' + esc(PILOT_CODE) + ')</button>' +
        '</div>' +
      '</section>' +

      '<section class="card vf-card">' +
        '<div class="vf-card-h"><b>2. 거주 형태</b><span>서류와 확인 방법이 달라요</span></div>' +
        '<div class="vf-pills" id="vfTypes">' + vfPill() + '</div>' +
        '<p class="vf-note">' + (S.vfType === '전세·월세'
          ? '📄 <b>전세·월세</b>는 <b>전월세 확인서나 임대차계약서 사본</b>이 꼭 필요해요.'
          : '🏠 <b>자가</b>는 <b>모바일 신분증·등기사항증명서·관리비 고지서</b> 중 하나를 올려 주세요.') + '</p>' +
      '</section>' +

      '<section class="card vf-card">' +
        '<div class="vf-card-h"><b>3. 신청인 정보</b></div>' +
        '<label class="lbl" for="vfName">성명</label>' +
        '<input id="vfName" class="inp" maxlength="20" value="' + esc(S.vfName) + '" placeholder="예) 김기영" autocomplete="name">' +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="vfDong">동</label><input id="vfDong" class="inp inp-num" inputmode="numeric" maxlength="4" value="' + esc(S.vfDong || S.dong) + '" placeholder="101"></div>' +
          '<div class="fld"><label class="lbl" for="vfHo">호수</label><input id="vfHo" class="inp inp-num" inputmode="numeric" maxlength="5" value="' + esc(S.vfHo || S.ho) + '" placeholder="1203"></div>' +
        '</div>' +
        '<label class="lbl" for="vfPhone">연락처 <span class="lbl-sub">(뒷 4자리만 적어도 돼요)</span></label>' +
        '<input id="vfPhone" class="inp" inputmode="tel" maxlength="20" value="' + esc(S.vfPhone) + '" placeholder="010-1234-5678 또는 5678">' +
        '<label class="lbl" for="vfKakao">카톡 ID <span class="lbl-sub">(코드를 카톡으로 받아요' + (S.vfMethod === '카톡' ? ' · 필수' : ' · 선택') + ')</span></label>' +
        '<input id="vfKakao" class="inp" maxlength="30" value="' + esc(S.vfKakao) + '" placeholder="예) kiyoung762" autocomplete="off">' +
        (S.kakaoKey ? '<button type="button" class="linkbtn vf-kakao-login" data-act="vf-kakao-login" id="vfKakaoLogin">💬 카카오 1초 인증으로 채우기</button>' : '') +
      '</section>' +

      '<section class="card vf-card">' +
        '<div class="vf-card-h"><b>4. 인증 방법</b><span>둘 중 하나를 골라 주세요</span></div>' +
        '<div class="vf-pills" id="vfMethods">' + vfMethodPill() + '</div>' +
        '<div class="vf-upload' + (S.vfPhoto ? ' has-file' : '') + '" id="vfUpload">' +
          (S.vfPhoto
            ? '<div class="vf-preview"><img src="' + S.vfPhoto + '" alt="제출한 서류 사진"><span class="vf-preview-tag">' + esc(S.vfDocLabel || docLabel) + '</span></div>' +
              '<div class="vf-preview-btns"><label class="btn btn-soft btn-sm" for="vfFile">다시 올리기</label>' +
              '<button type="button" class="btn btn-soft btn-sm" data-act="vf-photo-clear" id="vfPhotoClear">지우기</button></div>'
            : '<label class="vf-file" for="vfFile" id="vfFileLabel"><span class="vf-file-ico" aria-hidden="true">📷</span>' +
              '<b>' + (needPhoto ? '서류 사진 올리기' : '서류 사진 올리기 (선택)') + '</b>' +
              '<span id="vfFileHint">' + esc(docLabel) + '</span></label>') +
          '<input id="vfFile" type="file" accept="image/*" class="vf-file-input" aria-label="서류 사진 선택">' +
        '</div>' +
        '<p class="vf-privacy" id="vfPrivacy">🔒 ' + esc(privacy) + '</p>' +
        (S.vfMethod === '카톡' && S.vfType === '자가'
          ? '<p class="vf-note">💬 카톡 확인을 고르면 사진 없이도 신청할 수 있어요. 관리사무소가 카톡으로 입주 사실을 확인합니다.</p>'
          : '') +
      '</section>' +

      '<button type="button" class="btn btn-primary btn-block vf-submit" data-act="vf-submit" id="vfSubmit">입주자 코드 신청하기</button>' +
      '<p class="hint vf-foot">신청하면 관리사무소가 단지 자료로 입주 사실을 확인합니다. 허위 신청은 반려되고 기록돼요.</p>' +
      '<button type="button" class="linkbtn vf-foot-link" data-act="verify-kakao" data-kind="ask" id="vfKakaoAsk">💬 카톡으로 코드 문의하기</button>' +
    '</div>';
  }

  /* 신청 카드(입주민 화면) */
  function vfStatusBadge(v) {
    var k = verifyStatusKey(v);
    var txt = v.status || '대기';
    if (k === 'prog') txt = '⏳ 관리자 확인 중';
    else if (k === 'done') txt = '✅ 승인 · 코드 발급';
    else txt = '🚫 반려';
    return '<span class="badge vf-st-' + k + '">' + esc(txt) + '</span>';
  }
  function vfTypeBadge(v) {
    var ico = v.type === '전세·월세' ? '📄' : '🏠';
    return '<span class="badge vf-type' + (v.type === '전세·월세' ? ' is-rent' : '') + '">' + ico + ' ' + esc(v.type || '자가') + '</span>';
  }
  function vfKakaoBadge(v) {
    if (v.kakaoId) return '<span class="badge vf-kakao">💬 카톡확인 요청</span>';
    return '<span class="badge vf-nokakao">💬 카톡 미등록</span>';
  }
  function vfMineCardHtml(v, code) {
    return '<div class="card vf-mine-card st-' + verifyStatusKey(v) + '" data-id="' + esc(v.id) + '">' +
      '<div class="vf-mine-top">' + vfStatusBadge(v) + vfTypeBadge(v) + vfKakaoBadge(v) + '<span class="n-time">' + ago(v.createdAt) + '</span></div>' +
      '<b class="vf-mine-name">' + esc(v.name || '') + ' · ' + esc(v.dong) + '동 ' + esc(v.ho) + '호</b>' +
      '<div class="vf-mine-meta">신청번호 <b>' + esc(v.ticket || '') + '</b>' + (v.docLabel ? ' · ' + esc(v.docLabel) : '') + '</div>' +
      (v.status === '승인'
        ? '<div class="vf-code-box"><span>입주자 코드</span><b id="myCode-' + esc(v.id) + '">' + esc(v.issuedCode || '') + '</b>' +
          '<div class="vf-code-btns">' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="vf-enter" data-id="' + esc(v.id) + '" id="vfEnter-' + esc(v.id) + '">이 코드로 바로 입장</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-act="vf-copy-code" data-id="' + esc(v.id) + '">📋 코드 복사</button>' +
            '<button type="button" class="btn btn-kakao btn-sm" data-act="vf-send-kakao" data-id="' + esc(v.id) + '">💬 카톡으로 받기</button>' +
          '</div></div>'
        : '') +
      (v.status === '반려'
        ? '<p class="vf-reject">반려 사유: ' + esc(v.reason || '관리사무소로 문의해 주세요.') + '</p>' +
          '<button type="button" class="btn btn-soft btn-sm" data-act="verify-new">다시 신청하기</button>'
        : '') +
      (v.status === '대기'
        ? '<p class="vf-wait">관리사무소가 확인 중이에요. 승인되면 이 화면에 코드가 바로 나와요.' + (v.photo ? ' 사진은 승인 즉시 삭제됩니다.' : '') + '</p>'
        : '') +
      (v.status === '승인' || v.status === '반려' ? '<p class="vf-purged">🔒 신분증·계약서 사진은 확인 후 삭제되었습니다.</p>' : '') +
    '</div>';
  }
  function myVerifyHtml() {
    var tickets = myTickets();
    var mine = [];
    var other = [];
    tickets.forEach(function (t) {
      if (t.code === S.code) {
        var v = verifyByTicket(t.ticket);
        if (v) { mine.push(v); return; }
      }
      other.push(t);
    });
    var lookV = null;
    if (S.vfFocus) lookV = verifyByTicket(S.vfFocus);
    if (lookV && mine.indexOf(lookV) < 0) mine.unshift(lookV);
    var found = S.vfLookupResult ? verifyById(S.vfLookupResult) : null;
    return '<div class="vf-page">' +
      '<div class="vf-nav"><button type="button" class="linkbtn" data-act="vf-back" id="vfBack2">← 처음으로</button>' +
        '<span class="vf-nav-tag">🪪 내 신청 결과</span></div>' +
      '<h1 class="vf-h1">내 신청 결과 · 코드 받기</h1>' +
      '<p class="vf-sub">관리사무소가 승인하면 여기에 <b>입주자 코드</b>가 바로 나와요. 코드를 누르면 바로 입장됩니다.</p>' +
      (mine.length
        ? '<section class="vf-list">' + mine.map(function (v) { return vfMineCardHtml(v, S.code); }).join('') + '</section>'
        : '<div class="empty sm vf-empty"><b>아직 신청 내역이 없어요</b><p>아래에서 신청번호나 성명·동·호수로 찾아보세요.</p></div>') +
      (other.length
        ? '<div class="vf-other">' + other.map(function (t) {
          return '<button type="button" class="vf-other-row" data-act="vf-open-ticket" data-code="' + esc(t.code) + '" data-ticket="' + esc(t.ticket) + '">' +
            '<span>🪪 ' + esc(t.ticket) + '</span><span class="vf-other-go">' + esc(t.code) + ' 단지 열기 →</span></button>';
        }).join('') + '</div>'
        : '') +
      '<section class="card vf-card">' +
        '<div class="vf-card-h"><b>다른 신청 찾기</b><span>신청번호 또는 성명 + 동·호수</span></div>' +
        '<label class="lbl" for="vfLookup">신청번호</label>' +
        '<input id="vfLookup" class="inp" maxlength="16" value="' + esc(S.vfLookup) + '" placeholder="예) JH3156-4K9M" autocapitalize="characters" autocomplete="off">' +
        '<div class="vf-or"><span>또는</span></div>' +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="vfLookupName">성명</label><input id="vfLookupName" class="inp" maxlength="20" value="' + esc(S.vfLookupName) + '" placeholder="김기영"></div>' +
        '</div>' +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="vfLookupDong">동</label><input id="vfLookupDong" class="inp inp-num" inputmode="numeric" maxlength="4" value="' + esc(S.vfLookupDong) + '"></div>' +
          '<div class="fld"><label class="lbl" for="vfLookupHo">호수</label><input id="vfLookupHo" class="inp inp-num" inputmode="numeric" maxlength="5" value="' + esc(S.vfLookupHo) + '"></div>' +
        '</div>' +
        '<button type="button" class="btn btn-primary btn-block" data-act="vf-lookup" id="vfLookupBtn">내 신청 찾기</button>' +
        (found ? '<div class="vf-lookup-found">' + vfMineCardHtml(found, S.code) + '</div>' : '') +
        (S.vfLookupSearched && !found ? '<p class="vf-nosearch">그 조건의 신청을 찾지 못했어요. 신청번호와 동·호수를 다시 확인해 주세요.</p>' : '') +
      '</section>' +
      '<section class="vf-help">' +
        '<b>💬 코드를 못 받으셨나요?</b>' +
        '<p>관리사무소 카톡으로 문의하면 바로 확인해 드려요.</p>' +
        '<button type="button" class="btn btn-kakao btn-block" data-act="verify-kakao" data-kind="ticket" id="vfAskAgain">💬 카톡으로 코드 문의하기</button>' +
        '<button type="button" class="btn btn-soft btn-block" data-act="verify-new" id="vfNewApply" style="margin-top:8px">＋ 새로 신청하기 (자가 · 전세·월세)</button>' +
      '</section>' +
    '</div>';
  }


  /* ── 입주민: 공통 머리말 ──────────────────────────────────────── */
  function ctxHtml() {
    if (!S.code) return '';
    var v = (S.dong && S.ho) ? verifyByUnit(S.code, S.dong, S.ho) : null;
    var verified = (v && v.status === '승인')
      ? '<button type="button" class="ctx-verified" data-act="verify-check" title="관리사무소 입주 인증 완료">🪪 인증 ' + esc(v.issuedCode || '') + '</button>'
      : '<button type="button" class="ctx-verify" data-act="verify-new" id="ctxVerifyNew">🪪 입주 인증</button>';
    return '<div class="ctx">' +
      '<div class="ctx-l"><b>' + esc(S.name) + '</b><span>' + esc(S.dong) + '동 ' + esc(S.ho) + '호 · 입주민</span>' + verified + '</div>' +
      '<div class="ctx-r">' +
        '<button type="button" class="ctx-btn" data-act="change-unit">동·호수</button>' +
        '<button type="button" class="ctx-btn" data-act="change-complex">단지 변경</button>' +
      '</div>' +
    '</div>';
  }

  /* ── 입주민: 홈(공지·일정 + 공사 안내 + 공동구매) ──────────────── */
  function noticesSorted() {
    var arr = S.notices.slice().sort(function (a, b) {
      if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
    if (S.noticeCat !== '전체') arr = arr.filter(function (n) { return n.category === S.noticeCat; });
    return arr;
  }
  function noticeCardHtml(n) {
    return '<button type="button" class="notice-card' + (n.pinned ? ' is-pin' : '') + '" data-act="notice-open" data-id="' + esc(n.id) + '">' +
      '<div class="n-top"><span class="tag ' + catClass(n.category) + '">' + esc(n.category) + '</span>' +
        (n.pinned ? '<span class="pin">📌 고정</span>' : '') +
        '<span class="n-time">' + ago(n.createdAt) + '</span></div>' +
      '<b class="n-title">' + esc(n.title) + '</b>' +
      '<p class="n-body">' + esc(excerpt(n.body, 88)) + '</p>' +
    '</button>';
  }
  function renoCardHtml(r, withBtn) {
    var st = renoState(r);
    return '<div class="reno-card">' +
      '<div class="reno-top"><span class="tag rn-' + st.k + '">🔨 ' + st.t + '</span><span class="n-time">' + fmtMD(r.startDate) + ' ~ ' + fmtMD(r.endDate) + '</span></div>' +
      '<b class="reno-title">' + esc(r.dong) + '동 ' + esc(r.ho) + '호 인테리어 공사</b>' +
      '<p class="reno-meta">' + esc(r.kind || '') + ' · ' + esc(r.workTime || '') + '</p>' +
      (r.message ? '<p class="reno-msg">“' + esc(r.message) + '”</p>' : '') +
      (withBtn && r.status === '승인' ? '<button type="button" class="btn btn-sm btn-soft" data-act="reno-notice" data-id="' + esc(r.id) + '">🛗 승강기 안내문 인쇄·저장</button>' : '') +
    '</div>';
  }
  function gbBannerHtml(id) {
    return '<a class="gb-banner" id="' + id + '" href="' + esc(airpassHref()) + '" target="_blank" rel="noopener">' +
      '<span class="gb-ico" aria-hidden="true">🛒</span>' +
      '<span class="gb-txt"><b>우리 단지 공동구매</b><span>환기필터 교체 · 에어컨 분해세척</span></span>' +
      '<span class="gb-go">에어패스 →</span>' +
    '</a>';
  }
  function homeHtml() {
    var list = noticesSorted();
    var chips = ['전체'].concat(NOTICE_CATS).map(function (c) {
      return '<button type="button" class="chip' + (S.noticeCat === c ? ' is-on' : '') + '" data-act="notice-cat" data-cat="' + c + '">' + c + '</button>';
    }).join('');
    var renos = approvedRenos();
    var today = todayStr();
    var greeting = (S.dong && S.ho) ? ('<b>' + esc(S.dong) + '동 ' + esc(S.ho) + '호</b> 입주민님, 안녕하세요') : '안녕하세요';
    return ctxHtml() +
      '<section class="hero">' +
        '<div class="hero-greet">' + greeting + '</div>' +
        '<div class="hero-sub">' + esc(S.name) + (S.units ? ' · ' + S.units.toLocaleString('ko-KR') + '세대' : '') + '</div>' +
        '<button type="button" class="report-big" data-act="report-new" id="btnReport">' +
          '<span class="rb-ico" aria-hidden="true">🚨</span>' +
          '<span class="rb-txt"><b>주민신고</b><span>무단주차·층간소음·흡연·무단투기·긴급 안전</span></span>' +
          '<span class="rb-go">1초 접수 →</span>' +
        '</button>' +
        '<div class="quick-grid">' +
          '<button type="button" class="quick" data-act="complaint-new"><span aria-hidden="true">🛠️</span>민원·하자</button>' +
          '<button type="button" class="quick" data-act="go" data-route="map"><span aria-hidden="true">🗺️</span>도면에 콕</button>' +
          '<button type="button" class="quick" data-act="go" data-route="cars"><span aria-hidden="true">🚗</span>방문차량</button>' +
          '<button type="button" class="quick" data-act="go" data-route="polls"><span aria-hidden="true">🗳️</span>투표하기</button>' +
        '</div>' +
        '<button type="button" class="quick-wide" data-act="go" data-route="trades" id="btnTrades">' +
          '<span class="qw-ico" aria-hidden="true">📊</span>' +
          '<span class="qw-txt"><b>우리 단지 실거래가</b><span>국토부 신고 매매·전세·월세 · 시세 흐름</span></span>' +
          '<span class="qw-go">보기 →</span>' +
        '</button>' +
      '</section>' +

      '<section class="sec">' +
        '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">📢</span><h2>공지·일정</h2><span class="cnt">' + S.notices.length + '</span></div></div>' +
        '<div class="chips chips-scroll" role="tablist" aria-label="공지 분류">' + chips + '</div>' +
        '<div class="list" id="noticeList">' + (list.length ? list.map(noticeCardHtml).join('') : '<div class="empty"><b>아직 공지가 없어요</b><p>관리사무소에서 공지를 올리면 여기에 바로 보여요.</p></div>') + '</div>' +
      '</section>' +

      '<section class="sec">' +
        '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">🔨</span><h2>우리 단지 공사 안내</h2></div>' +
          '<button type="button" class="linkbtn" data-act="go" data-route="complaints" data-sub="reno">공사 신고 →</button></div>' +
        '<div class="list">' + (renos.length ? renos.slice(0, 3).map(function (r) { return renoCardHtml(r, false); }).join('')
          : '<div class="empty"><b>진행 중인 인테리어 공사가 없어요</b><p>공사를 시작한다면 미리 신고해 이웃에게 알려 주세요.</p></div>') + '</div>' +
        (renos.length > 3 ? '<button type="button" class="morebtn" data-act="go" data-route="complaints" data-sub="reno">공사 안내 더 보기 (' + renos.length + ')</button>' : '') +
      '</section>' +

      '<section class="sec">' +
        gbBannerHtml('airpassBanner') +
      '</section>' +

      '<section class="sec sec-last">' +
        '<div class="foot-note">우리 단지 코드 <b>' + esc(S.code) + '</b> · 오늘 ' + fmtYMD(today) + '</div>' +
      '</section>';
  }

  /* ── 입주민: 민원·하자 + 인테리어 공사 ────────────────────────── */
  function complaintCardHtml(c) {
    var isReport = c.type === '신고';
    var statusText = c.status || '접수';
    var plan = c.planId ? planById(c.planId) : null;
    return '<div class="cp-card st-' + statusKey(statusText) + '" data-id="' + esc(c.id) + '">' +
      '<div class="cp-top">' +
        (isReport ? '<span class="bdg bdg-report">🚨 주민신고</span>' : '') +
        (c.urgent ? '<span class="bdg bdg-urgent">긴급</span>' : '') +
        (plan ? '<span class="bdg bdg-pin">🗺 도면 지적</span>' : '') +
        '<span class="badge st-' + statusKey(statusText) + '">' + esc(statusText) + '</span>' +
        '<span class="cp-cat">' + esc(c.category || '') + '</span>' +
        '<span class="n-time">' + ago(c.createdAt) + '</span>' +
      '</div>' +
      '<b class="cp-title">' + esc(c.title) + '</b>' +
      (c.detail ? '<p class="cp-detail">' + esc(c.detail) + '</p>' : '') +
      (plan ? '<div class="cp-loc">🗺 ' + esc(plan.title) + (c.pinLabel ? ' · ' + esc(c.pinLabel) : '') + '</div>' : '') +
      (c.locationNote ? '<div class="cp-loc">📍 ' + esc(c.locationNote) + '</div>' : '') +
      (c.photo ? '<img class="cp-photo" src="' + c.photo + '" alt="신고 사진" loading="lazy">' : '') +
      (c.reply ? '<div class="reply"><b>관리사무소 답변</b><p>' + esc(c.reply) + '</p></div>'
        : (statusText === '접수' ? '<div class="cp-wait">접수 완료 · 관리사무소에서 확인 중입니다</div>' : '')) +
    '</div>';
  }
  function renoMineCardHtml(r) {
    var st = renoState(r);
    return '<div class="reno-card rn-mine">' +
      '<div class="reno-top"><span class="tag rn-' + st.k + '">' + st.t + '</span><span class="n-time">' + fmtMD(r.startDate) + ' ~ ' + fmtMD(r.endDate) + '</span></div>' +
      '<b class="reno-title">' + esc(r.dong) + '동 ' + esc(r.ho) + '호 · ' + esc(r.kind || '') + '</b>' +
      (r.detail ? '<p class="reno-meta">' + esc(r.detail) + '</p>' : '') +
      '<p class="reno-meta">🕘 ' + esc(r.workTime || '') + (r.contact ? ' · ☎ ' + esc(r.contact) : '') + '</p>' +
      (r.adminNote ? '<div class="reply"><b>관리사무소 안내</b><p>' + esc(r.adminNote) + '</p></div>' : '') +
      (r.status === '승인' ? '<button type="button" class="btn btn-sm btn-primary" data-act="reno-notice" data-id="' + esc(r.id) + '">🛗 승강기 부착용 안내문 인쇄·저장</button>' : '') +
    '</div>';
  }
  function complaintsHtml() {
    var seg = '<div class="seg" role="tablist">' +
      '<button type="button" class="seg-btn' + (S.compTab === 'complaint' ? ' is-on' : '') + '" data-act="comp-tab" data-tab="complaint">🛠️ 민원·하자</button>' +
      '<button type="button" class="seg-btn' + (S.compTab === 'reno' ? ' is-on' : '') + '" data-act="comp-tab" data-tab="reno">🔨 인테리어 공사</button>' +
    '</div>';
    if (S.compTab === 'complaint') {
      var mine = myComplaints();
      return ctxHtml() + seg +
        '<div class="act-row">' +
          '<button type="button" class="btn btn-primary" data-act="complaint-new" id="btnComplaintNew">＋ 민원·하자 접수</button>' +
          '<button type="button" class="btn btn-report" data-act="report-new" id="btnReport2">🚨 주민신고</button>' +
        '</div>' +
        '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">📋</span><h2>내 민원·신고</h2><span class="cnt">' + mine.length + '</span></div></div>' +
        '<div class="list">' + (mine.length ? mine.map(complaintCardHtml).join('')
          : '<div class="empty"><b>아직 접수한 민원이 없어요</b><p>고장 난 곳이나 불편한 점을 알려 주세요.<br>관리사무소가 확인하고 처리 상황을 알려 드려요.</p></div>') + '</div>';
    }
    var renos = approvedRenos();
    var mine = S.renovations.filter(function (r) { return r.unitKey === S.unitKey; }).sort(byNew);
    return ctxHtml() + seg +
      '<div class="act-row">' +
        '<button type="button" class="btn btn-primary btn-block" data-act="reno-new" id="btnRenoNew">＋ 🔨 인테리어 공사 신고</button>' +
      '</div>' +
      '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">🏗️</span><h2>우리 단지 공사 안내</h2><span class="cnt">' + renos.length + '</span></div></div>' +
      '<div class="list">' + (renos.length ? renos.map(function (r) { return renoCardHtml(r, true); }).join('')
        : '<div class="empty"><b>진행 중인 공사가 없어요</b><p>인테리어 공사를 시작한다면 미리 신고해 주세요.</p></div>') + '</div>' +
      '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">📝</span><h2>내 공사 신고</h2><span class="cnt">' + mine.length + '</span></div></div>' +
      '<div class="list">' + (mine.length ? mine.map(renoMineCardHtml).join('')
        : '<div class="empty"><b>신고한 공사가 없어요</b><p>공사 기간·작업 시간을 알려 주면 이웃이 미리 대비할 수 있어요.</p></div>') + '</div>';
  }

  /* ── 입주민: 도면·조감도 핀 지적 ──────────────────────────────── */
  function mapBoxHtml(plan, pins, opts) {
    opts = opts || {};
    var labels = (plan.labels || []).map(function (l) {
      return '<span class="map-lbl" style="left:' + l.x + '%;top:' + l.y + '%">' + esc(l.t) + '</span>';
    }).join('');
    var pinsHtml = pins.map(function (c) {
      return '<button type="button" class="map-pin st-' + statusKey(c.status) + '" style="left:' + c.px + '%;top:' + c.py + '%" ' +
        'data-act="' + opts.pinAct + '" data-id="' + esc(c.id) + '" aria-label="' + esc(c.title) + '" title="' + esc(c.title) + '">' + pinEmoji(c) + '</button>';
    }).join('');
    var pend = opts.pending ? '<div class="map-pin is-pending" style="left:' + opts.pending.x + '%;top:' + opts.pending.y + '%">+</div>' : '';
    return '<div class="map-wrap" id="' + opts.wrapId + '" data-plan="' + esc(plan.id) + '">' +
      '<img class="map-img" src="' + plan.src + '" alt="' + esc(plan.title) + ' 도면" draggable="false">' +
      labels + pinsHtml + pend +
    '</div>';
  }
  function mapPlanChips(sel, act) {
    return allPlans().map(function (p) {
      return '<button type="button" class="pchip' + (sel === p.id ? ' is-on' : '') + '" data-act="' + act + '" data-plan="' + esc(p.id) + '">' + esc(p.title) + '</button>';
    }).join('');
  }
  function mapHtml() {
    var plans = allPlans();
    var plan = planById(S.mapPlan) || plans[0];
    var pinsAll = S.complaints.filter(function (c) { return c.planId === plan.id && c.px != null && c.py != null; });
    var pins = pinsAll.filter(function (c) { return S.mapFilter === '전체' || c.status === S.mapFilter; });
    var cnt = { '접수': 0, '처리중': 0, '완료': 0 };
    pinsAll.forEach(function (c) { cnt[c.status || '접수'] = (cnt[c.status || '접수'] || 0) + 1; });
    var filterChips = ['전체', '접수', '처리중', '완료'].map(function (f) {
      return '<button type="button" class="chip chip-sm' + (S.mapFilter === f ? ' is-on' : '') + '" data-act="map-filter" data-f="' + f + '">' + f + '</button>';
    }).join('');
    return ctxHtml() +
      '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">🗺️</span><h2>도면·조감도에 콕 찍어 알려주세요</h2></div></div>' +
      '<p class="map-help">고장 난 곳을 <b>손가락으로 콕</b> 누르면 그 자리에 핀이 생기고, 관리사무소가 바로 확인해요.</p>' +
      '<div class="chips chips-scroll" aria-label="도면 선택">' + mapPlanChips(plan.id, 'plan-select') + '</div>' +
      '<div class="map-tools">' +
        '<button type="button" class="toggle' + (S.mapPins ? ' is-on' : '') + '" data-act="map-toggle-pins" aria-pressed="' + (S.mapPins ? 'true' : 'false') + '" id="btnMapPins">' + (S.mapPins ? '📍 핀 보기 ON' : '📍 핀 보기 OFF') + '</button>' +
        '<div class="chips chips-inline">' + filterChips + '</div>' +
      '</div>' +
      (plan.desc ? '<p class="map-desc">' + esc(plan.desc) + '</p>' : '') +
      mapBoxHtml(plan, S.mapPins ? pins : [], { wrapId: 'mapWrap', pinAct: 'pin-open', pending: (S.pendingPin && S.pendingPin.planId === plan.id) ? S.pendingPin : null }) +
      '<div class="map-legend">' +
        '<span class="lg st-recv"><i></i>접수 ' + (cnt['접수'] || 0) + '</span>' +
        '<span class="lg st-prog"><i></i>처리중 ' + (cnt['처리중'] || 0) + '</span>' +
        '<span class="lg st-done"><i></i>완료 ' + (cnt['완료'] || 0) + '</span>' +
      '</div>' +
      '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">📌</span><h2>이 도면의 지적</h2><span class="cnt">' + pins.length + '</span></div></div>' +
      '<div class="list">' + (pins.length ? pins.slice().sort(byNew).map(function (c) {
        return '<button type="button" class="pin-row st-' + statusKey(c.status) + '" data-act="pin-open" data-id="' + esc(c.id) + '">' +
          '<span class="pin-ico">' + pinEmoji(c) + '</span>' +
          '<span class="pin-txt"><b>' + esc(c.title) + '</b><span>' + esc(c.pinLabel || plan.title) + ' · ' + ago(c.createdAt) + '</span></span>' +
          '<span class="badge st-' + statusKey(c.status) + '">' + esc(c.status || '접수') + '</span>' +
        '</button>';
      }).join('') : '<div class="empty"><b>아직 지적된 곳이 없어요</b><p>도면에서 문제가 있는 곳을 눌러 첫 핀을 남겨 보세요.</p></div>') + '</div>';
  }

  /* ── 입주민: 방문차량 ─────────────────────────────────────────── */
  function carsHtml() {
    var today = todayStr();
    var mine = S.visitors.filter(function (v) { return v.unitKey === S.unitKey && v.date >= addDays(today, -1); })
      .sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0); });
    var purposes = CAR_PURPOSES.map(function (p, i) {
      return '<button type="button" class="chip' + (i === 0 ? ' is-on' : '') + '" data-chip="' + esc(p) + '">' + esc(p) + '</button>';
    }).join('');
    return ctxHtml() +
      '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">🚗</span><h2>방문차량 등록</h2></div></div>' +
      '<p class="map-help">차량번호·방문일·사유만 넣으면 <b>10초면 끝</b>나요. 관리사무소가 입차·출차를 확인해요.</p>' +
      '<div class="card car-form">' +
        '<label class="lbl" for="carPlate">차량번호</label>' +
        '<input id="carPlate" class="inp inp-plate" maxlength="12" placeholder="예) 12가 3456" autocomplete="off" spellcheck="false" aria-label="차량번호">' +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="carDate">방문일</label><input id="carDate" type="date" class="inp" value="' + today + '" min="' + addDays(today, -1) + '"></div>' +
        '</div>' +
        '<div class="lbl">방문 사유</div>' +
        '<div class="chips" data-chips data-target="carPurpose">' + purposes + '</div>' +
        '<input type="hidden" id="carPurpose" value="' + CAR_PURPOSES[0] + '">' +
        '<button type="button" class="btn btn-primary btn-block" data-act="car-register" id="btnCarRegister">등록하기</button>' +
      '</div>' +
      '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">🅿️</span><h2>내가 등록한 차량</h2><span class="cnt">' + mine.length + '</span></div></div>' +
      '<div class="list">' + (mine.length ? mine.map(function (v) {
        var sk = v.status === '입차' ? 'prog' : (v.status === '출차' ? 'done' : 'recv');
        return '<div class="car-card st-' + sk + '">' +
          '<div class="car-top"><b class="car-plate">' + esc(v.plate) + '</b><span class="badge st-' + sk + '">' + esc(v.status || '예약') + '</span></div>' +
          '<div class="car-meta">' + (v.date === today ? '오늘' : fmtMD(v.date)) + ' · ' + esc(v.purpose || '방문') + (v.memo ? ' · ' + esc(v.memo) : '') + '</div>' +
          (v.status === '예약' ? '<button type="button" class="linkbtn" data-act="car-cancel" data-id="' + esc(v.id) + '">등록 취소</button>' : '') +
        '</div>';
      }).join('') : '<div class="empty"><b>등록한 방문차량이 없어요</b><p>손님이나 배달 차량이 온다면 미리 등록해 주세요.</p></div>') + '</div>';
  }

  /* ── 입주민: 투표 ─────────────────────────────────────────────── */
  function pollCardHtml(p) {
    var st = pollStats(p);
    var open = p.status === 'open';
    var myOpt = st.my ? st.my.optionId : null;
    var chosen = S.pollChoice[p.id] || null;
    var unitCount = S.units || 0;
    var turnPct = unitCount ? Math.round((st.voters / unitCount) * 1000) / 10 : 0;
    var opts = (p.options || []).map(function (o) {
      var n = st.optCount[o.id] || 0;
      var pct = st.total ? Math.round((n / st.total) * 100) : 0;
      var on = myOpt ? (myOpt === o.id) : (chosen === o.id);
      return '<button type="button" class="opt' + (on ? ' is-on' : '') + (myOpt === o.id ? ' is-mine' : '') + '" data-act="poll-choose" data-poll="' + esc(p.id) + '" data-opt="' + esc(o.id) + '"' + (myOpt || !open ? ' disabled' : '') + ' aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="opt-row"><span class="opt-radio" aria-hidden="true"></span><span class="opt-txt">' + esc(o.text) + '</span>' +
          '<b class="opt-cnt">' + n + '표 · ' + pct + '%</b></span>' +
        '<span class="opt-bar"><i style="width:' + pct + '%"></i></span>' +
      '</button>';
    }).join('');
    var foot;
    if (!open) foot = '<span class="poll-done is-closed">마감된 투표</span>';
    else if (myOpt) foot = '<span class="poll-done">✅ 투표 완료 — 참여해 주셔서 감사합니다</span>';
    else foot = '<button type="button" class="btn btn-primary btn-sm" data-act="poll-vote" data-poll="' + esc(p.id) + '">투표하기</button>';
    return '<div class="poll-card" data-poll="' + esc(p.id) + '">' +
      '<div class="poll-top"><span class="tag ' + (open ? 'c-green' : 'c-gray') + '">' + (open ? '진행 중' : '마감') + '</span>' +
        (p.closesAt ? '<span class="n-time">' + (open ? ddayTxt(p.closesAt) + ' 마감 · ' : '') + fmtMD(p.closesAt) + (open ? '' : ' 마감') + '</span>' : '') + '</div>' +
      '<b class="poll-title">' + esc(p.title) + '</b>' +
      (p.desc ? '<p class="poll-desc">' + esc(p.desc) + '</p>' : '') +
      '<div class="opts">' + opts + '</div>' +
      '<div class="poll-foot">' + foot + '<span class="poll-turn">' + st.voters + '세대 참여' + (unitCount ? ' · ' + turnPct + '%' : '') + '</span></div>' +
    '</div>';
  }
  function pollsHtml() {
    var open = S.polls.filter(function (p) { return p.status === 'open'; }).sort(byNew);
    var closed = S.polls.filter(function (p) { return p.status !== 'open'; }).sort(byNew);
    return ctxHtml() +
      '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">🗳️</span><h2>진행 중인 투표</h2><span class="cnt">' + open.length + '</span></div></div>' +
      '<p class="map-help">1세대 1표 · 한 번 투표하면 바꿀 수 없어요. 결과는 실시간으로 반영됩니다.</p>' +
      '<div class="list">' + (open.length ? open.map(pollCardHtml).join('') : '<div class="empty"><b>진행 중인 투표가 없어요</b><p>관리사무소에서 투표를 열면 여기에 보여요.</p></div>') + '</div>' +
      (closed.length ? '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">📊</span><h2>마감된 투표</h2><span class="cnt">' + closed.length + '</span></div></div>' +
        '<div class="list">' + closed.map(pollCardHtml).join('') + '</div>' : '');
  }

  /* ── 입주민: 📊 우리 단지 실거래가 ────────────────────────────── */
  function tradeAreaKey(t) { return Math.floor(Number(t.area) || 0); }
  function tradePyeong(a) { return Math.round((Number(a) || 0) / 3.3058 * 10) / 10; }
  function fmtArea(a) { var n = Number(a) || 0; return String(Math.round(n * 100) / 100); }
  function manwonShort(n) {
    n = Math.round(Number(n) || 0);
    if (n >= 10000) { var eok = Math.floor(n / 10000), rest = n % 10000; return eok + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '만' : ''); }
    return n.toLocaleString('ko-KR') + '만';
  }
  function manwonTxt(n) { return manwonShort(n) + '원'; }
  function tradePriceTxt(t) {
    if (t.kind === '월세') return manwonShort(t.price) + ' / 월 ' + manwonTxt(t.rent);
    return manwonTxt(t.price);
  }
  function tradeKindCls(k) { return k === '매매' ? 'tr-k-buy' : (k === '전세' ? 'tr-k-jeon' : 'tr-k-wol'); }
  function tradeAreaKeys() {
    var set = {};
    S.trades.forEach(function (t) { var k = tradeAreaKey(t); if (k > 0) set[k] = true; });
    return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
  }
  function tradeKindMatches(t) { return S.trKind === '전체' || t.kind === S.trKind; }
  function tradeAreaMatches(t) { return S.trArea === '전체' || String(tradeAreaKey(t)) === String(S.trArea); }
  function tradesSorted(list) {
    return list.slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || '')) || (Number(b.floor) || 0) - (Number(a.floor) || 0);
    });
  }
  function tradeStats(list) {
    var cutoff = addDays(todayStr(), -90), winTxt = '최근 90일';
    var recent = list.filter(function (t) { return String(t.date || '') >= cutoff; });
    if (!recent.length && list.length) {
      var latest = list.map(function (t) { return String(t.date || ''); }).sort().pop();
      cutoff = addDays(latest, -90); winTxt = '최근 거래 90일';
      recent = list.filter(function (t) { return String(t.date || '') >= cutoff; });
    }
    function avgOf(kind) {
      var a = recent.filter(function (t) { return t.kind === kind; });
      if (!a.length) return null;
      var sum = 0, max = 0;
      a.forEach(function (t) { var p = Number(t.price) || 0; sum += p; if (p > max) max = p; });
      return { n: a.length, avg: Math.round(sum / a.length), max: max };
    }
    var buy = avgOf('매매'), jeon = avgOf('전세'), wol = avgOf('월세');
    var ratio = (buy && jeon && buy.avg > 0) ? Math.round(jeon.avg / buy.avg * 1000) / 10 : null;
    return { buy: buy, jeon: jeon, wol: wol, ratio: ratio, total: recent.length, winTxt: winTxt };
  }
  function tradeChartHtml(list) {
    if (!list.length) return '';
    var latest = list.map(function (t) { return String(t.date || ''); }).sort().pop();
    var m = /^(\d{4})-(\d{2})/.exec(latest || ''); if (!m) return '';
    var yrs = Number(m[1]), mos = Number(m[2]), months = [];
    for (var i = 5; i >= 0; i--) { var d = new Date(yrs, mos - 1 - i, 1); months.push(d.getFullYear() + '-' + pad2(d.getMonth() + 1)); }
    var series = months.map(function (ym) {
      var inM = list.filter(function (t) { return String(t.date || '').slice(0, 7) === ym; });
      function av(k) { var x = inM.filter(function (t) { return t.kind === k; }); if (!x.length) return 0; return Math.round(x.reduce(function (s, t) { return s + (Number(t.price) || 0); }, 0) / x.length); }
      return { ym: ym, buy: av('매매'), jeon: av('전세') };
    });
    var maxV = 0; series.forEach(function (s) { maxV = Math.max(maxV, s.buy, s.jeon); });
    if (!maxV) return '';
    var W = 360, H = 190, L = 44, R = 10, T = 18, B = 30, plotW = W - L - R, plotH = H - T - B, base = H - B;
    function eokTxt(v) { var e = v / 10000; return (e >= 10 ? Math.round(e) : Math.round(e * 10) / 10) + '억'; }
    var g = '';
    for (var k = 0; k <= 2; k++) {
      var yy = base - plotH * (k / 2);
      g += '<line x1="' + L + '" y1="' + yy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + yy.toFixed(1) + '" stroke="#E1E7EF" stroke-width="1"/>' +
        '<text x="' + (L - 5) + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="end" font-size="9" font-weight="700" fill="#8A97A8">' + (k === 0 ? '0' : eokTxt(maxV * k / 2)) + '</text>';
    }
    var slot = plotW / series.length, barW = Math.min(16, slot * 0.26);
    series.forEach(function (s, idx) {
      var cx = L + slot * (idx + 0.5), lbl = Number(s.ym.slice(5)) + '월';
      g += '<text x="' + cx.toFixed(1) + '" y="' + (base + 16) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#566579">' + lbl + '</text>';
      var bar = function (v, x, color) {
        if (!v) return '';
        var h = Math.max(2, plotH * v / maxV), y = base - h;
        return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + color + '"><title>' + lbl + ' ' + eokTxt(v) + '</title></rect>';
      };
      g += bar(s.buy, cx - barW - 1, '#0E2A47');
      g += bar(s.jeon, cx + 1, '#0E8F7E');
    });
    return '<div class="tr-chart-card" id="trChart">' +
      '<div class="tr-chart-head"><b>📈 월별 평균 가격 흐름</b>' +
        '<span class="tr-legend"><i class="lg-buy"></i>매매 <i class="lg-jeon"></i>전세</span></div>' +
      '<svg class="tr-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 6개월 월별 평균 매매·전세 가격 막대그래프">' + g + '</svg>' +
      '<p class="tr-chart-note">최근 6개월 월평균 · 거래가 없는 달은 비어 있어요 · 전세는 월세 없는 순수 전세 계약 기준</p>' +
    '</div>';
  }
  function tradeRowHtml(t) {
    return '<div class="tr-row" data-id="' + esc(t.id || '') + '">' +
      '<span class="tr-kind ' + tradeKindCls(t.kind) + '">' + esc(t.kind) + '</span>' +
      '<div class="tr-mid"><b>' + fmtArea(t.area) + '㎡ · ' + esc(t.floor) + '층' + (t.block ? ' · ' + esc(t.block) : '') + '</b>' +
        '<span>' + fmtYMD(t.date) + ' · 전용 ' + tradePyeong(t.area) + '평</span></div>' +
      '<b class="tr-price">' + tradePriceTxt(t) + '</b>' +
    '</div>';
  }
  function trKpiHtml(label, value, sub, extraCls) {
    return '<div class="tr-kpi' + (extraCls ? ' ' + extraCls : '') + '">' +
      '<div class="tr-kpi-t">' + label + '</div>' +
      '<div class="tr-kpi-n">' + value + '</div>' +
      '<div class="tr-kpi-s">' + sub + '</div></div>';
  }
  function tradesHtml() {
    var areaList = S.trades.filter(tradeAreaMatches);
    var st = tradeStats(areaList);
    var filtered = tradesSorted(areaList.filter(tradeKindMatches));
    var scopeTxt = (S.trArea === '전체' ? '전체 평형' : '전용 ' + S.trArea + '㎡');
    var kindChips = ['전체'].concat(TRADE_KINDS).map(function (k) {
      return '<button type="button" class="chip' + (S.trKind === k ? ' is-on' : '') + '" data-act="tr-kind" data-k="' + k + '" aria-pressed="' + (S.trKind === k ? 'true' : 'false') + '">' + k + '</button>';
    }).join('');
    var areaChips = ['전체'].concat(tradeAreaKeys().map(String)).map(function (a) {
      var on = String(S.trArea) === a;
      return '<button type="button" class="chip' + (on ? ' is-on' : '') + '" data-act="tr-area" data-a="' + a + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + (a === '전체' ? '전체 평형' : '전용 ' + a + '㎡') + '</button>';
    }).join('');
    var kpis =
      trKpiHtml('최근 매매 평균', st.buy ? manwonTxt(st.buy.avg) : '—', st.buy ? '최고 ' + manwonTxt(st.buy.max) + ' · ' + st.buy.n + '건' : '최근 거래 없음', 'tr-kpi-buy') +
      trKpiHtml('최근 전세 평균', st.jeon ? manwonTxt(st.jeon.avg) : '—', st.jeon ? '최고 ' + manwonTxt(st.jeon.max) + ' · ' + st.jeon.n + '건' : '최근 거래 없음', 'tr-kpi-jeon') +
      trKpiHtml('전세가율', st.ratio != null ? st.ratio + '%' : '—', '전세 평균 ÷ 매매 평균', 'tr-kpi-ratio') +
      trKpiHtml('최근 거래 건수', st.total + '건', st.winTxt + ' · 매매 ' + (st.buy ? st.buy.n : 0) + ' · 전세 ' + (st.jeon ? st.jeon.n : 0) + ' · 월세 ' + (st.wol ? st.wol.n : 0), 'tr-kpi-cnt');
    var shown = filtered.slice(0, 50);
    return ctxHtml() +
      '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">📊</span><h2>우리 단지 실거래가</h2><span class="cnt" id="trTotalCnt">' + S.trades.length + '</span></div></div>' +
      '<p class="map-help">국토교통부 실거래가 공개시스템에 <b>실제 신고된</b> 우리 단지 매매·전세·월세 거래입니다. 관리사무소가 확인해 올린 자료이며, 원본은 아래 공식 사이트에서 언제든 확인할 수 있어요.</p>' +
      '<div class="tr-filter-lbl">거래 유형</div>' +
      '<div class="chips chips-scroll tr-chips" id="trKindChips" role="group" aria-label="거래 유형 필터">' + kindChips + '</div>' +
      '<div class="tr-filter-lbl">전용면적</div>' +
      '<div class="chips chips-scroll tr-chips" id="trAreaChips" role="group" aria-label="전용면적 필터">' + areaChips + '</div>' +
      '<div class="tr-kpi-scope" id="trKpiScope">' + scopeTxt + ' 기준 · ' + st.winTxt + ' 요약</div>' +
      '<div class="tr-kpi-grid" id="trKpis">' + kpis + '</div>' +
      tradeChartHtml(areaList) +
      '<div class="sec-head"><div class="sec-t"><span aria-hidden="true">📋</span><h2>실거래 내역</h2><span class="cnt" id="trCount">' + filtered.length + '</span></div></div>' +
      '<div class="list" id="trList">' + (shown.length ? shown.map(tradeRowHtml).join('') :
        '<div class="empty"><b>조건에 맞는 실거래가 없어요</b><p>다른 거래 유형이나 전용면적을 골라 보세요.<br>관리사무소에서 새 실거래를 등록하면 여기에 바로 보여요.</p></div>') + '</div>' +
      (filtered.length > shown.length ? '<p class="tr-more-note">최근 ' + shown.length + '건 표시 · 전체 ' + filtered.length + '건 (유형·면적을 고르면 더 볼 수 있어요)</p>' : '') +
      '<div class="tr-src">🏛️ ' + TRADE_SOURCE_NOTE + '</div>' +
      '<a class="btn btn-soft btn-block tr-official" id="trOfficialLink" href="' + TRADE_OFFICIAL_URL + '" target="_blank" rel="noopener">🏛️ 국토부 실거래가 공개시스템(rt.molit.go.kr)에서 바로 보기</a>';
  }

  /* ── 입주민 화면 렌더 ─────────────────────────────────────────── */
  function tabsHtml() {
    var tabs = [['home', '🏠', '홈'], ['complaints', '🛠️', '민원'], ['map', '🗺️', '도면'], ['cars', '🚗', '차량'], ['polls', '🗳️', '투표'], ['trades', '📊', '실거래']];
    return tabs.map(function (t) {
      return '<button type="button" class="tab' + (S.route === t[0] ? ' is-on' : '') + '" data-act="go" data-route="' + t[0] + '">' +
        '<span class="tab-ico" aria-hidden="true">' + t[1] + '</span><span>' + t[2] + '</span></button>';
    }).join('');
  }
  function residentHtml() {
    if (S.route === 'verify') return verifyFormHtml();
    if (S.route === 'myverify') return myVerifyHtml();
    if (S.route === 'onboarding' || !S.code) return onboardingHtml();
    if (S.route === 'unit' || !S.dong || !S.ho) return unitHtml();
    if (S.route === 'trades') return tradesHtml();
    if (S.route === 'complaints') return complaintsHtml();
    if (S.route === 'map') return mapHtml();
    if (S.route === 'cars') return carsHtml();
    if (S.route === 'polls') return pollsHtml();
    return homeHtml();
  }

  /* ══════════════════════════════════════════════════════════════
     관리자 모드 (관리사무소·동대표)
     ══════════════════════════════════════════════════════════════ */
  function openComplaints() { return S.complaints.filter(function (c) { return c.status !== '완료'; }); }
  function kpis() {
    var today = todayStr();
    var open = openComplaints();
    var recv = open.filter(function (c) { return c.status === '접수' || !c.status; }).length;
    var prog = open.filter(function (c) { return c.status === '처리중'; }).length;
    var urgentOpen = open.filter(function (c) { return c.type === '신고' && c.urgent; }).length;
    var reportOpen = open.filter(function (c) { return c.type === '신고'; }).length;
    var reportRecv = S.complaints.filter(function (c) { return c.type === '신고' && (c.status === '접수' || !c.status); }).length;
    var minwonOpen = open.filter(function (c) { return c.type !== '신고'; }).length;
    var minwonRecv = S.complaints.filter(function (c) { return c.type !== '신고' && (c.status === '접수' || !c.status); }).length;
    var pinOpen = open.filter(function (c) { return c.planId && c.px != null; }).length;
    var carsToday = S.visitors.filter(function (v) { return v.date === today; });
    var carsIn = carsToday.filter(function (v) { return v.status === '입차'; }).length;
    var carsRes = carsToday.filter(function (v) { return v.status === '예약' || !v.status; }).length;
    var openPolls = S.polls.filter(function (p) { return p.status === 'open'; });
    var pollVoters = 0;
    openPolls.forEach(function (p) { pollVoters += pollStats(p).voters; });
    var need = S.checks.filter(checkNeed);
    var over = need.filter(function (c) { return c.status !== '이상' && daysFromToday(c.nextDate) < 0; }).length;
    var bad = S.checks.filter(function (c) { return c.status === '이상'; }).length;
    var renoWait = S.renovations.filter(function (r) { return r.status === '신청'; }).length;
    var vfWait = S.verifications.filter(function (v) { return (v.status || '대기') === '대기'; }).length;
    var vfDone = S.verifications.filter(function (v) { return v.status === '승인'; }).length;
    return { open: open.length, recv: recv, prog: prog, urgentOpen: urgentOpen, reportOpen: reportOpen, reportRecv: reportRecv, minwonOpen: minwonOpen, minwonRecv: minwonRecv, pinOpen: pinOpen, carsToday: carsToday.length, carsIn: carsIn, carsRes: carsRes, openPolls: openPolls.length, pollVoters: pollVoters, need: need.length, over: over, bad: bad, renoWait: renoWait, vfWait: vfWait, vfDone: vfDone, carsTodayList: carsToday };
  }

  /* ⚡ 지금 바로 처리할 일 — 새 주민신고·신규 민원·도면핀·승인 대기 공사 */
  function actionQueue() {
    var items = [];
    S.verifications.forEach(function (v) {
      if ((v.status || '대기') !== '대기') return;
      items.push({ kind: 'verify', v: v, pri: -2, t: v.createdAt || 0 });
    });
    S.complaints.forEach(function (c) {
      var st = c.status || '접수';
      if (st === '완료') return;
      if (st === '접수') items.push({ kind: 'complaint', c: c, pri: (c.type === '신고' ? 0 : 2) + (c.urgent ? -3 : 0), t: c.createdAt || 0 });
      else if (c.planId && c.px != null) items.push({ kind: 'complaint', c: c, pri: 4, t: c.updatedAt || c.createdAt || 0 });
    });
    S.renovations.forEach(function (r) {
      if (r.status === '신청') items.push({ kind: 'reno', r: r, pri: 1, t: r.createdAt || 0 });
    });
    items.sort(function (a, b) { return (a.pri - b.pri) || (b.t - a.t); });
    return items.slice(0, 6);
  }
  function queueItemHtml(it) {
    if (it.kind === 'verify') {
      var v = it.v;
      return '<div class="aq-item" data-kind="verify" data-id="' + esc(v.id) + '">' +
        '<div class="aq-item-main">' +
          '<div class="aq-item-top"><span class="tag vf-tag-wait">🪪 입주 승인 대기</span>' + vfTypeBadge(v) + (v.kakaoId ? '<span class="bdg bdg-kakao">💬 카톡확인</span>' : '') +
            '<span class="ad-unit">' + esc(v.dong) + '동 ' + esc(v.ho) + '호</span><span class="n-time">' + ago(v.createdAt) + '</span></div>' +
          '<b>' + esc(v.name || '') + ' · ' + esc(v.docLabel || '서류') + '</b>' +
          '<span class="aq-item-meta">신청번호 ' + esc(v.ticket || '') + (v.photo ? ' · 📷 사진 첨부' : ' · 사진 없음') + '</span>' +
        '</div>' +
        '<div class="aq-item-btns">' +
          (v.photo ? '<button type="button" class="btn btn-xs btn-soft" data-act="vf-photo" data-id="' + esc(v.id) + '">사진</button>' : '') +
          '<button type="button" class="btn btn-xs btn-ok" data-act="adm-vf-approve" data-id="' + esc(v.id) + '">승인·발급</button>' +
          '<button type="button" class="btn btn-xs btn-soft" data-act="adm-vf-reject" data-id="' + esc(v.id) + '">반려</button>' +
        '</div>' +
      '</div>';
    }
    if (it.kind === 'reno') {
      var r = it.r;
      return '<div class="aq-item" data-kind="reno" data-id="' + esc(r.id) + '">' +
        '<div class="aq-item-main">' +
          '<div class="aq-item-top"><span class="tag rn-wait">🔨 공사 승인 대기</span><span class="ad-unit">' + esc(r.dong) + '동 ' + esc(r.ho) + '호</span><span class="n-time">' + ago(r.createdAt) + '</span></div>' +
          '<b>' + esc(r.kind || '인테리어 공사') + ' · ' + fmtMD(r.startDate) + '~' + fmtMD(r.endDate) + '</b>' +
          '<span class="aq-item-meta">' + esc(r.detail || r.message || '') + '</span>' +
        '</div>' +
        '<div class="aq-item-btns">' +
          '<button type="button" class="btn btn-xs btn-ok" data-act="adm-reno-status" data-id="' + esc(r.id) + '" data-status="승인">승인</button>' +
          '<button type="button" class="btn btn-xs btn-soft" data-act="adm-reno-status" data-id="' + esc(r.id) + '" data-status="반려">반려</button>' +
        '</div>' +
      '</div>';
    }
    var c = it.c; var st = c.status || '접수';
    var badges = (c.type === '신고' ? '<span class="bdg bdg-report">🚨 주민신고</span>' : '<span class="bdg bdg-minwon">🛠 민원</span>') +
      (c.urgent ? '<span class="bdg bdg-urgent">긴급</span>' : '') + (c.planId ? '<span class="bdg bdg-pin">🗺 도면핀</span>' : '') +
      '<span class="badge st-' + statusKey(st) + '">' + esc(st) + '</span>';
    return '<div class="aq-item" data-kind="complaint" data-id="' + esc(c.id) + '">' +
      '<div class="aq-item-main">' +
        '<div class="aq-item-top">' + badges + '<span class="ad-unit">' + (c.anonymous ? '익명' : esc(c.dong) + '동 ' + esc(c.ho) + '호') + '</span><span class="n-time">' + ago(c.createdAt) + '</span></div>' +
        '<b>' + esc(c.title) + '</b>' +
        '<span class="aq-item-meta">' + esc(excerpt(c.locationNote || c.pinLabel || c.detail || c.category || '', 46)) + '</span>' +
      '</div>' +
      '<div class="aq-item-btns">' +
        (st !== '처리중' ? '<button type="button" class="btn btn-xs btn-warn" data-act="adm-comp-status" data-id="' + esc(c.id) + '" data-status="처리중">처리중</button>' : '') +
        '<button type="button" class="btn btn-xs btn-ok" data-act="adm-comp-status" data-id="' + esc(c.id) + '" data-status="완료">완료</button>' +
        (c.planId ? '<button type="button" class="btn btn-xs btn-soft" data-act="adm-pin-open" data-id="' + esc(c.id) + '">답변</button>' : '') +
      '</div>' +
    '</div>';
  }
  function mapSummaryHtml() {
    var plans = allPlans();
    var today = todayStr();
    var rows = plans.map(function (p) {
      var all = S.complaints.filter(function (c) { return c.planId === p.id && c.px != null && c.py != null; });
      var n = { '접수': 0, '처리중': 0, '완료': 0 };
      all.forEach(function (c) { var k = c.status || '접수'; n[k] = (n[k] || 0) + 1; });
      return '<button type="button" class="ms-row" data-act="adm-goto" data-tab="map" data-plan="' + esc(p.id) + '" data-plan-title="' + esc(p.title) + '">' +
        '<span class="ms-thumb"><img src="' + p.src + '" alt=""></span>' +
        '<span class="ms-txt"><b>' + esc(p.title) + '</b><span>접수 ' + n['접수'] + ' · 처리중 ' + n['처리중'] + ' · 완료 ' + n['완료'] + '</span></span>' +
        '<span class="ms-cnts"><span class="ms-cnt st-recv">접수 ' + n['접수'] + '</span><span class="ms-cnt st-prog">처리중 ' + n['처리중'] + '</span><span class="ms-cnt st-done">완료 ' + n['완료'] + '</span></span>' +
        '<span class="ms-go">지도 열기 →</span>' +
      '</button>';
    }).join('');
    return '<div class="map-sum">' + rows + '</div>';
  }

  /* 소장님 한눈에 보기 — 관리자 모드 첫 화면 */
  function dashHtml() {
    var k = kpis();
    var q = actionQueue();
    var need = S.checks.filter(checkNeed).slice(0, 5);
    var openPolls = S.polls.filter(function (p) { return p.status === 'open'; });
    return '<div class="adm-sec-head"><h3>👀 소장님 한눈에 보기</h3><span class="adm-sub">' + fmtYMD(todayStr()) + ' · 카드를 누르면 해당 항목으로 바로 이동해요</span></div>' +
      '<div class="kpi-grid">' +
        '<button type="button" class="kpi kpi-verify' + (k.vfWait ? ' kpi-warn' : '') + '" data-act="adm-goto" data-tab="verify" data-f="대기" id="kpiVerify"><span class="kpi-ico">🪪</span><div class="kpi-t">입주 승인 대기</div><div class="kpi-n" id="kpiVerifyN">' + k.vfWait + '</div>' +
          '<div class="kpi-s">승인 ' + k.vfDone + '건 · 자가/전세·월세</div></button>' +
        '<button type="button" class="kpi kpi-report" data-act="adm-goto" data-tab="complaints" data-type="신고" data-status="미처리" id="kpiReport"><span class="kpi-ico">🚨</span><div class="kpi-t">미처리 주민신고</div><div class="kpi-n" id="kpiReportN">' + k.reportRecv + '</div>' +
          '<div class="kpi-s">' + (k.urgentOpen ? '긴급 ' + k.urgentOpen + '건 · ' : '') + '신고 전체 ' + k.reportOpen + '건</div></button>' +
        '<button type="button" class="kpi" data-act="adm-goto" data-tab="complaints" data-type="민원" data-status="미처리" id="kpiMinwon"><span class="kpi-ico">🛠️</span><div class="kpi-t">대기 민원·도면핀</div><div class="kpi-n" id="kpiMinwonN">' + k.minwonOpen + '</div>' +
          '<div class="kpi-s">접수 ' + k.minwonRecv + ' · 도면핀 ' + k.pinOpen + '</div></button>' +
        '<button type="button" class="kpi' + (k.renoWait ? ' kpi-warn' : ' ') + '" data-act="adm-goto" data-tab="reno" data-f="신청" id="kpiReno"><span class="kpi-ico">🔨</span><div class="kpi-t">공사 승인대기</div><div class="kpi-n" id="kpiRenoN">' + k.renoWait + '</div>' +
          '<div class="kpi-s">승인하면 입주민 화면에 게시</div></button>' +
        '<button type="button" class="kpi" data-act="adm-goto" data-tab="cars" data-f="오늘" id="kpiCars"><span class="kpi-ico">🚗</span><div class="kpi-t">오늘 방문차량</div><div class="kpi-n" id="kpiCarsN">' + k.carsToday + '</div>' +
          '<div class="kpi-s">입차중 ' + k.carsIn + ' · 예약 ' + k.carsRes + '</div></button>' +
        '<button type="button" class="kpi' + (k.need ? ' kpi-warn' : ' kpi-green') + '" data-act="adm-goto" data-tab="checks" data-f="점검 필요" id="kpiChecks"><span class="kpi-ico">🔧</span><div class="kpi-t">시설점검 예정</div><div class="kpi-n" id="kpiChecksN">' + k.need + '</div>' +
          '<div class="kpi-s">기한 초과 ' + k.over + ' · 이상 ' + k.bad + '</div></button>' +
      '</div>' +

      '<div class="aq-wrap" id="actionQueue">' +
        '<div class="aq-head"><h3>⚡ 지금 바로 처리할 일</h3><span>입주승인·신고·민원·공사승인 ' + q.length + '건</span></div>' +
        (q.length ? q.map(queueItemHtml).join('') : '<div class="empty sm" style="margin:8px 0 10px"><b>지금 처리할 일이 없어요 👍</b><p>새 신고·민원이 들어오면 여기에 바로 올라와요.</p></div>') +
      '</div>' +

      '<section class="adm-sec">' +
        '<div class="adm-sec-head"><h3>🗺️ 도면·조감도 핀 현황</h3><button type="button" class="linkbtn" data-act="adm-goto" data-tab="map">핀 관제 열기 →</button></div>' +
        mapSummaryHtml() +
      '</section>' +

      '<div class="adm-quick">' +
        '<button type="button" class="aq" data-act="adm-notice-new"><span>＋</span>공지 작성</button>' +
        '<button type="button" class="aq" data-act="adm-poll-new"><span>＋</span>새 투표</button>' +
        '<button type="button" class="aq" data-act="adm-goto" data-tab="map"><span>🗺️</span>도면 추가</button>' +
        '<button type="button" class="aq" data-act="adm-goto" data-tab="trades"><span>📊</span>실거래가</button>' +
        '<button type="button" class="aq" data-act="adm-goto" data-tab="settings"><span>🔑</span>초대 QR</button>' +
      '</div>' +

      '<div class="adm-cols">' +
        '<section class="adm-sec">' +
          '<div class="adm-sec-head"><h3>🔧 점검 임박·이상 항목</h3><button type="button" class="linkbtn" data-act="adm-goto" data-tab="checks">전체 보기 →</button></div>' +
          (need.length ? need.map(function (c) {
            return '<div class="ad-row' + (c.status === '이상' ? ' st-bad' : ' st-over') + '">' +
              '<div class="ad-row-main">' +
                '<div class="ad-row-top"><span class="tag tag-chk">' + esc(c.category || '점검') + '</span>' +
                  '<span class="badge ' + (c.status === '이상' ? 'st-bad' : 'st-over') + '">' + (c.status === '이상' ? '⚠️ 이상' : ddayTxt(c.nextDate)) + '</span>' +
                  '<span class="n-time">' + fmtMD(c.nextDate) + ' 예정</span></div>' +
                '<b>' + esc(c.name) + '</b>' +
              '</div>' +
              '<div class="ad-row-btns"><button type="button" class="btn btn-xs btn-ok" data-act="adm-check-done" data-id="' + esc(c.id) + '" data-result="완료">점검완료</button></div>' +
            '</div>';
          }).join('') : '<div class="empty sm"><b>점검 임박 항목이 없어요</b></div>') +
        '</section>' +

        '<section class="adm-sec">' +
          '<div class="adm-sec-head"><h3>🗳️ 진행 중 투표</h3><button type="button" class="linkbtn" data-act="adm-goto" data-tab="notices" data-sub="poll">투표 관리 →</button></div>' +
          (openPolls.length ? openPolls.map(function (p) {
            var st = pollStats(p); var pct = S.units ? Math.round((st.voters / S.units) * 1000) / 10 : 0;
            return '<div class="ad-row"><div class="ad-row-main"><b>' + esc(p.title) + '</b>' +
              '<div class="ad-poll-bar">' + (p.options || []).map(function (o) {
                var n = st.optCount[o.id] || 0; var w = st.total ? Math.round((n / st.total) * 100) : 0;
                return '<span title="' + esc(o.text) + '"><i style="width:' + w + '%"></i></span>';
              }).join('') + '</div>' +
              '<div class="ad-poll-meta">' + st.voters + '세대 참여 · ' + pct + '%' + (p.closesAt ? ' · ' + ddayTxt(p.closesAt) + ' 마감' : '') + '</div></div></div>';
          }).join('') : '<div class="empty sm"><b>진행 중인 투표가 없어요</b></div>') +
        '</section>' +

        '<section class="adm-sec">' +
          '<div class="adm-sec-head"><h3>🚗 오늘 방문차량</h3><button type="button" class="linkbtn" data-act="adm-goto" data-tab="cars">차량 관제 →</button></div>' +
          (k.carsTodayList.length ? k.carsTodayList.slice(0, 5).map(carRowMini).join('') : '<div class="empty sm"><b>오늘 등록된 방문차량이 없어요</b></div>') +
        '</section>' +
      '</div>';
  }
  function carRowMini(v) {
    var sk = v.status === '입차' ? 'prog' : (v.status === '출차' ? 'done' : 'recv');
    return '<div class="ad-row"><div class="ad-row-main"><b>🚗 ' + esc(v.plate) + '</b>' +
      '<div class="ad-poll-meta">' + esc(v.dong) + '동 ' + esc(v.ho) + '호 · ' + esc(v.purpose || '') + ' · ' + (v.date === todayStr() ? '오늘' : fmtMD(v.date)) + '</div></div>' +
      '<span class="badge st-' + sk + '">' + esc(v.status || '예약') + '</span></div>';
  }

  /* ── 관리자: 민원·신고 보드 ───────────────────────────────────── */
  function admComplaintMatches(c) {
    var st = c.status || '접수';
    if (S.admCompStatus === '미처리') { if (st === '완료') return false; }
    else if (S.admCompStatus !== '전체' && st !== S.admCompStatus) return false;
    if (S.admCompType === '신고' && c.type !== '신고') return false;
    if (S.admCompType === '민원' && c.type === '신고') return false;
    var q = String(S.admCompQ || '').trim().toLowerCase();
    if (q) {
      var hay = [c.title, c.detail, c.category, c.reportType, c.pinLabel, c.locationNote, (c.dong || '') + '동', (c.ho || '') + '호', (c.dong || '') + '-' + (c.ho || '')].join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  }
  function admComplaintCardHtml(c) {
    var sk = statusKey(c.status || '접수');
    var isReport = c.type === '신고';
    var plan = c.planId ? planById(c.planId) : null;
    return '<div class="ac-card st-' + sk + '" data-id="' + esc(c.id) + '">' +
      '<div class="ac-top">' +
        (isReport ? '<span class="bdg bdg-report">🚨 주민신고</span>' : '<span class="bdg bdg-minwon">🛠 민원</span>') +
        (c.urgent ? '<span class="bdg bdg-urgent">긴급</span>' : '') +
        (plan ? '<span class="bdg bdg-pin">🗺 도면 지적</span>' : '') +
        '<span class="badge st-' + sk + '">' + esc(c.status || '접수') + '</span>' +
        '<span class="ac-unit">' + (c.anonymous ? '🙈 익명 신고 (동·호수 비공개)' : esc(c.dong) + '동 ' + esc(c.ho) + '호') + '</span>' +
        '<span class="n-time">' + ago(c.createdAt) + '</span>' +
      '</div>' +
      '<b class="ac-title">' + esc(c.title) + '</b>' +
      (c.reportType ? '<div class="ac-cat">' + esc(c.reportType) + '</div>' : '') +
      (c.detail ? '<p class="ac-detail">' + esc(c.detail) + '</p>' : '') +
      (c.locationNote ? '<div class="cp-loc">📍 ' + esc(c.locationNote) + '</div>' : '') +
      (plan ? '<div class="cp-loc">🗺 ' + esc(plan.title) + ' · ' + esc(c.pinLabel || '위치 메모 없음') + '</div>' : '') +
      (c.photo ? '<button type="button" class="ac-photo-btn" data-act="photo-view" data-id="' + esc(c.id) + '"><img src="' + c.photo + '" alt="신고 사진"></button>' : '') +
      '<div class="ac-fields">' +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="assignee-' + esc(c.id) + '">담당</label><input id="assignee-' + esc(c.id) + '" class="inp inp-sm" value="' + esc(c.assignee || '') + '" placeholder="예: 시설팀"></div>' +
          '<div class="fld"><label class="lbl" for="memo-' + esc(c.id) + '">내부 메모</label><input id="memo-' + esc(c.id) + '" class="inp inp-sm" value="' + esc(c.memo || '') + '" placeholder="관리사무소 내부용"></div>' +
        '</div>' +
        '<label class="lbl" for="reply-' + esc(c.id) + '">관리사무소 공식 답변 <span class="lbl-sub">(입주민 화면에 바로 보여요)</span></label>' +
        '<textarea id="reply-' + esc(c.id) + '" class="inp inp-area" rows="2" placeholder="예: 확인했습니다. 12/20 방문하여 조치하겠습니다.">' + esc(c.reply || '') + '</textarea>' +
        '<div class="ac-actions">' +
          '<button type="button" class="btn btn-sm btn-primary" data-act="adm-comp-reply-save" data-id="' + esc(c.id) + '" id="save-' + esc(c.id) + '">답변 저장</button>' +
          '<span class="ac-stbtns">' +
            ['접수', '처리중', '완료'].map(function (s) {
              return '<button type="button" class="btn btn-sm' + ((c.status || '접수') === s ? ' is-on' : ' btn-soft') + '" data-act="adm-comp-status" data-id="' + esc(c.id) + '" data-status="' + s + '">' + s + '</button>';
            }).join('') +
          '</span>' +
          '<button type="button" class="linkbtn danger" data-act="adm-comp-delete" data-id="' + esc(c.id) + '">삭제</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }
  function admComplaintsListHtml() {
    var arr = S.complaints.filter(admComplaintMatches).sort(byNew);
    if (!arr.length) return '<div class="empty"><b>조건에 맞는 민원·신고가 없어요</b><p>다른 상태·종류를 선택해 보세요.</p></div>';
    return arr.map(admComplaintCardHtml).join('');
  }
  function admComplaintsHtml() {
    function cnt(fn) { return S.complaints.filter(fn).length; }
    var typeChips = [['전체', '전체'], ['신고', '🚨 주민신고 ' + cnt(function (c) { return c.type === '신고'; })], ['민원', '🛠 민원 ' + cnt(function (c) { return c.type !== '신고'; })]].map(function (t) {
      return '<button type="button" class="chip' + (S.admCompType === t[0] ? ' is-on' : '') + '" data-act="adm-comp-type" data-t="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
    var stChips = ['전체', '미처리', '접수', '처리중', '완료'].map(function (s) {
      var n = s === '전체' ? S.complaints.length : cnt(function (c) { return s === '미처리' ? (c.status || '접수') !== '완료' : (c.status || '접수') === s; });
      return '<button type="button" class="chip' + (S.admCompStatus === s ? ' is-on' : '') + '" data-act="adm-comp-filter" data-f="' + s + '">' + s + ' ' + n + '</button>';
    }).join('');
    return '<div class="adm-sec-head"><h3>📋 민원·하자·주민신고 처리 보드</h3><span class="adm-sub">답변과 상태가 입주민 화면에 실시간으로 반영됩니다</span></div>' +
      '<div class="chips chips-scroll">' + typeChips + '</div>' +
      '<div class="filter-row">' +
        '<div class="chips chips-scroll">' + stChips + '</div>' +
        '<input id="admCompSearch" class="inp inp-sm inp-search" placeholder="🔍 제목·동호수·내용 검색" value="' + esc(S.admCompQ) + '">' +
      '</div>' +
      '<div class="list" id="admCompList">' + admComplaintsListHtml() + '</div>';
  }

  /* ── 관리자: 도면 핀 관제 + 도면 등록 ─────────────────────────── */
  function admMapPins(c) { return c.planId === S.admMapPlan && c.px != null && c.py != null && (S.admMapFilter === '전체' || (c.status || '접수') === S.admMapFilter); }
  function admMapHtml() {
    var plans = allPlans();
    var plan = planById(S.admMapPlan) || plans[0];
    var pinsAll = S.complaints.filter(function (c) { return c.planId === plan.id && c.px != null && c.py != null; });
    var pins = pinsAll.filter(admMapPins);
    var cnt = { '접수': 0, '처리중': 0, '완료': 0 };
    pinsAll.forEach(function (c) { cnt[c.status || '접수'] = (cnt[c.status || '접수'] || 0) + 1; });
    var fchips = ['전체', '접수', '처리중', '완료'].map(function (f) {
      return '<button type="button" class="chip chip-sm' + (S.admMapFilter === f ? ' is-on' : '') + '" data-act="adm-map-filter" data-f="' + f + '">' + f + ' ' + (f === '전체' ? pinsAll.length : (cnt[f] || 0)) + '</button>';
    }).join('');
    var custom = S.plans.slice().sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    return '<div class="adm-sec-head"><h3>🗺️ 도면·조감도 핀 관제</h3><span class="adm-sub">핀을 누르면 바로 상태 변경·공식 답변을 남길 수 있어요</span></div>' +
      '<div class="chips chips-scroll">' + mapPlanChips(plan.id, 'adm-plan-select') + '</div>' +
      '<div class="filter-row"><div class="chips chips-inline">' + fchips + '</div>' +
        '<button type="button" class="btn btn-sm btn-primary" data-act="adm-plan-add" id="btnPlanAdd">＋ 도면·조감도 추가</button></div>' +
      (plan.desc ? '<p class="map-desc">' + esc(plan.desc) + '</p>' : '') +
      mapBoxHtml(plan, pins, { wrapId: 'admMapWrap', pinAct: 'adm-pin-open' }) +
      '<div class="map-legend">' +
        '<span class="lg st-recv"><i></i>접수 ' + (cnt['접수'] || 0) + '</span>' +
        '<span class="lg st-prog"><i></i>처리중 ' + (cnt['처리중'] || 0) + '</span>' +
        '<span class="lg st-done"><i></i>완료 ' + (cnt['완료'] || 0) + '</span>' +
      '</div>' +
      '<div class="adm-sec-head" style="margin-top:18px"><h3>📌 이 도면의 핀 (' + pins.length + ')</h3></div>' +
      '<div class="list">' + (pins.length ? pins.slice().sort(byNew).map(function (c) {
        return '<button type="button" class="pin-row st-' + statusKey(c.status) + '" data-act="adm-pin-open" data-id="' + esc(c.id) + '">' +
          '<span class="pin-ico">' + pinEmoji(c) + '</span>' +
          '<span class="pin-txt"><b>' + esc(c.title) + '</b><span>' + (c.anonymous ? '익명 신고' : esc(c.dong) + '동 ' + esc(c.ho) + '호') + ' · ' + esc(c.pinLabel || plan.title) + ' · ' + ago(c.createdAt) + '</span></span>' +
          '<span class="badge st-' + statusKey(c.status) + '">' + esc(c.status || '접수') + '</span>' +
        '</button>';
      }).join('') : '<div class="empty sm"><b>이 도면에 핀이 없어요</b></div>') + '</div>' +
      '<div class="adm-sec-head" style="margin-top:18px"><h3>📁 도면 목록</h3></div>' +
      '<div class="plan-list">' +
        AptSeed.MAPS.map(function (m) {
          return '<div class="plan-row"><span class="plan-thumb"><img src="' + m.src + '" alt=""></span><span class="plan-txt"><b>' + esc(m.title) + '</b><span>' + esc(m.desc) + ' · 기본 제공</span></span></div>';
        }).join('') +
        custom.map(function (p) {
          return '<div class="plan-row"><span class="plan-thumb"><img src="' + p.src + '" alt=""></span><span class="plan-txt"><b>' + esc(p.title) + '</b><span>' + esc(p.desc || '업로드한 도면') + '</span></span>' +
            '<button type="button" class="linkbtn danger" data-act="adm-plan-delete" data-id="' + esc(p.id) + '">삭제</button></div>';
        }).join('') +
      '</div>';
  }

  /* ── 관리자: 공사 신고 승인·관리 ──────────────────────────────── */
  function admRenoHtml() {
    var f = S.admRenoF;
    var arr = S.renovations.filter(function (r) { return f === '전체' || (r.status || '신청') === f; }).sort(byNew);
    var cnt = function (s) { return S.renovations.filter(function (r) { return (r.status || '신청') === s; }).length; };
    var chips = ['전체', '신청', '승인', '반려', '완료'].map(function (s) {
      return '<button type="button" class="chip' + (f === s ? ' is-on' : '') + '" data-act="adm-reno-filter" data-f="' + s + '">' + s + ' ' + (s === '전체' ? S.renovations.length : cnt(s)) + '</button>';
    }).join('');
    return '<div class="adm-sec-head"><h3>🔨 인테리어·세대 공사 신고 관리</h3><span class="adm-sub">승인·게시하면 입주민 화면 공사 안내에 바로 올라갑니다</span></div>' +
      '<div class="chips chips-scroll">' + chips + '</div>' +
      '<div class="list">' + (arr.length ? arr.map(function (r) {
        var st = renoState(r);
        return '<div class="ac-card rn-card rn-' + st.k + '" data-id="' + esc(r.id) + '">' +
          '<div class="ac-top"><span class="tag rn-' + st.k + '">' + st.t + '</span><span class="tag tag-chk">' + esc(r.kind || '기타') + '</span>' +
            '<span class="ac-unit">' + esc(r.dong) + '동 ' + esc(r.ho) + '호</span><span class="n-time">' + fmtMD(r.startDate) + ' ~ ' + fmtMD(r.endDate) + ' · ' + ddayTxt(r.startDate) + '</span></div>' +
          '<b class="ac-title">' + esc(r.dong) + '동 ' + esc(r.ho) + '호 · ' + esc(r.kind || '') + '</b>' +
          (r.detail ? '<p class="ac-detail">' + esc(r.detail) + '</p>' : '') +
          '<div class="cp-loc">🕘 ' + esc(r.workTime || '') + ' · ☎ ' + esc(r.contact || '연락처 없음') + '</div>' +
          (r.message ? '<div class="reno-msg">“' + esc(r.message) + '”</div>' : '') +
          '<div class="ac-fields">' +
            '<label class="lbl" for="renoNote-' + esc(r.id) + '">관리사무소 안내 메모 <span class="lbl-sub">(입주민 화면에 보여요)</span></label>' +
            '<textarea id="renoNote-' + esc(r.id) + '" class="inp inp-area" rows="2" placeholder="예: 엘리베이터 보양 확인. 폐기물은 지정 장소에 배출해 주세요.">' + esc(r.adminNote || '') + '</textarea>' +
            '<div class="ac-actions">' +
              '<button type="button" class="btn btn-sm btn-primary" data-act="adm-reno-status" data-id="' + esc(r.id) + '" data-status="승인" id="renoApprove-' + esc(r.id) + '">✅ 승인·게시</button>' +
              '<button type="button" class="btn btn-sm btn-soft" data-act="adm-reno-status" data-id="' + esc(r.id) + '" data-status="반려">반려</button>' +
              '<button type="button" class="btn btn-sm btn-soft" data-act="adm-reno-status" data-id="' + esc(r.id) + '" data-status="완료">공사 완료</button>' +
              '<button type="button" class="btn btn-sm btn-soft" data-act="reno-notice" data-id="' + esc(r.id) + '">🛗 안내문</button>' +
              '<button type="button" class="linkbtn danger" data-act="adm-reno-delete" data-id="' + esc(r.id) + '">삭제</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('') : '<div class="empty"><b>' + f + ' 공사 신고가 없어요</b></div>') + '</div>';
  }

  /* ── 관리자: 시설·안전 정기점검 ───────────────────────────────── */
  function admChecksHtml() {
    var f = S.admCheckF;
    var arr = S.checks.filter(function (c) {
      if (f === '전체') return true;
      if (f === '점검 필요') return checkNeed(c);
      if (f === '이상') return c.status === '이상';
      return c.status === '완료' && !checkNeed(c);
    }).sort(function (a, b) { return String(a.nextDate || '').localeCompare(String(b.nextDate || '')); });
    var need = S.checks.filter(checkNeed).length;
    var bad = S.checks.filter(function (c) { return c.status === '이상'; }).length;
    var over = S.checks.filter(function (c) { return c.status !== '이상' && daysFromToday(c.nextDate) < 0; }).length;
    var chips = ['전체', '점검 필요', '이상', '완료'].map(function (x) {
      return '<button type="button" class="chip' + (f === x ? ' is-on' : '') + '" data-act="adm-check-filter" data-f="' + x + '">' + x + '</button>';
    }).join('');
    return '<div class="adm-sec-head"><h3>🔧 시설·안전 정기점검</h3><span class="adm-sub">승강기 · 소방 · 저수조 · 전기·기계실 · 지하주차장 등</span></div>' +
      '<div class="chk-sum"><span class="cs cs-warn">점검 필요 <b>' + need + '</b></span><span class="cs">기한 초과 <b>' + over + '</b></span><span class="cs cs-bad">이상 <b>' + bad + '</b></span><span class="cs">전체 <b>' + S.checks.length + '</b></span>' +
        '<button type="button" class="btn btn-sm btn-primary" data-act="adm-check-add" id="btnCheckAdd">＋ 점검 항목 추가</button></div>' +
      '<div class="chips chips-scroll">' + chips + '</div>' +
      '<div class="list">' + (arr.length ? arr.map(function (c) {
        var needThis = checkNeed(c); var overDays = daysFromToday(c.nextDate);
        var ddCls = c.status === '이상' ? 'st-bad' : (overDays < 0 ? 'st-over' : (overDays <= 3 ? 'st-prog' : 'st-done'));
        var ddText = c.status === '이상' ? '⚠️ 이상' : (overDays < 0 ? '기한 초과 ' + ddayTxt(c.nextDate) : (overDays === 0 ? '오늘 점검' : ddayTxt(c.nextDate)));
        var hist = c.history || [];
        return '<div class="chk-card' + (needThis ? ' is-need' : '') + (c.status === '이상' ? ' is-bad' : '') + '" data-id="' + esc(c.id) + '">' +
          '<div class="chk-top"><span class="tag tag-chk">' + esc(c.category || '점검') + '</span><span class="badge ' + ddCls + '">' + ddText + '</span>' +
            '<span class="n-time">매 ' + (c.cycle || 30) + '일</span></div>' +
          '<b class="chk-name">' + esc(c.name) + '</b>' +
          '<div class="chk-meta">최근 점검 <b>' + fmtYMD(c.lastDate) + '</b> · 다음 점검 <b>' + fmtYMD(c.nextDate) + '</b></div>' +
          (c.memo ? '<div class="chk-memo">📝 ' + esc(c.memo) + '</div>' : '') +
          '<div class="chk-actions">' +
            '<button type="button" class="btn btn-sm btn-ok" data-act="adm-check-done" data-id="' + esc(c.id) + '" data-result="완료">✅ 점검완료</button>' +
            '<button type="button" class="btn btn-sm btn-warn" data-act="adm-check-done" data-id="' + esc(c.id) + '" data-result="이상">⚠️ 이상있음</button>' +
            '<button type="button" class="btn btn-sm btn-soft" data-act="adm-check-edit" data-id="' + esc(c.id) + '">수정</button>' +
            '<button type="button" class="linkbtn danger" data-act="adm-check-delete" data-id="' + esc(c.id) + '">삭제</button>' +
          '</div>' +
          (hist.length ? '<details class="chk-hist"><summary>최근 점검 이력 ' + hist.length + '건</summary>' + hist.slice(0, 6).map(function (h) {
            return '<div class="hist-row">' + fmtYMD(h.date) + ' · ' + esc(h.result || '완료') + (h.memo ? ' · ' + esc(h.memo) : '') + '</div>';
          }).join('') + '</details>' : '') +
        '</div>';
      }).join('') : '<div class="empty"><b>조건에 맞는 점검 항목이 없어요</b></div>') + '</div>';
  }

  /* ── 관리자: 📊 실거래가 관리 ───────────────────────────────── */
  function admTradesHtml() {
    var arr = tradesSorted(S.trades);
    var cntK = { '매매': 0, '전세': 0, '월세': 0 };
    S.trades.forEach(function (t) { if (cntK[t.kind] != null) cntK[t.kind]++; });
    return '<div class="adm-sec-head"><h3>📊 실거래가 관리</h3><span class="adm-sub">입주민 화면 「📊 우리 단지 실거래가」에 바로 반영</span></div>' +
      '<p class="hint">국토교통부 실거래가 공개시스템(rt.molit.go.kr)에서 확인한 우리 단지 매매·전세·월세 신고 내역을 하나씩 추가하거나, CSV(또는 탭 구분)로 한 번에 여러 건을 등록할 수 있어요.</p>' +
      '<div class="chk-sum">' +
        '<span class="cs">전체 <b>' + S.trades.length + '</b></span>' +
        '<span class="cs">매매 <b>' + cntK['매매'] + '</b></span>' +
        '<span class="cs">전세 <b>' + cntK['전세'] + '</b></span>' +
        '<span class="cs">월세 <b>' + cntK['월세'] + '</b></span>' +
        '<button type="button" class="btn btn-sm btn-primary" data-act="adm-trade-add" id="btnTradeAdd">＋ 거래 추가</button>' +
        '<button type="button" class="btn btn-sm btn-soft" data-act="adm-trade-csv" id="btnTradeCsv">📥 CSV 붙여넣기·업로드</button>' +
      '</div>' +
      '<div class="list" id="admTradeList">' + (arr.length ? arr.map(function (t) {
        return '<div class="tr-row tr-adm" data-id="' + esc(t.id) + '">' +
          '<span class="tr-kind ' + tradeKindCls(t.kind) + '">' + esc(t.kind) + '</span>' +
          '<div class="tr-mid"><b>' + fmtArea(t.area) + '㎡ · ' + esc(t.floor) + '층' + (t.block ? ' · ' + esc(t.block) : '') + '</b>' +
            '<span>' + fmtYMD(t.date) + (t.source ? ' · ' + esc(t.source) : '') + '</span></div>' +
          '<div class="tr-adm-right"><b class="tr-price">' + tradePriceTxt(t) + '</b>' +
            '<button type="button" class="linkbtn danger" data-act="adm-trade-delete" data-id="' + esc(t.id) + '">삭제</button></div>' +
        '</div>';
      }).join('') : '<div class="empty"><b>등록된 실거래가 없어요</b><p>＋ 거래 추가 또는 📥 CSV로 국토부 실거래 신고 내역을 등록해 보세요.</p></div>') + '</div>';
  }

  /* ── 관리자: 공지·일정 & 투표 관리 ────────────────────────────── */
  function admNoticesHtml() {
    var sub = '<div class="seg" role="tablist">' +
      '<button type="button" class="seg-btn' + (S.admSub === 'notice' ? ' is-on' : '') + '" data-act="adm-sub" data-sub="notice">📢 공지·일정</button>' +
      '<button type="button" class="seg-btn' + (S.admSub === 'poll' ? ' is-on' : '') + '" data-act="adm-sub" data-sub="poll">🗳️ 투표</button>' +
    '</div>';
    if (S.admSub === 'notice') {
      var arr = S.notices.slice().sort(function (a, b) { if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1; return (b.createdAt || 0) - (a.createdAt || 0); });
      return sub +
        '<div class="adm-sec-head"><h3>📢 공지·일정 관리</h3><button type="button" class="btn btn-sm btn-primary" data-act="adm-notice-new" id="btnNoticeNew">＋ 새 공지</button></div>' +
        '<div class="list">' + (arr.length ? arr.map(function (n) {
          return '<div class="ac-card notice-adm" data-id="' + esc(n.id) + '">' +
            '<div class="ac-top"><span class="tag ' + catClass(n.category) + '">' + esc(n.category || '일반') + '</span>' + (n.pinned ? '<span class="pin">📌 고정</span>' : '') +
              '<span class="n-time">' + ago(n.createdAt) + '</span></div>' +
            '<b class="ac-title">' + esc(n.title) + '</b>' +
            '<p class="ac-detail">' + esc(excerpt(n.body, 140)) + '</p>' +
            '<div class="ac-actions">' +
              '<button type="button" class="btn btn-sm btn-soft" data-act="adm-notice-pin" data-id="' + esc(n.id) + '">' + (n.pinned ? '고정 해제' : '📌 고정') + '</button>' +
              '<button type="button" class="btn btn-sm btn-soft" data-act="adm-notice-edit" data-id="' + esc(n.id) + '">수정</button>' +
              '<button type="button" class="linkbtn danger" data-act="adm-notice-delete" data-id="' + esc(n.id) + '">삭제</button>' +
            '</div></div>';
        }).join('') : '<div class="empty"><b>아직 공지가 없어요</b><p>＋ 새 공지로 첫 소식을 올려 보세요.</p></div>') + '</div>';
    }
    var polls = S.polls.slice().sort(byNew);
    return sub +
      '<div class="adm-sec-head"><h3>🗳️ 입주민 투표 관리</h3><button type="button" class="btn btn-sm btn-primary" data-act="adm-poll-new" id="btnPollNew">＋ 새 투표</button></div>' +
      '<div class="list">' + (polls.length ? polls.map(function (p) {
        var st = pollStats(p); var unitCount = S.units || 0;
        var pct = unitCount ? Math.round((st.voters / unitCount) * 1000) / 10 : 0;
        return '<div class="ac-card poll-adm" data-id="' + esc(p.id) + '">' +
          '<div class="ac-top"><span class="tag ' + (p.status === 'open' ? 'c-green' : 'c-gray') + '">' + (p.status === 'open' ? '진행 중' : '마감') + '</span>' +
            (p.closesAt ? '<span class="n-time">' + (p.status === 'open' ? ddayTxt(p.closesAt) + ' · ' : '') + fmtMD(p.closesAt) + ' 마감</span>' : '') + '</div>' +
          '<b class="ac-title">' + esc(p.title) + '</b>' +
          (p.desc ? '<p class="ac-detail">' + esc(p.desc) + '</p>' : '') +
          '<div class="adm-poll-opts">' + (p.options || []).map(function (o) {
            var n = st.optCount[o.id] || 0; var w = st.total ? Math.round((n / st.total) * 100) : 0;
            return '<div class="apo"><span class="apo-t">' + esc(o.text) + '</span><span class="apo-n">' + n + '표 · ' + w + '%</span><span class="apo-bar"><i style="width:' + w + '%"></i></span></div>';
          }).join('') + '</div>' +
          '<div class="poll-foot"><span class="poll-turn">' + st.voters + '세대 참여' + (unitCount ? ' · ' + pct + '%' : '') + ' / ' + unitCount.toLocaleString('ko-KR') + '세대</span>' +
          '<span class="ac-stbtns">' +
            '<button type="button" class="btn btn-sm btn-soft" data-act="adm-poll-close" data-id="' + esc(p.id) + '">' + (p.status === 'open' ? '마감하기' : '다시 열기') + '</button>' +
            '<button type="button" class="linkbtn danger" data-act="adm-poll-delete" data-id="' + esc(p.id) + '">삭제</button>' +
          '</span></div>' +
        '</div>';
      }).join('') : '<div class="empty"><b>아직 투표가 없어요</b><p>＋ 새 투표로 입주민 의견을 모아 보세요.</p></div>') + '</div>';
  }

  /* ── 관리자: 방문차량 관제 ────────────────────────────────────── */
  function admCarMatches(v) {
    var today = todayStr();
    if (S.admCarF === '오늘' && v.date !== today) return false;
    if (S.admCarF === '입차' && v.status !== '입차') return false;
    if (S.admCarF === '예약' && v.status !== '예약' && v.status) return false;
    if (S.admCarF === '출차' && v.status !== '출차') return false;
    var q = String(S.admCarQ || '').trim().toLowerCase().replace(/\s+/g, '');
    if (q) {
      var hay = (String(v.plate || '') + ' ' + String(v.dong || '') + '동 ' + String(v.ho || '') + '호 ' + String(v.dong || '') + '-' + String(v.ho || '') + ' ' + String(v.memo || '')).toLowerCase().replace(/\s+/g, '');
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  }
  function admCarListHtml() {
    var arr = S.visitors.filter(admCarMatches).sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0); });
    if (!arr.length) return '<div class="empty"><b>조건에 맞는 방문차량이 없어요</b></div>';
    var today = todayStr();
    return arr.map(function (v) {
      var sk = v.status === '입차' ? 'prog' : (v.status === '출차' ? 'done' : 'recv');
      return '<div class="ac-card car-adm st-' + sk + '" data-id="' + esc(v.id) + '">' +
        '<div class="ac-top"><b class="car-plate">' + esc(v.plate) + '</b><span class="badge st-' + sk + '">' + esc(v.status || '예약') + '</span>' +
          '<span class="ac-unit">' + esc(v.dong) + '동 ' + esc(v.ho) + '호</span><span class="n-time">' + (v.date === today ? '오늘' : fmtMD(v.date)) + ' · ' + esc(v.purpose || '') + '</span></div>' +
        (v.memo ? '<div class="ac-detail">📝 ' + esc(v.memo) + '</div>' : '') +
        '<div class="ac-actions">' +
          '<button type="button" class="btn btn-sm btn-ok" data-act="adm-car-status" data-id="' + esc(v.id) + '" data-status="입차">입차</button>' +
          '<button type="button" class="btn btn-sm btn-soft" data-act="adm-car-status" data-id="' + esc(v.id) + '" data-status="출차">출차</button>' +
          '<button type="button" class="btn btn-sm btn-soft" data-act="adm-car-memo" data-id="' + esc(v.id) + '">메모</button>' +
          '<button type="button" class="linkbtn danger" data-act="adm-car-delete" data-id="' + esc(v.id) + '">삭제</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }
  function admCarsHtml() {
    var today = todayStr();
    var cnt = function (f) { return S.visitors.filter(function (v) { var o = S.admCarF; S.admCarF = f; var m = admCarMatches(v); S.admCarF = o; return m; }).length; };
    var chips = ['전체', '오늘', '입차', '예약', '출차'].map(function (f) {
      return '<button type="button" class="chip' + (S.admCarF === f ? ' is-on' : '') + '" data-act="adm-car-filter" data-f="' + f + '">' + f + ' ' + cnt(f) + '</button>';
    }).join('');
    return '<div class="adm-sec-head"><h3>🚗 방문차량 관제</h3><span class="adm-sub">차량번호·동호수 검색, 입차·출차 처리</span></div>' +
      '<div class="filter-row">' +
        '<div class="chips chips-scroll">' + chips + '</div>' +
        '<input id="admCarSearch" class="inp inp-sm inp-search" placeholder="🔍 차량번호·동호수 검색" value="' + esc(S.admCarQ) + '">' +
      '</div>' +
      '<div class="list" id="admCarList">' + admCarListHtml() + '</div>';
  }

  /* ── 관리자: 🪪 입주 승인 (모바일 신분증·전월세 서류 + 카톡) ──────── */
  function admVfCardHtml(v) {
    var pending = (v.status || '대기') === '대기';
    return '<div class="ac-card vf-adm st-' + verifyStatusKey(v) + '" data-id="' + esc(v.id) + '" id="vfAdm-' + esc(v.id) + '">' +
      '<div class="ac-top">' + vfTypeBadge(v) + vfKakaoBadge(v) +
        '<span class="bdg bdg-doc">' + (v.method === '카톡' ? '💬 카톡 인증' : '🪪 서류 인증') + '</span>' +
        vfStatusBadge(v) +
        '<span class="n-time">' + ago(v.createdAt) + '</span></div>' +
      '<b class="ac-title">' + esc(v.name || '') + ' · ' + esc(v.dong) + '동 ' + esc(v.ho) + '호</b>' +
      '<div class="vf-adm-meta">' +
        '<span>📞 ' + esc(v.phone || '-') + '</span>' +
        '<span>💬 ' + esc(v.kakaoId || '카톡 ID 없음') + '</span>' +
        '<span>🪪 ' + esc(v.docLabel || '서류') + '</span>' +
        '<span>🔖 ' + esc(v.ticket || '') + '</span>' +
      '</div>' +
      (v.photo
        ? '<button type="button" class="vf-adm-photo" data-act="vf-photo" data-id="' + esc(v.id) + '" id="vfPhoto-' + esc(v.id) + '"><img src="' + v.photo + '" alt="제출 서류"><span>🪪 서류 사진 — 눌러서 크게 보기</span></button>'
        : '<div class="vf-adm-nophoto">🔒 ' + (pending ? '사진 없음 (카톡 확인)' : '서류 사진 삭제됨') + '</div>') +
      (pending
        ? '<div class="ac-actions vf-adm-acts">' +
            '<button type="button" class="btn btn-sm btn-primary" data-act="adm-vf-approve" data-id="' + esc(v.id) + '" id="vfApprove-' + esc(v.id) + '">✅ 승인 · 코드 발급</button>' +
            '<button type="button" class="btn btn-sm btn-soft" data-act="adm-vf-reject" data-id="' + esc(v.id) + '" id="vfReject-' + esc(v.id) + '">🚫 반려</button>' +
          '</div>' +
          '<p class="vf-purge-note">승인하거나 반려하면 제출한 서류 사진은 저장소에서 바로 삭제됩니다.</p>'
        : '') +
      (v.status === '승인'
        ? '<div class="vf-code-box"><span>발급된 입주자 코드</span><b>' + esc(v.issuedCode || '') + '</b>' +
            '<div class="vf-code-btns">' +
              '<button type="button" class="btn btn-kakao btn-sm" data-act="adm-vf-kakao" data-id="' + esc(v.id) + '" id="vfKakaoSend-' + esc(v.id) + '">💬 카톡으로 코드 보내기</button>' +
              '<button type="button" class="btn btn-soft btn-sm" data-act="adm-vf-copy" data-id="' + esc(v.id) + '">📋 코드 복사</button>' +
            '</div></div>' +
            '<p class="vf-purged">🔒 서류 사진은 발급과 동시에 삭제됨 · ' + ago(v.decidedAt) + '</p>'
        : '') +
      (v.status === '반려'
        ? '<p class="vf-reject">반려 사유: ' + esc(v.reason || '') + '</p><p class="vf-purged">🔒 서류 사진 삭제됨 · ' + ago(v.decidedAt) + '</p>'
        : '') +
    '</div>';
  }
  function admVerifyHtml() {
    var f = S.admVfFilter || '대기';
    function cntOf(s) { return S.verifications.filter(function (v) { return (v.status || '대기') === s; }).length; }
    var arr = S.verifications.filter(function (v) { return f === '전체' || (v.status || '대기') === f; })
      .sort(function (a, b) {
        var pa = (a.status || '대기') === '대기' ? 0 : 1, pb = (b.status || '대기') === '대기' ? 0 : 1;
        return (pa - pb) || ((b.createdAt || 0) - (a.createdAt || 0));
      });
    var chips = ['대기', '승인', '반려', '전체'].map(function (s) {
      return '<button type="button" class="chip' + (f === s ? ' is-on' : '') + '" data-act="adm-vf-filter" data-f="' + s + '">' + s + ' ' + (s === '전체' ? S.verifications.length : cntOf(s)) + '</button>';
    }).join('');
    return '<div class="adm-sec-head"><h3>🪪 입주 승인 · 코드 발급</h3><span class="adm-sub">신분증·전월세 서류를 확인하고 승인하면 입주자 코드가 바로 발급돼요</span></div>' +
      '<div class="vf-mode-bar" id="vfModeBar">' +
        '<span class="vf-mode-l">발급 방식</span>' +
        '<button type="button" class="chip chip-sm' + (S.verifyMode !== '공용' ? ' is-on' : '') + '" data-act="adm-vf-mode" data-m="개별" id="vfModeEach">세대별 개별 코드</button>' +
        '<button type="button" class="chip chip-sm' + (S.verifyMode === '공용' ? ' is-on' : '') + '" data-act="adm-vf-mode" data-m="공용" id="vfModeCommon">공용 단지 코드</button>' +
        '<span class="vf-mode-hint">' + (S.verifyMode === '공용' ? '“공용”은 단지 코드(' + esc(S.code) + ')를 그대로 씁니다' : '“개별”은 세대마다 새 6자리 코드를 만듭니다') + '</span>' +
      '</div>' +
      '<div class="chips chips-scroll">' + chips + '</div>' +
      '<div class="list" id="admVfList">' +
        (arr.length ? arr.map(admVfCardHtml).join('')
          : '<div class="empty"><b>' + esc(f) + ' 신청이 없어요</b><p>입주민이 모바일 신분증·전월세 서류를 올려 신청하면 여기에 바로 나타납니다.</p></div>') +
      '</div>' +
      '<section class="adm-sec note-sec" style="margin-top:14px"><h4>🔒 개인정보 안내</h4>' +
        '<p class="hint">· 승인·반려와 동시에 신분증·계약서 사진은 Firestore에서 바로 지워집니다(기록에는 “삭제됨”만 남아요).<br>' +
        '· 3일 넘게 처리되지 않은 대기 신청의 사진도 앱이 열릴 때 자동으로 지워요.<br>' +
        '· 코드는 카톡·문자로 보내고, 입주민 확인 전에는 다른 사람에게 알려 주지 마세요.</p></section>';
  }

  /* ── 관리자: 단지·초대 설정 ───────────────────────────────────── */
  function admSettingsHtml() {
    var link = APP_BASE + '?c=' + encodeURIComponent(S.code || '');
    return '<div class="adm-sec-head"><h3>🔑 단지 코드 · 초대 링크 · QR · PIN</h3></div>' +
      '<div class="adm-cols">' +
        '<section class="adm-sec">' +
          '<h4>입주민 초대</h4>' +
          '<div class="invite-code-box"><span>우리 단지 코드</span><b id="inviteCode">' + esc(S.code) + '</b></div>' +
          '<div class="invite-link"><code id="inviteLink">' + esc(link) + '</code>' +
            '<button type="button" class="btn btn-sm btn-soft" data-act="adm-copy-link" id="btnCopyLink">링크 복사</button></div>' +
          '<div class="row">' +
            '<button type="button" class="btn btn-sm btn-soft" data-act="adm-copy-code" id="btnCopyCode">코드 복사</button>' +
            '<button type="button" class="btn btn-sm btn-soft" data-act="adm-qr-save" id="btnQrSave">💾 QR 이미지 저장</button>' +
          '</div>' +
          '<div class="qr-wrap"><canvas id="qrCanvas" aria-label="단지 초대 QR 코드"></canvas><p class="hint">입주민에게 링크를 보내거나, QR을 인쇄해 게시판에 붙여 주세요.</p></div>' +
        '</section>' +
        '<section class="adm-sec">' +
          '<h4>단지 정보</h4>' +
          '<label class="lbl" for="setName">단지 이름</label><input id="setName" class="inp" value="' + esc(S.name) + '" maxlength="60">' +
          '<div class="row">' +
            '<div class="fld"><label class="lbl" for="setUnits">세대수</label><input id="setUnits" class="inp" inputmode="numeric" value="' + esc(S.units || '') + '"></div>' +
          '</div>' +
          '<label class="lbl" for="setAddr">주소·설명</label><input id="setAddr" class="inp" value="' + esc(S.address) + '" maxlength="80">' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="adm-meta-save" id="btnMetaSave" style="margin-top:10px">단지 정보 저장</button>' +
          '<h4 style="margin-top:22px">관리자 PIN 변경</h4>' +
          '<p class="hint">기본 PIN은 1800입니다. 다른 사람에게 알려주지 마세요.</p>' +
          '<div class="row">' +
            '<div class="fld"><label class="lbl" for="pinCur">현재 PIN</label><input id="pinCur" class="inp inp-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></div>' +
            '<div class="fld"><label class="lbl" for="pinNew">새 PIN</label><input id="pinNew" class="inp inp-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></div>' +
            '<div class="fld"><label class="lbl" for="pinNew2">새 PIN 확인</label><input id="pinNew2" class="inp inp-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></div>' +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="adm-pin-change" id="btnPinChange" style="margin-top:10px">PIN 변경</button>' +
        '</section>' +
      '</div>' +
      '<section class="adm-sec vf-set-sec"><h4>🪪 입주 인증 · 카톡</h4>' +
        '<div class="lbl">코드 발급 방식</div>' +
        '<div class="chips chips-inline">' +
          '<button type="button" class="chip' + (S.verifyMode !== '공용' ? ' is-on' : '') + '" data-act="adm-vf-mode" data-m="개별">세대별 개별 코드</button>' +
          '<button type="button" class="chip' + (S.verifyMode === '공용' ? ' is-on' : '') + '" data-act="adm-vf-mode" data-m="공용">공용 단지 코드</button>' +
        '</div>' +
        '<label class="lbl" for="setKakaoUrl">관리사무소 카톡 채널·오픈채팅 주소 <span class="lbl-sub">(선택)</span></label>' +
        '<input id="setKakaoUrl" class="inp" maxlength="200" value="' + esc(S.kakaoUrl) + '" placeholder="예) https://open.kakao.com/o/xxxxxxx">' +
        '<label class="lbl" for="setKakaoKey">카카오 JavaScript 키 <span class="lbl-sub">(있으면 카톡 공유·1초 인증이 켜져요)</span></label>' +
        '<input id="setKakaoKey" class="inp" maxlength="64" value="' + esc(S.kakaoKey) + '" placeholder="카카오 디벨로퍼스 > 앱 > JavaScript 키" autocomplete="off" spellcheck="false">' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="adm-verify-set-save" id="btnVerifySetSave" style="margin-top:10px">입주 인증 설정 저장</button>' +
        '<p class="hint">카톡 주소를 넣으면 입주민 화면의 「💬 카톡으로 코드 문의」가 그 채팅방으로 이동해요. 키가 없어도 카톡 공유는 폰 공유창·복사로 동작합니다.</p>' +
      '</section>' +
      '<section class="adm-sec note-sec"><h4>알아 두세요</h4>' +
        '<p class="hint">· 단지 코드(6자리)를 아는 기기만 이 단지 자료를 읽고 쓸 수 있어요(익명 로그인 + 단지 코드).<br>' +
        '· 관리자 PIN은 앱에서 확인하는 잠금 번호예요. PIN을 아는 사람은 관리자 화면을 열 수 있으니 코드와 PIN을 따로 알려 주세요.<br>' +
        '· 익명 주민신고는 작성자의 동·호수를 저장·표시하지 않아요.</p></section>';
  }

  function adminHtml() {
    var body = '';
    if (S.adminTab === 'complaints') body = admComplaintsHtml();
    else if (S.adminTab === 'verify') body = admVerifyHtml();
    else if (S.adminTab === 'map') body = admMapHtml();
    else if (S.adminTab === 'reno') body = admRenoHtml();
    else if (S.adminTab === 'checks') body = admChecksHtml();
    else if (S.adminTab === 'trades') body = admTradesHtml();
    else if (S.adminTab === 'notices') body = admNoticesHtml();
    else if (S.adminTab === 'cars') body = admCarsHtml();
    else if (S.adminTab === 'settings') body = admSettingsHtml();
    else body = dashHtml();
    return '<div class="adm-wrap">' +
      '<div class="adm-head">' +
        '<div class="adm-head-l"><span class="adm-badge">관리사무소</span><h2>' + esc(S.name) + '</h2>' +
          '<p>' + (S.units ? S.units.toLocaleString('ko-KR') + '세대 · ' : '') + '코드 <b>' + esc(S.code) + '</b> · ' + (S.connected ? '🟢 실시간 연결됨' : '🟡 연결 중…') + '</p></div>' +
        '<button type="button" class="btn btn-sm btn-soft" data-act="admin-exit" id="btnAdminExit">입주민 화면으로</button>' +
      '</div>' +
      '<nav class="adm-tabs" aria-label="관리자 메뉴">' + ADM_TABS.map(function (t) {
        return '<button type="button" class="adm-tab' + (S.adminTab === t[0] ? ' is-on' : '') + '" data-act="adm-tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</nav>' +
      '<div class="adm-body" id="admBody">' + body + '</div>' +
    '</div>';
  }

  /* ── QR 코드 ─────────────────────────────────────────────────── */
  function makeQr(url) {
    try { if (typeof qrcode !== 'function') return null; var qr = qrcode(0, 'M'); qr.addData(url); qr.make(); return qr; } catch (e) { return null; }
  }
  function drawQrCanvas(cv, qr, cell, dark, light, quiet) {
    var n = qr.getModuleCount(); var size = (n + quiet * 2) * cell;
    cv.width = size; cv.height = size;
    var g = cv.getContext('2d');
    g.fillStyle = light; g.fillRect(0, 0, size, size);
    g.fillStyle = dark;
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) g.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
  }
  function paintQr() {
    var cv = $('qrCanvas'); if (!cv) return;
    var qr = makeQr(APP_BASE + '?c=' + (S.code || '')); if (!qr) return;
    drawQrCanvas(cv, qr, 8, '#0E2A47', '#FFFFFF', 3);
    cv.style.width = '190px'; cv.style.height = '190px';
  }
  function downloadCanvas(cv, name) {
    function go(blob) {
      if (!blob) { toast('이미지를 저장하지 못했어요'); return; }
      var a = document.createElement('a'); var url = URL.createObjectURL(blob);
      a.href = url; a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) { } }, 800);
    }
    try { if (cv.toBlob) cv.toBlob(go, 'image/png'); else go(null); } catch (e) { toast('이미지를 저장하지 못했어요'); }
  }

  /* ── 렌더 ────────────────────────────────────────────────────── */
  function render() {
    var ae = document.activeElement;
    var fid = (ae && ae.id && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) ? ae.id : '';
    var selStart = null;
    try { if (fid && typeof ae.selectionStart === 'number') selStart = ae.selectionStart; } catch (e) { }

    var viewEl = $('view'), admEl = $('adminView'), tabEl = $('tabbar'), adminLink = $('adminLink');
    if (S.admin) {
      viewEl.hidden = true; viewEl.innerHTML = '';
      admEl.hidden = false; admEl.innerHTML = adminHtml();
      tabEl.hidden = true; tabEl.innerHTML = '';
      adminLink.hidden = true;
      if (S.adminTab === 'settings') paintQr();
    } else {
      admEl.hidden = true; admEl.innerHTML = '';
      viewEl.hidden = false; viewEl.innerHTML = residentHtml();
      adminLink.hidden = false;
      if (S.code && S.dong && S.ho && TABS.indexOf(S.route) >= 0) {
        tabEl.hidden = false; tabEl.innerHTML = tabsHtml();
      } else { tabEl.hidden = true; tabEl.innerHTML = ''; }
    }
    var sub = $('brandSub');
    if (sub) sub.textContent = S.admin ? ('관리자 모드 · ' + (S.name || '')) : (S.name || '우리 아파트 입주민 올인원');
    document.body.classList.toggle('in-admin', !!S.admin);
    updateAirpassBanner();
    if (fid) {
      var el2 = document.getElementById(fid);
      if (el2 && el2 !== document.activeElement && (el2.tagName === 'INPUT' || el2.tagName === 'TEXTAREA')) {
        try { el2.focus(); if (selStart != null && typeof el2.setSelectionRange === 'function') el2.setSelectionRange(selStart, selStart); } catch (e) { }
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════
     모달들
     ══════════════════════════════════════════════════════════════ */
  function chipGroup(name, items, def, extra) {
    return '<div class="chips" data-chips data-target="' + name + '" ' + (extra || '') + '>' + items.map(function (it) {
      return '<button type="button" class="chip' + (it === def ? ' is-on' : '') + '" data-chip="' + esc(it) + '" aria-pressed="' + (it === def ? 'true' : 'false') + '">' + esc(it) + '</button>';
    }).join('') + '</div><input type="hidden" id="' + name + '" value="' + esc(def) + '">';
  }

  /* 공지 상세 */
  function openNoticeDetail(id) {
    var n = S.notices.filter(function (x) { return x.id === id; })[0]; if (!n) return;
    openModal({
      title: n.title,
      html: '<div class="nd-top"><span class="tag ' + catClass(n.category) + '">' + esc(n.category) + '</span>' + (n.pinned ? '<span class="pin">📌 고정</span>' : '') +
        '<span class="n-time">' + fmtYMD(AptSeed.dayStr(new Date(n.createdAt || Date.now()))) + ' · ' + esc(n.author || '관리사무소') + '</span></div>' +
        '<div class="nd-body">' + esc(n.body || '').replace(/\n/g, '<br>') + '</div>',
      foot: '<button type="button" class="btn btn-soft btn-block" data-act="modal-close">닫기</button>'
    });
  }

  /* 민원 접수 */
  function openComplaintForm() {
    openModal({
      title: '🛠 민원·하자 접수',
      html: '<p class="modal-desc">' + esc(S.dong) + '동 ' + esc(S.ho) + '호 · 접수하면 관리사무소에 바로 전달돼요.</p>' +
        '<div class="lbl">분류</div>' + chipGroup('compCat', COMP_CATS, '조명') +
        '<label class="lbl" for="compTitle">제목</label>' +
        '<input id="compTitle" class="inp" maxlength="60" placeholder="예: 101동 엘리베이터 앞 천장 누수">' +
        '<label class="lbl" for="compDetail">상세 내용</label>' +
        '<textarea id="compDetail" class="inp inp-area" rows="3" placeholder="언제부터, 어떤 증상인지 적어 주세요."></textarea>',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="complaint-submit" id="btnComplaintSubmit">접수하기</button>'
    });
  }

  /* 주민신고 */
  var reportPhoto = null;
  function openReportForm() {
    reportPhoto = null;
    openModal({
      title: '🚨 주민신고',
      html: '<p class="modal-desc">빠르게 알려 주세요. 관리사무소가 바로 확인합니다.</p>' +
        '<div class="lbl">신고 유형</div>' +
        '<div class="chips chips-wrap" data-chips data-target="reportCat">' + REPORT_CATS.map(function (c, i) {
          return '<button type="button" class="chip' + (i === 0 ? ' is-on' : '') + '" data-chip="' + esc(c) + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '">' + esc(c) + '</button>';
        }).join('') + '</div><input type="hidden" id="reportCat" value="' + esc(REPORT_CATS[0]) + '">' +
        '<label class="lbl" for="reportLoc">위치 메모 <span class="lbl-sub">(선택)</span></label>' +
        '<input id="reportLoc" class="inp" maxlength="60" placeholder="예: 103동 지하주차장 B1 12번 기둥 앞">' +
        '<label class="lbl" for="reportDetail">내용 <span class="lbl-sub">(선택)</span></label>' +
        '<textarea id="reportDetail" class="inp inp-area" rows="2" placeholder="어떤 상황인지 간단히 적어 주세요."></textarea>' +
        '<div class="lbl">사진 첨부 <span class="lbl-sub">(선택)</span></div>' +
        '<div class="photo-row"><label class="btn btn-sm btn-soft photo-pick">📷 사진 고르기<input type="file" id="reportPhotoFile" accept="image/*" hidden></label>' +
          '<span id="reportPhotoName" class="hint">첨부된 사진 없음</span><button type="button" class="linkbtn danger" id="reportPhotoClear" hidden data-act="report-photo-clear">빼기</button></div>' +
        '<label class="anon-toggle"><input type="checkbox" id="reportAnon"><span>🙈 익명 신고 — 동·호수 비공개</span></label>' +
        '<p class="hint">익명으로 신고하면 관리사무소 화면에도 동·호수가 표시되지 않아요.</p>',
      foot: '<button type="button" class="btn btn-report btn-block" data-act="report-submit" id="btnReportSubmit">🚨 신고 접수하기</button>',
      onOpen: function (root) {
        var f = root.querySelector('#reportPhotoFile');
        if (f) f.addEventListener('change', function () {
          var file = f.files && f.files[0]; if (!file) return;
          compressImage(file, 720, 0.68).then(function (dataUrl) {
            reportPhoto = dataUrl;
            var nm = document.getElementById('reportPhotoName'); if (nm) nm.textContent = '사진 첨부됨 ✓';
            var cl = document.getElementById('reportPhotoClear'); if (cl) cl.hidden = false;
          }).catch(function () { toast('사진을 불러오지 못했어요.'); });
        });
      }
    });
  }

  function compressImage(file, maxW, quality) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('read')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('img')); };
        img.onload = function () {
          var w = img.width, h = img.height;
          if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
          var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
          var out = cv.toDataURL('image/jpeg', quality);
          if (out.length > 420000) out = cv.toDataURL('image/jpeg', quality * 0.6);
          resolve(out);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* 도면 핀 지적 모달 */
  function openPinReportModal() {
    var pp = S.pendingPin; if (!pp) return;
    var plan = planById(pp.planId); if (!plan) return;
    openModal({
      title: '🗺️ 도면에 문제 지적',
      html: '<p class="modal-desc"><b>' + esc(plan.title) + '</b> · 가로 ' + pp.x + '% · 세로 ' + pp.y + '% 위치에 핀이 생겨요.</p>' +
        '<label class="lbl" for="pinMemo">위치 메모 <span class="lbl-sub">(예: 엘리베이터 버튼 위 천장)</span></label>' +
        '<input id="pinMemo" class="inp" maxlength="60" placeholder="어느 부위인지 알려 주세요">' +
        '<div class="lbl">문제 유형</div>' + chipGroup('pinType', PIN_TYPES, '누수') +
        '<label class="lbl" for="pinDesc">설명</label>' +
        '<textarea id="pinDesc" class="inp inp-area" rows="3" placeholder="어떤 문제인지 적어 주세요."></textarea>',
      foot: '<div class="row"><button type="button" class="btn btn-soft" data-act="modal-close">취소</button>' +
        '<button type="button" class="btn btn-primary" data-act="pin-submit" id="btnPinSubmit">📍 여기에 접수하기</button></div>'
    });
  }

  function openPinDetailModal(id) {
    var c = getComplaint(id); if (!c) return;
    var plan = c.planId ? planById(c.planId) : null;
    var sk = statusKey(c.status || '접수');
    openModal({
      title: (c.type === '신고' ? '🚨 주민신고' : '📍 도면 지적'),
      html: '<div class="nd-top"><span class="badge st-' + sk + '">' + esc(c.status || '접수') + '</span><span class="cp-cat">' + esc(c.category || '') + '</span><span class="n-time">' + ago(c.createdAt) + '</span></div>' +
        '<b class="pin-d-title">' + esc(c.title) + '</b>' +
        (c.detail ? '<p class="pin-d-detail">' + esc(c.detail) + '</p>' : '') +
        (plan ? '<div class="cp-loc">🗺 ' + esc(plan.title) + (c.pinLabel ? ' · ' + esc(c.pinLabel) : '') + '</div>' : '') +
        (c.locationNote ? '<div class="cp-loc">📍 ' + esc(c.locationNote) + '</div>' : '') +
        (c.photo ? '<img class="cp-photo" src="' + c.photo + '" alt="신고 사진">' : '') +
        (c.reply ? '<div class="reply"><b>관리사무소 답변</b><p>' + esc(c.reply) + '</p></div>' : '<div class="cp-wait">접수 완료 · 관리사무소에서 확인 중입니다</div>') +
        (c.type !== '신고' ? '<div class="hint">접수 세대: ' + esc(c.dong) + '동 ' + esc(c.ho) + '호</div>' : ''),
      foot: '<button type="button" class="btn btn-soft btn-block" data-act="modal-close">닫기</button>'
    });
  }

  /* 인테리어 공사 신고 */
  function openRenoForm() {
    var today = todayStr();
    var kinds = RENO_KINDS.map(function (k, i) {
      return '<button type="button" class="chip' + (i === 0 ? ' is-on' : '') + '" data-chip="' + esc(k) + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '">' + esc(k) + '</button>';
    }).join('');
    openModal({
      title: '🔨 인테리어·세대 공사 신고',
      html: '<p class="modal-desc">' + esc(S.dong) + '동 ' + esc(S.ho) + '호 · 승인되면 이웃에게 공사 안내가 게시돼요.</p>' +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="renoStart">공사 시작일</label><input id="renoStart" type="date" class="inp" value="' + today + '"></div>' +
          '<div class="fld"><label class="lbl" for="renoEnd">공사 종료일</label><input id="renoEnd" type="date" class="inp" value="' + addDays(today, 3) + '"></div>' +
        '</div>' +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="renoStartT">작업 시작</label><input id="renoStartT" type="time" class="inp" value="09:00"></div>' +
          '<div class="fld"><label class="lbl" for="renoEndT">작업 종료</label><input id="renoEndT" type="time" class="inp" value="17:00"></div>' +
        '</div>' +
        '<div class="lbl">공사 내용</div>' +
        '<div class="chips chips-wrap" data-chips data-target="renoKind">' + kinds + '</div><input type="hidden" id="renoKind" value="' + esc(RENO_KINDS[0]) + '">' +
        '<label class="lbl" for="renoDetail">상세 <span class="lbl-sub">(선택)</span></label>' +
        '<input id="renoDetail" class="inp" maxlength="80" placeholder="예: 거실 도배 및 전체 장판 교체">' +
        '<label class="lbl" for="renoContact">시공 연락처 <span class="lbl-sub">(선택)</span></label>' +
        '<input id="renoContact" class="inp" inputmode="tel" maxlength="20" placeholder="예: 010-1234-5678">' +
        '<label class="lbl" for="renoMsg">이웃 한마디 <span class="lbl-sub">(선택)</span></label>' +
        '<input id="renoMsg" class="inp" maxlength="80" placeholder="예: 공사 기간 동안 양해 부탁드립니다.">',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="reno-submit" id="btnRenoSubmit">공사 신고하기</button>'
    });
  }

  /* 승강기 부착용 안내문 */
  function renoNoticeHtml(r) {
    var st = renoState(r);
    return '<div class="notice-sheet" id="renoNoticeSheet">' +
      '<div class="ns-band"><span>단지ON · 입주민 안내</span></div>' +
      '<h1>인테리어 공사 안내</h1>' +
      '<p class="ns-lead">아래 세대에서 인테리어 공사를 진행합니다.<br>소음과 먼지로 불편을 드려 죄송합니다. 너른 양해 부탁드립니다.</p>' +
      '<table class="ns-table">' +
        '<tr><th>세대</th><td><b>' + esc(r.dong) + '동 ' + esc(r.ho) + '호</b></td></tr>' +
        '<tr><th>공사 기간</th><td>' + fmtYMD(r.startDate) + ' ~ ' + fmtYMD(r.endDate) + ' <span class="ns-dday">(' + st.t + ')</span></td></tr>' +
        '<tr><th>작업 시간</th><td>' + esc(r.workTime || '09:00~17:00') + '</td></tr>' +
        '<tr><th>공사 내용</th><td>' + esc(r.kind || '') + (r.detail ? ' — ' + esc(r.detail) : '') + '</td></tr>' +
        (r.contact ? '<tr><th>시공 연락처</th><td>' + esc(r.contact) + '</td></tr>' : '') +
      '</table>' +
      (r.message ? '<div class="ns-msg">“' + esc(r.message) + '”</div>' : '') +
      '<div class="ns-foot"><b>' + esc(S.name) + '</b> 관리사무소 · 입주민 일동</div>' +
    '</div>';
  }
  function openRenoNotice(id) {
    var r = S.renovations.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    $('printArea').innerHTML = renoNoticeHtml(r);
    openModal({
      title: '🛗 승강기 부착용 안내문',
      cls: 'modal-wide',
      html: '<div class="print-preview">' + renoNoticeHtml(r) + '</div><p class="hint">인쇄하거나 이미지(PNG)로 저장해 승강기·게시판에 붙여 주세요.</p>',
      foot: '<div class="row"><button type="button" class="btn btn-soft" data-act="reno-png" data-id="' + esc(r.id) + '" id="btnRenoPng">💾 이미지로 저장</button>' +
        '<button type="button" class="btn btn-primary" data-act="reno-print" id="btnRenoPrint">🖨️ 인쇄하기</button></div>'
    });
  }
  function drawRenoNoticePng(r) {
    var cv = document.createElement('canvas'); cv.width = 800; cv.height = 1130;
    var g = cv.getContext('2d');
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 800, 1130);
    g.fillStyle = '#0E2A47'; g.fillRect(0, 0, 800, 118);
    g.fillStyle = '#8DF5C8'; g.font = '700 26px "Noto Sans KR", sans-serif'; g.fillText('단지ON · 입주민 안내', 60, 74);
    g.fillStyle = '#0E2A47'; g.font = '900 62px "Noto Sans KR", sans-serif'; g.fillText('인테리어 공사 안내', 60, 222);
    g.fillStyle = '#475569'; g.font = '500 26px "Noto Sans KR", sans-serif';
    g.fillText('아래 세대에서 인테리어 공사를 진행합니다.', 60, 276);
    g.fillText('소음과 먼지로 불편을 드려 죄송합니다. 너른 양해 부탁드립니다.', 60, 316);
    /* 표 */
    var rows = [
      ['세대', r.dong + '동 ' + r.ho + '호'],
      ['공사 기간', fmtYMD(r.startDate) + ' ~ ' + fmtYMD(r.endDate) + ' (' + renoState(r).t + ')'],
      ['작업 시간', r.workTime || '09:00~17:00'],
      ['공사 내용', (r.kind || '') + (r.detail ? ' — ' + r.detail : '')]
    ];
    if (r.contact) rows.push(['시공 연락처', r.contact]);
    var y = 370, rh = 84;
    g.strokeStyle = '#CBD5E1'; g.lineWidth = 2;
    g.fillStyle = '#F1F5F9'; g.fillRect(60, y, 680, rh * rows.length);
    rows.forEach(function (row, i) {
      var ry = y + i * rh;
      g.strokeStyle = '#CBD5E1'; g.strokeRect(60, ry, 680, rh);
      g.fillStyle = '#64748B'; g.font = '700 24px "Noto Sans KR", sans-serif'; g.fillText(row[0], 88, ry + 52);
      g.fillStyle = '#0E2A47'; g.font = '700 27px "Noto Sans KR", sans-serif';
      var txt = row[1]; if (txt.length > 30) txt = txt.slice(0, 30) + '…';
      g.fillText(txt, 260, ry + 52);
    });
    y += rh * rows.length + 46;
    if (r.message) {
      g.fillStyle = '#0F766E'; g.font = '700 30px "Noto Sans KR", sans-serif';
      g.fillText('“' + r.message.slice(0, 34) + '”', 60, y);
      y += 52;
    }
    g.fillStyle = '#64748B'; g.font = '500 24px "Noto Sans KR", sans-serif';
    g.fillText((S.name || '') + ' 관리사무소 · 입주민 일동', 60, 1060);
    downloadCanvas(cv, '인테리어공사_안내문_' + r.dong + '동' + r.ho + '호_' + todayStr() + '.png');
  }

  /* 도면 업로드 모달 */
  function openPlanAddModal() {
    openModal({
      title: '🗺️ 도면·조감도 추가',
      html: '<p class="modal-desc">단지 조감도, 동 평면도, 지하주차장 도면 등 사진이나 이미지를 올려 주세요. 입주민이 그 위에 핀을 찍어 문제를 알릴 수 있어요.</p>' +
        '<label class="lbl" for="planTitle">도면 이름</label>' +
        '<input id="planTitle" class="inp" maxlength="40" placeholder="예: 101동 1층 로비 / 지하주차장 B1 / 84㎡ 평면도">' +
        '<label class="lbl" for="planDesc">설명 <span class="lbl-sub">(선택)</span></label>' +
        '<input id="planDesc" class="inp" maxlength="60" placeholder="예: 101동 1층 공용부">' +
        '<label class="lbl" for="planFile">이미지 파일</label>' +
        '<input id="planFile" type="file" accept="image/*" class="inp inp-file">' +
        '<p class="hint">가로 1000px 이하로 자동 압축해서 저장합니다.</p>',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="adm-plan-save" id="btnPlanSave">도면 등록</button>'
    });
  }

  /* 점검 완료/이상 모달 */
  function openCheckDoneModal(id, result) {
    var c = S.checks.filter(function (x) { return x.id === id; })[0]; if (!c) return;
    openModal({
      title: (result === '이상' ? '⚠️ 이상 있음 기록' : '✅ 점검 완료 기록'),
      html: '<p class="modal-desc"><b>' + esc(c.name) + '</b></p>' +
        '<label class="lbl" for="chkDate">점검일</label><input id="chkDate" type="date" class="inp" value="' + todayStr() + '">' +
        '<label class="lbl" for="chkMemo">메모 <span class="lbl-sub">(선택)</span></label>' +
        '<textarea id="chkMemo" class="inp inp-area" rows="2" placeholder="예: 전 동 정상 운행 / 손잡이 파손 교체 요청"></textarea>' +
        '<input type="hidden" id="chkResult" value="' + esc(result) + '">' +
        '<input type="hidden" id="chkId" value="' + esc(id) + '">' +
        '<p class="hint">다음 점검일은 「점검일 + 주기(' + (c.cycle || 30) + '일)」로 자동 계산돼요.</p>',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="adm-check-save" id="btnCheckSave">기록 저장</button>'
    });
  }
  function openCheckEditModal(id) {
    var c = id ? S.checks.filter(function (x) { return x.id === id; })[0] : null;
    openModal({
      title: c ? '🔧 점검 항목 수정' : '＋ 점검 항목 추가',
      html: '<label class="lbl" for="chkName">항목 이름</label>' +
        '<input id="chkName" class="inp" maxlength="50" value="' + esc(c ? c.name : '') + '" placeholder="예: 승강기 월간 정기점검">' +
        '<div class="lbl">분류</div>' + chipGroup('chkCat', CHECK_CATS, c ? (c.category || '승강기') : '승강기') +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="chkCycle">점검 주기(일)</label><input id="chkCycle" class="inp" inputmode="numeric" value="' + (c ? (c.cycle || 30) : 30) + '"></div>' +
          '<div class="fld"><label class="lbl" for="chkLast">최근 점검일</label><input id="chkLast" type="date" class="inp" value="' + (c && c.lastDate ? c.lastDate : todayStr()) + '"></div>' +
        '</div>' +
        '<input type="hidden" id="chkEditId" value="' + esc(id || '') + '">',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="adm-check-edit-save" id="btnCheckEditSave">' + (c ? '수정 저장' : '항목 추가') + '</button>'
    });
  }

  /* ── 실거래가 입력 도우미 + 모달 ─────────────────────────────── */
  function normTradeDate(s) {
    s = String(s || '').trim().replace(/[.\/]/g, '-');
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    if (!m) return '';
    return m[1] + '-' + pad2(Number(m[2])) + '-' + pad2(Number(m[3]));
  }
  function parseManwon(v) {
    if (v == null) return NaN;
    var s = String(v).replace(/,/g, '').replace(/\s+/g, '').replace(/원$/, '');
    if (!s) return NaN;
    var m = /^([0-9]+(?:\.[0-9]+)?)억(?:([0-9]+(?:\.[0-9]+)?)만?)?$/.exec(s);
    if (m) return Math.round(parseFloat(m[1]) * 10000 + (m[2] ? parseFloat(m[2]) : 0));
    m = /^([0-9]+(?:\.[0-9]+)?)만?$/.exec(s);
    if (m) return Math.round(parseFloat(m[1]));
    return NaN;
  }
  function parseTradeKind(s) {
    s = String(s || '').trim();
    if (/매매/.test(s)) return '매매';
    if (/전세/.test(s)) return '전세';
    if (/월세/.test(s)) return '월세';
    return '';
  }
  function splitTradeLine(line, delim) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var c = line.charAt(i);
      if (c === '"') { if (q && line.charAt(i + 1) === '"') { cur += '"'; i++; } else q = !q; }
      else if (c === delim && !q) { out.push(cur.trim()); cur = ''; }
      else cur += c;
    }
    out.push(cur.trim());
    return out;
  }
  /* CSV/탭 텍스트 → {docs, bad}. 형식: 유형,계약일,전용면적,층,금액(만원),월세(만원),비고(단지) */
  function parseTradeCsv(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n').map(function (l) { return l.trim(); })
      .filter(function (l) { return l.length > 0 && l.charAt(0) !== '#'; });
    if (lines.length && lines[0].charCodeAt(0) === 0xFEFF) lines[0] = lines[0].slice(1);
    var docs = [], bad = [];
    lines.forEach(function (line, idx) {
      var delim = (line.indexOf('\t') >= 0 && line.indexOf('\t') > line.indexOf(',')) ? '\t' : ',';
      var c = splitTradeLine(line, delim);
      if (idx === 0 && /유형|종류|kind|거래/.test(c[0] || '') && /면적|area|㎡/.test(c.join(' '))) return;
      var kind = parseTradeKind(c[0]), date = normTradeDate(c[1]);
      var area = parseFloat(String(c[2] || '').replace(/[^0-9.]/g, ''));
      var floor = parseInt(String(c[3] || '').replace(/[^0-9]/g, ''), 10);
      var price = parseManwon(c[4]), rent = parseManwon(c[5]);
      var block = String(c[6] || '').trim().slice(0, 20);
      if (!kind) { bad.push((idx + 1) + '행 유형'); return; }
      if (!date) { bad.push((idx + 1) + '행 날짜'); return; }
      if (!(area > 0 && area < 400)) { bad.push((idx + 1) + '행 면적'); return; }
      if (!(floor > 0)) { bad.push((idx + 1) + '행 층'); return; }
      if (!(price > 0)) { bad.push((idx + 1) + '행 금액'); return; }
      if (kind === '월세' && !(rent > 0)) { bad.push((idx + 1) + '행 월세'); return; }
      docs.push({ kind: kind, date: date, area: Math.round(area * 100) / 100, floor: floor, price: price, rent: kind === '월세' ? rent : 0, block: block });
    });
    return { docs: docs, bad: bad };
  }
  function updateTradeCsvPreview() {
    var el = $('trCsvPreview'), ta = $('trCsv'); if (!el || !ta) return;
    if (!ta.value.trim()) { el.textContent = '0건 인식'; el.className = 'hint'; return; }
    var r = parseTradeCsv(ta.value);
    if (r.bad.length) { el.textContent = '✅ ' + r.docs.length + '건 인식 · ⚠️ ' + r.bad.length + '행 오류 (' + r.bad[0] + ')'; el.className = 'hint tr-csv-bad'; }
    else { el.textContent = '✅ ' + r.docs.length + '건 인식 — 등록 준비 완료'; el.className = 'hint tr-csv-ok'; }
  }
  function openTradeAddModal() {
    openModal({
      title: '＋ 실거래 등록',
      html: '<div class="lbl">거래 유형</div>' + chipGroup('trKindIn', TRADE_KINDS, '매매') +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="trDate">계약일</label><input id="trDate" type="date" class="inp" value="' + todayStr() + '"></div>' +
          '<div class="fld"><label class="lbl" for="trFloor">층</label><input id="trFloor" class="inp" inputmode="numeric" placeholder="예) 18"></div>' +
        '</div>' +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="trArea">전용면적(㎡)</label><input id="trArea" class="inp" inputmode="decimal" placeholder="예) 84.92"></div>' +
          '<div class="fld"><label class="lbl" for="trBlock">단지 <span class="lbl-sub">(선택)</span></label><input id="trBlock" class="inp" maxlength="20" placeholder="예) 1단지"></div>' +
        '</div>' +
        '<label class="lbl" for="trPrice" id="trPriceLbl">거래금액(만원)</label>' +
        '<input id="trPrice" class="inp" inputmode="numeric" placeholder="예) 57000 (= 5억 7,000만원)">' +
        '<div id="trRentWrap" hidden><label class="lbl" for="trRent">월세(만원)</label>' +
          '<input id="trRent" class="inp" inputmode="numeric" placeholder="예) 130 (= 월 130만원)"></div>' +
        '<p class="hint">금액은 만원 단위 숫자로 넣어 주세요. 5억 7,000만원 → <b>57000</b> · 전세 3억 → <b>30000</b> · 월세 3,000/100 → 보증금 <b>3000</b> + 월세 <b>100</b></p>',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="adm-trade-save" id="btnTradeSave">실거래 등록</button>',
      onOpen: function (root) {
        var wrap = root.querySelector('[data-chips][data-target="trKindIn"]');
        var inp = root.querySelector('#trKindIn');
        var sync = function () {
          var kind = (inp || {}).value || '매매';
          var rw = root.querySelector('#trRentWrap'), pl = root.querySelector('#trPriceLbl');
          if (rw) rw.hidden = kind !== '월세';
          if (pl) pl.textContent = kind === '매매' ? '거래금액(만원)' : (kind === '전세' ? '전세 보증금(만원)' : '보증금(만원)');
        };
        if (wrap) wrap.addEventListener('click', function (ev) { if (ev.target.closest('[data-chip]')) setTimeout(sync, 0); });
        sync();
      }
    });
  }
  function openTradeCsvModal() {
    var sample = '유형,계약일,전용면적,층,금액(만원),월세(만원),비고\n' +
      '매매,2026-12-12,84.92,18,57000,,1단지\n' +
      '전세,2026-12-14,84.92,20,27000,,1단지\n' +
      '월세,2026-12-04,84.92,18,6000,130,1단지';
    openModal({
      title: '📥 실거래 CSV 붙여넣기 · 업로드',
      html: '<p class="modal-desc">국토부 실거래 내역을 엑셀에서 복사해 붙여넣거나 CSV 파일을 올려 주세요.<br>첫 줄(제목)은 있어도 되고 없어도 됩니다.</p>' +
        '<div class="tr-csv-head"><span class="lbl">형식</span><span class="hint">유형, 계약일, 전용면적, 층, 금액(만원), 월세(만원), 비고(선택) — 쉼표 또는 탭 구분</span></div>' +
        '<textarea id="trCsv" class="inp inp-area tr-csv" rows="7" spellcheck="false" placeholder="' + esc(sample) + '"></textarea>' +
        '<div class="row tr-csv-row"><label class="btn btn-sm btn-soft tr-file-btn" for="trCsvFile">📄 CSV 파일 선택</label>' +
          '<input id="trCsvFile" type="file" accept=".csv,.txt,text/csv,text/plain" hidden>' +
          '<span id="trCsvPreview" class="hint">0건 인식</span></div>' +
        '<p class="hint">금액은 만원 숫자로 적거나 「5억 7,000만원」처럼 써도 됩니다. 전세는 금액=보증금, 월세는 금액=보증금 + 월세 입력.</p>',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="adm-trade-csv-save" id="btnTradeCsvSave">CSV 일괄 등록</button>'
    });
  }

  /* 공지 작성/수정 모달 */
  function openNoticeModal(id) {
    var n = id ? S.notices.filter(function (x) { return x.id === id; })[0] : null;
    openModal({
      title: n ? '📢 공지 수정' : '📢 새 공지',
      html: '<input type="hidden" id="noticeId" value="' + esc(id || '') + '">' +
        '<div class="lbl">분류</div>' + chipGroup('noticeCat', NOTICE_CATS, n ? (n.category || '일반') : '일반') +
        '<label class="lbl" for="noticeTitle">제목</label>' +
        '<input id="noticeTitle" class="inp" maxlength="70" value="' + esc(n ? n.title : '') + '" placeholder="예: ⚡ 단지 정전 안내 (12/22 09:00~12:00)">' +
        '<label class="lbl" for="noticeBody">내용</label>' +
        '<textarea id="noticeBody" class="inp inp-area" rows="6" placeholder="이웃에게 전할 내용을 적어 주세요.">' + esc(n ? n.body : '') + '</textarea>' +
        '<label class="pin-toggle"><input type="checkbox" id="noticePin"' + (n && n.pinned ? ' checked' : '') + '><span>📌 맨 위에 고정</span></label>',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="adm-notice-save" id="btnNoticeSave">' + (n ? '수정 저장' : '공지 올리기') + '</button>'
    });
  }

  /* 투표 만들기 모달 */
  function openPollModal() {
    openModal({
      title: '🗳️ 새 투표',
      html: '<label class="lbl" for="pollTitle">투표 제목</label>' +
        '<input id="pollTitle" class="inp" maxlength="60" placeholder="예: 지하주차장 LED 조명 교체 방식 투표">' +
        '<label class="lbl" for="pollDesc">설명 <span class="lbl-sub">(선택)</span></label>' +
        '<textarea id="pollDesc" class="inp inp-area" rows="2" placeholder="투표 안내 문구"></textarea>' +
        '<div class="lbl">선택지 <span class="lbl-sub">(2~5개)</span></div>' +
        '<div id="pollOpts">' +
          '<input class="inp poll-opt" placeholder="선택지 1" maxlength="50">' +
          '<input class="inp poll-opt" placeholder="선택지 2" maxlength="50">' +
        '</div>' +
        '<button type="button" class="linkbtn" data-act="adm-poll-opt-add" id="btnPollOptAdd">＋ 선택지 추가</button>' +
        '<label class="lbl" for="pollCloses">마감일 <span class="lbl-sub">(선택)</span></label>' +
        '<input id="pollCloses" type="date" class="inp" value="' + addDays(todayStr(), 7) + '">',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="adm-poll-save" id="btnPollSave">투표 열기</button>'
    });
  }

  /* 방문차량 메모 모달 */
  function openCarMemoModal(id) {
    var v = S.visitors.filter(function (x) { return x.id === id; })[0]; if (!v) return;
    openModal({
      title: '🚗 ' + v.plate + ' 메모',
      html: '<label class="lbl" for="carMemo">메모</label><textarea id="carMemo" class="inp inp-area" rows="2">' + esc(v.memo || '') + '</textarea>' +
        '<input type="hidden" id="carMemoId" value="' + esc(id) + '">',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="adm-car-memo-save" id="btnCarMemoSave">저장</button>'
    });
  }

  /* 관리자 PIN 게이트 */
  function openAdminGate() {
    var hasCode = !!S.code;
    openModal({
      title: '🔐 관리자 모드',
      html: (hasCode
        ? '<p class="modal-desc"><b>' + esc(S.name) + '</b><br>관리자 PIN 4자리를 입력하세요.</p>'
        : '<p class="modal-desc">관리할 단지 코드 6자리와 관리자 PIN을 입력하세요.<br>기본 PIN은 <b>1800</b> 입니다.</p>' +
          '<input id="agCode" class="inp inp-code" maxlength="6" placeholder="단지 코드 6자리" autocapitalize="characters" autocomplete="off">') +
        '<input id="agPin" class="inp inp-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="관리자 PIN">' +
        '<div class="err" id="agErr" hidden></div>',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="admin-login" id="agSubmit">잠금 해제</button>',
      onOpen: function (root) {
        var p = root.querySelector('#agPin'); if (p) setTimeout(function () { try { p.focus(); } catch (e) { } }, 60);
      }
    });
  }

  /* 새 단지 만들기 */
  function openCreateModal() {
    openModal({
      title: '🏢 새 단지 만들기',
      html: '<p class="modal-desc">관리사무소에서 새 단지를 열면 6자리 코드·초대 링크·QR이 바로 만들어집니다.</p>' +
        '<label class="lbl" for="ccName">단지 이름</label><input id="ccName" class="inp" maxlength="40" placeholder="예: ○○아파트 1단지">' +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="ccUnits">세대수</label><input id="ccUnits" class="inp" inputmode="numeric" placeholder="예: 500"></div>' +
          '<div class="fld"><label class="lbl" for="ccPin">관리자 PIN</label><input id="ccPin" class="inp inp-pin" inputmode="numeric" maxlength="4" value="' + DEFAULT_PIN + '"></div>' +
        '</div>' +
        '<label class="lbl" for="ccAddr">주소·설명 <span class="lbl-sub">(선택)</span></label><input id="ccAddr" class="inp" maxlength="80" placeholder="예: 광주광역시 ○○구 ○○로 123">',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="create-complex" id="btnCreateComplex">단지 만들기</button>'
    });
  }

  /* 단위/단지 변경 */
  function openUnitModal() {
    openModal({
      title: '동·호수 변경',
      html: '<div class="row">' +
        '<div class="fld"><label class="lbl" for="muDong">동</label><input id="muDong" class="inp inp-num" inputmode="numeric" maxlength="4" value="' + esc(S.dong) + '"></div>' +
        '<div class="fld"><label class="lbl" for="muHo">호</label><input id="muHo" class="inp inp-num" inputmode="numeric" maxlength="5" value="' + esc(S.ho) + '"></div>' +
      '</div>',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="unit-save-modal" id="btnUnitSaveModal">저장</button>'
    });
  }

  /* ── 동작(핸들러) ─────────────────────────────────────────────── */
  var H = {};

  H['modal-close'] = function () { closeModal(); };
  H['modal-ov'] = function () { closeModal(); };

  /* 브랜드 로고 5번 탭 → 관리자 */
  var brandTaps = { n: 0, t: 0 };
  H['brand-tap'] = function () {
    var now = Date.now();
    if (now - brandTaps.t > 2500) brandTaps.n = 0;
    brandTaps.t = now; brandTaps.n++;
    if (brandTaps.n >= 5) { brandTaps.n = 0; openAdminGate(); }
  };
  H['admin-gate'] = function () { openAdminGate(); };

  /* 온보딩 */
  H['ob-enter'] = function () {
    var v = ($('obCode') || {}).value || '';
    enterComplex(v);
  };
  H['ob-pilot'] = function () {
    enterComplex(PILOT_CODE, { seed: true }).then(function (ok) { if (ok && !S.dong) { var d = $('uDong'); if (d) d.focus(); } });
  };
  H['ob-create'] = function () { openCreateModal(); };
  H['create-complex'] = function () {
    var name = (($('ccName') || {}).value || '').trim();
    var units = parseInt((($('ccUnits') || {}).value || '').replace(/[^0-9]/g, ''), 10) || 0;
    var pin = (($('ccPin') || {}).value || '').trim();
    var addr = (($('ccAddr') || {}).value || '').trim();
    if (name.length < 2) { toast('단지 이름을 입력해 주세요.'); return; }
    if (!/^\d{4}$/.test(pin)) { toast('관리자 PIN은 숫자 4자리로 정해 주세요.'); return; }
    var code = AptCloud.randomCode(6);
    var now = Date.now();
    hashPin(code, pin).then(function (hash) {
      var meta = { name: name, units: units, address: addr, adminPin: hash, createdAt: now, updatedAt: now, schema: 1 };
      return AptCloud.createComplex(code, meta).then(function () {
        return AptCloud.setMany(code, [AptSeed.welcomeNotice(now, name)].concat(AptSeed.defaultChecks(now)));
      }).then(function () { return meta; });
    }).then(function (meta) {
      S.code = code; applyMeta(meta); saveSel(); loadMyReports(); resolveAirpass();
      try { sessionStorage.setItem(SS_ADMIN, code); } catch (e) { }
      S.admin = true; S.adminTab = 'settings'; S.route = 'home';
      startListen(); closeModal(); render();
      toast('단지가 만들어졌어요! 초대 링크와 QR을 입주민에게 알려 주세요.');
    }).catch(function (e) {
      console.warn(e); toast('단지를 만들지 못했어요. 잠시 후 다시 시도해 주세요.');
    });
  };
  H['admin-login'] = function () {
    var errEl = $('agErr');
    function err(m) { if (errEl) { errEl.textContent = m; errEl.hidden = false; } toast(m); }
    var code = S.code || AptCloud.normCode((($('agCode') || {}).value) || '');
    var pin = ((($('agPin') || {}).value) || '').trim();
    if (code.length !== 6) { err('단지 코드 6자리를 입력해 주세요.'); return; }
    if (!/^\d{4}$/.test(pin)) { err('관리자 PIN 4자리를 입력해 주세요.'); return; }
    var p = (code === PILOT_CODE ? ensurePilotSeeded() : AptCloud.getMeta(code));
    p.then(function (m) {
      if (!m || !m.exists) { err('그 단지 코드를 찾을 수 없어요.'); return; }
      return hashPin(code, pin).then(function (hash) {
        var stored = (m.data && m.data.adminPin) || '';
        if (hash !== stored) { err('PIN이 맞지 않아요.'); return; }
        var wasOther = S.code !== code;
        if (wasOther) { stopListen(); S.code = code; applyMeta(m.data); saveSel(); loadMyReports(); resolveAirpass(); }
        try { sessionStorage.setItem(SS_ADMIN, code); } catch (e) { }
        S.admin = true; S.adminTab = 'dash';
        if (wasOther || !S.unsub) startListen();
        closeModal(); render();
        toast('관리자 모드로 들어왔어요.');
      });
    }).catch(function (e) { console.warn(e); err('서버에 연결하지 못했어요.'); });
  };

  /* 단위 */
  function saveUnit(dong, ho) {
    dong = String(dong || '').replace(/[^0-9]/g, '');
    ho = String(ho || '').replace(/[^0-9]/g, '');
    if (!dong || !ho) { toast('동과 호수를 숫자로 입력해 주세요.'); return false; }
    S.dong = dong; S.ho = ho; S.unitKey = dong + '-' + ho;
    saveSel();
    return true;
  }
  H['unit-save'] = function () {
    if (saveUnit((($('uDong') || {}).value), (($('uHo') || {}).value))) {
      S.route = 'home'; render(); toast(S.dong + '동 ' + S.ho + '호로 입장했어요.');
    }
  };
  H['unit-save-modal'] = function () {
    if (saveUnit((($('muDong') || {}).value), (($('muHo') || {}).value))) { closeModal(); render(); toast('동·호수를 저장했어요.'); }
  };
  H['change-unit'] = function () { openUnitModal(); };
  H['change-complex'] = function () {
    confirmModal('단지 변경', '다른 단지 코드로 들어가시겠어요?<br>이 기기에 저장된 입장 정보만 지워지고 단지 자료는 그대로 남아요.', '다른 단지로', 'do-change-complex');
  };
  H['do-change-complex'] = function () {
    clearSel(); resetComplexState(); closeModal(); render();
  };

  /* 관리자 화면 전환 */
  H['admin-exit'] = function () {
    S.admin = false; try { sessionStorage.removeItem(SS_ADMIN); } catch (e) { }
    S.route = (S.dong && S.ho) ? 'home' : 'unit';
    render(); toast('입주민 화면으로 돌아왔어요.');
  };
  H['adm-tab'] = function (el) { S.adminTab = el.getAttribute('data-tab'); window.scrollTo(0, 0); render(); };
  H['adm-goto'] = function (el) {
    S.adminTab = el.getAttribute('data-tab');
    if (el.getAttribute('data-type')) S.admCompType = el.getAttribute('data-type');
    if (el.getAttribute('data-status')) S.admCompStatus = el.getAttribute('data-status');
    if (el.getAttribute('data-sub')) S.admSub = el.getAttribute('data-sub');
    if (el.getAttribute('data-plan')) S.admMapPlan = el.getAttribute('data-plan');
    var f = el.getAttribute('data-f');
    if (f) {
      if (S.adminTab === 'reno') S.admRenoF = f;
      else if (S.adminTab === 'cars') S.admCarF = f;
      else if (S.adminTab === 'checks') S.admCheckF = f;
      else if (S.adminTab === 'verify') S.admVfFilter = f;
    }
    window.scrollTo(0, 0); render();
  };

  /* 입주민 공통 */
  H['go'] = function (el) {
    S.route = el.getAttribute('data-route') || 'home';
    if (el.getAttribute('data-sub')) S.compTab = el.getAttribute('data-sub');
    if (S.route === 'map') { S.pendingPin = null; }
    window.scrollTo(0, 0); render();
  };
  H['notice-cat'] = function (el) { S.noticeCat = el.getAttribute('data-cat'); render(); };
  H['notice-open'] = function (el) { openNoticeDetail(el.getAttribute('data-id')); };
  H['comp-tab'] = function (el) { S.compTab = el.getAttribute('data-tab'); render(); };

  /* 민원 접수 */
  H['complaint-new'] = function () {
    if (!S.unitKey) { toast('먼저 동·호수를 정해 주세요.'); return; }
    openComplaintForm();
  };
  H['complaint-submit'] = function () {
    var title = (($('compTitle') || {}).value || '').trim();
    var detail = (($('compDetail') || {}).value || '').trim();
    var category = ($('compCat') || {}).value || '기타';
    if (title.length < 2) { toast('제목을 2자 이상 적어 주세요.'); return; }
    var now = Date.now();
    var id = uid('c');
    var doc = {
      type: '민원', category: category, title: title, detail: detail,
      dong: S.dong, ho: S.ho, unitKey: S.unitKey, status: '접수',
      assignee: '', memo: '', reply: '', createdAt: now, updatedAt: now
    };
    AptCloud.setDoc(S.code, 'complaints', id, doc).then(function () {
      closeModal(); toast('접수했어요. 처리 상황은 실시간으로 알려 드려요.');
    }).catch(function (e) { console.warn(e); toast('접수하지 못했어요. 다시 시도해 주세요.'); });
  };

  /* 주민신고 */
  H['report-new'] = function () {
    if (!S.unitKey) { toast('먼저 동·호수를 정해 주세요.'); return; }
    openReportForm();
  };
  H['report-photo-clear'] = function () {
    reportPhoto = null;
    var nm = $('reportPhotoName'); if (nm) nm.textContent = '첨부된 사진 없음';
    var cl = $('reportPhotoClear'); if (cl) cl.hidden = true;
    var f = $('reportPhotoFile'); if (f) f.value = '';
  };
  H['report-submit'] = function () {
    var rc = ($('reportCat') || {}).value || '기타';
    var loc = (($('reportLoc') || {}).value || '').trim();
    var detail = (($('reportDetail') || {}).value || '').trim();
    var anon = !!(($('reportAnon') || {}).checked);
    if (!loc && !detail && !reportPhoto) { toast('위치나 내용을 적어 주세요.'); return; }
    var urgent = rc.indexOf('긴급') >= 0;
    var now = Date.now();
    var id = uid('r');
    var doc = {
      type: '신고', reportType: rc, category: rc,
      title: (urgent ? '⚠️ 긴급 · ' : '') + rc + ' 신고',
      detail: detail, locationNote: loc, anonymous: anon, urgent: urgent,
      dong: anon ? '' : S.dong, ho: anon ? '' : S.ho, unitKey: anon ? 'anon' : S.unitKey,
      status: '접수', assignee: '', memo: '', reply: '', createdAt: now, updatedAt: now
    };
    if (reportPhoto) doc.photo = reportPhoto;
    AptCloud.setDoc(S.code, 'complaints', id, doc).then(function () {
      addMyReport(id);
      closeModal(); render();
      toast('신고가 접수됐어요. 관리사무소가 바로 확인합니다.');
    }).catch(function (e) { console.warn(e); toast('신고하지 못했어요. 다시 시도해 주세요.'); });
  };
  H['photo-view'] = function (el) {
    var c = getComplaint(el.getAttribute('data-id')); if (!c || !c.photo) return;
    openModal({ title: '📷 신고 사진', html: '<img class="photo-big" src="' + c.photo + '" alt="신고 사진">', foot: '<button type="button" class="btn btn-soft btn-block" data-act="modal-close">닫기</button>' });
  };

  /* 도면 */
  H['plan-select'] = function (el) { S.mapPlan = el.getAttribute('data-plan'); S.pendingPin = null; render(); };
  H['map-toggle-pins'] = function () { S.mapPins = !S.mapPins; render(); };
  H['map-filter'] = function (el) { S.mapFilter = el.getAttribute('data-f'); render(); };
  H['pin-open'] = function (el, ev) { if (ev) ev.stopPropagation(); openPinDetailModal(el.getAttribute('data-id')); };
  H['pin-submit'] = function () {
    var memo = (($('pinMemo') || {}).value || '').trim();
    var type = ($('pinType') || {}).value || '기타';
    var desc = (($('pinDesc') || {}).value || '').trim();
    var plan = S.pendingPin && planById(S.pendingPin.planId);
    if (!plan) { closeModal(); return; }
    if (!memo && !desc) { toast('위치 메모나 설명을 적어 주세요.'); return; }
    var now = Date.now();
    var id = uid('c');
    var doc = {
      type: '민원', category: type,
      title: memo || (plan.title + ' · ' + type + ' 의심'),
      detail: desc, dong: S.dong, ho: S.ho, unitKey: S.unitKey, status: '접수',
      assignee: '', memo: '', reply: '',
      planId: plan.id, px: S.pendingPin.x, py: S.pendingPin.y, pinLabel: memo,
      createdAt: now, updatedAt: now
    };
    AptCloud.setDoc(S.code, 'complaints', id, doc).then(function () {
      closeModal(); toast('도면에 핀을 남겼어요. 관리사무소가 확인합니다.'); render();
    }).catch(function (e) { console.warn(e); toast('접수하지 못했어요. 다시 시도해 주세요.'); });
  };

  /* 방문차량 */
  H['car-register'] = function () {
    var plate = (($('carPlate') || {}).value || '').trim().toUpperCase();
    var date = (($('carDate') || {}).value || '').trim() || todayStr();
    var purpose = ($('carPurpose') || {}).value || '방문';
    if (plate.length < 4) { toast('차량번호를 입력해 주세요. 예) 12가 3456'); return; }
    var now = Date.now(); var id = uid('v');
    var doc = { plate: plate, date: date, purpose: purpose, dong: S.dong, ho: S.ho, unitKey: S.unitKey, status: '예약', memo: '', createdAt: now, updatedAt: now };
    AptCloud.setDoc(S.code, 'visitors', id, doc).then(function () {
      toast('방문차량을 등록했어요. 관리사무소에서 입차를 확인해요.');
      render();
    }).catch(function (e) { console.warn(e); toast('등록하지 못했어요. 다시 시도해 주세요.'); });
  };
  H['car-cancel'] = function (el) {
    var id = el.getAttribute('data-id');
    confirmModal('등록 취소', '이 방문차량 등록을 취소할까요?', '취소하기', 'car-cancel-yes', { id: id });
  };
  H['car-cancel-yes'] = function (el) {
    var id = el.getAttribute('data-id');
    AptCloud.deleteDoc(S.code, 'visitors', id).then(function () { closeModal(); toast('방문차량 등록을 취소했어요.'); })
      .catch(function () { toast('취소하지 못했어요.'); });
  };

  /* 투표 */
  H['poll-choose'] = function (el) {
    var poll = el.getAttribute('data-poll'), opt = el.getAttribute('data-opt');
    S.pollChoice[poll] = opt; render();
  };
  H['poll-vote'] = function (el) {
    var pollId = el.getAttribute('data-poll');
    var opt = S.pollChoice[pollId];
    if (!opt) { toast('선택지를 먼저 골라 주세요.'); return; }
    if (!S.unitKey) { toast('먼저 동·호수를 정해 주세요.'); return; }
    var docId = pollId + '__' + S.unitKey;
    var doc = { pollId: pollId, optionId: opt, dong: S.dong, ho: S.ho, unitKey: S.unitKey, createdAt: Date.now() };
    AptCloud.setDoc(S.code, 'votes', docId, doc).then(function () {
      toast('소중한 한 표, 잘 접수됐어요!');
    }).catch(function (e) { console.warn(e); toast('투표하지 못했어요. 다시 시도해 주세요.'); });
  };

  /* 공사 신고 */
  H['reno-new'] = function () {
    if (!S.unitKey) { toast('먼저 동·호수를 정해 주세요.'); return; }
    openRenoForm();
  };
  H['reno-submit'] = function () {
    var sd = (($('renoStart') || {}).value || '').trim();
    var ed = (($('renoEnd') || {}).value || '').trim();
    var st = (($('renoStartT') || {}).value || '09:00');
    var et = (($('renoEndT') || {}).value || '17:00');
    var kind = ($('renoKind') || {}).value || '기타';
    var detail = (($('renoDetail') || {}).value || '').trim();
    var contact = (($('renoContact') || {}).value || '').trim();
    var msg = (($('renoMsg') || {}).value || '').trim();
    if (!sd || !ed) { toast('공사 기간을 정해 주세요.'); return; }
    if (ed < sd) { toast('종료일이 시작일보다 빠를 수 없어요.'); return; }
    var now = Date.now(); var id = uid('rn');
    var doc = {
      dong: S.dong, ho: S.ho, unitKey: S.unitKey, startDate: sd, endDate: ed, workTime: st + '~' + et,
      kind: kind, detail: detail, contact: contact, message: msg, status: '신청', adminNote: '',
      createdAt: now, updatedAt: now
    };
    AptCloud.setDoc(S.code, 'renovations', id, doc).then(function () {
      closeModal(); toast('공사 신고를 접수했어요. 관리사무소 승인 후 이웃에게 안내돼요.');
      S.compTab = 'reno'; if (S.route !== 'complaints') S.route = 'complaints';
      render();
    }).catch(function (e) { console.warn(e); toast('신고하지 못했어요. 다시 시도해 주세요.'); });
  };
  H['reno-notice'] = function (el) { openRenoNotice(el.getAttribute('data-id')); };
  H['reno-print'] = function () { try { window.print(); } catch (e) { toast('인쇄 창을 열지 못했어요.'); } };
  H['reno-png'] = function (el) {
    var r = S.renovations.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!r) return;
    drawRenoNoticePng(r);
  };

  /* ── 관리자: 민원·신고 ── */
  H['adm-comp-type'] = function (el) { S.admCompType = el.getAttribute('data-t'); render(); };
  H['adm-comp-filter'] = function (el) { S.admCompStatus = el.getAttribute('data-f'); render(); };
  function saveComplaintFields(id, status) {
    var replyEl = $('reply-' + id), asEl = $('assignee-' + id), memoEl = $('memo-' + id);
    var upd = { updatedAt: Date.now() };
    if (replyEl) upd.reply = replyEl.value.trim();
    if (asEl) upd.assignee = asEl.value.trim();
    if (memoEl) upd.memo = memoEl.value.trim();
    if (status) upd.status = status;
    return AptCloud.setDoc(S.code, 'complaints', id, upd, true).then(function () {
      return status ? ('상태를 「' + status + '」로 바꿨어요.' + (upd.reply ? ' 답변도 저장됨' : '')) : '답변과 메모를 저장했어요.';
    });
  }
  H['adm-comp-reply-save'] = function (el) {
    var id = el.getAttribute('data-id');
    saveComplaintFields(id, null).then(function (m) { toast(m); }).catch(function () { toast('저장하지 못했어요.'); });
  };
  H['adm-comp-status'] = function (el) {
    var id = el.getAttribute('data-id'); var status = el.getAttribute('data-status');
    // 대시보드 빠른 버튼은 카드 필드가 없으므로 상태만 바꾼다
    var hasFields = !!$('reply-' + id);
    if (hasFields) {
      saveComplaintFields(id, status).then(function (m) { toast(m); }).catch(function () { toast('바꾸지 못했어요.'); });
    } else {
      AptCloud.setDoc(S.code, 'complaints', id, { status: status, updatedAt: Date.now() }, true)
        .then(function () { toast('상태를 「' + status + '」로 바꿨어요.'); })
        .catch(function () { toast('바꾸지 못했어요.'); });
    }
  };
  H['adm-comp-delete'] = function (el) {
    var id = el.getAttribute('data-id');
    confirmModal('민원 삭제', '이 민원·신고를 삭제할까요? 되돌릴 수 없어요.', '삭제', 'adm-comp-delete-yes', { id: id });
  };
  H['adm-comp-delete-yes'] = function (el) {
    AptCloud.deleteDoc(S.code, 'complaints', el.getAttribute('data-id')).then(function () { closeModal(); toast('삭제했어요.'); })
      .catch(function () { toast('삭제하지 못했어요.'); });
  };

  /* ── 관리자: 도면 핀 관제 ── */
  H['adm-plan-select'] = function (el) { S.admMapPlan = el.getAttribute('data-plan'); render(); };
  H['adm-map-filter'] = function (el) { S.admMapFilter = el.getAttribute('data-f'); render(); };
  function openAdminPinModal(id) {
    var c = getComplaint(id); if (!c) return;
    var plan = c.planId ? planById(c.planId) : null;
    var sk = statusKey(c.status || '접수');
    var stBtns = ['접수', '처리중', '완료'].map(function (s) {
      var on = (c.status || '접수') === s;
      return '<button type="button" class="btn btn-sm' + (on ? ' is-on' : ' btn-soft') + '" data-act="adm-pin-status" data-id="' + esc(c.id) + '" data-status="' + s + '">' + s + '</button>';
    }).join('');
    openModal({
      title: (c.type === '신고' ? '🚨 주민신고 · ' : '🗺️ 도면 핀 · ') + esc(c.category || ''),
      html: '<div class="nd-top">' + (c.urgent ? '<span class="bdg bdg-urgent">긴급</span>' : '') + '<span class="badge st-' + sk + '">' + esc(c.status || '접수') + '</span>' +
          '<span class="ac-unit">' + (c.anonymous ? '🙈 익명 신고' : esc(c.dong) + '동 ' + esc(c.ho) + '호') + '</span><span class="n-time">' + ago(c.createdAt) + '</span></div>' +
        '<b class="pin-d-title">' + esc(c.title) + '</b>' +
        (c.detail ? '<p class="pin-d-detail">' + esc(c.detail) + '</p>' : '') +
        (plan ? '<div class="cp-loc">🗺 ' + esc(plan.title) + ' · ' + esc(c.pinLabel || '위치 메모 없음') + '</div>' : '') +
        (c.locationNote ? '<div class="cp-loc">📍 ' + esc(c.locationNote) + '</div>' : '') +
        (c.photo ? '<img class="cp-photo" src="' + c.photo + '" alt="신고 사진">' : '') +
        '<div class="lbl">상태</div><div class="chips chips-inline">' + stBtns + '</div>' +
        '<div class="row">' +
          '<div class="fld"><label class="lbl" for="admPinAssignee">담당</label><input id="admPinAssignee" class="inp inp-sm" value="' + esc(c.assignee || '') + '" placeholder="예: 시설팀"></div>' +
          '<div class="fld"><label class="lbl" for="admPinMemo">내부 메모</label><input id="admPinMemo" class="inp inp-sm" value="' + esc(c.memo || '') + '" placeholder="관리사무소 내부용"></div>' +
        '</div>' +
        '<label class="lbl" for="admPinReply">관리사무소 공식 답변 <span class="lbl-sub">(입주민 화면에 보여요)</span></label>' +
        '<textarea id="admPinReply" class="inp inp-area" rows="2" placeholder="예: 확인했습니다. 12/20 조치하겠습니다.">' + esc(c.reply || '') + '</textarea>',
      foot: '<button type="button" class="btn btn-primary btn-block" data-act="adm-pin-save" data-id="' + esc(c.id) + '" id="btnAdmPinSave">답변·메모 저장</button>'
    });
  }
  H['adm-pin-open'] = function (el) { openAdminPinModal(el.getAttribute('data-id')); };
  function saveAdminPinFields(id, status) {
    var upd = { updatedAt: Date.now() };
    var a = $('admPinReply'), b = $('admPinAssignee'), m = $('admPinMemo');
    if (a) upd.reply = a.value.trim();
    if (b) upd.assignee = b.value.trim();
    if (m) upd.memo = m.value.trim();
    if (status) upd.status = status;
    return AptCloud.setDoc(S.code, 'complaints', id, upd, true).then(function () {
      toast(status ? ('「' + status + '」(' + '저장됨)') : '답변·메모를 저장했어요.');
      // 모달을 새 자료로 다시 그린다
      var c = getComplaint(id);
      if (c) openAdminPinModal(id);
    });
  }
  H['adm-pin-status'] = function (el) {
    saveAdminPinFields(el.getAttribute('data-id'), el.getAttribute('data-status')).catch(function () { toast('저장하지 못했어요.'); });
  };
  H['adm-pin-save'] = function (el) {
    saveAdminPinFields(el.getAttribute('data-id'), null).catch(function () { toast('저장하지 못했어요.'); });
  };
  H['adm-plan-add'] = function () { openPlanAddModal(); };
  H['adm-plan-save'] = function () {
    var title = (($('planTitle') || {}).value || '').trim();
    var desc = (($('planDesc') || {}).value || '').trim();
    var f = $('planFile');
    var file = f && f.files && f.files[0];
    if (title.length < 2) { toast('도면 이름을 입력해 주세요.'); return; }
    if (!file) { toast('이미지 파일을 골라 주세요.'); return; }
    compressImage(file, 1000, 0.72).then(function (dataUrl) {
      var now = Date.now(); var id = uid('plan');
      var doc = { title: title, desc: desc, kind: 'custom', src: dataUrl, createdAt: now, updatedAt: now };
      return AptCloud.setDoc(S.code, 'plans', id, doc).then(function () {
        closeModal(); S.admMapPlan = id; toast('도면을 등록했어요. 이제 입주민이 이 도면에 핀을 찍을 수 있어요.');
      });
    }).catch(function (e) { console.warn(e); toast('도면을 등록하지 못했어요. (이미지가 너무 크면 실패할 수 있어요)'); });
  };
  H['adm-plan-delete'] = function (el) {
    var id = el.getAttribute('data-id');
    confirmModal('도면 삭제', '이 도면을 삭제할까요? 이 도면에 찍힌 핀은 민원 목록에 남아요.', '삭제', 'adm-plan-delete-yes', { id: id });
  };
  H['adm-plan-delete-yes'] = function (el) {
    var id = el.getAttribute('data-id');
    AptCloud.deleteDoc(S.code, 'plans', id).then(function () {
      if (S.admMapPlan === id) S.admMapPlan = 'builtin-site';
      closeModal(); toast('도면을 삭제했어요.');
    }).catch(function () { toast('삭제하지 못했어요.'); });
  };

  /* ── 관리자: 공사 ── */
  H['adm-reno-filter'] = function (el) { S.admRenoF = el.getAttribute('data-f'); render(); };
  H['adm-reno-status'] = function (el) {
    var id = el.getAttribute('data-id'); var status = el.getAttribute('data-status');
    var noteEl = $('renoNote-' + id);
    var upd = { status: status, updatedAt: Date.now() };
    if (noteEl) upd.adminNote = noteEl.value.trim();
    AptCloud.setDoc(S.code, 'renovations', id, upd, true).then(function () {
      toast(status === '승인' ? '승인·게시했어요. 입주민 화면 공사 안내에 바로 올라갑니다.' : ('「' + status + '」로 바꿨어요.'));
    }).catch(function () { toast('바꾸지 못했어요.'); });
  };
  H['adm-reno-delete'] = function (el) {
    var id = el.getAttribute('data-id');
    confirmModal('공사 신고 삭제', '이 공사 신고를 삭제할까요?', '삭제', 'adm-reno-delete-yes', { id: id });
  };
  H['adm-reno-delete-yes'] = function (el) {
    AptCloud.deleteDoc(S.code, 'renovations', el.getAttribute('data-id')).then(function () { closeModal(); toast('삭제했어요.'); })
      .catch(function () { toast('삭제하지 못했어요.'); });
  };

  /* ── 관리자: 점검 ── */
  H['adm-check-filter'] = function (el) { S.admCheckF = el.getAttribute('data-f'); render(); };
  H['adm-check-done'] = function (el) { openCheckDoneModal(el.getAttribute('data-id'), el.getAttribute('data-result')); };
  H['adm-check-save'] = function () {
    var id = ($('chkId') || {}).value; var date = (($('chkDate') || {}).value || todayStr());
    var memo = (($('chkMemo') || {}).value || '').trim(); var result = ($('chkResult') || {}).value || '완료';
    var c = S.checks.filter(function (x) { return x.id === id; })[0]; if (!c) { closeModal(); return; }
    var next = addDays(date, c.cycle || 30);
    var hist = (c.history || []).slice(0, 9);
    hist.unshift({ date: date, result: result, memo: memo });
    var upd = { lastDate: date, nextDate: next, status: result, memo: memo, updatedAt: Date.now(), history: hist };
    AptCloud.setDoc(S.code, 'checks', id, upd, true).then(function () {
      closeModal(); toast(result === '이상' ? '이상 있음으로 기록했어요.' : '점검 완료로 기록했어요. 다음 점검일 ' + fmtYMD(next));
    }).catch(function () { toast('기록하지 못했어요.'); });
  };
  H['adm-check-add'] = function () { openCheckEditModal(null); };
  H['adm-check-edit'] = function (el) { openCheckEditModal(el.getAttribute('data-id')); };
  H['adm-check-edit-save'] = function () {
    var id = ($('chkEditId') || {}).value; var name = (($('chkName') || {}).value || '').trim();
    var cat = ($('chkCat') || {}).value || '기타';
    var cycle = parseInt((($('chkCycle') || {}).value || '').replace(/[^0-9]/g, ''), 10) || 30;
    var last = (($('chkLast') || {}).value || todayStr());
    if (name.length < 2) { toast('항목 이름을 입력해 주세요.'); return; }
    var next = addDays(last, cycle);
    if (id) {
      var c = S.checks.filter(function (x) { return x.id === id; })[0];
      var upd = { name: name, category: cat, cycle: cycle, lastDate: last, nextDate: next, updatedAt: Date.now() };
      AptCloud.setDoc(S.code, 'checks', id, upd, true).then(function () { closeModal(); toast('점검 항목을 수정했어요.'); })
        .catch(function () { toast('수정하지 못했어요.'); });
    } else {
      var nid = uid('chk');
      var doc = { name: name, category: cat, cycle: cycle, lastDate: last, nextDate: next, status: '완료', memo: '', updatedAt: Date.now(), history: [{ date: last, result: '완료', memo: '' }] };
      AptCloud.setDoc(S.code, 'checks', nid, doc).then(function () { closeModal(); toast('점검 항목을 추가했어요.'); })
        .catch(function () { toast('추가하지 못했어요.'); });
    }
  };
  H['adm-check-delete'] = function (el) {
    var id = el.getAttribute('data-id');
    confirmModal('점검 항목 삭제', '이 점검 항목을 삭제할까요?', '삭제', 'adm-check-delete-yes', { id: id });
  };
  H['adm-check-delete-yes'] = function (el) {
    AptCloud.deleteDoc(S.code, 'checks', el.getAttribute('data-id')).then(function () { closeModal(); toast('삭제했어요.'); })
      .catch(function () { toast('삭제하지 못했어요.'); });
  };

  /* ── 관리자: 공지·투표 ── */
  H['adm-sub'] = function (el) { S.admSub = el.getAttribute('data-sub'); render(); };
  H['adm-notice-new'] = function () { openNoticeModal(null); };
  H['adm-notice-edit'] = function (el) { openNoticeModal(el.getAttribute('data-id')); };
  H['adm-notice-save'] = function () {
    var id = ($('noticeId') || {}).value;
    var cat = ($('noticeCat') || {}).value || '일반';
    var title = (($('noticeTitle') || {}).value || '').trim();
    var body = (($('noticeBody') || {}).value || '').trim();
    var pin = !!(($('noticePin') || {}).checked);
    if (title.length < 2) { toast('제목을 입력해 주세요.'); return; }
    var now = Date.now();
    if (id) {
      var upd = { category: cat, title: title, body: body, pinned: pin, updatedAt: now };
      AptCloud.setDoc(S.code, 'notices', id, upd, true).then(function () { closeModal(); toast('공지를 수정했어요.'); })
        .catch(function () { toast('수정하지 못했어요.'); });
    } else {
      var nid = uid('n');
      var doc = { category: cat, title: title, body: body, pinned: pin, author: '관리사무소', createdAt: now, updatedAt: now };
      AptCloud.setDoc(S.code, 'notices', nid, doc).then(function () { closeModal(); toast(pin ? '공지를 올렸어요. 맨 위에 고정됩니다.' : '공지를 올렸어요.'); })
        .catch(function () { toast('공지를 올리지 못했어요.'); });
    }
  };
  H['adm-notice-pin'] = function (el) {
    var id = el.getAttribute('data-id');
    var n = S.notices.filter(function (x) { return x.id === id; })[0]; if (!n) return;
    AptCloud.setDoc(S.code, 'notices', id, { pinned: !n.pinned, updatedAt: Date.now() }, true).then(function () {
      toast(!n.pinned ? '맨 위에 고정했어요.' : '고정을 풀었어요.');
    }).catch(function () { toast('바꾸지 못했어요.'); });
  };
  H['adm-notice-delete'] = function (el) {
    var id = el.getAttribute('data-id');
    confirmModal('공지 삭제', '이 공지를 삭제할까요?', '삭제', 'adm-notice-delete-yes', { id: id });
  };
  H['adm-notice-delete-yes'] = function (el) {
    AptCloud.deleteDoc(S.code, 'notices', el.getAttribute('data-id')).then(function () { closeModal(); toast('공지를 삭제했어요.'); })
      .catch(function () { toast('삭제하지 못했어요.'); });
  };
  H['adm-poll-new'] = function () { openPollModal(); };
  H['adm-poll-opt-add'] = function () {
    var box = $('pollOpts'); if (!box) return;
    if (box.querySelectorAll('.poll-opt').length >= 5) { toast('선택지는 최대 5개까지 넣을 수 있어요.'); return; }
    var inp = document.createElement('input'); inp.className = 'inp poll-opt'; inp.maxLength = 50;
    inp.placeholder = '선택지 ' + (box.querySelectorAll('.poll-opt').length + 1);
    box.appendChild(inp); inp.focus();
  };
  H['adm-poll-save'] = function () {
    var title = (($('pollTitle') || {}).value || '').trim();
    var desc = (($('pollDesc') || {}).value || '').trim();
    var closes = (($('pollCloses') || {}).value || '').trim();
    var opts = Array.prototype.map.call(document.querySelectorAll('.poll-opt'), function (i) { return (i.value || '').trim(); }).filter(function (v) { return v.length > 0; });
    if (title.length < 2) { toast('투표 제목을 입력해 주세요.'); return; }
    if (opts.length < 2) { toast('선택지를 2개 이상 입력해 주세요.'); return; }
    var now = Date.now(); var id = uid('poll');
    var doc = {
      title: title, desc: desc, options: opts.map(function (t, i) { return { id: 'o' + (i + 1), text: t }; }),
      status: 'open', closesAt: closes || '', createdAt: now, closedAt: null
    };
    AptCloud.setDoc(S.code, 'polls', id, doc).then(function () { closeModal(); toast('투표를 열었어요.'); })
      .catch(function () { toast('투표를 만들지 못했어요.'); });
  };
  H['adm-poll-close'] = function (el) {
    var id = el.getAttribute('data-id');
    var p = S.polls.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var closing = p.status === 'open';
    AptCloud.setDoc(S.code, 'polls', id, { status: closing ? 'closed' : 'open', closedAt: closing ? Date.now() : null, updatedAt: Date.now() }, true).then(function () {
      toast(closing ? '투표를 마감했어요.' : '투표를 다시 열었어요.');
    }).catch(function () { toast('바꾸지 못했어요.'); });
  };
  H['adm-poll-delete'] = function (el) {
    var id = el.getAttribute('data-id');
    confirmModal('투표 삭제', '이 투표와 투표 기록을 모두 삭제할까요?', '삭제', 'adm-poll-delete-yes', { id: id });
  };
  H['adm-poll-delete-yes'] = function (el) {
    var id = el.getAttribute('data-id');
    var vs = votesFor(id);
    var chain = Promise.resolve();
    vs.forEach(function (v) { chain = chain.then(function () { return AptCloud.deleteDoc(S.code, 'votes', v.id).catch(function () { }); }); });
    chain.then(function () { return AptCloud.deleteDoc(S.code, 'polls', id); }).then(function () { closeModal(); toast('투표를 삭제했어요.'); })
      .catch(function () { toast('삭제하지 못했어요.'); });
  };

  /* ── 관리자: 방문차량 ── */
  H['adm-car-filter'] = function (el) { S.admCarF = el.getAttribute('data-f'); render(); };
  H['adm-car-status'] = function (el) {
    var id = el.getAttribute('data-id'); var status = el.getAttribute('data-status');
    AptCloud.setDoc(S.code, 'visitors', id, { status: status, updatedAt: Date.now() }, true).then(function () { toast('「' + status + '」로 바꿨어요.'); })
      .catch(function () { toast('바꾸지 못했어요.'); });
  };
  H['adm-car-memo'] = function (el) { openCarMemoModal(el.getAttribute('data-id')); };
  H['adm-car-memo-save'] = function () {
    var id = ($('carMemoId') || {}).value;
    var memo = (($('carMemo') || {}).value || '').trim();
    AptCloud.setDoc(S.code, 'visitors', id, { memo: memo, updatedAt: Date.now() }, true).then(function () { closeModal(); toast('메모를 저장했어요.'); })
      .catch(function () { toast('저장하지 못했어요.'); });
  };
  H['adm-car-delete'] = function (el) {
    var id = el.getAttribute('data-id');
    confirmModal('방문차량 삭제', '이 방문차량 기록을 삭제할까요?', '삭제', 'adm-car-delete-yes', { id: id });
  };
  H['adm-car-delete-yes'] = function (el) {
    AptCloud.deleteDoc(S.code, 'visitors', el.getAttribute('data-id')).then(function () { closeModal(); toast('삭제했어요.'); })
      .catch(function () { toast('삭제하지 못했어요.'); });
  };

  /* ── 관리자: 설정 ── */
  H['adm-meta-save'] = function () {
    var name = (($('setName') || {}).value || '').trim();
    var units = parseInt((($('setUnits') || {}).value || '').replace(/[^0-9]/g, ''), 10) || 0;
    var addr = (($('setAddr') || {}).value || '').trim();
    if (name.length < 2) { toast('단지 이름을 입력해 주세요.'); return; }
    AptCloud.updateMeta(S.code, { name: name, units: units, address: addr, updatedAt: Date.now() }).then(function () {
      S.name = name; S.units = units; S.address = addr; toast('단지 정보를 저장했어요.'); render();
    }).catch(function () { toast('저장하지 못했어요.'); });
  };
  function copyText(txt, okMsg) {
    function fallback() {
      try {
        var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); document.body.removeChild(ta);
        toast(ok ? okMsg : '복사하지 못했어요. 길게 눌러 복사해 주세요.'); return ok;
      } catch (e) { toast('복사하지 못했어요.'); return false; }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast(okMsg); }).catch(fallback);
    } else fallback();
  }
  H['adm-copy-code'] = function () { copyText(S.code, '단지 코드 ' + S.code + ' 를 복사했어요.'); };
  H['adm-copy-link'] = function () { copyText(APP_BASE + '?c=' + S.code, '초대 링크를 복사했어요.'); };
  H['adm-qr-save'] = function () {
    var cv = $('qrCanvas'); if (!cv || !cv.width) { toast('QR을 만들지 못했어요.'); return; }
    downloadCanvas(cv, '단지ON_초대QR_' + S.code + '.png');
  };
  H['adm-pin-change'] = function () {
    var cur = (($('pinCur') || {}).value || '').trim();
    var nw = (($('pinNew') || {}).value || '').trim();
    var nw2 = (($('pinNew2') || {}).value || '').trim();
    if (!/^\d{4}$/.test(cur) || !/^\d{4}$/.test(nw)) { toast('PIN은 숫자 4자리로 입력해 주세요.'); return; }
    if (nw !== nw2) { toast('새 PIN이 서로 달라요.'); return; }
    hashPin(S.code, cur).then(function (h) {
      if (h !== S.adminPinHash) { toast('현재 PIN이 맞지 않아요.'); return; }
      return hashPin(S.code, nw).then(function (nh) {
        return AptCloud.updateMeta(S.code, { adminPin: nh, updatedAt: Date.now() }).then(function () {
          S.adminPinHash = nh;
          ['pinCur', 'pinNew', 'pinNew2'].forEach(function (id) { var el = $(id); if (el) el.value = ''; });
          toast('관리자 PIN을 바꿨어요.');
        });
      });
    }).catch(function () { toast('PIN을 바꾸지 못했어요.'); });
  };

  /* ── 입주자 코드 신청·승인 ────────────────────────────────────── */
  var vfCache = {};
  function vfRecord(id) { return verifyById(id) || vfCache[id] || null; }
  function openVerifyForm() {
    if (!S.vfCode) S.vfCode = S.code || '';
    if (S.code && !S.vfComplexName) S.vfComplexName = S.name;
    if (!S.vfDong && S.dong) S.vfDong = S.dong;
    if (!S.vfHo && S.ho) S.vfHo = S.ho;
    S.route = 'verify';
    window.scrollTo(0, 0); render();
    setTimeout(function () { var el = $('vfName'); if (el && !S.vfName) { try { el.focus(); } catch (e) { } } }, 80);
  }
  function resolveVfCode(then) {
    var code = AptCloud.normCode(S.vfCode || ($('vfCode') || {}).value || '');
    S.vfCode = code;
    if (code.length !== 6) { toast('단지 코드 6자리를 입력해 주세요.'); return Promise.resolve(false); }
    var p = (code === PILOT_CODE ? ensurePilotSeeded() : AptCloud.getMeta(code));
    return p.then(function (m) {
      if (!m || !m.exists) { S.vfComplexName = ''; toast('그 단지 코드를 찾을 수 없어요. 관리사무소에 확인해 주세요.'); return false; }
      S.vfComplexName = (m.data && m.data.name) || '';
      if (then) render();
      return true;
    }).catch(function () { toast('서버에 연결하지 못했어요.'); return false; });
  }
  function enterAsVerified(v) {
    var dong = String(v.dong || ''), ho = String(v.ho || '');
    if (!dong || !ho) { toast('동·호수 정보가 없어요. 관리사무소에 문의해 주세요.'); return; }
    function go() {
      S.dong = dong; S.ho = ho; S.unitKey = dong + '-' + ho; saveSel();
      S.route = 'home'; S.vfFocus = ''; render(); window.scrollTo(0, 0);
      toast(dong + '동 ' + ho + '호로 입장했어요' + (v.issuedCode ? ' · 입주자 코드 ' + v.issuedCode : ''));
    }
    if (S.code && S.code === v.code) { go(); return; }
    enterComplex(v.code || S.code).then(function (ok) { if (ok) go(); });
  }
  function openVfApprovedModal(rec) {
    openModal({
      title: '✅ 승인 · 코드 발급 완료',
      cls: 'vf-modal',
      html: '<div class="vf-done">' +
        '<div class="vf-done-hero" aria-hidden="true">🪪</div>' +
        '<p class="vf-done-who">' + esc(rec.name || '') + ' · ' + esc(rec.dong) + '동 ' + esc(rec.ho) + '호 · ' + (rec.type === '전세·월세' ? '📄 전세·월세' : '🏠 자가') + '</p>' +
        '<div class="vf-code-box is-big" id="vfIssuedBox"><span>입주자 코드</span><b id="vfIssuedCode">' + esc(rec.issuedCode || '') + '</b></div>' +
        '<p class="vf-purged">🔒 제출한 서류 사진은 지금 바로 삭제됐습니다.</p>' +
        '<p class="hint">아래 「💬 카톡으로 코드 보내기」를 누르면 카톡 문구가 만들어져요. 입주민은 받은 코드로 바로 입장할 수 있습니다.</p>' +
      '</div>',
      foot: '<div class="vf-modal-foot">' +
        '<button type="button" class="btn btn-kakao" data-act="adm-vf-kakao" data-id="' + esc(rec.id) + '" id="vfModalKakao">💬 카톡으로 코드 보내기</button>' +
        '<button type="button" class="btn btn-soft" data-act="adm-vf-copy" data-id="' + esc(rec.id) + '">📋 코드 복사</button>' +
        '<button type="button" class="btn btn-soft" data-act="modal-close">닫기</button>' +
      '</div>'
    });
  }
  H['verify-new'] = function () { openVerifyForm(); };
  H['verify-check'] = function () { S.route = 'myverify'; S.vfLookupResult = ''; window.scrollTo(0, 0); render(); };
  H['vf-back'] = function () {
    S.vfFocus = ''; S.vfLookupResult = '';
    S.route = S.code ? ((S.dong && S.ho) ? 'home' : 'unit') : 'onboarding';
    render(); window.scrollTo(0, 0);
  };
  H['vf-resolve'] = function () { resolveVfCode(true); };
  H['vf-pick'] = function (el) { S.vfCode = el.getAttribute('data-code') || PILOT_CODE; S.vfComplexName = ''; resolveVfCode(true); };
  H['vf-type'] = function (el) { S.vfType = el.getAttribute('data-t') === '전세·월세' ? '전세·월세' : '자가'; render(); };
  H['vf-method'] = function (el) { S.vfMethod = el.getAttribute('data-m') === '카톡' ? '카톡' : '서류'; render(); };
  H['vf-photo-clear'] = function () { S.vfPhoto = ''; S.vfDocLabel = ''; render(); toast('서류 사진을 지웠어요.'); };
  H['verify-kakao'] = function (el) {
    var kind = el && el.getAttribute('data-kind');
    var text = kakaoAskText(S.vfComplexName || S.name, S.vfDong || S.dong, S.vfHo || S.ho, S.vfName);
    if (kind === 'ticket' && S.vfFocus) text += '\n신청번호: ' + S.vfFocus;
    copyText(text, '카톡에 붙여넣을 문의 문구를 복사했어요.');
    if (S.kakaoUrl) {
      setTimeout(function () { try { window.open(S.kakaoUrl, '_blank', 'noopener'); } catch (e) { } }, 150);
    } else {
      toast('관리사무소 카톡 대화방에 붙여 넣어 주세요. (문구를 복사했어요)');
    }
  };
  H['vf-kakao-login'] = function () {
    if (!S.kakaoKey) { toast('관리사무소에서 카카오 키를 설정하면 쓸 수 있어요.'); return; }
    ensureKakao(S.kakaoKey).then(function (K) {
      if (!K.Auth || !K.Auth.login) throw new Error('noauth');
      return K.Auth.login({ scope: 'profile_nickname' }).then(function () {
        return { nickname: '', id: '' };
      });
    }).then(function (info) {
      toast('카카오 인증을 마쳤어요. 신청을 이어서 진행해 주세요.');
    }).catch(function () {
      toast('카카오 인증을 시작하지 못했어요. 카톡 ID를 직접 적어 주세요.');
    });
  };
  H['vf-submit'] = function () {
    var code = AptCloud.normCode(S.vfCode || ($('vfCode') || {}).value || S.code || '');
    var name = String(S.vfName || '').trim();
    var dong = String(S.vfDong || '').replace(/[^0-9]/g, '');
    var ho = String(S.vfHo || '').replace(/[^0-9]/g, '');
    var phone = String(S.vfPhone || '').trim();
    var kakao = String(S.vfKakao || '').trim();
    if (code.length !== 6) { toast('단지 코드 6자리를 입력해 주세요.'); return; }
    if (name.length < 2) { toast('성명을 입력해 주세요.'); return; }
    if (!dong || !ho) { toast('동과 호수를 숫자로 입력해 주세요.'); return; }
    if (String(phone).replace(/[^0-9]/g, '').length < 4) { toast('연락처를 입력해 주세요. (뒷 4자리도 괜찮아요)'); return; }
    if (vfNeedsPhoto() && !S.vfPhoto) {
      toast(S.vfType === '전세·월세' ? '전월세 확인서·임대차계약서 사진을 올려 주세요.' : '모바일 신분증·고지서 사진을 올려 주세요.');
      return;
    }
    if (S.vfMethod === '카톡' && !kakao) { toast('카톡 ID를 적어 주세요.'); return; }
    var ticket = ticketNo(code);
    var id = uid('v');
    var doc = {
      code: code, ticket: ticket, type: S.vfType, method: S.vfMethod,
      name: name, dong: dong, ho: ho, unitKey: dong + '-' + ho,
      phone: phone, kakaoId: kakao,
      docLabel: S.vfDocLabel || (S.vfType === '전세·월세' ? '전월세 확인서·임대차계약서' : '모바일 신분증·고지서'),
      photo: S.vfPhoto || '', status: '대기', reason: '', issuedCode: '',
      createdAt: Date.now(), decidedAt: 0
    };
    var p = (code === PILOT_CODE ? ensurePilotSeeded() : AptCloud.getMeta(code));
    p.then(function (m) {
      if (!m || !m.exists) { toast('그 단지 코드를 찾을 수 없어요.'); return null; }
      S.vfComplexName = (m.data && m.data.name) || S.vfComplexName;
      return AptCloud.setDoc(code, 'verifications', id, doc);
    }).then(function (ok) {
      if (ok === null) return;
      saveMyTicket(code, ticket);
      S.vfFocus = ticket; S.vfLookupResult = '';
      S.vfPhoto = ''; S.vfDocLabel = '';
      doc.id = id; vfCache[id] = doc;
      openModal({
        title: '🪪 신청 접수 완료',
        cls: 'vf-modal',
        html: '<div class="vf-done">' +
          '<div class="vf-done-hero" aria-hidden="true">📨</div>' +
          '<p class="vf-done-who">' + esc(name) + ' · ' + esc(dong) + '동 ' + esc(ho) + '호 · ' + (S.vfType === '전세·월세' ? '📄 전세·월세' : '🏠 자가') + '</p>' +
          '<div class="vf-ticket-box"><span>신청번호</span><b id="vfTicketNo">' + esc(ticket) + '</b></div>' +
          '<p class="hint">관리사무소가 확인하면 이 화면(내 신청 결과)에 <b>입주자 코드</b>가 바로 나와요.' +
            (doc.photo ? ' 서류 사진은 승인·반려 즉시 삭제됩니다.' : ' 사진 없이 카톡 확인으로 접수했어요.') + '</p>' +
        '</div>',
        foot: '<div class="vf-modal-foot">' +
          '<button type="button" class="btn btn-primary" data-act="vf-go-myverify" id="vfGoMine">내 신청 결과 보기</button>' +
          '<button type="button" class="btn btn-soft" data-act="vf-copy-ticket" data-ticket="' + esc(ticket) + '">📋 신청번호 복사</button>' +
        '</div>'
      });
      if (S.code !== code) {
        enterComplex(code).then(function () { S.route = 'myverify'; render(); });
      } else {
        S.route = 'myverify'; render();
      }
    }).catch(function (e) { console.warn(e); toast('신청을 접수하지 못했어요. 다시 시도해 주세요.'); });
  };
  H['vf-go-myverify'] = function () { closeModal(); S.route = 'myverify'; render(); window.scrollTo(0, 0); };
  H['vf-copy-ticket'] = function (el) { copyText(el.getAttribute('data-ticket') || S.vfFocus, '신청번호를 복사했어요.'); };
  H['vf-lookup'] = function () {
    var ticket = String(S.vfLookup || '').trim().toUpperCase();
    var name = String(S.vfLookupName || '').trim();
    var dong = String(S.vfLookupDong || '').replace(/[^0-9]/g, '');
    var ho = String(S.vfLookupHo || '').replace(/[^0-9]/g, '');
    S.vfLookupSearched = true;
    var hit = null;
    if (ticket) hit = verifyByTicket(ticket);
    if (!hit && name && dong && ho) {
      hit = S.verifications.filter(function (v) {
        return String(v.name || '').trim() === name && String(v.dong) === dong && String(v.ho) === ho;
      }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); })[0] || null;
    }
    if (ticket && !hit && ticket.indexOf('-') > 0) {
      var tcode = AptCloud.normCode(ticket.split('-')[0]);
      if (tcode && tcode !== S.code) {
        enterComplex(tcode).then(function (ok) {
          if (!ok) return;
          var v2 = verifyByTicket(ticket);
          S.vfLookupResult = v2 ? v2.id : '';
          S.route = 'myverify'; render();
          if (!v2) toast('그 신청번호를 찾지 못했어요.');
        });
        return;
      }
    }
    S.vfLookupResult = hit ? hit.id : '';
    render();
    if (hit) toast(hit.status === '승인' ? '승인됐어요! 입주자 코드를 확인하세요.' : ('신청 상태: ' + (hit.status || '대기')));
  };
  H['vf-open-ticket'] = function (el) {
    var code = AptCloud.normCode(el.getAttribute('data-code'));
    var ticket = el.getAttribute('data-ticket');
    enterComplex(code).then(function (ok) {
      if (!ok) return;
      S.vfFocus = ticket; S.route = 'myverify'; render();
    });
  };
  H['vf-enter'] = function (el) {
    var v = vfRecord(el.getAttribute('data-id')); if (!v) return;
    enterAsVerified(v);
  };
  H['vf-copy-code'] = function (el) {
    var v = vfRecord(el.getAttribute('data-id')); if (!v) return;
    copyText(v.issuedCode || '', '입주자 코드 ' + (v.issuedCode || '') + ' 를 복사했어요.');
  };
  H['vf-send-kakao'] = function (el) {
    var v = vfRecord(el.getAttribute('data-id')); if (!v) return;
    var text = kakaoCodeText(v, S.name);
    shareToKakao(text, entryLink(S.code, v.dong, v.ho), '입주민에게 보낼 카톡 문구를 복사했어요. 카톡에 붙여 넣어 주세요.');
  };
  H['vf-photo'] = function (el) {
    var v = vfRecord(el.getAttribute('data-id')); if (!v || !v.photo) { toast('사진이 없어요.'); return; }
    openModal({
      title: '🪪 제출 서류 사진',
      cls: 'modal-wide vf-photo-modal',
      html: '<div class="vf-photo-wrap"><img src="' + v.photo + '" alt="제출 서류 사진"></div>' +
        '<p class="hint">' + esc(v.name) + ' · ' + esc(v.dong) + '동 ' + esc(v.ho) + '호 · ' + esc(v.docLabel || '') + '</p>' +
        '<p class="vf-privacy">🔒 확인을 마치면 「승인」 또는 「반려」를 눌러 주세요. 누르는 순간 이 사진은 삭제됩니다.</p>',
      foot: '<div class="vf-modal-foot">' +
        '<button type="button" class="btn btn-primary" data-act="adm-vf-approve" data-id="' + esc(v.id) + '" id="vfPhotoApprove">✅ 승인 · 코드 발급</button>' +
        '<button type="button" class="btn btn-soft" data-act="adm-vf-reject" data-id="' + esc(v.id) + '">🚫 반려</button>' +
      '</div>'
    });
  };
  /* ── 관리자: 입주 승인 처리 ── */
  H['adm-vf-filter'] = function (el) { S.admVfFilter = el.getAttribute('data-f'); render(); };
  H['adm-vf-mode'] = function (el) {
    var m = el.getAttribute('data-m') === '공용' ? '공용' : '개별';
    AptCloud.updateMeta(S.code, { verifyMode: m, updatedAt: Date.now() }).then(function () {
      S.verifyMode = m; render();
      toast(m === '공용' ? '공용 단지 코드로 발급하도록 바꿨어요.' : '세대별 개별 코드로 발급하도록 바꿨어요.');
    }).catch(function (e) {
      console.warn(e);
      S.verifyMode = m; render();
      toast('발급 방식은 이 기기에만 저장했어요(서버 저장은 권한 확인 필요).');
    });
  };
  H['adm-verify-set-save'] = function () {
    var url = String(S.kakaoUrl || '').trim();
    var key = String(S.kakaoKey || '').trim();
    AptCloud.updateMeta(S.code, { verifyMode: S.verifyMode, kakaoUrl: url, kakaoKey: key, updatedAt: Date.now() }).then(function () {
      toast('입주 인증·카톡 설정을 저장했어요.');
    }).catch(function (e) { console.warn(e); toast('설정을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'); });
  };
  H['adm-vf-approve'] = function (el) {
    var id = el.getAttribute('data-id');
    var v = vfRecord(id); if (!v) return;
    if ((v.status || '대기') !== '대기') { toast('이미 처리된 신청이에요.'); return; }
    var used = {};
    S.verifications.forEach(function (x) { if (x.issuedCode) used[x.issuedCode] = 1; });
    var code = v.issuedCode;
    if (!code) {
      if (S.verifyMode === '공용') code = S.code;
      else { do { code = AptCloud.randomCode(6); } while (used[code] || code === S.code); }
    }
    var rec = verifyWithoutPhoto(v);
    rec.status = '승인'; rec.issuedCode = code; rec.decidedAt = Date.now(); rec.reason = '';
    rec.code = v.code || S.code;
    rec.id = id;
    vfCache[id] = rec;
    AptCloud.setDoc(S.code, 'verifications', id, rec).then(function () {
      closeModal();
      openVfApprovedModal(rec);
      toast('승인 완료 · 입주자 코드 ' + code + ' 발급. 서류 사진은 삭제했어요.');
    }).catch(function (e) { console.warn(e); toast('승인하지 못했어요. 다시 시도해 주세요.'); });
  };
  H['adm-vf-reject'] = function (el) {
    var id = el.getAttribute('data-id');
    var v = vfRecord(id); if (!v) return;
    openModal({
      title: '🚫 입주 신청 반려',
      html: '<p class="modal-desc">' + esc(v.name || '') + ' · ' + esc(v.dong) + '동 ' + esc(v.ho) + '호 신청을 반려합니다.</p>' +
        '<label class="lbl" for="vfReason">반려 사유 <span class="lbl-sub">(입주민 화면에 그대로 보여요)</span></label>' +
        '<textarea id="vfReason" class="inp inp-area" rows="3" placeholder="예) 제출한 서류로 입주 사실을 확인할 수 없습니다. 관리사무소로 방문해 주세요."></textarea>' +
        '<p class="vf-privacy">🔒 반려와 동시에 서류 사진은 삭제됩니다.</p>',
      foot: '<div class="vf-modal-foot">' +
        '<button type="button" class="btn btn-soft" data-act="modal-close">취소</button>' +
        '<button type="button" class="btn btn-danger" data-act="adm-vf-reject-yes" data-id="' + esc(id) + '" id="vfRejectYes">반려하고 사진 삭제</button>' +
      '</div>'
    });
  };
  H['adm-vf-reject-yes'] = function (el) {
    var id = el.getAttribute('data-id');
    var v = vfRecord(id); if (!v) { closeModal(); return; }
    var reason = String(($('vfReason') || {}).value || '').trim() || '입주 사실을 확인할 수 없어 반려했습니다.';
    var rec = verifyWithoutPhoto(v);
    rec.status = '반려'; rec.reason = reason; rec.decidedAt = Date.now(); rec.issuedCode = ''; rec.code = v.code || S.code; rec.id = id;
    vfCache[id] = rec;
    AptCloud.setDoc(S.code, 'verifications', id, rec).then(function () {
      closeModal(); toast('반려했어요. 서류 사진도 삭제했습니다.'); render();
    }).catch(function () { toast('반려하지 못했어요. 다시 시도해 주세요.'); });
  };
  H['adm-vf-kakao'] = function (el) {
    var v = vfRecord(el.getAttribute('data-id')); if (!v) return;
    var text = kakaoCodeText(v, S.name);
    shareToKakao(text, entryLink(S.code, v.dong, v.ho), '보낼 카톡 문구를 복사했어요. 카톡에 붙여 넣어 주세요.');
  };
  H['adm-vf-copy'] = function (el) {
    var v = vfRecord(el.getAttribute('data-id')); if (!v) return;
    copyText(v.issuedCode || '', '입주자 코드 ' + (v.issuedCode || '') + ' 를 복사했어요.');
  };

  /* ── 입주민: 실거래가 필터 ── */
  H['tr-kind'] = function (el) { S.trKind = el.getAttribute('data-k') || '전체'; render(); };
  H['tr-area'] = function (el) { S.trArea = el.getAttribute('data-a') || '전체'; render(); };

  /* ── 관리자: 실거래가 관리 ── */
  H['adm-trade-add'] = function () { openTradeAddModal(); };
  H['adm-trade-csv'] = function () { openTradeCsvModal(); };
  H['adm-trade-save'] = function () {
    var kind = ($('trKindIn') || {}).value || '매매';
    var date = normTradeDate(($('trDate') || {}).value || '');
    var area = parseFloat(String((($('trArea') || {}).value) || '').replace(/[^0-9.]/g, ''));
    var floor = parseInt(String((($('trFloor') || {}).value) || '').replace(/[^0-9]/g, ''), 10);
    var block = String((($('trBlock') || {}).value) || '').trim().slice(0, 20);
    var price = parseManwon((($('trPrice') || {}).value) || '');
    var rent = parseManwon((($('trRent') || {}).value) || '');
    if (!date) { toast('계약일을 입력해 주세요.'); return; }
    if (!(area > 0 && area < 400)) { toast('전용면적(㎡)을 숫자로 입력해 주세요.'); return; }
    if (!(floor > 0)) { toast('층을 숫자로 입력해 주세요.'); return; }
    if (!(price > 0)) { toast(kind === '매매' ? '거래금액을 만원 단위로 입력해 주세요.' : '보증금을 만원 단위로 입력해 주세요.'); return; }
    if (kind === '월세' && !(rent > 0)) { toast('월세를 만원 단위로 입력해 주세요.'); return; }
    var now = Date.now(); var id = uid('tr');
    var doc = { kind: kind, date: date, area: Math.round(area * 100) / 100, floor: floor, price: Math.round(price), rent: kind === '월세' ? Math.round(rent) : 0, block: block, source: '관리사무소', createdAt: now, updatedAt: now };
    AptCloud.setDoc(S.code, 'trades', id, doc).then(function () {
      closeModal(); toast('실거래를 등록했어요. 입주민 화면에 바로 보입니다.');
    }).catch(function () { toast('등록하지 못했어요. 잠시 후 다시 시도해 주세요.'); });
  };
  H['adm-trade-csv-save'] = function () {
    var ta = $('trCsv'); var r = parseTradeCsv(ta ? ta.value : '');
    if (r.bad.length) { toast('형식이 맞지 않는 행이 있어요: ' + r.bad[0]); return; }
    if (!r.docs.length) { toast('등록할 거래가 없어요. CSV 내용을 확인해 주세요.'); return; }
    var now = Date.now();
    var items = r.docs.map(function (d, i) {
      return { col: 'trades', id: uid('tr'), data: {
        kind: d.kind, date: d.date, area: d.area, floor: d.floor, price: d.price, rent: d.rent, block: d.block,
        source: 'CSV', createdAt: now + i, updatedAt: now + i
      } };
    });
    AptCloud.setMany(S.code, items).then(function () {
      closeModal(); toast(r.docs.length + '건의 실거래를 등록했어요.');
    }).catch(function () { toast('일괄 등록하지 못했어요. 잠시 후 다시 시도해 주세요.'); });
  };
  H['adm-trade-delete'] = function (el) {
    var id = el.getAttribute('data-id');
    confirmModal('실거래 삭제', '이 실거래 기록을 삭제할까요?', '삭제', 'adm-trade-delete-yes', { id: id });
  };
  H['adm-trade-delete-yes'] = function (el) {
    AptCloud.deleteDoc(S.code, 'trades', el.getAttribute('data-id')).then(function () { closeModal(); toast('삭제했어요.'); })
      .catch(function () { toast('삭제하지 못했어요.'); });
  };

  /* ── 이벤트 연결 ─────────────────────────────────────────────── */
  document.addEventListener('click', function (ev) {
    var chip = ev.target.closest('[data-chip]');
    if (chip) {
      var wrap = chip.closest('[data-chips]');
      if (wrap) {
        Array.prototype.forEach.call(wrap.querySelectorAll('[data-chip]'), function (x) {
          var on = x === chip; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var tgt = wrap.getAttribute('data-target'); if (tgt) { var inp = $(tgt); if (inp) inp.value = chip.getAttribute('data-chip'); }
      }
      return;
    }
    var el = ev.target.closest('[data-act]');
    if (el) {
      var act = el.getAttribute('data-act');
      if (act === 'modal-ov') { if (ev.target === el) closeModal(); return; }
      if (H[act]) { ev.preventDefault(); try { H[act](el, ev); } catch (e) { console.error('[apton] action failed', act, e); } return; }
    }
    // 도면 위 임의 위치 콕 → 입주민 핀 지적
    var mw = ev.target.closest('#mapWrap');
    if (mw && !ev.target.closest('.map-pin') && !ev.target.closest('.map-lbl')) {
      if (S.admin) return;
      if (mw.getAttribute('data-plan') !== S.mapPlan) return;
      var rect = mw.getBoundingClientRect(); if (!rect.width || !rect.height) return;
      var x = Math.round(((ev.clientX - rect.left) / rect.width) * 1000) / 10;
      var y = Math.round(((ev.clientY - rect.top) / rect.height) * 1000) / 10;
      x = Math.max(2, Math.min(98, x)); y = Math.max(2, Math.min(98, y));
      S.pendingPin = { planId: S.mapPlan, x: x, y: y };
      render();
      openPinReportModal();
    }
  });

  document.addEventListener('input', function (ev) {
    var id = ev.target && ev.target.id;
    if (id === 'vfCode') { S.vfCode = ev.target.value || ''; S.vfComplexName = ''; return; }
    if (id === 'vfName') { S.vfName = ev.target.value || ''; return; }
    if (id === 'vfDong') { S.vfDong = ev.target.value || ''; return; }
    if (id === 'vfHo') { S.vfHo = ev.target.value || ''; return; }
    if (id === 'vfPhone') { S.vfPhone = ev.target.value || ''; return; }
    if (id === 'vfKakao') { S.vfKakao = ev.target.value || ''; return; }
    if (id === 'vfLookup') { S.vfLookup = ev.target.value || ''; return; }
    if (id === 'vfLookupName') { S.vfLookupName = ev.target.value || ''; return; }
    if (id === 'vfLookupDong') { S.vfLookupDong = ev.target.value || ''; return; }
    if (id === 'vfLookupHo') { S.vfLookupHo = ev.target.value || ''; return; }
    if (id === 'setKakaoUrl') { S.kakaoUrl = ev.target.value || ''; return; }
    if (id === 'setKakaoKey') { S.kakaoKey = ev.target.value || ''; return; }
    if (id === 'trCsv') { updateTradeCsvPreview(); return; }
    if (id === 'admCompSearch') {
      S.admCompQ = ev.target.value || '';
      var box = $('admCompList'); if (box) { box.innerHTML = admComplaintsListHtml(); restoreFocus(id, ev.target.selectionStart); }
    } else if (id === 'admCarSearch') {
      S.admCarQ = ev.target.value || '';
      var box2 = $('admCarList'); if (box2) { box2.innerHTML = admCarListHtml(); restoreFocus(id, ev.target.selectionStart); }
    }
  });
  function restoreFocus(id, sel) {
    var el = $(id); if (!el) return;
    try { el.focus(); if (sel != null && typeof el.setSelectionRange === 'function') el.setSelectionRange(sel, sel); } catch (e) { }
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter') return;
    var t = ev.target; if (!t) return;
    if (t.id === 'obCode') { ev.preventDefault(); H['ob-enter'](); }
    else if (t.id === 'agPin' || t.id === 'agCode') { ev.preventDefault(); H['admin-login'](); }
    else if (t.id === 'uDong') { ev.preventDefault(); var h = $('uHo'); if (h) h.focus(); }
    else if (t.id === 'uHo') { ev.preventDefault(); H['unit-save'](); }
    else if (t.id === 'carPlate') { ev.preventDefault(); H['car-register'](); }
    else if (t.id === 'compTitle') { ev.preventDefault(); var d = $('compDetail'); if (d) d.focus(); }
  });

  document.addEventListener('change', function (ev) {
    // 단지 코드 입력칸은 대문자·영숫자로 정리
    if (ev.target && ev.target.id === 'obCode') ev.target.value = AptCloud.normCode(ev.target.value);
    if (ev.target && ev.target.id === 'agCode') ev.target.value = AptCloud.normCode(ev.target.value);
    if (ev.target && ev.target.id === 'vfCode') { ev.target.value = AptCloud.normCode(ev.target.value); S.vfCode = ev.target.value; }
    // 제출할 서류 사진 — 720px로 압축해 Firestore에 저장(문서당 1MB 제한 안으로)
    if (ev.target && ev.target.id === 'vfFile' && ev.target.files && ev.target.files[0]) {
      var file = ev.target.files[0];
      if (!/^image\//.test(file.type || '')) { toast('이미지 파일만 올릴 수 있어요.'); return; }
      toast('사진을 압축하는 중…');
      compressImage(file, 720, 0.62).then(function (dataUrl) {
        S.vfPhoto = dataUrl;
        S.vfDocLabel = S.vfType === '전세·월세' ? '전월세 확인서·임대차계약서' : '모바일 신분증·고지서';
        render();
        toast('서류 사진을 첨부했어요. 승인·반려 즉시 삭제됩니다.');
      }).catch(function () { toast('사진을 불러오지 못했어요. 다른 사진으로 다시 시도해 주세요.'); });
    }
    // 실거래 CSV 파일 올리기 → 텍스트칸으로 읽어 미리보기
    if (ev.target && ev.target.id === 'trCsvFile' && ev.target.files && ev.target.files[0]) {
      var csvFile = ev.target.files[0];
      var fr = new FileReader();
      fr.onload = function () { var ta = $('trCsv'); if (ta) { ta.value = String(fr.result || ''); updateTradeCsvPreview(); } };
      fr.onerror = function () { toast('파일을 읽지 못했어요.'); };
      fr.readAsText(csvFile, 'utf-8');
    }
  });

  /* ── 시작 ────────────────────────────────────────────────────── */
  function init() {
    var params = new URLSearchParams(location.search || '');
    var qc = AptCloud.normCode(params.get('c') || params.get('code') || '');
    var mu = /^(\d{1,4})\s*-\s*(\d{1,5})$/.exec(String(params.get('u') || '').trim());
    if (qc || params.get('c')) {
      try { history.replaceState(null, '', location.pathname); } catch (e) { }
    }
    var saved = loadSel();
    var code = qc || (saved && saved.code) || '';
    render(); // 첫 화면(온보딩)을 바로 그린다

    if (!code) {
      // 이미 이 브라우저에서 관리자로 잠금 해제한 적이 있고 코드가 살아 있으면 그대로 복원
      S.booted = true;
      return;
    }
    var p = (code === PILOT_CODE ? ensurePilotSeeded() : AptCloud.getMeta(code));
    p.then(function (m) {
      if (!m || !m.exists) { if (qc) toast('그 단지 코드를 찾을 수 없어요.'); return; }
      S.code = code; applyMeta(m.data || {}); saveSel(); loadMyReports(); resolveAirpass();
      if (mu) {
        S.dong = mu[1]; S.ho = mu[2]; S.unitKey = S.dong + '-' + S.ho; saveSel(); S.route = 'home';
      } else if (saved && saved.code === code && saved.dong && saved.ho) {
        S.dong = saved.dong; S.ho = saved.ho; S.unitKey = S.dong + '-' + S.ho; S.route = 'home';
      } else {
        S.route = 'unit';
      }
      var isAdmin = false; try { isAdmin = sessionStorage.getItem(SS_ADMIN) === code; } catch (e) { }
      if (isAdmin) { S.admin = true; S.adminTab = 'dash'; }
      startListen(); render();
    }).catch(function (e) {
      console.warn('[apton] init failed', e);
    }).then(function () { S.booted = true; });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
