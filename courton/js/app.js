/* 전국유소년농구대회 — app logic (vanilla JS, no external deps) */
(function () {
  'use strict';

  /* 📢 광고·추천 설정 — js/ads-config.js 의 COURTON_AD_CONFIG 를 그대로 읽는다(파일이 없으면 안전 폴백: 웹 광고 0).
     admob.enabled=false → 빈 박스·가짜 광고 없이 자사 앱(농구쌤·다온TV·오늘도 심장 ON·다온소프트) 하우스 추천만 표시. */
  function readAdConfig() {
    var c = (typeof window !== 'undefined' && window.COURTON_AD_CONFIG) ? window.COURTON_AD_CONFIG : null;
    if (c && c.admob && c.house && c.house.apps) return c;
    return {
      version: 'fallback',
      admob: { enabled: false, publisherId: 'pub-7932532790006409', client: 'ca-pub-7932532790006409', nativeUnitId: '', bannerUnitId: '', nativeOnly: true, layoutKey: '-fb+5w+4e-db+86' },
      house: { srcUrl: '', timeoutMs: 2500, apps: [] }
    };
  }
  var AD_CONFIG = readAdConfig();
  var CP_AFF = 'AF1925764';
  var CP_DISCLOSURE = '쿠팡 파트너스 활동의 일환으로 일정액의 수수료를 제공받습니다.';
  var adsScriptLoaded = false;
  var PROMO_URL = 'https://kiyoung762-design.github.io/basketball-ssem/';
  var STORE = { fav: 'courton.favs.v1', checklist: 'courton.checklist.v1', board: 'courton.board.v1' };
  var REGION_LABELS = {
    seoul: '서울', gyeonggi: '경기', incheon: '인천', 'gwangju-jeonnam': '광주·전남', jeonbuk: '전북',
    'busan-gyeongnam': '부산·경남', 'daegu-gyeongbuk': '대구·경북', 'daejeon-chungcheong': '대전·충청',
    gangwon: '강원', jeju: '제주', etc: '기타·전국'
  };
  var REGION_KEYS = ['all', 'seoul', 'gyeonggi', 'incheon', 'gwangju-jeonnam', 'jeonbuk', 'busan-gyeongnam', 'daegu-gyeongbuk', 'daejeon-chungcheong', 'gangwon', 'jeju', 'etc'];
  var DIVS = ['all', '초등', '중등', '고등', '클럽', '3x3', '아마추어', '돈보스코'];
  var STATUSES = [
    { key: 'all', label: '전체' }, { key: 'open', label: '접수중' }, { key: 'pre', label: '접수예정' },
    { key: 'planned', label: '예정' }, { key: 'closed', label: '접수마감' }, { key: 'ended', label: '종료' }
  ];
  var AXES = [
    { key: 'atk', name: '공격', em: '⚔️' }, { key: 'def', name: '수비', em: '🛡️' },
    { key: 'reb', name: '리바운드', em: '🙌' }, { key: 'spd', name: '스피드', em: '⚡' }, { key: 'team', name: '팀워크', em: '🤝' }
  ];
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  var FINALS_CATS = [
    { key: 'all', label: '전체' }, { key: '초등', label: '초등' }, { key: '중등', label: '중등' },
    { key: '고등', label: '고등' }, { key: '클럽', label: '클럽·유스' }, { key: '3x3', label: '3x3' }
  ];
  var FINALS_YEARS = ['all', '2026', '2025', '2024', '2023', '2022', '2021', '2020'];

  var state = {
    tournaments: [], hubs: [], shop: null, checklist: null, power: null, gear: null, houseAds: null,
    finals: [], finalsByTour: {}, finalById: {}, finalsCat: 'all', finalsYear: 'all', finalCurrent: null,
    region: 'all', tag: 'all', status: 'all', query: '', favOnly: false,
    favs: new Set(), view: 'tournaments', powerGroup: 'all', teamLimit: 20,
    board: null, boardLocked: true, ckDone: {}
  };

  // ───────────── utils
  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function load(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  function ymd(str) {
    if (!str) return null;
    var p = String(str).slice(0, 10).split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function todayDate() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function daysBetween(a, b) { return Math.round((a.getTime() - b.getTime()) / 86400000); }
  function parseDT(str, defaultHour) {
    if (!str) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(str);
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : (defaultHour || 9), m[5] ? +m[5] : 0);
  }
  function fmtD(d) { return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0') + '(' + WEEK[d.getDay()] + ')'; }
  function fmtShort(d) { return String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0') + '(' + WEEK[d.getDay()] + ')'; }
  function dateRangeText(t) {
    var s = ymd(t.start), e = ymd(t.end) || s;
    if (!s) return t.dateUnknown ? '날짜 미상 (기사에 날짜 없음)' : '일정 미정';
    var txt = fmtD(s) + (e && e.getTime() !== s.getTime() ? ' ~ ' + fmtShort(e) : '');
    if (t.datesNote) txt += ' · ' + t.datesNote;
    if (t.timeNote) txt += ' · ' + t.timeNote;
    return txt;
  }
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function ytSearchUrl(name) {
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(String(name || '') + ' 결승');
  }

  // ───────────── status / D-day
  function computeStatus(t) {
    var today = todayDate();
    var s = ymd(t.start), e = ymd(t.end) || s;
    if (!s) {
      if (t.regOpen) return { key: 'open', cls: 'open', label: '접수중 · 상시 모집', sort: 0 };
      return { key: 'tbd', cls: 'tbd', label: '예정 · 일정 미정', sort: 1 };
    }
    if (today > e) return { key: 'ended', cls: 'ended', label: '종료', sort: 3 };
    if (today >= s && today <= e) {
      var rem = daysBetween(e, today);
      return { key: 'live', cls: 'live', label: rem === 0 ? '진행중 · 오늘 마지막 날' : '진행중 · D-' + rem, sort: 0 };
    }
    var now = new Date();
    var toStart = daysBetween(s, today);
    var rs = parseDT(t.regStart, 11), re = parseDT(t.regEnd, 17);
    if (re) {
      if (now <= re) {
        if (!rs || now >= rs) {
          var n = Math.max(0, daysBetween(new Date(re.getFullYear(), re.getMonth(), re.getDate()), today));
          var lab = n <= 0 ? '접수중 · 오늘 마감!' : (n <= 3 ? '접수중 · D-' + n + ' 마감!' : '접수중 · D-' + n + ' 마감');
          return { key: 'open', cls: n <= 3 ? 'hot' : 'open', label: lab, sort: 0, n: n };
        }
        var nOpen = Math.max(0, daysBetween(new Date(rs.getFullYear(), rs.getMonth(), rs.getDate()), today));
        return { key: 'pre', cls: 'pre', label: '접수예정 · D-' + nOpen, sort: 0, n: nOpen };
      }
      return { key: 'closed', cls: 'closed', label: '접수마감 · 대회 D-' + toStart, sort: 1 };
    }
    if (t.regOpen) return { key: 'open', cls: 'open', label: '접수중 · 대회 D-' + toStart, sort: 0 };
    return { key: 'planned', cls: 'planned', label: '예정 · D-' + toStart, sort: 1 };
  }

  function haystack(t) {
    return [t.name, t.short || '', t.venue || '', t.organizer || '', t.divisions || '', t.note || '', t.regNote || '',
      t.fee || '', (t.tags || []).join(' '), REGION_LABELS[t.region] || '', t.kind || ''].join(' ').toLowerCase();
  }

  function filtered() {
    var q = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var list = state.tournaments.filter(function (t) {
      if (state.region !== 'all' && t.region !== state.region) return false;
      if (state.tag !== 'all' && (t.tags || []).indexOf(state.tag) < 0) return false;
      if (state.favOnly && !state.favs.has(t.id)) return false;
      if (state.status !== 'all') {
        var st = computeStatus(t);
        if (state.status === 'planned') { if (st.key !== 'planned' && st.key !== 'tbd') return false; }
        else if (st.key !== state.status) return false;
      }
      if (q.length) {
        var h = t._h || (t._h = haystack(t));
        for (var i = 0; i < q.length; i++) if (h.indexOf(q[i]) < 0) return false;
      }
      return true;
    });
    list.sort(function (a, b) {
      var sa = computeStatus(a), sb = computeStatus(b);
      if (sa.sort !== sb.sort) return sa.sort - sb.sort;
      if (sa.key === 'ended') {
        var ea = ymd(a.end) || ymd(a.start), eb = ymd(b.end) || ymd(b.start);
        return (eb ? eb.getTime() : 0) - (ea ? ea.getTime() : 0);
      }
      var xa = ymd(a.start), xb = ymd(b.start);
      if (xa && xb) return xa - xb;
      if (xa) return -1;
      if (xb) return 1;
      return (a.id > b.id ? 1 : -1);
    });
    return list;
  }

  // ───────────── render: filters
  function renderChips() {
    var r = $('#regionChips');
    r.innerHTML = REGION_KEYS.map(function (k) {
      var lab = k === 'all' ? '전체' : REGION_LABELS[k];
      return '<button type="button" class="chip' + (state.region === k ? ' on' : '') + '" data-region="' + k + '">' + esc(lab) + '</button>';
    }).join('');
    var d = $('#divChips');
    d.innerHTML = DIVS.map(function (k) {
      var lab = k === 'all' ? '전체 종별' : k;
      return '<button type="button" class="chip' + (state.tag === k ? ' on' : '') + '" data-tag="' + k + '">' + esc(lab) + '</button>';
    }).join('');
    var s = $('#statusChips');
    s.innerHTML = STATUSES.map(function (o) {
      return '<button type="button" class="chip' + (state.status === o.key ? ' on' : '') + '" data-status="' + o.key + '">' + esc(o.label) + '</button>';
    }).join('');
    var f = $('#favChip');
    f.classList.toggle('alert-on', state.favOnly);
    f.setAttribute('aria-pressed', state.favOnly ? 'true' : 'false');
    $('#favCount').textContent = state.favs.size;
  }

  // ───────────── render: promo (농구쌤)
  function promoHTML() {
    return '<section class="promo" aria-label="농구쌤 영상 추천">' +
      '<span class="promo-kicker">자매 앱 · 무료 레슨</span>' +
      '<h3>🎬 농구쌤</h3>' +
      '<p>드리블·슈팅·전술 무료 레슨 영상 모음. 대회 전 스킬을 영상으로 점검해 보세요. 「전국유소년농구대회」가 추천하는 농구 영상 앱입니다.</p>' +
      '<div class="p-actions"><a class="p-btn" href="' + PROMO_URL + '" target="_blank" rel="noopener noreferrer">농구쌤 영상 보러가기 ↗</a>' +
      '<span class="p-sub">basketball-ssem 라이브 확인</span></div></section>';
  }

  // ───────────── v12: 네이티브 준비물 스트립(쿠팡 파트너스) & 자사 앱/AdMob 추천 슬롯
  function cpLink(q) {
    return 'https://link.coupang.com/re/AFFSRP?pageKey=' + encodeURIComponent(String(q || '')) + '&lptag=' + CP_AFF;
  }
  function hexAccent(c) {
    return /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(String(c || '')) ? c : '#f97316';
  }
  /* 🏀 대회 전 체크 · 코트 필수템 / 🎥 경기 촬영·응원 장비 — 데이터(data/gear.json)의
     모든 링크는 link.coupang.com/re/AFFSRP?pageKey=...&lptag=AF1925764 공식 딥링크만 사용한다. */
  function gearStripHTML(groupId) {
    if (!state.gear || !state.gear.groups || !state.gear.groups.length) return '';
    var gs = state.gear.groups, g = null;
    for (var i = 0; i < gs.length; i++) if (gs[i].id === groupId) g = gs[i];
    if (!g) g = gs[0];
    if (!g || !g.items || !g.items.length) return '';
    var disc = state.gear.disclosure || CP_DISCLOSURE;
    var cards = g.items.map(function (it) {
      var link = it.link || cpLink(it.query || it.name);
      return '<a class="gs-card" href="' + esc(link) + '" target="_blank" rel="noopener nofollow sponsored">' +
        '<span class="gs-ico" aria-hidden="true">' + (it.emoji || '🏀') + '</span>' +
        '<span class="gs-nm">' + esc(it.name) + '</span>' +
        '<span class="gs-ds">' + esc(it.desc || '') + '</span>' +
        '<span class="gs-go">쿠팡에서 보기 ↗</span></a>';
    }).join('');
    return '<section class="gear-strip" data-gear="' + esc(g.id) + '" aria-label="' + esc(g.title) + '">' +
      '<div class="gs-head">' +
        '<span class="gs-flag">' + esc(g.kicker || '준비물') + '</span>' +
        '<h3 class="gs-title"><span aria-hidden="true">' + (g.emoji || '🏀') + '</span> ' + esc(g.title) + '</h3>' +
        '<button type="button" class="gs-more" data-open-checklist aria-label="대회 준비물 체크리스트 열기">체크리스트 →</button>' +
      '</div>' +
      (g.sub ? '<p class="gs-sub">' + esc(g.sub) + '</p>' : '') +
      '<div class="gs-rail">' + cards + '</div>' +
      '<p class="gs-disc">' + esc(disc) + '</p>' +
    '</section>';
  }

  /* 자사 앱 하우스 추천 목록 — ads-config.js 기본값 + ads.json(중앙 스위치) 병합 결과 */
  function activeHouseAds() {
    var out = [], base = (AD_CONFIG.house && AD_CONFIG.house.apps) || [];
    for (var i = 0; i < base.length; i++) {
      var a = base[i];
      if (a && a.enabled !== false && a.name && a.url) out.push(a);
    }
    return out;
  }
  function admobUnitId() {
    var a = AD_CONFIG.admob || {};
    if (!a.enabled) return '';
    var id = String(a.nativeUnitId || (a.nativeOnly === false ? a.bannerUnitId : '') || '').trim();
    return /^\d{6,}$/.test(id) ? id : '';
  }
  /* 추천 슬롯 — AdMob 단위 ID가 준비되면 실제 광고 유닛, 아니면 자사 앱 추천 카드(빈 박스 0). */
  function nativeSlotHTML(slot, title) {
    var unit = admobUnitId();
    var label = title || '농구 볼 때 함께 쓰면 좋은 앱';
    if (unit) {
      var a = AD_CONFIG.admob || {};
      return '<section class="native-slot admob-slot" data-native-slot="' + esc(slot) + '" aria-label="' + esc(label) + '">' +
        '<div class="ns-head"><span class="ns-flag">추천</span><span class="ns-title">' + esc(label) + '</span></div>' +
        '<div class="ns-adbox"><ins class="adsbygoogle" style="display:block" data-ad-client="' + esc(a.client || 'ca-pub-7932532790006409') + '" data-ad-slot="' + esc(unit) + '" data-ad-format="fluid" data-ad-layout-key="' + esc(a.layoutKey || '-fb+5w+4e-db+86') + '"></ins></div>' +
      '</section>';
    }
    var apps = activeHouseAds();
    if (!apps.length) return '';
    var cards = apps.map(function (ad) {
      var ac = hexAccent(ad.accent);
      return '<a class="ns-card" href="' + esc(ad.url) + '" target="_blank" rel="noopener" style="--ac:' + ac + '">' +
        '<span class="ns-ico" aria-hidden="true">' + (ad.icon || '🏀') + '</span>' +
        '<span class="ns-tx"><b class="ns-nm">' + esc(ad.name) + '</b><i class="ns-ds">' + esc(ad.tagline || '') + '</i></span>' +
        '<span class="ns-go" aria-hidden="true">›</span></a>';
    }).join('');
    return '<section class="native-slot" data-native-slot="' + esc(slot) + '" aria-label="' + esc(label) + '">' +
      '<div class="ns-head"><span class="ns-flag">추천</span><span class="ns-title">' + esc(label) + '</span></div>' +
      '<div class="ns-grid">' + cards + '</div>' +
    '</section>';
  }
  function pushAdSlots() {
    try {
      if (!document.querySelector('.adsbygoogle')) return;
      if (!adsScriptLoaded) {
        adsScriptLoaded = true;
        var s = document.createElement('script');
        s.async = true; s.crossOrigin = 'anonymous';
        s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent((AD_CONFIG.admob && AD_CONFIG.admob.client) || 'ca-pub-7932532790006409');
        document.head.appendChild(s);
      }
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {}
  }
  /* 전력분석 하단 등 고정 위치의 추천 슬롯 */
  function renderNativeSlots() {
    var pw = $('#powerNative');
    if (pw) pw.innerHTML = gearStripHTML('court') + nativeSlotHTML('power', '농구 볼 때 함께 쓰면 좋은 앱');
    pushAdSlots();
  }
  /* ads.json 중앙 스위치(house_ads·apps.playLive) 동기화 — 실패해도 기본 4종 추천은 그대로 */
  function loadHouseAds() {
    var cfg = AD_CONFIG.house || {};
    if (!cfg.srcUrl || typeof fetch !== 'function') return;
    var done = false;
    var ctl = (typeof AbortController === 'function') ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (done) return; done = true;
      if (ctl) { try { ctl.abort(); } catch (e) {} }
    }, cfg.timeoutMs || 2500);
    fetch(cfg.srcUrl + '?t=' + Date.now(), { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (done) return; done = true; clearTimeout(timer);
        if (!j) return;
        var h = j.house_ads || [], apps = j.apps || {}, changed = false;
        activeHouseAds().forEach(function (a) {
          for (var i = 0; i < h.length; i++) {
            if (h[i] && (h[i].id === a.id || h[i].url === a.url)) {
              if (h[i].name) a.name = h[i].name;
              if (h[i].tagline) a.tagline = h[i].tagline;
              if (h[i].icon) a.icon = h[i].icon;
              if (h[i].accent) a.accent = h[i].accent;
              if (h[i].badge) a.badge = h[i].badge;
              changed = true;
              break;
            }
          }
          var ap = apps[a.appKey || a.id];
          if (ap && ap.playLive === true && ap.playUrl && a.url !== ap.playUrl) { a.url = ap.playUrl; changed = true; }
        });
        state.houseAds = j;
        if (changed) { renderList(); if (state.view === 'finals') renderFinalsList(); renderNativeSlots(); }
      })
      .catch(function () { if (done) return; done = true; clearTimeout(timer); });
  }

  // ───────────── render: cards
  function resultsHTML(t) {
    var res = t.results || [];
    if (!res.length) return '';
    var rows = res.map(function (r) {
      var s = '<div class="res-row"><span class="res-div">' + esc(r.div || '') + '</span><span class="res-win">' + esc(r.winner || '') + '</span>';
      if (r.runner) s += '<span class="res-run">' + esc(r.runner) + '</span>';
      if (r.score) s += '<span class="res-note">' + esc(r.score) + '</span>';
      return s + '</div>';
    }).join('');
    return '<div class="results"><div class="results-title">공식 결과 (확인된 종별)</div>' + rows + '</div>';
  }

  function cardHTML(t) {
    var st = computeStatus(t);
    var fav = state.favs.has(t.id);
    var past = st.key === 'ended';
    var rl = REGION_LABELS[t.region] || '';
    var venue = t.venue || (t.tbd ? '장소 미정' : '');
    var vq = t.venueQuery || t.venue || '';
    var h = '<article class="card' + (fav ? ' is-fav' : '') + (past ? ' is-past' : '') + '" data-id="' + esc(t.id) + '">';
    h += '<div class="card-top"><div class="grow"><span class="badge ' + st.cls + '">' + esc(st.label) + '</span>';
    h += '<span class="kind-tag">' + esc(t.kind || '대회') + '</span>';
    var fvs = state.finalsByTour[t.id] || [];
    if (fvs.length) h += '<button type="button" class="finals-badge" data-final-open="' + esc(t.id) + '" aria-label="이 대회 경기 영상 보기">▶ 경기 영상' + (fvs.length > 1 ? ' <span class="n">' + fvs.length + '</span>' : '') + '</button>';
    h += '</div>';
    h += '<button type="button" class="fav-btn' + (fav ? ' on' : '') + '" data-fav="' + esc(t.id) + '" aria-pressed="' + (fav ? 'true' : 'false') + '">' + (fav ? '🔔 알림 찜됨' : '🔔 접수 알림 찜') + '</button></div>';
    h += '<h3 class="card-title">' + esc(t.name) + '</h3>';
    if (t.short) h += '<p class="card-sub">' + esc(t.short) + '</p>';
    h += '<ul class="meta">';
    h += '<li><span class="em">📅</span><span><b>' + esc(dateRangeText(t)) + '</b></span></li>';
    if (venue) h += '<li><span class="em">📍</span><span>' + esc(venue) + (rl ? ' <span class="hl">· ' + esc(rl) + '</span>' : '') + '</span></li>';
    if (t.organizer) h += '<li><span class="em">🏆</span><span>' + esc(t.organizer) + '</span></li>';
    if (t.divisions) h += '<li><span class="em">👥</span><span>' + esc(t.divisions) + (t.teams ? ' · ' + esc(t.teams) : '') + '</span></li>';
    if (t.fee) h += '<li><span class="em">💰</span><span>참가비 ' + esc(t.fee) + '</span></li>';
    if (t.regNote || t.regStart || t.regEnd) {
      var regTxt = t.regNote || ((t.regStart ? String(t.regStart).replace('T', ' ').slice(0, 16) : '') + (t.regEnd ? ' ~ ' + String(t.regEnd).replace('T', ' ').slice(0, 16) : ''));
      h += '<li><span class="em">🗓️</span><span class="regline">' + esc(regTxt) + '</span></li>';
    }
    h += '</ul>';
    if (t.note) h += '<p class="note">' + esc(t.note) + '</p>';
    h += resultsHTML(t);
    var tags = (t.tags || []).map(function (x) { return '<span class="tag">#' + esc(x) + '</span>'; });
    if (rl) tags.push('<span class="tag r">#' + esc(rl) + '</span>');
    if (tags.length) h += '<div class="tags">' + tags.join('') + '</div>';
    h += '<div class="actions">';
    if (!past && t.applyUrl) {
      h += '<a class="btn btn-apply" href="' + esc(t.applyUrl) + '" target="_blank" rel="noopener noreferrer">신청하기 ↗</a>';
      if (t.applyVia) h += '<a class="btn btn-ghost" href="' + esc(t.applyVia) + '" target="_blank" rel="noopener noreferrer">접수처 KBA ONE ↗</a>';
    } else if (past && t.applyUrl) {
      h += '<a class="btn btn-ghost" href="' + esc(t.applyUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(t.applyLabel || '공식 공지') + ' ↗</a>';
    }
    if (vq) {
      h += '<a class="btn btn-ghost" href="https://map.kakao.com/link/search/' + encodeURIComponent(vq) + '" target="_blank" rel="noopener noreferrer">📍 카카오맵</a>';
      h += '<a class="btn btn-ghost" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(vq) + '" target="_blank" rel="noopener noreferrer">🗺️ 구글맵</a>';
    }
    if (fvs.length) h += '<button type="button" class="btn btn-finals" data-final-open="' + esc(t.id) + '">▶ 경기 영상 보기</button>';
    else h += '<a class="btn btn-ghost btn-ytsearch" href="' + esc(ytSearchUrl(t.name)) + '" target="_blank" rel="noopener noreferrer">🔍 유튜브에서 찾기</a>';
    h += '</div>';
    var srcs = (t.sources || []).slice(0, 3).map(function (s) {
      return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.name) + '</a>';
    }).join(' · ');
    if (srcs) h += '<p class="src-line">출처: ' + srcs + '</p>';
    h += '</article>';
    return h;
  }

  function renderList() {
    var list = filtered();
    var total = state.tournaments.length;
    var html = [];
    var hasGear = false, hasHouse = false;
    list.forEach(function (t, i) {
      html.push(cardHTML(t));
      if (i === 1) { html.push('<div class="inline-slot" data-inline="gear-court">' + gearStripHTML('court') + '</div>'); hasGear = true; }
      if (i === 2) html.push('<div class="promo-slot" id="promoInline">' + promoHTML() + '</div>');
      if (i === 6) { html.push('<div class="inline-slot" data-inline="house-feed">' + nativeSlotHTML('feed') + '</div>'); hasHouse = true; }
      if (i === 11) html.push('<div class="inline-slot" data-inline="gear-shoot">' + gearStripHTML('shoot') + '</div>');
      if (i > 11 && (i - 11) % 18 === 0) html.push('<div class="inline-slot" data-inline="house-feed">' + nativeSlotHTML('feed') + '</div>');
    });
    if (list.length) {
      if (!hasGear) html.push('<div class="inline-slot" data-inline="gear-court">' + gearStripHTML('court') + '</div>');
      if (!hasHouse) html.push('<div class="inline-slot" data-inline="house-feed">' + nativeSlotHTML('feed') + '</div>');
    }
    if (list.length <= 2) html.push('<div class="promo-slot">' + promoHTML() + '</div>');
    if (!list.length) {
      html.push('<div class="panel" style="text-align:center"><p style="font-size:14px;font-weight:800">조건에 맞는 대회가 없습니다.</p><p class="p-note">검색어나 필터를 바꿔 보세요. <button type="button" class="chip on" id="resetFilters" style="margin-top:8px">필터 초기화</button></p></div>');
    }
    $('#cards').innerHTML = html.join('');
    pushAdSlots();
    var lbl = list.length === total ? '전체 <b>' + total + '</b>개 대회' : '조건에 맞는 <b>' + list.length + '</b>개 · 전체 ' + total + '개';
    if (state.favOnly) lbl = '🔔 찜한 알림 <b>' + list.length + '</b>개';
    else if (state.query.trim()) lbl = '🔍 「' + esc(state.query.trim()) + '」 <b>' + list.length + '</b>건';
    $('#listCount').innerHTML = lbl + ' · 최신순(다가오는 대회 먼저)';
    var reset = $('#resetFilters');
    if (reset) reset.onclick = function () { state.region = 'all'; state.tag = 'all'; state.status = 'all'; state.query = ''; state.favOnly = false; $('#searchInput').value = ''; renderChips(); renderList(); };
  }

  function countStats() {
    var open = 0, soon = 0;
    state.tournaments.forEach(function (t) {
      var k = computeStatus(t).key;
      if (k === 'open') open++;
      if (k === 'pre' || k === 'planned' || k === 'tbd') soon++;
    });
    $('#statOpen').textContent = open;
    $('#statSoon').textContent = soon;
    $('#statTotal').textContent = state.tournaments.length;
    $('#statHubs').textContent = state.hubs.length;
    var sf = $('#statFinals'); if (sf) sf.textContent = state.finals.length;
  }

  // ───────────── favourites
  function toggleFav(id) {
    if (state.favs.has(id)) state.favs.delete(id); else state.favs.add(id);
    save(STORE.fav, Array.from(state.favs));
    renderChips(); renderList();
  }

  // ───────────── ICS
  function icsEscape(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function icsDT(d) {
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + 'T' + p(d.getHours()) + p(d.getMinutes()) + '00';
  }
  function icsDate(d) { var p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()); }
  function vevent(uid, summary, description, start, end, alarmMin) {
    var L = ['BEGIN:VEVENT', 'UID:' + uid + '@kiyoung762-design.github.io', 'DTSTAMP:' + icsDT(new Date()) + 'Z'.replace('Z', ''),
      'DTSTART;TZID=Asia/Seoul:' + icsDT(start), 'DTEND;TZID=Asia/Seoul:' + icsDT(end),
      'SUMMARY:' + icsEscape(summary), 'DESCRIPTION:' + icsEscape(description), 'BEGIN:VALARM', 'ACTION:DISPLAY',
      'DESCRIPTION:' + icsEscape(summary), 'TRIGGER:-PT' + (alarmMin || 0) + 'M', 'END:VALARM', 'END:VEVENT'];
    return L.join('\r\n');
  }
  function buildICS() {
    var favs = state.tournaments.filter(function (t) { return state.favs.has(t.id); });
    if (!favs.length) { toast('🔔 먼저 찜할 대회를 선택하세요'); return; }
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daonsoft//Courton//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:' + icsEscape('전국유소년농구대회 알림'), 'X-WR-TIMEZONE:Asia/Seoul',
      'BEGIN:VTIMEZONE', 'TZID:Asia/Seoul', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0900', 'TZOFFSETTO:+0900', 'TZNAME:KST', 'END:STANDARD', 'END:VTIMEZONE'];
    var added = 0, skipped = 0;
    favs.forEach(function (t) {
      var base = t.id.replace(/[^-a-zA-Z0-9]/g, '');
      var where = t.venue || '';
      var linkTxt = (t.sources && t.sources[0]) ? ('\n출처: ' + t.sources[0].url) : '';
      var rs = parseDT(t.regStart, 11), re = parseDT(t.regEnd, 17);
      var s = ymd(t.start), e = ymd(t.end) || s;
      if (rs) {
        lines.push(vevent('regstart-' + base, '🔔 [접수 시작] ' + t.name, '접수 시작' + (t.regNote ? '\n' + t.regNote : '') + linkTxt, rs, new Date(rs.getTime() + 3600000), 0));
        added++;
      }
      if (re) {
        lines.push(vevent('regend-' + base, '⏰ [접수 마감] ' + t.name, '접수 마감' + (t.regNote ? '\n' + t.regNote : '') + linkTxt, re, new Date(re.getTime() + 3600000), 0));
        added++;
      }
      if (s) {
        var sdt = new Date(s.getFullYear(), s.getMonth(), s.getDate(), 8, 0), edt = new Date(e.getFullYear(), e.getMonth(), e.getDate(), 20, 0);
        lines.push(vevent('event-' + base, '🏀 ' + t.name, dateRangeText(t) + '\n' + where + '\n' + (t.organizer || '') + linkTxt, sdt, edt, 1440));
        added++;
      } else { skipped++; }
    });
    lines.push('END:VCALENDAR');
    var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '전국유소년농구대회-알림.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
    toast('📅 찜한 대회 ' + favs.length + '개 → 일정 ' + added + '건을 .ics로 저장했습니다' + (skipped ? ' (일정 미정 ' + skipped + '개 제외)' : ''));
  }

  // ───────────── shop (Coupang) & strip
  function renderShop() {
    if (!state.shop) return;
    var s = state.shop;
    $('#cpStrip').innerHTML = s.items.map(function (it) {
      return '<a class="cp-card" href="' + esc(it.link) + '" target="_blank" rel="noopener nofollow sponsored"><span class="e" aria-hidden="true">' + it.emoji + '</span>' +
        '<span class="nm">' + esc(it.name) + '</span><span class="ds">' + esc(it.desc) + '</span><span class="go">쿠팡에서 보기 ↗</span></a>';
    }).join('');
    $('#shopGrid').innerHTML = s.items.map(function (it) {
      return '<div class="shop-card"><span class="e" aria-hidden="true">' + it.emoji + '</span><span class="nm">' + esc(it.name) + '</span><span class="ds">' + esc(it.desc) + '</span>' +
        '<a class="go" href="' + esc(it.link) + '" target="_blank" rel="noopener nofollow sponsored">쿠팡에서 보기 ↗</a></div>';
    }).join('');
  }

  // ───────────── hubs
  function renderHubs() {
    var groups = [];
    state.hubs.forEach(function (h) { if (groups.indexOf(h.group) < 0) groups.push(h.group); });
    var em = { '농구협회·연맹': '🏛️', '대회 일정·기록': '📅', '지역·클럽 모집': '🔎' };
    $('#hubsRoot').innerHTML = groups.map(function (g) {
      var items = state.hubs.filter(function (h) { return h.group === g; });
      return '<section class="hub-group"><h2>' + (em[g] || '•') + ' ' + esc(g) + ' <span class="kind-tag">' + items.length + '</span></h2><div class="hub-list">' +
        items.map(function (h) {
          return '<a class="hub-item" href="' + esc(h.url) + '" target="_blank" rel="noopener noreferrer"><span class="e" aria-hidden="true">' + h.emoji + '</span>' +
            '<span class="tx"><span class="nm">' + esc(h.name) + '</span><span class="ds">' + esc(h.desc) + '</span></span><span class="ar" aria-hidden="true">↗</span></a>';
        }).join('') + '</div></section>';
    }).join('');
    $('#promoHub').innerHTML = promoHTML();
  }

  // ───────────── power view
  function renderGroupChips() {
    var gs = ['all', '초등', '중등', '고등'];
    $('#groupChips').innerHTML = gs.map(function (g) {
      return '<button type="button" class="chip' + (state.powerGroup === g ? ' on' : '') + '" data-group="' + g + '">' + (g === 'all' ? '전체' : g) + '</button>';
    }).join('');
  }
  function renderTeams() {
    if (!state.power) return;
    var all = state.power.teams;
    var list = all.filter(function (t) { return state.powerGroup === 'all' || t.groups.indexOf(state.powerGroup) >= 0; });
    var shown = list.slice(0, state.teamLimit);
    $('#teamList').innerHTML = shown.map(function (t, i) {
      var rankCls = i === 0 ? ' g1' : i === 1 ? ' g2' : i === 2 ? ' g3' : '';
      var pods = t.podiums.map(function (p) {
        return '<div class="pod"><div class="pod-l1"><span class="aw ' + (p.award === '우승' ? 'w' : 'r') + '">' + (p.award === '우승' ? '🏆 우승' : '🥈 준우승') + '</span>' +
          '<span class="ev">' + esc(p.event) + ' · ' + esc(p.div) + '</span></div>' +
          '<div class="pod-l2">' + (p.note ? esc(p.note) + ' · ' : '') + esc(p.date || '') +
          (p.src ? ' · <a href="' + esc(p.src) + '" target="_blank" rel="noopener noreferrer">출처</a>' : '') + '</div></div>';
      }).join('');
      return '<li class="team-row"><button type="button" class="team-main" aria-expanded="false"><span class="rank' + rankCls + '">' + (i + 1) + '</span>' +
        '<span class="team-name">' + esc(t.name) + '</span><span class="team-score">🏆 ' + t.titles + ' · 🥈 ' + t.runnerups + '</span></button>' +
        '<div class="team-groups">' + t.groups.map(function (g) { return '<span class="tg">' + esc(g) + '</span>'; }).join('') + '</div>' +
        '<div class="team-more">' + pods + '</div></li>';
    }).join('') || '<li class="p-note">해당 종별 입상 기록이 없습니다.</li>';
    var more = $('#teamMoreBtn');
    if (list.length > state.teamLimit) { more.hidden = false; more.textContent = '더 보기 (' + (list.length - state.teamLimit) + '팀 남음) ▾'; }
    else if (list.length > 20) { more.hidden = false; more.textContent = '접기 ▴'; }
    else more.hidden = true;
    $('#powerNote').textContent = (state.power.meta && state.power.meta.note ? state.power.meta.note + ' · ' : '') + '총 ' + all.length + '팀 기록 (2026-12-29 기준) · 팀을 누르면 입상 내역과 출처가 열립니다.';
  }

  // ───────────── power board + radar
  function defaultBoard() {
    var v = function () { return [5, 5, 5, 5, 5]; };
    return { a: { name: '', vals: v() }, b: { name: '', vals: v() } };
  }
  function renderSliders() {
    $('#sliders').innerHTML = AXES.map(function (ax, i) {
      var va = state.board.a.vals[i], vb = state.board.b.vals[i];
      return '<div class="sl-row"><div class="sl-top"><span>' + ax.em + '</span><span class="nm">' + ax.name + '</span><span class="va" id="va' + i + '">' + va + '</span><span style="color:#4b6390">vs</span><span class="vb" id="vb' + i + '">' + vb + '</span></div>' +
        '<div class="sl-pair"><input type="range" min="1" max="10" step="1" value="' + va + '" data-side="a" data-axis="' + i + '" aria-label="내 팀 ' + ax.name + '"' + (state.boardLocked ? ' disabled' : '') + '>' +
        '<input class="b" type="range" min="1" max="10" step="1" value="' + vb + '" data-side="b" data-axis="' + i + '" aria-label="상대 팀 ' + ax.name + '"' + (state.boardLocked ? ' disabled' : '') + '></div></div>';
    }).join('');
    $('#teamA').value = state.board.a.name;
    $('#teamB').value = state.board.b.name;
    $('#teamA').disabled = state.boardLocked;
    $('#teamB').disabled = state.boardLocked;
  }
  // 편집 잠금 v11: 기본은 보기 전용 · ✏️ 수정하기 → 편집 모드 → ✅ 저장·잠금
  function setBoardLocked(locked) {
    state.boardLocked = !!locked;
    var panel = $('#powerBoard'); if (!panel) return;
    panel.classList.toggle('locked', state.boardLocked);
    var bar = $('#boardLockBar'); if (bar) bar.classList.toggle('unlocked', !state.boardLocked);
    var badge = $('#boardLockBadge'); if (badge) badge.textContent = state.boardLocked ? '🔒 편집 잠금 중' : '✏️ 편집 중';
    var sub = $('#boardLockSub'); if (sub) sub.textContent = state.boardLocked ? '보기 전용 · 터치해도 값이 바뀌지 않아요' : '슬라이더·팀명을 고친 뒤 ✅ 저장·잠금을 누르세요';
    $all('#sliders input[type=range]').forEach(function (inp) { inp.disabled = state.boardLocked; });
    ['#teamA', '#teamB'].forEach(function (sel) { var el = $(sel); if (el) el.disabled = state.boardLocked; });
    var un = $('#boardUnlock'); if (un) un.hidden = !state.boardLocked;
    var sv = $('#boardSave'); if (sv) sv.hidden = state.boardLocked;
    var rs = $('#boardReset'); if (rs) rs.hidden = state.boardLocked;
    var hint = $('#boardLockHint'); if (hint) hint.hidden = !state.boardLocked;
  }
  function radarPoints(vals, cx, cy, R) {
    return vals.map(function (v, i) {
      var ang = (-90 + i * 72) * Math.PI / 180, r = Math.max(0, Math.min(10, v)) / 10 * R;
      return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
    });
  }
  function ptsStr(pts) { return pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
  function renderRadar() {
    var cx = 170, cy = 152, R = 104;
    var svg = [];
    var rings = [2, 4, 6, 8, 10];
    rings.forEach(function (lv) {
      var pts = radarPoints([lv, lv, lv, lv, lv], cx, cy, R);
      svg.push('<polygon points="' + ptsStr(pts) + '" fill="' + (lv === 10 ? 'rgba(56,189,248,.04)' : 'none') + '" stroke="rgba(120,145,190,.32)" stroke-width="1"/>');
    });
    AXES.forEach(function (ax, i) {
      var ang = (-90 + i * 72) * Math.PI / 180;
      var x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R;
      var lx = cx + Math.cos(ang) * (R + 26), ly = cy + Math.sin(ang) * (R + 24);
      var anchor = Math.abs(Math.cos(ang)) < 0.15 ? 'middle' : (Math.cos(ang) > 0 ? 'start' : 'end');
      svg.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="rgba(120,145,190,.28)" stroke-width="1"/>');
      svg.push('<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor + '" dominant-baseline="middle" font-size="12.5" font-weight="800" fill="#cfe0fb">' + ax.name + '</text>');
    });
    var pa = radarPoints(state.board.a.vals, cx, cy, R), pb = radarPoints(state.board.b.vals, cx, cy, R);
    svg.push('<polygon points="' + ptsStr(pb) + '" fill="rgba(56,189,248,.22)" stroke="#38bdf8" stroke-width="2.4" stroke-linejoin="round"/>');
    svg.push('<polygon points="' + ptsStr(pa) + '" fill="rgba(249,115,22,.28)" stroke="#f97316" stroke-width="2.6" stroke-linejoin="round"/>');
    pa.forEach(function (p) { svg.push('<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.6" fill="#f97316" stroke="#0b1220" stroke-width="1.2"/>'); });
    pb.forEach(function (p) { svg.push('<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.6" fill="#38bdf8" stroke="#0b1220" stroke-width="1.2"/>'); });
    $('#radar').innerHTML = svg.join('');
    var na = (state.board.a.name || '내 팀').trim(), nb = (state.board.b.name || '상대 팀').trim();
    $('#legA').textContent = '🟠 ' + na;
    $('#legB').textContent = '🔵 ' + nb;
    var sa = state.board.a.vals.reduce(function (x, y) { return x + y; }, 0), sb = state.board.b.vals.reduce(function (x, y) { return x + y; }, 0);
    var lead = sa > sb ? na + ' 우세' : (sb > sa ? nb + ' 우세' : '동점');
    $('#boardTotal').innerHTML = '내 팀 <b class="a">' + sa + '</b>/50 · 상대 팀 <b class="b">' + sb + '</b>/50 · ' + esc(lead);
  }
  function boardChanged() { save(STORE.board, state.board); renderRadar(); }

  // ───────────── checklist modal
  function renderChecklist() {
    if (!state.checklist) return;
    var items = state.checklist.items;
    $('#ckList').innerHTML = items.map(function (it) {
      var done = !!state.ckDone[it.id];
      return '<li class="ck-item' + (done ? ' done' : '') + '"><button type="button" class="ck-check" data-ck="' + esc(it.id) + '" aria-pressed="' + (done ? 'true' : 'false') + '" aria-label="' + esc(it.name) + ' 체크">✓</button>' +
        '<div class="ck-body"><div class="ck-name">' + it.emoji + ' ' + esc(it.name) + '</div><div class="ck-tip">' + esc(it.tip) + '</div></div>' +
        (it.link ? '<a class="ck-link" href="' + esc(it.link) + '" target="_blank" rel="noopener nofollow sponsored">쿠팡 ↗</a>' : '') + '</li>';
    }).join('');
    var doneN = items.filter(function (it) { return state.ckDone[it.id]; }).length;
    $('#ckCount').textContent = doneN + ' / ' + items.length;
    $('#ckBar').style.width = Math.round(doneN / items.length * 100) + '%';
  }
  function openChecklist() {
    var m = $('#checklistModal'); m.hidden = false;
    document.body.style.overflow = 'hidden';
    renderChecklist();
  }
  function closeChecklist() {
    $('#checklistModal').hidden = true;
    document.body.style.overflow = '';
  }

  // ───────────── finals videos (결승·우승 경기 영상)
  function buildFinalsIndex() {
    state.finalsByTour = {}; state.finalById = {};
    state.finals.forEach(function (v) {
      state.finalById[v.id] = v;
      if (v.tournamentId) {
        if (!state.finalsByTour[v.tournamentId]) state.finalsByTour[v.tournamentId] = [];
        state.finalsByTour[v.tournamentId].push(v);
      }
    });
  }

  function renderFinalsChips() {
    var c = $('#finalsChips'); if (!c) return;
    c.innerHTML = FINALS_CATS.map(function (o) {
      var n = o.key === 'all' ? state.finals.length : state.finals.filter(function (v) { return v.category === o.key; }).length;
      return '<button type="button" class="chip' + (state.finalsCat === o.key ? ' on' : '') + '" data-fcat="' + o.key + '">' + esc(o.label) + ' <span class="n">' + n + '</span></button>';
    }).join('');
    var y = $('#finalsYearChips'); if (!y) return;
    y.innerHTML = FINALS_YEARS.map(function (yr) {
      var n = yr === 'all' ? state.finals.length : state.finals.filter(function (v) { return String(v.year) === yr; }).length;
      if (!n) return '';
      return '<button type="button" class="chip alt' + (state.finalsYear === yr ? ' on' : '') + '" data-fyear="' + yr + '">' + (yr === 'all' ? '전체 연도' : yr + '년') + ' <span class="n">' + n + '</span></button>';
    }).join('');
  }

  function finalsFiltered() {
    return state.finals.filter(function (v) {
      if (state.finalsCat !== 'all' && v.category !== state.finalsCat) return false;
      if (state.finalsYear !== 'all' && String(v.year) !== state.finalsYear) return false;
      return true;
    });
  }

  function finalsCardHTML(v) {
    var catCls = v.category === '3x3' ? 'x3' : (v.category === '클럽' ? 'club' : (v.category === '초등' ? 'elem' : (v.category === '중등' ? 'mid' : 'high')));
    var h = '<button type="button" class="fv-card" data-final-id="' + esc(v.id) + '" aria-label="' + esc(v.title) + ' 영상 재생">';
    h += '<span class="fv-thumb"><img src="https://i.ytimg.com/vi/' + esc(v.youtubeId) + '/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()"><span class="fv-play" aria-hidden="true">▶</span><span class="fv-kind">' + esc(v.kind || '결승') + '</span></span>';
    h += '<span class="fv-body"><span class="fv-tags"><span class="fv-cat ' + catCls + '">' + esc(v.category) + '</span>';
    if (v.division) h += '<span class="fv-div">' + esc(v.division) + '</span>';
    h += '<span class="fv-year">' + esc(v.year) + '</span></span>';
    h += '<span class="fv-title">' + esc(v.title) + '</span>';
    if (v.matchInfo) h += '<span class="fv-match">' + esc(v.matchInfo) + '</span>';
    if (v.winner) h += '<span class="fv-win">🏆 우승 ' + esc(v.winner) + '</span>';
    h += '<span class="fv-ch">출처 · ' + esc(v.channel || 'YouTube') + '</span></span></button>';
    return h;
  }

  function renderFinalsList() {
    var box = $('#finalsList'); if (!box) return;
    var list = finalsFiltered();
    var parts = [];
    var hasGear = false, hasHouse = false;
    list.forEach(function (v, i) {
      parts.push(finalsCardHTML(v));
      if (i === 1) { parts.push('<div class="inline-slot" data-inline="gear-shoot">' + gearStripHTML('shoot') + '</div>'); hasGear = true; }
      if (i === 3) { parts.push('<div class="inline-slot" data-inline="house-finals">' + nativeSlotHTML('finals', '경기 볼 때 함께 쓰면 좋은 앱') + '</div>'); hasHouse = true; }
      if (i > 3 && (i - 3) % 10 === 0) {
        var n = (i - 3) / 10;
        if (n % 2 === 0) parts.push('<div class="inline-slot" data-inline="house-finals">' + nativeSlotHTML('finals', '경기 볼 때 함께 쓰면 좋은 앱') + '</div>');
        else parts.push('<div class="inline-slot" data-inline="gear-' + (n % 4 === 1 ? 'court' : 'shoot') + '">' + gearStripHTML(n % 4 === 1 ? 'court' : 'shoot') + '</div>');
      }
    });
    if (list.length) {
      if (!hasGear) parts.push('<div class="inline-slot" data-inline="gear-shoot">' + gearStripHTML('shoot') + '</div>');
      if (!hasHouse) parts.push('<div class="inline-slot" data-inline="house-finals">' + nativeSlotHTML('finals', '경기 볼 때 함께 쓰면 좋은 앱') + '</div>');
    }
    box.innerHTML = parts.join('') || '<div class="panel" style="text-align:center"><p style="font-size:14px;font-weight:800">조건에 맞는 경기 영상이 없습니다.</p><p class="p-note">필터를 바꿔 보세요.</p></div>';
    pushAdSlots();
    var lc = $('#finalsListCount');
    if (lc) lc.innerHTML = (state.finalsCat === 'all' && state.finalsYear === 'all' ? '전체 <b>' + list.length + '</b>편' : '조건에 맞는 <b>' + list.length + '</b>편 · 전체 ' + state.finals.length + '편') + ' · 최신 대회순';
    var fc = $('#finalsCount'); if (fc) fc.textContent = state.finals.length;
    var ft = $('#finalsTourCount'); if (ft) ft.textContent = Object.keys(state.finalsByTour).length;
  }

  function renderFinalsUI() {
    var n = state.finals.length;
    var el;
    if ((el = $('#finalsBannerCount'))) el.textContent = n;
    if ((el = $('#finalsChipCount'))) el.textContent = n;
    renderFinalsChips(); renderFinalsList();
  }

  function playFinal(id) {
    var v = state.finalById[id]; if (!v) return;
    state.finalCurrent = id;
    var frame = $('#fmFrame');
    frame.innerHTML = '<iframe src="https://www.youtube.com/embed/' + encodeURIComponent(v.youtubeId) + '?rel=0&playsinline=1&autoplay=1&modestbranding=1" title="' + esc(v.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
    $('#fmTags').innerHTML = '<span class="fv-cat ' + (v.category === '3x3' ? 'x3' : (v.category === '클럽' ? 'club' : (v.category === '초등' ? 'elem' : (v.category === '중등' ? 'mid' : 'high')))) + '">' + esc(v.category) + '</span>' +
      (v.division ? '<span class="fv-div">' + esc(v.division) + '</span>' : '') + '<span class="fv-year">' + esc(v.year) + '</span><span class="fv-kind-inline">' + esc(v.kind || '결승') + '</span>';
    $('#fmVTitle').textContent = v.title;
    $('#fmMatch').textContent = (v.matchInfo || '') + (v.winner ? (v.matchInfo ? ' · ' : '') + '🏆 우승 ' + v.winner : '');
    $('#fmChannel').textContent = '출처 · ' + (v.channel || 'YouTube') + ' · 임베드 검증 ' + (v.verifiedAt || '');
    $('#fmYt').href = v.url;
    var tour = v.tournamentId && state.tournaments.find ? state.tournaments.filter(function (t) { return t.id === v.tournamentId; })[0] : null;
    $('#fmMore').href = ytSearchUrl(tour ? tour.name : v.title);
    $('#fmMore').textContent = tour ? '🔍 유튜브에서 더 찾기' : '🔍 유튜브에서 찾기';
    var fvs = (v.tournamentId && state.finalsByTour[v.tournamentId]) || [];
    var more = $('#fmMoreList'), items = $('#fmMoreItems');
    if (fvs.length > 1) {
      more.hidden = false;
      $('#fmMoreTitle').textContent = '이 대회 경기 영상 더 보기 (' + fvs.length + '편)';
      items.innerHTML = fvs.map(function (x) {
        return '<button type="button" class="fm-more-item' + (x.id === v.id ? ' on' : '') + '" data-fm-pick="' + esc(x.id) + '"><span class="em">▶</span><span class="tx"><b>' + esc(x.title) + '</b><i>' + esc(x.kind || '결승') + ' · ' + esc(x.channel || 'YouTube') + '</i></span></button>';
      }).join('');
    } else {
      more.hidden = true; items.innerHTML = '';
    }
    var sheet = document.querySelector('.finals-sheet'); if (sheet) sheet.scrollTop = 0;
  }

  function openFinal(id) {
    if (!state.finalById[id]) return;
    var m = $('#finalModal'); m.hidden = false;
    document.body.style.overflow = 'hidden';
    playFinal(id);
  }
  function openFinalForTournament(tid) {
    var fvs = state.finalsByTour[tid] || [];
    if (fvs.length) openFinal(fvs[0].id);
  }
  function closeFinal() {
    var m = $('#finalModal'); if (!m || m.hidden) return;
    m.hidden = true;
    $('#fmFrame').innerHTML = '';
    state.finalCurrent = null;
    if ($('#checklistModal').hidden) document.body.style.overflow = '';
  }

  // ───────────── view switching
  function showView(name) {
    if (['tournaments', 'power', 'shop', 'hubs', 'finals'].indexOf(name) < 0) name = 'tournaments';
    state.view = name;
    $all('.view').forEach(function (v) { v.hidden = v.id !== 'view-' + name; });
    var navName = name === 'finals' ? 'tournaments' : name;
    $all('.bn-item').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-view') === navName); });
    if (location.hash !== '#' + name) { try { history.replaceState(null, '', '#' + name); } catch (e) {} }
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) { window.scrollTo(0, 0); }
    if (name === 'power') { renderTeams(); renderRadar(); }
    if (name === 'finals') { renderFinalsChips(); renderFinalsList(); }
  }

  // ───────────── events
  function bind() {
    $('#regionChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-region]'); if (!b) return;
      state.region = b.getAttribute('data-region'); renderChips(); renderList();
    });
    $('#divChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tag]'); if (!b) return;
      state.tag = b.getAttribute('data-tag'); renderChips(); renderList();
    });
    $('#statusChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-status]'); if (!b) return;
      state.status = b.getAttribute('data-status'); renderChips(); renderList();
    });
    $('#favChip').addEventListener('click', function () {
      state.favOnly = !state.favOnly;
      if (state.favOnly && !state.favs.size) toast('🔔 아직 찜한 대회가 없습니다');
      renderChips(); renderList();
    });
    $('#icsTop').addEventListener('click', buildICS);
    $('#cards').addEventListener('click', function (e) {
      var fo = e.target.closest('[data-final-open]');
      if (fo) { openFinalForTournament(fo.getAttribute('data-final-open')); return; }
      var b = e.target.closest('[data-fav]'); if (!b) return;
      toggleFav(b.getAttribute('data-fav'));
    });
    var input = $('#searchInput');
    var form = $('#searchForm');
    var tmr = null;
    input.addEventListener('input', function () {
      clearTimeout(tmr);
      tmr = setTimeout(function () { state.query = input.value; renderList(); }, 160);
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearTimeout(tmr);
      state.query = input.value;
      renderList();
      var n = filtered().length;
      toast('✅ 「' + (input.value.trim() || '전체') + '」 검색되었습니다 (' + n + '건)');
      input.blur();
    });
    $all('.bn-item').forEach(function (b) { b.addEventListener('click', function () { showView(b.getAttribute('data-view')); }); });
    document.addEventListener('click', function (e) {
      var g = e.target.closest('[data-goto]'); if (g) { e.preventDefault(); showView(g.getAttribute('data-goto')); return; }
      var ck = e.target.closest('[data-open-checklist]'); if (ck) { e.preventDefault(); openChecklist(); }
    });
    // checklist
    $('#openChecklist').addEventListener('click', openChecklist);
    $('#ckClose').addEventListener('click', closeChecklist);
    $('#ckDone').addEventListener('click', closeChecklist);
    $('#ckBack').addEventListener('click', closeChecklist);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('#checklistModal').hidden) closeChecklist();
      if (!$('#finalModal').hidden) closeFinal();
    });
    $('#ckList').addEventListener('click', function (e) {
      var b = e.target.closest('[data-ck]'); if (!b) return;
      var id = b.getAttribute('data-ck');
      if (state.ckDone[id]) delete state.ckDone[id]; else state.ckDone[id] = 1;
      save(STORE.checklist, state.ckDone); renderChecklist();
    });
    $('#ckReset').addEventListener('click', function () { state.ckDone = {}; save(STORE.checklist, {}); renderChecklist(); });
    // power
    $('#groupChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-group]'); if (!b) return;
      state.powerGroup = b.getAttribute('data-group'); state.teamLimit = 20; renderGroupChips(); renderTeams();
    });
    $('#teamList').addEventListener('click', function (e) {
      var b = e.target.closest('.team-main'); if (!b) return;
      var li = b.closest('.team-row'); var open = li.classList.toggle('open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $('#teamMoreBtn').addEventListener('click', function () {
      var btn = $('#teamMoreBtn');
      if (prevLimitIsAll()) { state.teamLimit = 20; }
      else { state.teamLimit = 999; }
      renderTeams();
      function prevLimitIsAll() { return state.teamLimit > 20; }
    });
    var sl = $('#sliders');
    sl.addEventListener('input', function (e) {
      if (state.boardLocked) return;
      var inp = e.target; if (inp.type !== 'range') return;
      var side = inp.getAttribute('data-side'), ax = +inp.getAttribute('data-axis'), v = +inp.value;
      state.board[side].vals[ax] = v;
      var el = $('#v' + side + ax); if (el) el.textContent = v;
      boardChanged();
    });
    $('#teamA').addEventListener('input', function () { if (state.boardLocked) return; state.board.a.name = $('#teamA').value; boardChanged(); });
    $('#teamB').addEventListener('input', function () { if (state.boardLocked) return; state.board.b.name = $('#teamB').value; boardChanged(); });
    $('#boardUnlock').addEventListener('click', function () {
      setBoardLocked(false);
      toast('편집 모드 — 값을 바꾼 뒤 ✅ 저장·잠금을 누르세요');
    });
    $('#boardSave').addEventListener('click', function () {
      save(STORE.board, state.board);
      setBoardLocked(true);
      renderRadar();
      toast('저장하고 잠갔습니다 🔒');
    });
    $('#boardReset').addEventListener('click', function () {
      if (!window.confirm('전력분석 보드를 기본값(모든 항목 5점 · 팀명 비움)으로 초기화할까요?')) return;
      state.board = defaultBoard(); save(STORE.board, state.board); renderSliders(); renderRadar();
      toast('전력분석 보드를 기본값으로 초기화했습니다');
    });
    // finals videos
    $('#finalsBanner').addEventListener('click', function () { showView('finals'); });
    $('#finalsChip').addEventListener('click', function () { showView('finals'); });
    $('#finalsBack').addEventListener('click', function () { showView('tournaments'); });
    $('#finalsChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-fcat]'); if (!b) return;
      state.finalsCat = b.getAttribute('data-fcat'); renderFinalsChips(); renderFinalsList();
    });
    $('#finalsYearChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-fyear]'); if (!b) return;
      state.finalsYear = b.getAttribute('data-fyear'); renderFinalsChips(); renderFinalsList();
    });
    $('#finalsList').addEventListener('click', function (e) {
      var b = e.target.closest('[data-final-id]'); if (!b) return;
      openFinal(b.getAttribute('data-final-id'));
    });
    $('#fmClose').addEventListener('click', closeFinal);
    $('#fmBack').addEventListener('click', closeFinal);
    $('#fmMoreItems').addEventListener('click', function (e) {
      var b = e.target.closest('[data-fm-pick]'); if (!b) return;
      playFinal(b.getAttribute('data-fm-pick'));
    });
    window.addEventListener('hashchange', function () { showView(location.hash.replace('#', '') || 'tournaments'); });
  }

  // ───────────── boot
  function boot() {
    state.favs = new Set(load(STORE.fav, []));
    state.ckDone = load(STORE.checklist, {}) || {};
    var b = load(STORE.board, null);
    state.board = (b && b.a && b.a.vals && b.b && b.b.vals) ? b : defaultBoard();
    if (state.board.a.vals.length !== 5) state.board.a.vals = [5, 5, 5, 5, 5];
    if (state.board.b.vals.length !== 5) state.board.b.vals = [5, 5, 5, 5, 5];
    renderSliders(); renderRadar(); renderGroupChips();
    setBoardLocked(true);
    bind();
    var files = ['tournaments', 'hubs', 'shop', 'checklist', 'power', 'finals-videos', 'gear'];
    Promise.all(files.map(function (f) { return fetch('./data/' + f + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(f); return r.json(); }).catch(function () { if (f === 'finals-videos') return { items: [] }; if (f === 'gear') return { groups: [] }; return Promise.reject(new Error(f)); }); }))
      .then(function (res) {
        state.tournaments = res[0].items || [];
        state.hubs = res[1].items || [];
        state.shop = res[2];
        state.checklist = res[3];
        state.power = res[4];
        state.finals = (res[5] && res[5].items) || [];
        state.gear = res[6] || null;
        buildFinalsIndex();
        countStats(); renderChips(); renderFinalsUI(); renderList(); renderShop(); renderHubs(); renderTeams(); renderRadar(); renderChecklist(); renderNativeSlots();
        loadHouseAds();
        showView(location.hash.replace('#', '') || 'tournaments');
        try { window.__COURTON = { state: state, filtered: filtered, computeStatus: computeStatus, buildICS: buildICS, openFinal: openFinal, closeFinal: closeFinal,
          adState: function () { return { admobEnabled: !!(AD_CONFIG.admob && AD_CONFIG.admob.enabled), unitId: admobUnitId(), house: activeHouseAds().map(function (a) { return { id: a.id, name: a.name, url: a.url }; }) }; } }; } catch (e) {}
      })
      .catch(function (err) {
        $('#listCount').textContent = '대회 정보를 불러오지 못했습니다. 새로고침해 주세요. (' + err.message + ')';
      });
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
