/* 떠나YO — app.js (다온소프트) */
(function () {
  'use strict';

  var MAX_CMP = 4;
  var PAGE = 24;
  var LS_SAVED = 'tteonayo.saved.v1';
  var LS_RECENT = 'tteonayo.recent.v1';

  var TYPE_META = {
    all: { label: '전체', emoji: '✨' },
    flight: { label: '항공특가', emoji: '✈️' },
    hotel: { label: '숙소', emoji: '🏨' },
    package: { label: '패키지·땡처리', emoji: '🧳' },
    cruise: { label: '크루즈', emoji: '🚢' },
    tour: { label: '투어·티켓', emoji: '🎫' }
  };
  var REGIONS = [
    { key: 'all', label: '전체', emoji: '' },
    { key: 'japan', label: '일본', emoji: '🗼' },
    { key: 'seasia', label: '동남아', emoji: '🌴' },
    { key: 'europe', label: '유럽', emoji: '🏰' },
    { key: 'america', label: '미주·대양주', emoji: '🗽' },
    { key: 'china', label: '중화권', emoji: '🏮' },
    { key: 'domestic', label: '국내', emoji: '🏡' }
  ];
  var BUDGETS = [
    { v: 0, label: '예산 전체' },
    { v: 100000, label: '10만원 이하' },
    { v: 300000, label: '30만원 이하' },
    { v: 500000, label: '50만원 이하' },
    { v: 1000000, label: '100만원 이하' }
  ];
  var FLAGS = {
    '일본': '🇯🇵', '베트남': '🇻🇳', '태국': '🇹🇭', '필리핀': '🇵🇭', '인도네시아': '🇮🇩', '싱가포르': '🇸🇬',
    '말레이시아': '🇲🇾', '라오스': '🇱🇦', '대만': '🇹🇼', '홍콩': '🇭🇰', '마카오': '🇲🇴', '중국': '🇨🇳',
    '프랑스': '🇫🇷', '이탈리아': '🇮🇹', '스페인': '🇪🇸', '체코': '🇨🇿', '영국': '🇬🇧', '독일': '🇩🇪',
    '포르투갈': '🇵🇹', '스위스': '🇨🇭', '그리스': '🇬🇷', '헝가리': '🇭🇺', '네덜란드': '🇳🇱', '튀르키예': '🇹🇷',
    '오스트리아': '🇦🇹', '아이슬란드': '🇮🇸', '미국': '🇺🇸', '북마리아나': '🇲🇵', '호주': '🇦🇺', '오스트레일리아': '🇦🇺',
    '뉴질랜드': '🇳🇿', '피지': '🇫🇯', '대한민국': '🇰🇷', '캄보디아': '🇰🇭', '미얀마': '🇲🇲', '덴마크': '🇩🇰',
    '핀란드': '🇫🇮', '폴란드': '🇵🇱'
  };
  var REGION_EMOJI = { japan: '🗼', seasia: '🏝️', china: '🏮', europe: '🏰', america: '🗽', domestic: '🚆', cruise: '🚢' };
  var HUB_REGION_LABEL = { all: '전체 · 공식 허브', japan: '일본', seasia: '동남아', china: '중화권', europe: '유럽', america: '미주·대양주', domestic: '국내', cruise: '크루즈' };

  var S = {
    deals: [], byId: {}, groups: {}, hubs: [], cp: null, meta: null,
    type: 'all', region: 'all', budget: 0, sort: 'rec', q: '',
    view: 'list', shown: PAGE,
    saved: [], recent: [], filtered: []
  };

  // ───────── 유틸 ─────────
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function num(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function won(n) { return num(n) + '원'; }
  function man(n) {
    if (n >= 100000000) return (n / 100000000).toFixed(1).replace(/\.0$/, '') + '억원';
    if (n >= 10000) return Math.round(n / 10000) + '만원';
    return num(n) + '원';
  }
  function loadLS(key, def) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? def : v; } catch (e) { return def; }
  }
  function saveLS(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  function flag(d) {
    if (d.type === 'cruise') return '🚢';
    return REGION_EMOJI[d.region] || '🌍';
  }
  function regionEmoji(d) {
    if (d.type === 'cruise') return '🚢';
    return REGION_EMOJI[d.region] || '🌍';
  }
  function whenLabel(iso) {
    // '2026-12-28T09:30:37+09:00' → '12.28 09:30 수집'
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || '');
    if (!m) return '';
    return m[2] + '.' + m[3] + ' ' + m[4] + ':' + m[5] + ' 수집';
  }
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 1900);
  }
  /* 검색 완료 토스트 — 엔터·찾기 버튼으로 명시적으로 검색했을 때만 잠깐 띄운다 */
  var searchToastTimer = null;
  var searchTmr = null;
  function showSearchToast(q, n) {
    var t = $('#searchToast');
    if (!t) return;
    t.textContent = n > 0
      ? '✅ 「' + q + '」 검색되었습니다 (' + n.toLocaleString('ko-KR') + '건)'
      : '「' + q + '」 검색 결과가 없습니다';
    t.classList.remove('on');
    void t.offsetWidth;
    t.classList.add('on');
    clearTimeout(searchToastTimer);
    searchToastTimer = setTimeout(function () { t.classList.remove('on'); }, 2500);
  }

  // ───────── 데이터 로드 ─────────
  function loadData() {
    return Promise.all([
      fetch('data/deals.json').then(function (r) { return r.json(); }),
      fetch('data/hubs.json').then(function (r) { return r.json(); }),
      fetch('data/coupang.json').then(function (r) { return r.json(); })
    ]).then(function (res) {
      var d = res[0];
      S.deals = d.deals || []; S.meta = d.meta || {};
      S.hubs = (res[1] && res[1].hubs) || [];
      S.cp = res[2] || null;
      S.deals.forEach(function (x) { S.byId[x.id] = x; });
      // 그룹 만들기 (type + dest)
      S.groups = {};
      S.deals.forEach(function (x) {
        var k = x.type + '::' + x.dest;
        (S.groups[k] = S.groups[k] || []).push(x);
      });
      Object.keys(S.groups).forEach(function (k) {
        S.groups[k].sort(function (a, b) { return a.price - b.price; });
      });
      S.saved = loadLS(LS_SAVED, []).filter(function (id) { return S.byId[id]; }).slice(0, MAX_CMP);
      S.recent = loadLS(LS_RECENT, []).filter(function (id) { return S.byId[id]; }).slice(0, 8);
    });
  }

  // ───────── 필터 칩 ─────────
  function renderChips() {
    var t = $('#typeChips');
    t.innerHTML = ['all', 'flight', 'hotel', 'package', 'cruise', 'tour'].map(function (k) {
      var m = TYPE_META[k];
      return '<button type="button" class="chip' + (S.type === k ? ' is-on' : '') + '" data-type="' + k + '">' +
        (m.emoji ? '<span aria-hidden="true">' + m.emoji + '</span>' : '') + m.label + '</button>';
    }).join('');
    var r = $('#regionChips');
    r.innerHTML = REGIONS.map(function (g) {
      return '<button type="button" class="chip' + (S.region === g.key ? ' is-on' : '') + '" data-region="' + g.key + '">' +
        (g.emoji ? '<span aria-hidden="true">' + g.emoji + '</span>' : '') + g.label + '</button>';
    }).join('');
    var b = $('#budgetChips');
    b.innerHTML = BUDGETS.map(function (g) {
      return '<button type="button" class="chip budget' + (S.budget === g.v ? ' is-on' : '') + '" data-budget="' + g.v + '">' + g.label + '</button>';
    }).join('');
  }

  // ───────── 보드 (최저가 비교 상단 요약) ─────────
  function groupList() {
    var out = [];
    Object.keys(S.groups).forEach(function (k) {
      var arr = S.groups[k];
      if (arr.length < 2) return;
      var lo = arr[0].price, hi = arr[arr.length - 1].price;
      if (hi <= lo) return;
      out.push({ key: k, type: arr[0].type, dest: arr[0].dest, region: arr[0].region, arr: arr, lo: lo, hi: hi, saving: hi - lo, ratio: (hi - lo) / hi });
    });
    return out;
  }
  var TYPE_ORDER = { package: 0, hotel: 1, flight: 2, tour: 3, cruise: 4 };

  function renderBoard() {
    var gl = groupList();
    var byType = {};
    gl.forEach(function (g) { (byType[g.type] = byType[g.type] || []).push(g); });
    var pick = [];
    [['package', 4], ['flight', 4], ['hotel', 4], ['tour', 3], ['cruise', 2]].forEach(function (p) {
      var arr = (byType[p[0]] || []).slice().sort(function (a, b) { return a.lo - b.lo; }).slice(0, p[1]);
      pick = pick.concat(arr);
    });
    var box = $('#boardScroll');
    box.innerHTML = pick.map(function (g) {
      var first = g.arr[0];
      return '<button type="button" class="bcard" data-group="' + esc(g.key) + '">' +
        '<span class="bt">' + esc(TYPE_META[g.type].emoji + ' ' + TYPE_META[g.type].label) + '</span>' +
        '<span class="bd"><span class="fl" aria-hidden="true">' + flag(first) + '</span>' + esc(g.dest) + '</span>' +
        '<span class="bp"><span class="trophy" aria-hidden="true">🏆</span>' + won(g.lo) + '~</span>' +
        '<span class="bm">' + g.arr.length + '곳 비교</span>' +
        '<span class="bs">최대 ' + man(g.saving) + ' 절약</span>' +
        '</button>';
    }).join('');
    $('#cmpGroupCount').textContent = gl.length + '개 그룹';
  }

  // ───────── 쿠팡 준비물 ─────────
  function renderCoupang() {
    if (!S.cp) return;
    $('#cpScroll').innerHTML = (S.cp.items || []).map(function (it) {
      return '<div class="cp-item">' +
        '<span class="cp-ico" aria-hidden="true">' + esc(it.emoji || '🧳') + '</span>' +
        '<span class="cp-name">' + esc(it.name) + '</span>' +
        '<span class="cp-desc">' + esc(it.desc || '') + '</span>' +
        '<a class="cp-go" href="' + esc(it.link) + '" target="_blank" rel="sponsored nofollow noopener" data-coupang="' + esc(S.cp.meta && S.cp.meta.partnerId || 'AF1925764') + '">쿠팡에서 보기 ↗</a>' +
        '</div>';
    }).join('');
  }

  // ───────── 필터 적용 ─────────
  function applyFilters() {
    var q = S.q.trim().toLowerCase();
    var list = S.deals.filter(function (d) {
      if (S.type !== 'all' && d.type !== S.type) return false;
      if (S.region !== 'all' && d.region !== S.region) return false;
      if (S.budget && d.price > S.budget) return false;
      if (q) {
        var hay = (d.title + ' ' + d.dest + ' ' + d.country + ' ' + d.source + ' ' + d.type + ' ' + (d.meta || '') + ' ' + (d.priceNote || '')).toLowerCase();
        var parts = q.split(/\s+/);
        for (var i = 0; i < parts.length; i++) { if (parts[i] && hay.indexOf(parts[i]) < 0) return false; }
      }
      return true;
    });
    if (S.sort === 'price') list.sort(function (a, b) { return a.price - b.price || b.score - a.score; });
    else if (S.sort === 'new') list.sort(function (a, b) { return b.order - a.order; });
    else list.sort(function (a, b) { return (b.score - a.score) || (a.order - b.order); });
    S.filtered = list;
    S.shown = PAGE;
    renderList();
  }

  function typeTag(d) { return TYPE_META[d.type] ? TYPE_META[d.type].label : d.type; }

  function cardHTML(d) {
    var isSaved = S.saved.indexOf(d.id) >= 0;
    var img = d.img
      ? '<img src="' + esc(d.img) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">'
      : '';
    var low = d.isLow ? '<span class="tlow"><span aria-hidden="true">🏆</span> 최저가</span>' : '';
    var cmpBtn = (d.groupSize >= 2)
      ? '<button type="button" class="btn soft" data-act="group" data-group="' + esc(d.groupKey) + '">비교 ' + d.groupSize + '</button>'
      : '';
    return '<article class="card" data-id="' + esc(d.id) + '" tabindex="0">' +
      '<div class="thumb">' +
        '<div class="fallback" aria-hidden="true"><span>' + regionEmoji(d) + '</span></div>' + img +
        '<div class="grad"></div>' +
        '<span class="tdest">' + flag(d) + ' ' + esc(d.dest) + '</span>' +
        '<button type="button" class="heart' + (isSaved ? ' is-on' : '') + '" data-act="save" aria-label="' + (isSaved ? '비교함에서 빼기' : '비교함에 담기') + '" aria-pressed="' + (isSaved ? 'true' : 'false') + '">' + (isSaved ? '♥' : '♡') + '</button>' +
        low +
        '<span class="ttype">' + esc(TYPE_META[d.type] ? TYPE_META[d.type].emoji + ' ' + typeTag(d) : typeTag(d)) + '</span>' +
      '</div>' +
      '<div class="cbody">' +
        '<div class="src-row"><span class="src">' + esc(d.source) + '</span>' + (d.country && d.type !== 'cruise' ? '<span class="typetag">' + esc(d.country) + '</span>' : '') + '</div>' +
        '<h3 class="ctitle">' + esc(d.title) + '</h3>' +
        '<div class="prow"><span class="price">' + num(d.price) + '<span class="won">원</span></span><span class="pnote">' + esc(d.priceNote || '') + '</span></div>' +
        '<p class="cmeta">' + esc(d.meta || '') + '</p>' +
        '<div class="cact">' + cmpBtn +
          '<a class="btn primary official" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">공식 페이지 바로가기 ↗</a>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderList() {
    var grid = $('#grid');
    var list = S.filtered;
    var slice = list.slice(0, S.shown);
    grid.innerHTML = slice.map(cardHTML).join('');
    $('#empty').hidden = list.length > 0;
    var label = (S.type === 'all' ? '전체' : TYPE_META[S.type].label);
    if (S.region !== 'all') {
      var rg = REGIONS.filter(function (x) { return x.key === S.region; })[0];
      label += ' · ' + (rg ? rg.label : '');
    }
    if (S.budget) label += ' · ' + man(S.budget) + ' 이하';
    if (S.q.trim()) label += ' · "' + S.q.trim() + '"';
    $('#listTitle').textContent = label + ' 특가';
    var cm = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec((S.meta && S.meta.collectedLabel) || '');
    var cs = cm ? cm[2] + '.' + cm[3] + ' ' + cm[4] + ':' + cm[5] : '';
    $('#resultCount').textContent = num(list.length) + '건' + (cs ? ' · ' + cs + ' 수집 기준' : '');
    $('#moreBtn').hidden = list.length <= S.shown;
    renderRecent();
  }

  // ───────── 최근 본 딜 ─────────
  function renderRecent() {
    var wrap = $('#recentWrap');
    var arr = S.recent.map(function (id) { return S.byId[id]; }).filter(Boolean);
    if (!arr.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    $('#recentScroll').innerHTML = arr.map(function (d) {
      var img = d.img ? '<img src="' + esc(d.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '<span class="rnoph" aria-hidden="true">' + regionEmoji(d) + '</span>';
      return '<button type="button" class="rchip" data-recent="' + esc(d.id) + '">' + img +
        '<span class="rt">' + esc(d.title) + '</span><span class="rp">' + man(d.price) + '</span></button>';
    }).join('');
  }
  function pushRecent(id) {
    S.recent = [id].concat(S.recent.filter(function (x) { return x !== id; })).slice(0, 8);
    saveLS(LS_RECENT, S.recent);
    renderRecent();
  }

  // ───────── 찜(비교함) ─────────
  function syncSavedUI() {
    $('#cmpCount').textContent = String(S.saved.length);
    $('#floatCount').textContent = String(S.saved.length);
    $('#floatCmp').hidden = S.saved.length === 0;
    // 카드 하트 상태
    $all('.card').forEach(function (c) {
      var id = c.getAttribute('data-id');
      var on = S.saved.indexOf(id) >= 0;
      var h = $('.heart', c);
      if (!h) return;
      h.classList.toggle('is-on', on);
      h.textContent = on ? '♥' : '♡';
      h.setAttribute('aria-pressed', on ? 'true' : 'false');
      h.setAttribute('aria-label', on ? '비교함에서 빼기' : '비교함에 담기');
    });
  }
  function toggleSave(id) {
    if (!S.byId[id]) return;
    var i = S.saved.indexOf(id);
    if (i >= 0) { S.saved.splice(i, 1); toast('비교함에서 뺐어요'); }
    else {
      if (S.saved.length >= MAX_CMP) { toast('비교함은 최대 ' + MAX_CMP + '개까지 담을 수 있어요'); return; }
      S.saved.push(id);
      toast(S.saved.length === 1 ? '비교함에 담았어요 · 1개 더 담으면 나란히 비교!' : '비교함에 담았어요 (' + S.saved.length + '/' + MAX_CMP + ')');
    }
    saveLS(LS_SAVED, S.saved);
    syncSavedUI();
    if (!$('#cmpModal').hidden) renderCmpModal();
    if (!$('#dealModal').hidden) renderDealModal(id);
  }

  // ───────── 비교함 모달 ─────────
  var modalZ = 80;
  function openModal(id) {
    var m = $(id); if (!m) return;
    modalZ += 1; m.style.zIndex = String(modalZ);
    m.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeModal(id) {
    var m = $(id); if (!m) return;
    m.hidden = true;
    if ($all('.modal').every(function (x) { return x.hidden; })) document.body.style.overflow = '';
  }
  function cmpColHTML(d) {
    var img = d.img ? '<img src="' + esc(d.img) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '<span aria-hidden="true">' + regionEmoji(d) + '</span>';
    return '<div class="cmp-col" data-id="' + esc(d.id) + '">' +
      '<div class="cc-img">' + img + '</div>' +
      '<div class="cc-src">' + esc(d.source) + ' · ' + esc(typeTag(d)) + '</div>' +
      '<div class="cc-title">' + esc(d.title) + '</div>' +
      '<div class="cc-price">' + won(d.price) + '</div>' +
      '<div class="cc-note">' + esc(d.priceNote || '') + '</div>' +
      '<div class="cc-meta">' + esc(d.meta || '') + '</div>' +
      '<div class="cc-time">' + esc(whenLabel(d.verifiedAt)) + '</div>' +
      '<div class="cc-act">' +
        '<a class="btn primary mini" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">공식 페이지 ↗</a>' +
        '<button type="button" class="btn mini line" data-un-save="' + esc(d.id) + '">빼기</button>' +
      '</div>' +
    '</div>';
  }
  function renderCmpModal() {
    var arr = S.saved.map(function (id) { return S.byId[id]; }).filter(Boolean);
    $('#cmpTitleCount').textContent = '(' + arr.length + '/' + MAX_CMP + ')';
    var cols = $('#cmpCols');
    var foot = $('#cmpFoot');
    if (!arr.length) {
      cols.innerHTML = '<div class="empty" style="padding:22px 8px"><p class="empty-ico">⚖️</p><p>아직 담은 딜이 없어요.<br>카드의 ♡ 를 누르면 최대 4개까지 비교함에 담깁니다.</p></div>';
      foot.textContent = '';
      return;
    }
    cols.innerHTML = arr.map(cmpColHTML).join('');
    // 절약액 계산 (실측 가격끼리만)
    var ps = arr.map(function (d) { return d.price; });
    var lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
    var txt = '담은 ' + arr.length + '개 중 최저 ' + won(lo);
    if (arr.length >= 2 && hi > lo) txt += ' · 최고가 대비 최대 ' + won(hi - lo) + ' 절약';
    if (arr.length < 2) txt += ' · 1개 더 담으면 나란히 비교돼요';
    if (arr.length >= 2) txt += ' · ※ 수집 시각 기준 변동 가능';
    foot.textContent = txt;
  }

  // ───────── 그룹 비교 모달 ─────────
  function grpRowHTML(d, isLow, big, lowPrice) {
    var saved = S.saved.indexOf(d.id) >= 0;
    var diff = (lowPrice && d.price > lowPrice) ? '최저가 +' + won(d.price - lowPrice) : (isLow ? '최저가' : '');
    return '<div class="grow' + (big ? ' big' : '') + (isLow ? ' low' : '') + '">' +
      '<span class="gr-src">' + esc(d.source) + '</span>' +
      '<div class="gr-main"><div class="gr-title">' + esc(d.title) + (isLow ? '<span class="badge-low">🏆 최저가</span>' : '') + '</div>' +
      '<div class="gr-meta">' + esc((d.priceNote ? d.priceNote + ' · ' : '') + (d.meta || '')) + '</div></div>' +
      '<div class="gr-price">' + won(d.price) + '<small>' + esc(diff) + '</small></div>' +
      '<div class="gr-actions">' +
        '<a class="btn primary mini" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">공식 ↗</a>' +
        '<button type="button" class="btn mini line" data-save="' + esc(d.id) + '">' + (saved ? '♥ 담김' : '♡ 비교함') + '</button>' +
      '</div>' +
    '</div>';
  }
  function openGroup(key) {
    var arr = S.groups[key];
    if (!arr) return;
    var first = arr[0], last = arr[arr.length - 1];
    var t = TYPE_META[first.type];
    $('#grpModalTitle').textContent = '🏆 ' + first.dest + ' ' + t.label + ' 최저가 비교';
    var sub = arr.length + '곳의 실측 가격 · 최저 ' + won(first.price);
    if (last.price > first.price) sub += ' · 최고가 대비 최대 ' + won(last.price - first.price) + ' 절약';
    sub += ' · ※ 수집 시각 기준 변동 가능';
    $('#grpModalSub').textContent = sub;
    $('#grpRows').innerHTML = arr.map(function (d, i) { return grpRowHTML(d, i === 0, true, first.price); }).join('');
    openModal('#grpModal');
  }

  // ───────── 딜 상세 모달 ─────────
  function renderDealModal(id) {
    var d = S.byId[id]; if (!d) return;
    var saved = S.saved.indexOf(id) >= 0;
    var img = d.img ? '<img src="' + esc(d.img) + '" alt="' + esc(d.title) + '" referrerpolicy="no-referrer" onerror="this.remove()">' : '<span aria-hidden="true">' + regionEmoji(d) + '</span>';
    $('#dealModalTitle').textContent = typeTag(d) + ' · ' + d.dest;
    var groupBtn = d.groupSize >= 2 ? '<button type="button" class="btn soft" data-act="group" data-group="' + esc(d.groupKey) + '">같은 여행지 ' + d.groupSize + '곳 비교</button>' : '';
    $('#dealBody').innerHTML =
      '<div class="detail-img">' + img + '</div>' +
      '<div class="detail-body">' +
        '<div class="detail-src"><span class="src">' + esc(d.source) + '</span>' + flag(d) + ' ' + esc(d.country || '') + '</div>' +
        '<h3 class="detail-title">' + esc(d.title) + '</h3>' +
        '<div class="detail-price">' + won(d.price) + '</div>' +
        '<div class="detail-note">' + esc(d.priceNote || '') + ' · ※ 변동 가능</div>' +
        '<p class="detail-meta">' + esc(d.meta || '') + '</p>' +
        '<div class="detail-time">' + esc(whenLabel(d.verifiedAt)) + ' · ' + esc(d.sourceKind || '') + '</div>' +
        '<div class="detail-acts">' +
          '<button type="button" class="btn soft" data-save="' + esc(d.id) + '">' + (saved ? '♥ 비교함에서 빼기' : '♡ 비교함에 담기') + '</button>' +
          groupBtn +
        '</div>' +
        '<a class="btn primary" style="height:48px;margin-top:8px" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">공식 페이지 바로가기 ↗</a>' +
        '<p class="sheet-foot">예약·결제는 각 공식 여행사에서 진행됩니다. 떠나YO는 여행사가 아니며 여행사 커미션을 받지 않습니다.</p>' +
      '</div>';
    openModal('#dealModal');
  }
  function openDeal(id) {
    if (!S.byId[id]) return;
    pushRecent(id);
    renderDealModal(id);
  }

  // ───────── 최저가 비교 전체 보기 ─────────
  function renderCompareView() {
    var gl = groupList();
    gl.sort(function (a, b) {
      var ta = TYPE_ORDER[a.type] == null ? 9 : TYPE_ORDER[a.type];
      var tb = TYPE_ORDER[b.type] == null ? 9 : TYPE_ORDER[b.type];
      var t = ta - tb;
      return t !== 0 ? t : (b.saving - a.saving);
    });
    $('#cgList').innerHTML = gl.map(function (g, idx) {
      var rows = g.arr.map(function (d, i) { return grpRowHTML(d, i === 0, false, g.lo); }).join('');
      return '<details class="cg"' + (idx === 0 ? ' open' : '') + '>' +
        '<summary>' +
          '<div class="cg-t"><div class="cg-name"><span aria-hidden="true">' + flag(g.arr[0]) + '</span>' + esc(g.dest) + ' <span class="cg-type">' + esc(TYPE_META[g.type].label) + ' · ' + g.arr.length + '곳</span></div>' +
          '<div class="cg-save">최대 ' + man(g.saving) + ' 절약</div></div>' +
          '<div class="cg-low">🏆 ' + man(g.lo) + '~</div>' +
          '<span class="chev" aria-hidden="true">▶</span>' +
        '</summary>' +
        '<div class="cg-rows">' + rows + '</div>' +
      '</details>';
    }).join('');
    renderHubs();
  }

  function renderHubs() {
    $('#hubCount').textContent = String(S.hubs.length);
    var order = ['all', 'japan', 'seasia', 'china', 'europe', 'america', 'domestic', 'cruise'];
    var by = {};
    S.hubs.forEach(function (h) { (by[h.region] = by[h.region] || []).push(h); });
    var html = '';
    order.forEach(function (r) {
      if (!by[r]) return;
      html += '<div class="hub-region">' + esc(HUB_REGION_LABEL[r] || r) + ' <span class="muted">(' + by[r].length + ')</span></div>' +
        '<div class="hub-grid">' + by[r].map(function (h) {
          return '<a class="hub" href="' + esc(h.url) + '" target="_blank" rel="noopener nofollow">' +
            '<span class="hn">' + esc(h.name) + '<span class="hp">' + esc(h.price || '공식 페이지 확인') + '</span></span>' +
            '<span class="hnote">' + esc(h.note || '') + '</span></a>';
        }).join('') + '</div>';
    });
    $('#hubGroups').innerHTML = html;
  }

  // ───────── 보기 전환 ─────────
  function setView(v) {
    S.view = v;
    var isList = v === 'list';
    $('#listView').hidden = !isList;
    $('#filters').hidden = !isList;
    $('#compareView').hidden = isList;
    $all('.seg-btn').forEach(function (b) {
      var on = b.getAttribute('data-view') === v;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (!isList) renderCompareView();
  }

  /* 엔터·찾기 버튼으로 명시적으로 검색했을 때 — 결과 갱신 → 완료 토스트 → 모바일 키보드 닫고 결과 상단으로 */
  function runSearchNow() {
    var input = $('#q');
    var q = input.value.trim();
    clearTimeout(searchTmr);
    S.q = q;
    if (S.view !== 'list') setView('list');
    applyFilters();
    if (!q) { input.focus(); return; }
    showSearchToast(q, S.filtered.length);
    input.blur();
    setTimeout(function () {
      var head = $('#listTitle');
      if (!head) return;
      var bar = $('#topbar');
      var off = (bar ? bar.offsetHeight : 56) + 10;
      var anchor = head.parentNode;
      window.scrollTo({ top: Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - off), behavior: 'smooth' });
    }, 80);
  }

  // ───────── 이벤트 ─────────
  function bind() {
    // 칩
    $('#typeChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-type]'); if (!b) return;
      S.type = b.getAttribute('data-type'); renderChips(); applyFilters();
    });
    $('#regionChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-region]'); if (!b) return;
      S.region = b.getAttribute('data-region'); renderChips(); applyFilters();
    });
    $('#budgetChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-budget]'); if (!b) return;
      S.budget = Number(b.getAttribute('data-budget')); renderChips(); applyFilters();
    });
    $('#resetFilters').addEventListener('click', function () {
      S.type = 'all'; S.region = 'all'; S.budget = 0; S.q = ''; $('#q').value = '';
      renderChips(); applyFilters();
    });
    // 검색 (디바운스 — 실시간 타이핑에는 토스트 없이 목록만 갱신)
    $('#q').addEventListener('input', function (e) {
      clearTimeout(searchTmr);
      var v = e.target.value;
      searchTmr = setTimeout(function () {
        S.q = v;
        if (S.view !== 'list') setView('list');
        applyFilters();
      }, 160);
    });
    // 검색 완료 알림 (엔터·찾기 버튼으로 명시적으로 검색했을 때만)
    $('#q').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); runSearchNow(); }
    });
    $('#qGo').addEventListener('click', runSearchNow);
    // 정렬
    $('#sort').addEventListener('change', function (e) { S.sort = e.target.value; applyFilters(); });
    // 보기 전환
    $all('.seg-btn').forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); }); });
    $('#openCompare').addEventListener('click', function () { setView('compare'); $('#toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    // 보드 카드
    $('#boardScroll').addEventListener('click', function (e) {
      var b = e.target.closest('[data-group]'); if (!b) return;
      openGroup(b.getAttribute('data-group'));
    });
    // 그리드 (이벤트 위임)
    $('#grid').addEventListener('click', function (e) {
      var heart = e.target.closest('[data-act="save"]');
      if (heart) { e.stopPropagation(); toggleSave(heart.closest('.card').getAttribute('data-id')); return; }
      var grp = e.target.closest('[data-act="group"]');
      if (grp) { e.stopPropagation(); openGroup(grp.getAttribute('data-group')); return; }
      var off = e.target.closest('[data-act="official"]');
      if (off) { e.stopPropagation(); var id0 = off.getAttribute('data-id'); pushRecent(id0); return; }
      var card = e.target.closest('.card');
      if (card) openDeal(card.getAttribute('data-id'));
    });
    $('#grid').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('.card');
      if (card && e.target === card) { e.preventDefault(); openDeal(card.getAttribute('data-id')); }
    });
    // 최근 본 딜
    $('#recentScroll').addEventListener('click', function (e) {
      var b = e.target.closest('[data-recent]'); if (!b) return;
      openDeal(b.getAttribute('data-recent'));
    });
    $('#recentClear').addEventListener('click', function () { S.recent = []; saveLS(LS_RECENT, S.recent); renderRecent(); });
    // 더 보기 + 무한 스크롤
    $('#moreBtn').addEventListener('click', function () {
      S.shown += PAGE; renderList();
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (ents) {
        if (ents[0].isIntersecting && S.view === 'list' && S.filtered.length > S.shown) {
          S.shown += PAGE; renderList();
        }
      }, { rootMargin: '800px 0px' });
      io.observe($('#sentinel'));
    }
    // 모달 닫기 · 모달 내 버튼 (그리드 밖)
    document.addEventListener('click', function (e) {
      var c = e.target.closest('[data-close]');
      if (c) { closeModal('#' + c.getAttribute('data-close')); return; }
      var grp0 = e.target.closest('[data-act="group"]');
      if (grp0) { openGroup(grp0.getAttribute('data-group')); return; }
      var un = e.target.closest('[data-un-save]');
      if (un) { toggleSave(un.getAttribute('data-un-save')); return; }
      var sv = e.target.closest('[data-save]');
      if (sv) {
        var sid = sv.getAttribute('data-save');
        toggleSave(sid);
        var on = S.saved.indexOf(sid) >= 0;
        if (sv.closest('#grpRows')) sv.textContent = on ? '♥ 담김' : '♡ 비교함';
        else if (sv.closest('#dealBody')) sv.textContent = on ? '♥ 비교함에서 빼기' : '♡ 비교함에 담기';
        return;
      }
      var off = e.target.closest('[data-act="official"]');
      if (off) { var id1 = off.getAttribute('data-id'); if (id1) pushRecent(id1); }
    });
    $('#cmpOpen').addEventListener('click', function () { renderCmpModal(); openModal('#cmpModal'); });
    $('#floatCmp').addEventListener('click', function () { renderCmpModal(); openModal('#cmpModal'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') $all('.modal').forEach(function (m) { if (!m.hidden) closeModal('#' + m.id); });
    });
  }

  // ───────── 시작 ─────────
  function init() {
    bind();
    loadData().then(function () {
      // 카운트
      if ($('#heroCount')) $('#heroCount').textContent = num(S.deals.length);
      if ($('#heroHubs')) $('#heroHubs').textContent = num(S.hubs.length);
      var ft = $('#footMeta');
      if (ft && S.meta) ft.textContent = '수집 ' + (S.meta.collectedLabel || '') + ' 기준 · 실측 확인 특가 ' + num(S.deals.length) + '건 · 공식 특가 허브 ' + num(S.hubs.length) + '곳 · 유형별: ' + Object.keys(S.meta.summary.byType).map(function (k) { return k + ' ' + S.meta.summary.byType[k]; }).join(' / ') + ' · ※ 수집 시각 기준 변동 가능';
      renderChips(); renderBoard(); renderCoupang(); renderCompareView(); applyFilters(); syncSavedUI();
      if (S.saved.length) { renderCmpModal(); }
      // PWA
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      }
    }).catch(function (err) {
      console.error('데이터 로드 실패', err);
      var g = $('#grid');
      if (g) g.innerHTML = '<p style="padding:24px;text-align:center">데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
