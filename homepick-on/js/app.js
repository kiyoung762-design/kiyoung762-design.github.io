/* 홈픽ON — HOME PICK ON · 인테리어 소품 큐레이션
   정적 데이터(data/items.json) + localStorage 찜 + 쿠팡 파트너스 딥링크(AFFSRP) */
(function () {
  'use strict';

  var PARTNER_ID = 'AF1925764';
  var COUPANG_BASE = 'https://link.coupang.com/re/AFFSRP';
  var FAV_KEY = 'homepick.favorites.v1';
  var THEME_KEY = 'homepick.theme.v1';

  var FALLBACK_HOUSE = [
    { id: 'seosikwang', name: '서식왕', tagline: '정부·은행 공식 서식 18,556종, 검색 한 번에 원본 그대로', badge: '인기 유틸', icon: '📄', cta: '열기', url: 'https://kiyoung762-design.github.io/docuhub/' },
    { id: 'semopan', name: '세모판', tagline: '판례·결정 124,862건을 만화와 말풍선으로 쉽게', badge: '추천 앱', icon: '⚖️', cta: '열기', url: 'https://kiyoung762-design.github.io/panrye/' },
    { id: 'unmyeong', name: '운명', tagline: '4개국 사주팔자와 2027 정미년 총운, 무료로 풀어 보기', badge: '추천 앱', icon: '🔮', cta: '열기', url: 'https://kiyoung762-design.github.io/saju-on/' },
    { id: 'lumi', name: '루미 LUMI', tagline: '100% 무료 필름·AI 카메라, 감성 사진 한 장', badge: '추천 앱', icon: '📸', cta: '열기', url: 'https://kiyoung762-design.github.io/retroon/' },
    { id: 'lookbook-on', name: '룩북ON', tagline: '실루엣·컬러·무드 레퍼런스 — 인물·패션 화보 19,920장', badge: '추천 앱', icon: '👗', cta: '열기', url: 'https://kiyoung762-design.github.io/lookbook-on/' },
    { id: 'mochi-cat-merge', name: '모찌 캣 머지', tagline: '20단계 귀여운 떡고양이를 합치는 머지 퍼즐', badge: '무료 게임', icon: '🍡', cta: '플레이', url: 'https://kiyoung762-design.github.io/mochi-cat-merge/' },
    { id: 'starlight-brigade', name: '별빛 용병단', tagline: 'SD 영웅 12종 합체, 머지 로그라이크 디펜스', badge: '무료 게임', icon: '⚔️', cta: '플레이', url: 'https://kiyoung762-design.github.io/starlight-brigade/' },
    { id: 'spot-on', name: '스팟ON', tagline: '24스테이지 240곳, 두 그림에서 다른 곳을 찾아라', badge: '무료 게임', icon: '🔍', cta: '플레이', url: 'https://kiyoung762-design.github.io/spot-on/' }
  ];

  var db = null;
  var items = [];
  var catMap = {};
  var moodMap = {};
  var state = { cat: 'all', mood: 'all', q: '', favOnly: false };
  var favs = loadFavs();
  var heroId = null;
  var modalList = [];
  var modalIdx = -1;
  var lastFocus = null;
  var searchTimer = null;

  // ── DOM ──
  var $ = function (s) { return document.querySelector(s); };
  var catChips = $('#catChips');
  var moodChips = $('#moodChips');
  var grid = $('#grid');
  var empty = $('#empty');
  var listTitle = $('#listTitle');
  var listCount = $('#listCount');
  var listNote = $('#listNote');
  var qInput = $('#q');
  var qClear = $('#qClear');
  var favBtn = $('#favBtn');
  var favCount = $('#favCount');
  var shuffleBtn = $('#shuffleBtn');
  var themeBtn = $('#themeBtn');
  var toolbar = $('#toolbar');
  var modal = $('#modal');
  var modalBackdrop = $('#modalBackdrop');
  var modalClose = $('#modalClose');
  var modalPrev = $('#modalPrev');
  var modalNext = $('#modalNext');
  var modalMedia = $('#modalMedia');
  var mImg = $('#mImg');
  var mCat = $('#mCat');
  var mTitle = $('#mTitle');
  var mMoods = $('#mMoods');
  var mTip = $('#mTip');
  var mBuy = $('#mBuy');
  var mQuery = $('#mQuery');
  var mFav = $('#mFav');
  var mAuthor = $('#mAuthor');
  var mPhoto = $('#mPhoto');
  var mDots = $('#mDots');
  var heroImg = $('#heroImg');
  var heroCat = $('#heroCat');
  var heroTitle = $('#heroTitle');
  var heroTip = $('#heroTip');
  var heroMoods = $('#heroMoods');
  var heroBuy = $('#heroBuy');
  var heroOpen = $('#heroOpen');
  var heroDetail = $('#heroDetail');
  var houseTrack = $('#houseTrack');
  var houseBand = $('#houseBand');
  var emptyReset = $('#emptyReset');
  var emptyTitle = $('#emptyTitle');

  // ── utils ──
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function coupangUrl(q) {
    return COUPANG_BASE + '?pageKey=' + encodeURIComponent(q) + '&lptag=' + PARTNER_ID;
  }
  function catName(id) { return (catMap[id] && catMap[id].name) || id; }
  function catEmoji(id) { return (catMap[id] && catMap[id].emoji) || '✦'; }
  function moodName(id) { return (moodMap[id] && moodMap[id].name) || id; }

  function loadFavs() {
    try {
      var raw = localStorage.getItem(FAV_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (e) { return new Set(); }
  }
  function saveFavs() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(favs))); } catch (e) {}
  }

  // ── filtering ──
  function filtered() {
    var q = state.q.trim().toLowerCase();
    var tokens = q ? q.split(/\s+/) : [];
    return items.filter(function (it) {
      if (state.cat !== 'all' && it.cat !== state.cat) return false;
      if (state.mood !== 'all' && it.moods.indexOf(state.mood) < 0) return false;
      if (state.favOnly && !favs.has(it.id)) return false;
      if (tokens.length) {
        var hay = [it.title, it.alt, it.q, catName(it.cat), it.moods.map(moodName).join(' '), it.author].join(' ').toLowerCase();
        for (var i = 0; i < tokens.length; i++) {
          if (hay.indexOf(tokens[i]) < 0) return false;
        }
      }
      return true;
    });
  }

  // ── chips ──
  function renderChips() {
    var counts = { all: items.length };
    var moodCounts = {};
    items.forEach(function (it) {
      counts[it.cat] = (counts[it.cat] || 0) + 1;
      it.moods.forEach(function (m) { moodCounts[m] = (moodCounts[m] || 0) + 1; });
    });
    var catHtml = '<button type="button" class="chip' + (state.cat === 'all' ? ' on' : '') + '" data-cat="all" role="tab" aria-selected="' + (state.cat === 'all') + '"><span class="c-emoji" aria-hidden="true">✦</span>전체<i>' + counts.all + '</i></button>';
    db.cats.forEach(function (c) {
      var on = state.cat === c.id;
      catHtml += '<button type="button" class="chip' + (on ? ' on' : '') + '" data-cat="' + esc(c.id) + '" role="tab" aria-selected="' + on + '"><span class="c-emoji" aria-hidden="true">' + esc(c.emoji) + '</span>' + esc(c.name) + '<i>' + (counts[c.id] || 0) + '</i></button>';
    });
    catChips.innerHTML = catHtml;

    var moodHtml = '<button type="button" class="chip mood' + (state.mood === 'all' ? ' on' : '') + '" data-mood="all">전체 무드</button>';
    db.moods.forEach(function (m) {
      var on = state.mood === m.id;
      moodHtml += '<button type="button" class="chip mood' + (on ? ' on' : '') + '" data-mood="' + esc(m.id) + '"><span class="c-emoji" aria-hidden="true">' + esc(m.emoji) + '</span>' + esc(m.name) + '<i>' + (moodCounts[m.id] || 0) + '</i></button>';
    });
    moodChips.innerHTML = moodHtml;
  }

  function updateFavCount() {
    var n = favs.size;
    favCount.textContent = n;
    favBtn.classList.toggle('on', state.favOnly);
    favBtn.setAttribute('aria-pressed', state.favOnly ? 'true' : 'false');
  }

  // ── grid ──
  function cardHtml(it) {
    var isFav = favs.has(it.id);
    var moods = it.moods.map(function (m) {
      return '<span class="card-mood">' + esc(moodName(m)) + '</span>';
    }).join('');
    return '<article class="card" data-id="' + esc(it.id) + '">' +
      '<div class="card-media" role="button" tabindex="0" data-open="' + esc(it.id) + '" aria-label="' + esc(it.title) + ' 자세히 보기">' +
        '<img src="' + esc(it.thumb) + '" alt="' + esc(it.alt) + '" loading="lazy" decoding="async" width="' + (it.w || 800) + '" height="' + (it.h || 1000) + '" style="background:' + esc(it.color || '#EFE7DB') + '" referrerpolicy="no-referrer">' +
        '<span class="card-grad" aria-hidden="true"></span>' +
        '<span class="card-cat">' + esc(catEmoji(it.cat)) + ' ' + esc(catName(it.cat)) + '</span>' +
      '</div>' +
      '<button type="button" class="card-fav' + (isFav ? ' on' : '') + '" data-fav="' + esc(it.id) + '" aria-label="' + (isFav ? '찜 해제' : '찜하기') + '" aria-pressed="' + (isFav ? 'true' : 'false') + '"><span class="fv" aria-hidden="true">' + (isFav ? '♥' : '♡') + '</span></button>' +
      '<div class="card-body" data-open="' + esc(it.id) + '">' +
        '<h3 class="card-title">' + esc(it.title) + '</h3>' +
        '<p class="card-meta">' + moods + '<span class="card-q">' + esc(it.q) + '</span></p>' +
      '</div>' +
    '</article>';
  }

  function render() {
    updateFavCount();
    var list = filtered();

    // 목록 헤더
    var label = '전체 소품';
    if (state.favOnly) label = '내 찜';
    if (state.cat !== 'all') label = catName(state.cat);
    if (state.mood !== 'all') label = (label === '전체 소품' ? '' : label + ' · ') + moodName(state.mood);
    if (state.q.trim()) label = '“' + state.q.trim() + '” 검색 결과';
    listTitle.textContent = label;
    listCount.textContent = list.length + '개';
    listNote.textContent = state.q.trim()
      ? '검색어를 바꾸거나 필터를 눌러 다시 찾아보세요.'
      : '사진을 누르면 자세히 보고, 쿠팡 구매처로 바로 이동합니다.';

    if (!list.length) {
      grid.innerHTML = '';
      grid.hidden = true;
      empty.hidden = false;
      emptyTitle.textContent = state.favOnly && !favs.size
        ? '아직 찜한 소품이 없어요.'
        : '조건에 맞는 소품이 없어요.';
      return;
    }
    empty.hidden = true;
    grid.hidden = false;
    grid.innerHTML = list.map(cardHtml).join('');
  }

  // ── favorites ──
  function toggleFav(id) {
    var it = items.find(function (x) { return x.id === id; });
    if (!it) return;
    var now = !favs.has(id);
    if (now) favs.add(id); else favs.delete(id);
    saveFavs();
    updateFavCount();

    var btns = document.querySelectorAll('[data-fav]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.getAttribute('data-fav') === id) {
        b.classList.toggle('on', now);
        b.setAttribute('aria-pressed', now ? 'true' : 'false');
        b.setAttribute('aria-label', now ? '찜 해제' : '찜하기');
        var s = b.querySelector('.fv');
        if (s) s.textContent = now ? '♥' : '♡';
      }
    }
    if (modalIdx >= 0 && modalList[modalIdx] && modalList[modalIdx].id === id) {
      syncModalFav(it);
    }
    if (state.favOnly) render();
  }

  // ── hero ──
  function setHero(item, flash) {
    if (!item) return;
    heroId = item.id;
    heroImg.src = item.img;
    heroImg.alt = item.alt;
    heroImg.style.background = item.color || '';
    heroCat.textContent = catEmoji(item.cat) + ' ' + catName(item.cat);
    heroTitle.textContent = item.title;
    heroTip.textContent = item.tip;
    heroMoods.innerHTML = item.moods.map(function (m) {
      return '<span class="mood-tag">' + esc(moodMap[m] ? moodMap[m].emoji : '') + ' ' + esc(moodName(m)) + '</span>';
    }).join('');
    heroBuy.href = coupangUrl(item.q);
    heroBuy.setAttribute('data-q', item.q);
    if (flash) {
      var card = document.querySelector('.hero-card');
      if (card && card.animate) {
        card.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
      }
    }
  }

  function pickHeroRandom() {
    if (!items.length) return;
    var pool = items.filter(function (it) { return it.id !== heroId; });
    var pick = pool[Math.floor(Math.random() * pool.length)] || items[0];
    setHero(pick, true);
  }

  // ── modal ──
  function syncModalFav(it) {
    var on = favs.has(it.id);
    mFav.classList.toggle('on', on);
    mFav.setAttribute('aria-pressed', on ? 'true' : 'false');
    mFav.querySelector('.mf-ico').textContent = on ? '♥' : '♡';
    mFav.querySelector('.mf-tx').textContent = on ? '찜했어요' : '찜하기';
  }

  function renderModal() {
    var it = modalList[modalIdx];
    if (!it) return;
    mImg.src = it.img;
    mImg.alt = it.alt;
    mImg.style.background = it.color || '';
    mCat.textContent = catEmoji(it.cat) + ' ' + catName(it.cat);
    mTitle.textContent = it.title;
    mMoods.innerHTML = it.moods.map(function (m) {
      return '<span class="mood-tag">' + esc(moodMap[m] ? moodMap[m].emoji : '') + ' ' + esc(moodName(m)) + '</span>';
    }).join('');
    mTip.textContent = it.tip;
    mBuy.href = coupangUrl(it.q);
    mBuy.setAttribute('data-q', it.q);
    mQuery.textContent = it.q;
    mAuthor.href = it.authorUrl;
    mAuthor.textContent = it.author + ' (' + it.authorHandle + ')';
    mPhoto.href = it.photoUrl;
    mDots.textContent = (modalIdx + 1) + ' / ' + modalList.length;
    syncModalFav(it);
    // 이웃 이미지 미리 불러오기
    [modalIdx - 1, modalIdx + 1].forEach(function (i) {
      var n = modalList[(i + modalList.length) % modalList.length];
      if (n) { var im = new Image(); im.src = n.img; }
    });
    modalMedia.scrollTop = 0;
  }

  function openModal(id) {
    var list = filtered();
    if (!list.length) list = items;
    var idx = -1;
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { idx = i; break; } }
    if (idx < 0) return;
    modalList = list;
    modalIdx = idx;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    renderModal();
    try { modalClose.focus({ preventScroll: true }); } catch (e) { modalClose.focus(); }
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    modalIdx = -1;
    mImg.removeAttribute('src');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  function stepModal(dir) {
    if (modalIdx < 0 || !modalList.length) return;
    modalIdx = (modalIdx + dir + modalList.length) % modalList.length;
    renderModal();
  }

  // ── house ads ──
  function renderHouse(list) {
    var clean = (list || []).filter(function (a) { return a && a.url && a.enabled !== false && a.id !== 'homepick-on'; });
    if (!clean.length) { houseBand.hidden = true; return; }
    houseBand.hidden = false;
    houseTrack.innerHTML = clean.slice(0, 10).map(function (a) {
      return '<a class="hb-card" href="' + esc(a.url) + '" rel="noopener">' +
        '<div class="hb-top"><span class="hb-ico" aria-hidden="true">' + esc(a.icon || '✦') + '</span>' +
        '<div><div class="hb-name">' + esc(a.name || '') + '</div><div class="hb-badge">' + esc(a.badge || '추천 앱') + '</div></div></div>' +
        '<p class="hb-tag">' + esc(a.tagline || '') + '</p>' +
        '<span class="hb-cta">' + esc(a.cta || '열기') + ' ›</span>' +
      '</a>';
    }).join('');
  }

  function loadHouseAds() {
    renderHouse(FALLBACK_HOUSE);
    // 배포 경로(/homepick-on/)에서는 상위 /ads.json — 있으면 최신 목록으로 교체
    fetch('../ads.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.house_ads) && d.house_ads.length) renderHouse(d.house_ads);
      })
      .catch(function () {});
  }

  // ── theme ──
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var dark = t === 'dark';
    var ico = themeBtn.querySelector('.th-ico');
    if (ico) ico.textContent = dark ? '☀' : '☾';
    themeBtn.setAttribute('aria-label', dark ? '라이트 모드로 보기' : '다크 모드로 보기');
    themeBtn.setAttribute('title', dark ? '라이트 모드' : '다크 모드');
  }
  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    applyTheme(saved === 'dark' ? 'dark' : 'light');
  }

  // ── events ──
  function bindEvents() {
    // 카테고리/무드 칩
    document.getElementById('filters').addEventListener('click', function (e) {
      var c = e.target.closest('[data-cat]');
      if (c) { state.cat = c.getAttribute('data-cat'); renderChips(); render(); return; }
      var m = e.target.closest('[data-mood]');
      if (m) { state.mood = m.getAttribute('data-mood'); renderChips(); render(); }
    });

    // 검색
    qInput.addEventListener('input', function () {
      state.q = qInput.value;
      qClear.hidden = !state.q;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(render, 100);
    });
    qInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { qInput.value = ''; state.q = ''; qClear.hidden = true; render(); }
    });
    qClear.addEventListener('click', function () {
      qInput.value = ''; state.q = ''; qClear.hidden = true; qInput.focus(); render();
    });

    // 찜 토글 버튼
    favBtn.addEventListener('click', function () {
      state.favOnly = !state.favOnly;
      updateFavCount();
      render();
    });

    // 랜덤 추천
    shuffleBtn.addEventListener('click', function () {
      pickHeroRandom();
      var hero = document.getElementById('hero');
      if (hero && hero.scrollIntoView) hero.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // 테마
    themeBtn.addEventListener('click', function () {
      var now = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(now);
      try { localStorage.setItem(THEME_KEY, now); } catch (e) {}
    });

    // 그리드 클릭 (이벤트 위임)
    grid.addEventListener('click', function (e) {
      var f = e.target.closest('[data-fav]');
      if (f) { e.stopPropagation(); toggleFav(f.getAttribute('data-fav')); return; }
      var o = e.target.closest('[data-open]');
      if (o) openModal(o.getAttribute('data-open'));
    });
    grid.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var o = e.target.closest('[data-open]');
      if (o) { e.preventDefault(); openModal(o.getAttribute('data-open')); }
    });
    // 깨진 이미지 → 카드에 표시 (정상이면 아무 일 없음)
    grid.addEventListener('error', function (e) {
      if (e.target && e.target.tagName === 'IMG') {
        var media = e.target.closest('.card-media');
        if (media) media.classList.add('img-fail');
      }
    }, true);

    // 히어로
    heroOpen.addEventListener('click', function () { if (heroId) openModal(heroId); });
    heroOpen.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (heroId) openModal(heroId); }
    });
    heroDetail.addEventListener('click', function () { if (heroId) openModal(heroId); });

    // 모달
    modalClose.addEventListener('click', closeModal);
    modalBackdrop.addEventListener('click', closeModal);
    modalPrev.addEventListener('click', function (e) { e.stopPropagation(); stepModal(-1); });
    modalNext.addEventListener('click', function (e) { e.stopPropagation(); stepModal(1); });
    mFav.addEventListener('click', function () {
      if (modalIdx >= 0 && modalList[modalIdx]) toggleFav(modalList[modalIdx].id);
    });
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') { closeModal(); }
      else if (e.key === 'ArrowLeft') { stepModal(-1); }
      else if (e.key === 'ArrowRight') { stepModal(1); }
    });
    // 스와이프 (모바일)
    var touchX = null, touchY = null;
    modalMedia.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
    }, { passive: true });
    modalMedia.addEventListener('touchend', function (e) {
      if (touchX == null) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - touchX, dy = t.clientY - touchY;
      touchX = null; touchY = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) stepModal(dx < 0 ? 1 : -1);
    }, { passive: true });

    // 빈 상태 초기화
    emptyReset.addEventListener('click', function () {
      state.cat = 'all'; state.mood = 'all'; state.q = ''; state.favOnly = false;
      qInput.value = ''; qClear.hidden = true;
      renderChips(); render();
    });

    // 툴바 그림자
    window.addEventListener('scroll', function () {
      toolbar.classList.toggle('stuck', window.scrollY > 120);
    }, { passive: true });
  }

  function showLoadError() {
    grid.hidden = true;
    empty.hidden = false;
    emptyTitle.textContent = '소품 목록을 불러오지 못했어요.';
    document.querySelector('.empty-s').textContent = '잠시 후 새로고침해 주세요.';
    emptyReset.hidden = true;
  }

  // ── init ──
  function init() {
    initTheme();
    bindEvents();
    loadHouseAds();

    fetch('./data/items.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        db = d;
        items = d.items || [];
        (d.cats || []).forEach(function (c) { catMap[c.id] = c; });
        (d.moods || []).forEach(function (m) { moodMap[m.id] = m; });
        renderChips();
        render();
        pickHeroRandom();
      })
      .catch(function (err) {
        if (window.console) console.error('homepick load error', err);
        showLoadError();
      });

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
