/* ============================================================================
 * 현장견적 PRO — app.js
 * 화면 · 상태 · 저장(localStorage) · PDF/이미지/카톡 공유
 * ==========================================================================*/
(function () {
  'use strict';

  /* ------------------------------------------------------------ 짧은 도우미 */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function won(n) { return GJ.won(n); }
  function orDash(v) { v = (v == null ? '' : String(v)).trim(); return v ? esc(v) : '—'; }

  var LS = {
    settings: 'gyeonjeok.settings.v1',
    pricebook: 'gyeonjeok.pricebook.v1',
    draft: 'gyeonjeok.draft.v1',
    history: 'gyeonjeok.history.v1'
  };

  var LOGO_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="6" y="3.5" width="12" height="17" rx="2" fill="#fff"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5" stroke="#2f6ae0" stroke-width="1.7" stroke-linecap="round"/></svg>';

  var COMPANY_FIELDS = [
    { k: 'name', label: '상호 (회사명)', ph: '다온소프트', span: 2 },
    { k: 'bizNo', label: '사업자등록번호', ph: '000-00-00000' },
    { k: 'ceo', label: '대표자', ph: '성명' },
    { k: 'phone', label: '연락처', ph: '010-0000-0000' },
    { k: 'email', label: '이메일', ph: '선택 입력' },
    { k: 'address', label: '주소 (사업장)', ph: '사업장 주소', span: 2 },
    { k: 'tagline', label: '업종 한 줄 소개', ph: '전열교환기 · 시스템에어컨 · 태양광', span: 2 },
    { k: 'bank', label: '은행명', ph: '예) 국민은행' },
    { k: 'account', label: '계좌번호', ph: '000-00-0000-000' },
    { k: 'holder', label: '예금주', ph: '김기영' }
  ];

  var VAT_LABEL = { excl: '별도', incl: '포함', exempt: '면세' };
  var ROUND_UNITS = [
    { v: 0, label: '절사 없음' }, { v: 100, label: '100원' }, { v: 1000, label: '1,000원' },
    { v: 10000, label: '1만원' }, { v: 100000, label: '10만원' }
  ];

  /* ------------------------------------------------------------ 상태 */
  var state = {
    tab: 'write',
    doc: null,
    settings: null,
    pricebook: null,
    history: [],
    ui: {
      category: null,
      pbCat: null,
      customerOpen: false,
      archiveFilter: 'all',
      archiveQuery: '',
      sheetIdx: undefined,
      confirmResolve: null,
      lastImage: null
    }
  };

  /* ------------------------------------------------------------ 저장/불러오기 */
  function loadSettings() {
    try {
      var s = JSON.parse(localStorage.getItem(LS.settings) || 'null');
      if (s && typeof s === 'object') {
        var d = GJ.DEFAULT_SETTINGS;
        return {
          company: Object.assign({}, d.company, s.company || {}),
          stamp: Object.assign({}, d.stamp, s.stamp || {}),
          defaultValidDays: (s.defaultValidDays != null ? s.defaultValidDays : d.defaultValidDays),
          defaultTerms: s.defaultTerms || ''
        };
      }
    } catch (e) { /* ignore */ }
    return GJ.clone(GJ.DEFAULT_SETTINGS);
  }
  function loadPricebook() {
    try {
      var p = JSON.parse(localStorage.getItem(LS.pricebook) || 'null');
      if (Array.isArray(p) && p.length && p.every(function (c) { return c && Array.isArray(c.items); })) return p;
    } catch (e) { /* ignore */ }
    return GJ.clone(GJ.DEFAULT_PRICEBOOK);
  }
  function loadHistory() {
    try {
      var h = JSON.parse(localStorage.getItem(LS.history) || 'null');
      if (Array.isArray(h)) return h.filter(Boolean);
    } catch (e) { /* ignore */ }
    return [];
  }
  function loadDraft() {
    try {
      var d = JSON.parse(localStorage.getItem(LS.draft) || 'null');
      if (!d || !Array.isArray(d.items) || !d.customer) return null;
      var base = GJ.newDoc(state.settings, d.type === 'statement' ? 'statement' : 'quote');
      var doc = Object.assign(base, d);
      doc.customer = Object.assign({ name: '', ceo: '', bizNo: '', phone: '', address: '' }, d.customer || {});
      doc.numAuto = undefined; delete doc.numAuto;
      return doc;
    } catch (e) { return null; }
  }
  function persistSettings() { try { localStorage.setItem(LS.settings, JSON.stringify(state.settings)); } catch (e) { } }
  function persistPricebook() { try { localStorage.setItem(LS.pricebook, JSON.stringify(state.pricebook)); } catch (e) { } }
  function persistHistory() { try { localStorage.setItem(LS.history, JSON.stringify(state.history)); } catch (e) { } }
  function persistDraft() { try { localStorage.setItem(LS.draft, JSON.stringify(state.doc)); } catch (e) { } }
  var draftTimer = null;
  function saveDraftSoon() { clearTimeout(draftTimer); draftTimer = setTimeout(persistDraft, 250); }

  function createNewDoc(type) {
    var d = GJ.newDoc(state.settings, type || 'quote');
    d.number = GJ.genNumber(state.history, d.type, d.date);
    d.numberAuto = true;
    return d;
  }

  /* ------------------------------------------------------------ 토스트 · 시트 */
  var toastTimer = null;
  function showToast(msg) {
    var root = $('#toastRoot');
    root.innerHTML = '<div class="toast">' + esc(msg) + '</div>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { root.innerHTML = ''; }, 1900);
  }
  function openSheet(inner) {
    $('#sheetRoot').innerHTML =
      '<div class="sheet-back" data-act="sheet-close"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-grip"></div>' + inner + '</div>';
    document.body.classList.add('sheet-open');
  }
  function closeSheet() {
    var root = $('#sheetRoot');
    if (!root.innerHTML) return;
    root.innerHTML = '';
    document.body.classList.remove('sheet-open');
    state.ui.sheetIdx = undefined;
    if (state.ui.confirmResolve) { var r = state.ui.confirmResolve; state.ui.confirmResolve = null; r(false); }
  }
  function acceptConfirm() {
    var r = state.ui.confirmResolve; state.ui.confirmResolve = null;
    $('#sheetRoot').innerHTML = '';
    document.body.classList.remove('sheet-open');
    if (r) r(true);
  }
  function confirmSheet(opts) {
    return new Promise(function (resolve) {
      state.ui.confirmResolve = resolve;
      openSheet(
        '<div class="sheet-head"><h3>' + esc(opts.title || '확인') + '</h3></div>' +
        '<p class="confirm-msg">' + esc(opts.message || '') + '</p>' +
        '<div class="sheet-actions">' +
        '<button type="button" class="btn ghost" data-act="confirm-cancel">' + esc(opts.cancel || '취소') + '</button>' +
        '<button type="button" class="btn ' + (opts.danger ? 'danger-solid' : 'primary') + '" data-act="confirm-ok">' + esc(opts.ok || '확인') + '</button>' +
        '</div>'
      );
    });
  }

  /* ============================================================ 렌더: 작성 화면 */
  function currentCategory() {
    var cats = state.pricebook;
    var cat = cats.filter(function (c) { return c.id === state.ui.category; })[0];
    if (!cat) { cat = cats[0]; state.ui.category = cat ? cat.id : null; }
    return cat;
  }
  function findPreset(id) {
    for (var i = 0; i < state.pricebook.length; i++) {
      var items = state.pricebook[i].items;
      for (var j = 0; j < items.length; j++) if (items[j].id === id) return items[j];
    }
    return null;
  }

  function editorTotalsHTML(T) {
    var doc = state.doc;
    var rows = GJ.totalsRows(doc, T);
    var html = rows.map(function (r) {
      return '<div class="sumline"><span>' + esc(r.k) + '</span><b>' + esc(r.v) + '원</b></div>';
    }).join('');
    html += '<div class="sumline grand"><span>합계금액</span><b>' + won(T.total) + '<span>원</span></b></div>';
    if (doc.vatMode === 'incl') html += '<div class="sumline small">부가세 포함 · 공급가액 ' + won(T.supply) + '원 + 부가세 ' + won(T.vat) + '원</div>';
    if (doc.vatMode === 'exempt') html += '<div class="sumline small">부가가치세 면세 견적입니다</div>';
    if (doc.discountType === 'percent' && T.discount) html += '<div class="sumline small">할인율 ' + doc.discountValue + '% 적용</div>';
    return html;
  }

  function itemRowHTML(it, i) {
    var amt = Math.round((Number(it.qty) || 0) * (Number(it.price) || 0));
    var sub = [];
    if (it.spec) sub.push(esc(it.spec));
    sub.push(won(it.price) + '원/' + esc(it.unit || '식'));
    if (it.note) sub.push(esc(it.note));
    return '<div class="item">' +
      '<div class="item-no">' + (i + 1) + '</div>' +
      '<div class="item-main" data-act="edit-item" data-idx="' + i + '">' +
      '<div class="item-name">' + esc(it.name || '품목') + ' <span class="edit-ico">✎</span></div>' +
      '<div class="item-sub">' + sub.join(' · ') + '</div>' +
      '</div>' +
      '<div class="item-right">' +
      '<div class="item-amt">' + won(amt) + '<span class="won">원</span></div>' +
      '<div class="stepper">' +
      '<button type="button" class="step" data-act="dec-item" data-idx="' + i + '" aria-label="수량 빼기">−</button>' +
      '<button type="button" class="qty" data-act="edit-item" data-idx="' + i + '" aria-label="품목 수정">' + GJ.fmtQty(it.qty) + '</button>' +
      '<button type="button" class="step" data-act="inc-item" data-idx="' + i + '" aria-label="수량 더하기">＋</button>' +
      '</div>' +
      '</div>' +
      '</div>';
  }

  function renderWrite() {
    var d = state.doc, el = $('#view-write');
    var cats = state.pricebook;
    var cat = currentCategory();
    var T = GJ.calcTotals(d);

    el.innerHTML =
      '<div class="card doc-card">' +
        '<div class="seg seg-type" role="tablist" aria-label="문서 종류">' +
          '<button type="button" class="seg-btn ' + (d.type === 'quote' ? 'on' : '') + '" data-act="set-type" data-type="quote">견적서</button>' +
          '<button type="button" class="seg-btn ' + (d.type === 'statement' ? 'on' : '') + '" data-act="set-type" data-type="statement">거래명세서</button>' +
        '</div>' +
        '<div class="doc-meta">' +
          '<label class="mini-field"><span>번호</span><input type="text" data-field="number" value="' + esc(d.number || '') + '" autocomplete="off" spellcheck="false" aria-label="문서 번호"></label>' +
          '<label class="mini-field"><span>작성일</span><input type="date" data-field="date" value="' + esc(d.date || '') + '" aria-label="작성일"></label>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head">' +
          '<h3><span class="h-ico">👤</span> 받는 분</h3>' +
          '<button type="button" class="link-btn" data-act="toggle-customer">' + (state.ui.customerOpen ? '접기 ▴' : '상세 입력 ▾') + '</button>' +
        '</div>' +
        '<input class="big-input" type="text" data-field="customer.name" placeholder="고객명 또는 현장명 (예: 수완동 ○○아파트 105동)" value="' + esc(d.customer.name || '') + '" autocomplete="off" aria-label="고객명">' +
        '<div class="cust-extra"' + (state.ui.customerOpen ? '' : ' hidden') + '>' +
          '<div class="grid-2">' +
            '<label class="field"><span>대표자</span><input type="text" data-field="customer.ceo" value="' + esc(d.customer.ceo || '') + '" placeholder="성명" autocomplete="off"></label>' +
            '<label class="field"><span>연락처</span><input type="tel" data-field="customer.phone" value="' + esc(d.customer.phone || '') + '" placeholder="010-0000-0000" autocomplete="off"></label>' +
          '</div>' +
          '<label class="field"><span>사업자등록번호</span><input type="text" data-field="customer.bizNo" value="' + esc(d.customer.bizNo || '') + '" placeholder="없으면 비워두세요" inputmode="numeric" autocomplete="off"></label>' +
          '<label class="field"><span>주소</span><input type="text" data-field="customer.address" value="' + esc(d.customer.address || '') + '" placeholder="현장 주소" autocomplete="off"></label>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head">' +
          '<h3><span class="h-ico">⚡</span> 빠른 품목</h3>' +
          '<span class="hint">탭하면 1개씩 담겨요</span>' +
        '</div>' +
        '<div class="cat-chips" role="tablist" aria-label="품목 분류">' +
          cats.map(function (c) {
            return '<button type="button" class="chip ' + (cat && c.id === cat.id ? 'on' : '') + '" data-act="pick-cat" data-cat="' + esc(c.id) + '"><span class="chip-em">' + esc(c.emoji || '•') + '</span>' + esc(c.name) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="preset-grid">' +
          (cat ? cat.items.map(function (it) {
            return '<button type="button" class="preset" data-act="add-preset" data-id="' + esc(it.id) + '">' +
              '<span class="preset-name">' + esc(it.name) + '</span>' +
              '<span class="preset-meta">' + (it.spec ? esc(it.spec) + ' · ' : '') + won(it.price) + '원<span class="u">/' + esc(it.unit || '식') + '</span></span>' +
              '<span class="preset-plus">＋</span>' +
              '</button>';
          }).join('') : '') +
        '</div>' +
        '<div class="pricebook-link-row"><button type="button" class="link-btn" data-act="goto-pricebook">내 단가표 관리 →</button></div>' +
      '</div>' +

      '<div class="card items-card">' +
        '<div class="card-head">' +
          '<h3><span class="h-ico">🧾</span> 담은 품목 <span class="pill">' + d.items.length + '</span></h3>' +
          '<button type="button" class="link-btn" data-act="add-custom">＋ 직접 추가</button>' +
        '</div>' +
        (d.items.length
          ? '<div class="items">' + d.items.map(itemRowHTML).join('') + '</div>'
          : '<div class="empty"><span class="empty-ico" aria-hidden="true">🧾</span><b>아직 담은 품목이 없어요</b>위 빠른 품목을 탭하거나 「직접 추가」를 눌러 보세요.</div>') +
      '</div>' +

      '<div class="card calc-card">' +
        '<div class="card-head"><h3><span class="h-ico">₩</span> 금액 · 부가세</h3></div>' +
        '<div class="seg seg-vat" role="tablist" aria-label="부가세 방식">' +
          '<button type="button" class="seg-btn ' + (d.vatMode === 'excl' ? 'on' : '') + '" data-act="set-vat" data-vat="excl">별도 (+10%)</button>' +
          '<button type="button" class="seg-btn ' + (d.vatMode === 'incl' ? 'on' : '') + '" data-act="set-vat" data-vat="incl">포함</button>' +
          '<button type="button" class="seg-btn ' + (d.vatMode === 'exempt' ? 'on' : '') + '" data-act="set-vat" data-vat="exempt">면세</button>' +
        '</div>' +
        '<div class="vat-help">별도 = 공급가액에 부가세 10% 더함 · 포함 = 총액에 부가세 포함 · 면세 = 부가세 없음</div>' +
        '<div class="calc-row">' +
          '<span class="lbl">할인</span>' +
          '<div class="disc-ctrl">' +
            '<button type="button" class="mini-chip ' + (d.discountType === 'none' ? 'on' : '') + '" data-act="set-discount-type" data-dtype="none">없음</button>' +
            '<button type="button" class="mini-chip ' + (d.discountType === 'amount' ? 'on' : '') + '" data-act="set-discount-type" data-dtype="amount">금액</button>' +
            '<button type="button" class="mini-chip ' + (d.discountType === 'percent' ? 'on' : '') + '" data-act="set-discount-type" data-dtype="percent">%</button>' +
            '<input class="num-input" type="number" inputmode="decimal" min="0" step="any" data-field="discountValue" value="' + ((d.discountType !== 'none' && Number(d.discountValue)) ? esc(d.discountValue) : '') + '" placeholder="' + (d.discountType === 'percent' ? '할인율 %' : '할인 금액') + '"' + (d.discountType === 'none' ? ' disabled' : '') + ' aria-label="할인 값">' +
          '</div>' +
        '</div>' +
        '<div class="calc-row">' +
          '<span class="lbl">끝수 절사</span>' +
          '<div class="round-chips">' +
            ROUND_UNITS.map(function (u) {
              return '<button type="button" class="mini-chip ' + ((Number(d.roundUnit) || 0) === u.v ? 'on' : '') + '" data-act="set-round" data-unit="' + u.v + '">' + u.label + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="totals" data-totals-html>' + editorTotalsHTML(T) + '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><h3><span class="h-ico">📝</span> 조건 · 메모</h3></div>' +
        '<div class="grid-2">' +
          '<label class="field"><span>유효기간 (일)</span><input type="number" min="0" max="365" data-field="validDays" value="' + esc(d.validDays) + '"></label>' +
          '<label class="field"><span>결제조건</span><input type="text" data-field="paymentTerms" value="' + esc(d.paymentTerms || '') + '" placeholder="예) 계약금 30% / 잔금 70%"></label>' +
        '</div>' +
        '<label class="field"><span>비고</span><textarea rows="2" data-field="memo" placeholder="예) 시공 기간 2일 · 자재 재고 확인 후 확정">' + esc(d.memo || '') + '</textarea></label>' +
      '</div>' +

      '<div class="cta-bar" id="ctaBar">' +
        '<button type="button" class="btn secondary" data-act="save">저장</button>' +
        '<button type="button" class="btn primary" data-act="save-preview">미리보기 →</button>' +
      '</div>';
  }

  /* ============================================================ 렌더: 보관함 */
  function archiveListHTML() {
    var q = (state.ui.archiveQuery || '').trim().toLowerCase();
    var f = state.ui.archiveFilter || 'all';
    var list = state.history.slice().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    if (f !== 'all') list = list.filter(function (h) { return h.type === f || (f === 'quote' && h.type !== 'statement'); });
    if (q) {
      list = list.filter(function (h) {
        var text = [h.number, h.customer && h.customer.name].concat((h.items || []).map(function (i) { return i.name; })).join(' ').toLowerCase();
        return text.indexOf(q) >= 0;
      });
    }
    if (!list.length) {
      return '<div class="empty"><span class="empty-ico" aria-hidden="true">📭</span><b>' +
        (state.history.length ? '찾는 견적서가 없어요' : '아직 보관한 견적서가 없어요') + '</b>' +
        (state.history.length ? '다른 검색어로 찾아보세요.' : '견적을 쓰고 「저장」을 누르면 여기에 차곡차곡 쌓여요.') + '</div>';
    }
    return list.map(function (h) {
      var T = GJ.calcTotals(h);
      var isQ = h.type !== 'statement';
      var names = (h.items || []).map(function (i) { return i.name; });
      var summary = names.slice(0, 2).join(', ') + (names.length > 2 ? ' 외 ' + (names.length - 2) + '개' : '');
      return '<article class="arch-card" data-act="archive-open" data-id="' + esc(h.id) + '">' +
        '<div class="arch-top">' +
          '<span class="badge ' + (isQ ? 'b-quote' : 'b-state') + '">' + (isQ ? '견적서' : '거래명세서') + '</span>' +
          '<span class="arch-num">' + esc(h.number || '') + '</span>' +
          '<span class="arch-date">' + esc(h.date || '') + '</span>' +
        '</div>' +
        '<div class="arch-cust">' + esc((h.customer && h.customer.name) || '고객명 없음') + '</div>' +
        '<div class="arch-items">' + esc(summary || '품목 없음') + '</div>' +
        '<div class="arch-bottom">' +
          '<strong class="arch-total">' + won(T.total) + '<span>원</span></strong>' +
          '<div class="arch-acts">' +
            '<button type="button" class="mini-btn" data-act="archive-edit" data-id="' + esc(h.id) + '">수정</button>' +
            '<button type="button" class="mini-btn" data-act="archive-dup" data-id="' + esc(h.id) + '">복제</button>' +
            '<button type="button" class="mini-btn accent" data-act="archive-convert" data-id="' + esc(h.id) + '">' + (isQ ? '명세서로' : '견적으로') + '</button>' +
            '<button type="button" class="mini-btn danger" data-act="archive-del" data-id="' + esc(h.id) + '" aria-label="삭제">🗑</button>' +
          '</div>' +
        '</div>' +
        '</article>';
    }).join('');
  }
  function updateArchiveList() {
    var box = $('#archList');
    if (box) box.innerHTML = archiveListHTML();
  }
  function renderArchive() {
    var f = state.ui.archiveFilter || 'all';
    $('#view-archive').innerHTML =
      '<div class="page-head"><h2>보관함</h2><span class="page-sub">보관한 견적 <b>' + state.history.length + '건</b></span></div>' +
      '<div class="archive-tools">' +
        '<div class="searchbox"><span aria-hidden="true">🔍</span><input type="search" data-archive-search placeholder="고객명 · 품목 · 번호 검색" value="' + esc(state.ui.archiveQuery || '') + '" aria-label="보관함 검색"></div>' +
      '</div>' +
      '<div class="cat-chips">' +
        '<button type="button" class="chip ' + (f === 'all' ? 'on' : '') + '" data-act="archive-filter" data-filter="all">전체</button>' +
        '<button type="button" class="chip ' + (f === 'quote' ? 'on' : '') + '" data-act="archive-filter" data-filter="quote">견적서</button>' +
        '<button type="button" class="chip ' + (f === 'statement' ? 'on' : '') + '" data-act="archive-filter" data-filter="statement">거래명세서</button>' +
      '</div>' +
      '<div class="arch-list" id="archList">' + archiveListHTML() + '</div>';
  }

  /* ============================================================ 렌더: 내 단가표 */
  function renderPricebook() {
    var cats = state.pricebook;
    var cat = cats.filter(function (c) { return c.id === state.ui.pbCat; })[0] || cats[0];
    if (cat) state.ui.pbCat = cat.id;
    $('#view-pricebook').innerHTML =
      '<div class="page-head"><h2>내 단가표</h2><span class="page-sub">고친 단가는 <b>빠른 품목</b>에 바로 반영</span></div>' +
      '<div class="card">' +
        '<div class="cat-chips" role="tablist" aria-label="단가표 분류">' +
          cats.map(function (c) {
            return '<button type="button" class="chip ' + (cat && c.id === cat.id ? 'on' : '') + '" data-act="pb-cat" data-cat="' + esc(c.id) + '"><span class="chip-em">' + esc(c.emoji || '•') + '</span>' + esc(c.name) + '</button>';
          }).join('') +
        '</div>' +
        '<div>' +
          (cat && cat.items.length ? cat.items.map(function (it, i) {
            return '<div class="pb-item" data-act="pb-edit" data-idx="' + i + '">' +
              '<div class="pb-main">' +
                '<div class="pb-name">' + esc(it.name) + '</div>' +
                '<div class="pb-sub">' + (it.spec ? esc(it.spec) + ' · ' : '') + '1' + esc(it.unit || '식') + '당</div>' +
              '</div>' +
              '<div class="pb-price">' + won(it.price) + '원</div>' +
              '<button type="button" class="pb-del" data-act="pb-del" data-idx="' + i + '" aria-label="품목 삭제">✕</button>' +
              '</div>';
          }).join('') : '<div class="empty"><b>이 분류에 품목이 없어요</b>아래 「품목 추가」로 채워 보세요.</div>') +
        '</div>' +
        '<div class="sheet-actions">' +
          '<button type="button" class="btn secondary" data-act="pb-add" style="flex:1">＋ 품목 추가</button>' +
          '<button type="button" class="btn ghost" data-act="pb-reset">기본 프리셋 되돌리기</button>' +
        '</div>' +
        '<p class="pb-note">기본 단가는 시세 <b>예시값</b>이에요. 실제로 쓰는 단가로 고쳐 두면 다음 견적이 10초 만에 끝나요. 품목을 탭하면 수정, ✕를 누르면 삭제돼요.</p>' +
      '</div>';
  }

  /* ============================================================ 렌더: 회사 정보 */
  function renderCompany() {
    var c = state.settings.company, st = state.settings.stamp;
    var fields = COMPANY_FIELDS.map(function (f) {
      return '<label class="field ' + (f.span === 2 ? 'span-2' : '') + '"><span>' + esc(f.label) + '</span>' +
        '<input type="text" data-company="' + f.k + '" value="' + esc(c[f.k] || '') + '" placeholder="' + esc(f.ph || '') + '" autocomplete="off"></label>';
    }).join('');

    $('#view-company').innerHTML =
      '<div class="page-head"><h2>내 회사 정보</h2><span class="page-sub">견적서 <b>공급자</b> 칸에 들어가요</span></div>' +
      '<div class="card">' +
        '<div class="preset-row">' +
          '<button type="button" class="chip" data-act="company-preset">✨ 다온소프트 불러오기</button>' +
          '<button type="button" class="chip" data-act="company-clear">빈칸으로 시작</button>' +
        '</div>' +
        '<div class="company-grid">' + fields + '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head">' +
          '<h3><span class="h-ico">🔴</span> 직인 · 도장</h3>' +
          '<label class="switch" aria-label="직인 표시"><input type="checkbox" data-setting-check="stamp.enabled"' + (st.enabled ? ' checked' : '') + '><span></span></label>' +
        '</div>' +
        '<div class="seg" style="max-width:300px">' +
          '<button type="button" class="seg-btn ' + (st.style !== 'square' ? 'on' : '') + '" data-act="stamp-style" data-style="circle">원형 직인</button>' +
          '<button type="button" class="seg-btn ' + (st.style === 'square' ? 'on' : '') + '" data-act="stamp-style" data-style="square">사각 직인</button>' +
        '</div>' +
        '<div class="stamp-preview" data-stamp-preview>' + GJ.stampHTML(state.settings) + '</div>' +
        '<div class="row-btns">' +
          '<label class="btn secondary file-btn">도장·서명 이미지 올리기<input type="file" accept="image/*" data-stamp-file></label>' +
          (st.image ? '<button type="button" class="btn ghost" data-act="stamp-clear">올린 이미지 지우기</button>' : '') +
        '</div>' +
        '<p class="hint-block">자동 직인은 위 <b>회사명 · 대표자</b> 이름으로 원형/사각 도장을 그려요. 오른쪽 스위치를 끄면 견적서에 도장이 찍히지 않아요. 실제 도장·서명 사진을 올려서 써도 돼요.</p>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head"><h3><span class="h-ico">⚙️</span> 새 견적 기본값</h3></div>' +
        '<div class="grid-2">' +
          '<label class="field"><span>유효기간 기본 (일)</span><input type="number" min="0" max="365" data-setting-num="defaultValidDays" value="' + esc(state.settings.defaultValidDays) + '"></label>' +
          '<label class="field"><span>기본 결제조건</span><input type="text" data-setting="defaultTerms" value="' + esc(state.settings.defaultTerms || '') + '" placeholder="예) 계약금 30% / 잔금 70%"></label>' +
        '</div>' +
        '<p class="hint-block">여기서 고친 회사 정보·도장은 이 기기에만 저장되고, 견적서 미리보기에 바로 반영돼요.</p>' +
      '</div>';
  }

  /* ============================================================ A4 문서 HTML */
  function paperHTML(doc, settings) {
    var c = settings.company || {}, st = settings.stamp || {};
    var T = GJ.calcTotals(doc);
    var isQ = doc.type !== 'statement';
    var cust = doc.customer || {};
    var vu = GJ.validUntil(doc);
    var bankText = [c.bank, c.account, (c.bank || c.account) && c.holder ? '예금주 ' + c.holder : ''].filter(Boolean).join(' ');
    var rows = GJ.totalsRows(doc, T);
    var totalsHTML = rows.map(function (r) {
      return '<tr><th>' + esc(r.k) + '</th><td>' + esc(r.v) + '</td></tr>';
    }).join('') + '<tr class="grand"><th>합계금액</th><td>' + won(T.total) + '원</td></tr>';

    var itemsHTML = (doc.items || []).length
      ? doc.items.map(function (it, i) {
        return '<tr>' +
          '<td class="c">' + (i + 1) + '</td>' +
          '<td class="nm"><div class="nm-in">' + esc(it.name || '품목') + '</div></td>' +
          '<td class="sp">' + esc(it.spec || '') + '</td>' +
          '<td class="num">' + GJ.fmtQty(it.qty) + '</td>' +
          '<td class="num">' + won(it.price) + '</td>' +
          '<td class="num b">' + won(Math.round((Number(it.qty) || 0) * (Number(it.price) || 0))) + '</td>' +
          '<td class="nt">' + esc(it.note || '') + '</td>' +
          '</tr>';
      }).join('')
      : '<tr class="empty-row"><td colspan="7">품목이 없습니다</td></tr>';

    var metaHTML =
      '<tr><th>' + (isQ ? '견적번호' : '명세서번호') + '</th><td>' + esc(doc.number || '—') + '</td></tr>' +
      '<tr><th>작성일</th><td>' + esc(doc.date || '—') + '</td></tr>' +
      (isQ
        ? '<tr><th>유효기간</th><td>' + (vu ? esc(vu) + '까지' : '—') + '</td></tr>'
        : '<tr><th>합계금액</th><td>₩ ' + won(T.total) + '</td></tr>');

    var stampOn = !!st.enabled;
    return '<div class="paper" data-doctype="' + (isQ ? 'quote' : 'statement') + '">' +
      '<div class="p-head">' +
        '<div class="p-brand">' +
          '<div class="p-logo">' + LOGO_SVG + '</div>' +
          '<div><div class="p-co">' + orDash(c.name) + '</div><div class="p-co-sub">' + esc(c.tagline || '') + '</div></div>' +
        '</div>' +
        '<table class="p-meta"><tbody>' + metaHTML + '</tbody></table>' +
      '</div>' +
      '<div class="p-rule"></div>' +
      '<h1 class="p-title">' + (isQ ? '견적서' : '거래명세서') + '</h1>' +
      '<div class="p-parties">' +
        '<div class="p-party">' +
          '<span class="p-tag">공급받는자</span>' +
          '<div class="p-rows">' +
            '<div class="p-row"><span class="k">상호</span><span class="v strong">' + orDash(cust.name) + '</span></div>' +
            '<div class="p-row"><span class="k">대표자</span><span class="v">' + orDash(cust.ceo) + '</span></div>' +
            '<div class="p-row"><span class="k">사업자번호</span><span class="v">' + orDash(cust.bizNo) + '</span></div>' +
            '<div class="p-row"><span class="k">연락처</span><span class="v">' + orDash(cust.phone) + '</span></div>' +
            '<div class="p-row addr"><span class="k">주소</span><span class="v">' + orDash(cust.address) + '</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="p-party supplier">' +
          '<span class="p-tag">공급자</span>' +
          '<div class="p-rows">' +
            '<div class="p-row"><span class="k">상호</span><span class="v strong">' + orDash(c.name) + '</span></div>' +
            '<div class="p-row"><span class="k">대표자</span><span class="v">' + orDash(c.ceo) + '</span></div>' +
            '<div class="p-row"><span class="k">사업자번호</span><span class="v">' + orDash(c.bizNo) + '</span></div>' +
            '<div class="p-row"><span class="k">연락처</span><span class="v">' + orDash(c.phone) + '</span></div>' +
            '<div class="p-row addr"><span class="k">주소</span><span class="v">' + orDash(c.address) + '</span></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<p class="p-lead">' + (isQ ? '아래와 같이 견적합니다.' : '아래와 같이 거래명세서를 발행합니다.') + '</p>' +
      '<table class="p-table">' +
        '<colgroup><col class="c0"><col class="c1"><col class="c2"><col class="c3"><col class="c4"><col class="c5"><col class="c6"></colgroup>' +
        '<thead><tr><th>No.</th><th>품명</th><th>규격</th><th>수량</th><th>단가</th><th>공급가액</th><th>비고</th></tr></thead>' +
        '<tbody>' + itemsHTML + '</tbody>' +
        '<tfoot><tr><td colspan="5" class="t-lbl">합계</td><td class="num b">' + won(T.itemSum) + '</td><td></td></tr></tfoot>' +
      '</table>' +
      '<div class="p-after">' +
        '<div class="p-amount">' +
          '<div class="p-amt-lbl">금액</div>' +
          '<div class="p-amt-txt">' + esc(GJ.wonToKorean(T.total)) + '</div>' +
          '<div class="p-amt-sub">₩ ' + won(T.total) + ' · ' + esc(GJ.vatNote(doc, T)) + '</div>' +
        '</div>' +
        '<table class="p-totals"><tbody>' + totalsHTML + '</tbody></table>' +
      '</div>' +
      '<div class="p-terms">' +
        '<div class="p-term"><span class="k">결제조건</span><span class="v">' + esc(doc.paymentTerms || '협의') + '</span></div>' +
        '<div class="p-term"><span class="k">입금계좌</span><span class="v">' + esc(bankText || '—') + '</span></div>' +
        '<div class="p-term"><span class="k">비고</span><span class="v">' + esc(doc.memo || '—') + '</span></div>' +
      '</div>' +
      '<div class="p-sign' + (stampOn ? '' : ' no-stamp') + '">' +
        '<div class="p-sign-lead">' + (isQ ? '위 금액을 견적합니다.' : '위와 같이 계산합니다.') + '</div>' +
        '<div class="p-sign-date">' + esc(GJ.dateKR(doc.date)) + '</div>' +
        '<div class="p-sign-wrap">' +
          '<span class="p-sign-co">공급자 : ' + esc(c.name || '') + (c.ceo ? ' 대표 ' + esc(c.ceo) : '') + '</span>' +
          (stampOn ? '<span class="p-stamp">' + GJ.stampHTML(settings) + '</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="p-foot">' + esc(isQ
        ? '본 견적서는 작성일로부터 ' + (Number(doc.validDays) || 0) + '일간 유효합니다.' + (c.phone ? '   ·   문의 ' + c.phone : '')
        : '본 거래명세서는 작성일 기준으로 발행되었습니다.' + (c.phone ? '   ·   문의 ' + c.phone : '')) + '</div>' +
      '</div>';
  }

  var PAGE_W = 793.7, PAGE_H = 1122.52; // 210mm × 297mm @96dpi
  function fitPaperScale() {
    var wrap = $('#paperWrap'), scaler = $('#paperScaler');
    if (!wrap || !scaler || !scaler.firstElementChild) return;
    var avail = wrap.clientWidth;
    if (!avail) return;
    var s = Math.min(1, avail / PAGE_W);
    scaler.style.transform = 'scale(' + s + ')';
    var h = scaler.offsetHeight;
    wrap.style.height = Math.ceil(h * s) + 'px';
  }
  function updatePreviewLabels() {
    var d = state.doc; if (!d) return;
    var isQ = d.type !== 'statement';
    var b = $('#pvBadge'); if (b) b.textContent = isQ ? '견적서' : '거래명세서';
    var sub = $('#pvSaved'); if (sub) sub.textContent = d.savedId ? ('보관함 저장됨 · ' + (d.number || '')) : '아직 보관함에 저장 전';
    var bc = $('#btnConvert'); if (bc) bc.textContent = isQ ? '거래명세서로 전환' : '견적서로 전환';
    var bs = $('#btnSaveDoc'); if (bs) bs.textContent = d.savedId ? '보관함 업데이트' : '보관함 저장';
  }
  function renderPaper() {
    if (!state.doc) return;
    var html = paperHTML(state.doc, state.settings);
    var scaler = $('#paperScaler'); if (scaler) scaler.innerHTML = html;
    var pa = $('#printArea'); if (pa) pa.innerHTML = html;
    fitPaperScale();
    updatePreviewLabels();
  }

  /* ============================================================ 화면 전환 */
  function renderNav() {
    $$('.topnav button').forEach(function (b) {
      var t = b.dataset.tab;
      b.classList.toggle('on', t === state.tab || (t === 'write' && state.tab === 'preview'));
    });
    $$('.tabbar .tab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === state.tab); });
  }
  function renderCurrent() {
    document.body.dataset.tab = state.tab;
    if (state.tab === 'write' || state.tab === 'preview') renderWrite();
    else if (state.tab === 'archive') renderArchive();
    else if (state.tab === 'pricebook') renderPricebook();
    else if (state.tab === 'company') renderCompany();
    renderPaper();
    renderNav();
    requestAnimationFrame(fitPaperScale);
  }
  function setTab(tab) {
    state.tab = tab;
    renderCurrent();
    window.scrollTo(0, 0);
  }
  function refreshWrite() {
    renderWrite();
    renderPaper();
    persistDraft();
  }
  function syncCalc() {
    var T = GJ.calcTotals(state.doc);
    $$('[data-totals-html]').forEach(function (el) { el.innerHTML = editorTotalsHTML(T); });
    renderPaper();
    saveDraftSoon();
  }

  /* ============================================================ 작성 동작 */
  function setDocType(type) {
    if (state.doc.type === type) return;
    state.doc.type = type;
    if (state.doc.numberAuto) state.doc.number = GJ.genNumber(state.history, type, state.doc.date);
    state.doc.updatedAt = Date.now();
    refreshWrite();
  }
  function addPreset(id) {
    var p = findPreset(id); if (!p) return;
    var items = state.doc.items;
    var ex = items.filter(function (it) {
      return it.name === p.name && (it.spec || '') === (p.spec || '') && Number(it.price) === Number(p.price) && (it.unit || '식') === (p.unit || '식');
    })[0];
    if (ex) ex.qty = +(Number(ex.qty) + 1).toFixed(2);
    else items.push({ id: GJ.uid(), name: p.name, spec: p.spec || '', unit: p.unit || '식', price: Number(p.price) || 0, qty: 1, note: '' });
    state.doc.updatedAt = Date.now();
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { }
    refreshWrite();
    showToast(p.name + ' 담음 · 품목 ' + items.length + '개');
  }
  function bumpQty(idx, delta) {
    var it = state.doc.items[idx]; if (!it) return;
    var q = +(Number(it.qty) + delta).toFixed(2);
    if (q < 1) q = 1;
    it.qty = q;
    state.doc.updatedAt = Date.now();
    refreshWrite();
  }

  /* ---------------------------------------------------------- 품목 편집 시트 */
  function openItemSheet(idx) {
    var isNew = (idx === null || idx === undefined);
    var it = isNew ? { name: '', spec: '', unit: '식', price: 0, qty: 1, note: '' } : state.doc.items[idx];
    if (!isNew && !it) return;
    state.ui.sheetIdx = isNew ? null : idx;
    openSheet(
      '<div class="sheet-head"><h3>' + (isNew ? '품목 추가' : '품목 수정') + '</h3><button type="button" class="x" data-act="sheet-close" aria-label="닫기">✕</button></div>' +
      '<form id="itemForm" class="sheet-form" autocomplete="off" novalidate>' +
        '<label class="field"><span>품명</span><input name="name" type="text" value="' + esc(it.name) + '" placeholder="예) 전열교환기 500CMH"></label>' +
        '<div class="grid-2">' +
          '<label class="field"><span>규격</span><input name="spec" type="text" value="' + esc(it.spec || '') + '" placeholder="장비 납품"></label>' +
          '<label class="field"><span>단위</span><input name="unit" type="text" value="' + esc(it.unit || '식') + '" placeholder="대 · m · 식"></label>' +
        '</div>' +
        '<div class="grid-2">' +
          '<label class="field"><span>수량</span><input name="qty" type="number" inputmode="decimal" step="any" min="0" value="' + esc(it.qty) + '"></label>' +
          '<label class="field"><span>단가 (원)</span><input name="price" type="number" inputmode="numeric" step="1" min="0" value="' + esc(it.price) + '"></label>' +
        '</div>' +
        '<label class="field"><span>비고</span><input name="note" type="text" value="' + esc(it.note || '') + '" placeholder="선택 입력"></label>' +
        '<div class="sheet-note"><span>금액</span><b data-sheet-amt>' + won(Math.round((Number(it.qty) || 0) * (Number(it.price) || 0))) + '원</b></div>' +
        '<div class="sheet-actions">' +
          (isNew ? '' : '<button type="button" class="btn danger-ghost" data-act="sheet-del-item" data-idx="' + idx + '">삭제</button>') +
          '<button type="button" class="btn ghost" data-act="sheet-save-pricebook">단가표에 저장</button>' +
          '<button type="submit" class="btn primary">적용</button>' +
        '</div>' +
      '</form>'
    );
    var form = $('#itemForm');
    if (form) {
      form.addEventListener('input', function () {
        var F = form.elements;
        var q = parseFloat(F.qty.value) || 0, p = parseFloat(F.price.value) || 0;
        var a = form.querySelector('[data-sheet-amt]');
        if (a) a.textContent = won(Math.round(q * p)) + '원';
      });
      setTimeout(function () { try { form.elements.name.focus(); } catch (e) { } }, 80);
    }
  }
  function applyItemForm(form) {
    var F = form.elements;
    var name = (F.name.value || '').trim() || '품목';
    var spec = (F.spec.value || '').trim();
    var unit = (F.unit.value || '').trim() || '식';
    var qty = parseFloat(F.qty.value); if (!isFinite(qty) || qty <= 0) qty = 1;
    var price = Math.max(0, Math.round(parseFloat(F.price.value) || 0));
    var note = (F.note.value || '').trim();
    var idx = state.ui.sheetIdx;
    if (idx === null || idx === undefined) {
      state.doc.items.push({ id: GJ.uid(), name: name, spec: spec, unit: unit, price: price, qty: qty, note: note });
      showToast('품목을 담았어요');
    } else {
      var it = state.doc.items[idx];
      if (it) { it.name = name; it.spec = spec; it.unit = unit; it.price = price; it.qty = qty; it.note = note; }
      showToast('품목을 고쳤어요');
    }
    state.doc.updatedAt = Date.now();
    closeSheet();
    refreshWrite();
  }
  function saveItemToPricebook(form) {
    var F = form.elements;
    var name = (F.name.value || '').trim(); if (!name) { showToast('품명을 먼저 적어 주세요'); return; }
    var spec = (F.spec.value || '').trim();
    var unit = (F.unit.value || '').trim() || '식';
    var price = Math.max(0, Math.round(parseFloat(F.price.value) || 0));
    var cats = state.pricebook;
    var cat = cats.filter(function (c) { return c.id === state.ui.category; })[0] || cats[0];
    if (!cat) return;
    var ex = cat.items.filter(function (x) { return x.name === name && (x.spec || '') === spec; })[0];
    if (ex) { ex.price = price; ex.unit = unit; ex.spec = spec; }
    else cat.items.push({ id: GJ.uid(), name: name, spec: spec, unit: unit, price: price });
    persistPricebook();
    showToast('「' + cat.name + '」 단가표에 저장했어요');
  }

  /* ---------------------------------------------------------- 품목표(단가표) 시트 */
  function openPbSheet(idx) {
    var cats = state.pricebook;
    var cat = cats.filter(function (c) { return c.id === state.ui.pbCat; })[0] || cats[0];
    if (!cat) return;
    var isNew = (idx === null || idx === undefined);
    var it = isNew ? { name: '', spec: '', unit: '식', price: 0 } : cat.items[idx];
    if (!isNew && !it) return;
    state.ui.sheetIdx = isNew ? null : idx;
    openSheet(
      '<div class="sheet-head"><h3>' + (isNew ? '단가표에 품목 추가' : '단가표 품목 수정') + '</h3><button type="button" class="x" data-act="sheet-close" aria-label="닫기">✕</button></div>' +
      '<form id="pbForm" class="sheet-form" autocomplete="off" novalidate>' +
        '<label class="field"><span>분류</span><select name="cat">' +
          cats.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === cat.id ? ' selected' : '') + '>' + esc(c.emoji + ' ' + c.name) + '</option>'; }).join('') +
        '</select></label>' +
        '<label class="field"><span>품명</span><input name="name" type="text" value="' + esc(it.name) + '" placeholder="예) 전열교환기 500CMH"></label>' +
        '<div class="grid-2">' +
          '<label class="field"><span>규격</span><input name="spec" type="text" value="' + esc(it.spec || '') + '" placeholder="장비 납품"></label>' +
          '<label class="field"><span>단위</span><input name="unit" type="text" value="' + esc(it.unit || '식') + '" placeholder="대 · m · 식"></label>' +
        '</div>' +
        '<label class="field"><span>단가 (원)</span><input name="price" type="number" inputmode="numeric" step="1" min="0" value="' + esc(it.price) + '"></label>' +
        '<div class="sheet-actions">' +
          '<button type="button" class="btn ghost" data-act="sheet-close">취소</button>' +
          '<button type="submit" class="btn primary">' + (isNew ? '추가' : '저장') + '</button>' +
        '</div>' +
      '</form>'
    );
    var form = $('#pbForm');
    if (form) setTimeout(function () { try { form.elements.name.focus(); } catch (e) { } }, 80);
  }
  function applyPbForm(form) {
    var F = form.elements;
    var name = (F.name.value || '').trim(); if (!name) { showToast('품명을 적어 주세요'); return; }
    var catId = F.cat.value;
    var cat = state.pricebook.filter(function (c) { return c.id === catId; })[0];
    if (!cat) return;
    var spec = (F.spec.value || '').trim();
    var unit = (F.unit.value || '').trim() || '식';
    var price = Math.max(0, Math.round(parseFloat(F.price.value) || 0));
    var idx = state.ui.sheetIdx;
    if (idx === null || idx === undefined) {
      cat.items.push({ id: GJ.uid(), name: name, spec: spec, unit: unit, price: price });
      showToast('단가표에 추가했어요');
    } else {
      var srcCat = state.pricebook.filter(function (c) { return c.id === state.ui.pbCat; })[0] || cat;
      var it = srcCat.items[idx];
      if (it) {
        if (catId === srcCat.id) { it.name = name; it.spec = spec; it.unit = unit; it.price = price; }
        else { srcCat.items.splice(idx, 1); cat.items.push({ id: GJ.uid(), name: name, spec: spec, unit: unit, price: price }); }
      }
      showToast('단가표를 고쳤어요');
    }
    state.ui.pbCat = catId;
    persistPricebook();
    closeSheet();
    renderPricebook();
  }

  /* ============================================================ 저장/보관함 */
  function saveDoc() {
    var d = state.doc;
    if (!d.items.length) { showToast('품목을 먼저 담아 주세요'); return false; }
    if (!d.number) { d.numberAuto = true; d.number = GJ.genNumber(state.history, d.type, d.date); }
    var now = Date.now();
    d.updatedAt = now;
    if (d.savedId) {
      var i = state.history.findIndex(function (h) { return h.id === d.savedId; });
      var rec = GJ.clone(d); rec.id = d.savedId; delete rec.savedId;
      if (i >= 0) state.history[i] = rec; else state.history.unshift(rec);
    } else {
      var id = GJ.uid();
      var rec2 = GJ.clone(d); rec2.id = id; delete rec2.savedId; rec2.createdAt = rec2.createdAt || now;
      state.history.unshift(rec2);
      d.savedId = id;
    }
    persistHistory();
    persistDraft();
    updatePreviewLabels();
    if (state.tab === 'archive') updateArchiveList();
    return true;
  }
  function guardUnsaved(next) {
    var d = state.doc;
    if (d && d.items.length && !d.savedId) {
      confirmSheet({
        title: '저장하지 않은 견적이 있어요',
        message: '지금 화면의 견적은 보관함에 저장되지 않았어요. 계속하면 사라집니다.',
        ok: '계속', cancel: '취소', danger: true
      }).then(function (ok) { if (ok) next(); });
    } else next();
  }
  function newDoc() {
    guardUnsaved(function () {
      state.doc = createNewDoc('quote');
      persistDraft();
      setTab('write');
      showToast('새 견적을 시작했어요');
    });
  }
  function loadRecord(id, tab, toastMsg) {
    var rec = state.history.filter(function (h) { return h.id === id; })[0];
    if (!rec) return;
    state.doc = Object.assign(GJ.clone(rec), { savedId: rec.id });
    state.doc.numberAuto = false;
    persistDraft();
    setTab(tab);
    if (toastMsg) showToast(toastMsg);
  }
  function duplicateRecord(id) {
    var rec = state.history.filter(function (h) { return h.id === id; })[0];
    if (!rec) return;
    var d = GJ.clone(rec);
    d.id = GJ.uid(); delete d.savedId;
    d.numberAuto = true;
    d.number = GJ.genNumber(state.history, d.type, d.date);
    d.updatedAt = Date.now();
    state.doc = Object.assign(d, { savedId: null });
    persistDraft();
    setTab('write');
    showToast('복제했어요 — 내용을 고쳐 새로 보내세요');
  }
  function convertRecord(id) {
    var rec = state.history.filter(function (h) { return h.id === id; })[0];
    if (!rec) return;
    var toType = rec.type === 'statement' ? 'quote' : 'statement';
    var nd = GJ.clone(rec);
    nd.id = GJ.uid();
    nd.type = toType;
    nd.numberAuto = true;
    nd.number = GJ.genNumber(state.history, toType, nd.date);
    nd.updatedAt = Date.now();
    nd.createdAt = Date.now();
    delete nd.savedId;
    state.history.unshift(nd);
    persistHistory();
    state.doc = Object.assign(GJ.clone(nd), { savedId: nd.id });
    persistDraft();
    setTab('preview');
    showToast(toType === 'statement' ? '거래명세서로 전환했어요' : '견적서로 전환했어요');
  }
  function convertCurrent() {
    var d = state.doc;
    if (d.savedId) {
      if (!saveDoc()) return;
      convertRecord(d.savedId);
    } else {
      var toType = d.type === 'statement' ? 'quote' : 'statement';
      d.type = toType;
      if (d.numberAuto) d.number = GJ.genNumber(state.history, toType, d.date);
      d.updatedAt = Date.now();
      persistDraft();
      renderPaper();
      if (state.tab === 'write') renderWrite();
      showToast(toType === 'statement' ? '거래명세서로 전환했어요' : '견적서로 전환했어요');
    }
  }

  /* ============================================================ 내보내기 · 공유 */
  function docTitle() { return (state.doc.type === 'statement' ? '거래명세서' : '견적서') + ' ' + (state.doc.number || ''); }
  function fileBase() {
    var d = state.doc;
    var nm = (d.customer && d.customer.name) || '고객';
    nm = nm.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 24);
    return (d.type === 'statement' ? '거래명세서' : '견적서') + '_' + nm + '_' + (d.number || d.date || '');
  }
  function summaryText() {
    var d = state.doc, T = GJ.calcTotals(d);
    var isQ = d.type !== 'statement';
    var lines = [];
    lines.push('[' + (isQ ? '견적서' : '거래명세서') + '] ' + (d.number || ''));
    if (d.customer && d.customer.name) lines.push('받는 분: ' + d.customer.name);
    (d.items || []).slice(0, 8).forEach(function (it, i) {
      lines.push((i + 1) + '. ' + (it.name || '품목') + ' × ' + GJ.fmtQty(it.qty) + (it.unit || '식') + ' · ' + won(Math.round((Number(it.qty) || 0) * (Number(it.price) || 0))) + '원');
    });
    if ((d.items || []).length > 8) lines.push('… 외 ' + (d.items.length - 8) + '개 품목');
    lines.push('합계금액: ' + won(T.total) + '원 (' + GJ.vatNote(d, T) + ')');
    if (isQ) { var vu = GJ.validUntil(d); if (vu) lines.push('유효기간: ' + vu + '까지'); }
    if (d.paymentTerms) lines.push('결제조건: ' + d.paymentTerms);
    var c = state.settings.company || {};
    var bt = [c.bank, c.account, (c.bank || c.account) && c.holder ? '예금주 ' + c.holder : ''].filter(Boolean).join(' ');
    if (bt) lines.push('입금계좌: ' + bt);
    if (d.memo) lines.push('비고: ' + d.memo);
    lines.push('공급자: ' + (c.name || '') + (c.phone ? ' · ' + c.phone : ''));
    return lines.join('\n');
  }
  async function copyText(txt) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(txt); return true; }
    } catch (e) { /* fall through */ }
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  async function doCopy() {
    if (!state.doc.items.length) { showToast('품목을 먼저 담아 주세요'); return; }
    var ok = await copyText(summaryText());
    showToast(ok ? '요약을 복사했어요 — 카톡·문자에 붙여넣기!' : '복사가 안 됐어요. 길게 눌러 복사해 주세요');
  }
  function doPrint() {
    if (!state.doc.items.length) { showToast('품목을 먼저 담아 주세요'); return; }
    renderPaper();
    setTimeout(function () { window.print(); }, 60);
  }
  function makeCanvasBlob() {
    return GJ.renderDocCanvas(state.doc, state.settings).then(function (cv) {
      return new Promise(function (resolve) { cv.toBlob(function (b) { resolve(b); }, 'image/png'); });
    });
  }
  function imageSheetHTML(url) {
    var isQ = state.doc.type !== 'statement';
    return '<div class="sheet-head"><h3>' + (isQ ? '견적서' : '거래명세서') + ' 이미지 완성!</h3><button type="button" class="x" data-act="sheet-close" aria-label="닫기">✕</button></div>' +
      '<div class="img-preview"><img src="' + url + '" alt="' + (isQ ? '견적서' : '거래명세서') + ' 이미지"></div>' +
      '<p class="sheet-hint">📱 <b>「카톡으로 보내기」</b>를 누르면 카톡을 골라 이미지로 바로 보낼 수 있어요. 이미지를 길게 눌러 저장해도 돼요.</p>' +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn primary" data-act="share-image">💬 카톡으로 보내기</button>' +
        '<button type="button" class="btn secondary" data-act="download-image">⬇ 이미지 저장</button>' +
      '</div>';
  }
  async function doImage() {
    if (!state.doc.items.length) { showToast('품목을 먼저 담아 주세요'); return; }
    showToast('이미지를 만들고 있어요…');
    try {
      var blob = await makeCanvasBlob();
      if (!blob) { showToast('이미지를 만들지 못했어요'); return; }
      if (state.ui.lastImage && state.ui.lastImage.url) URL.revokeObjectURL(state.ui.lastImage.url);
      var url = URL.createObjectURL(blob);
      state.ui.lastImage = { blob: blob, url: url };
      openSheet(imageSheetHTML(url));
    } catch (err) {
      showToast('이미지 만드는 중 문제가 생겼어요');
    }
  }
  function downloadImage() {
    var li = state.ui.lastImage; if (!li) return;
    var a = document.createElement('a');
    a.href = li.url; a.download = fileBase() + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    showToast('이미지를 저장했어요');
  }
  function imageFile() {
    var li = state.ui.lastImage;
    if (!li) return null;
    try { return new File([li.blob], fileBase() + '.png', { type: 'image/png' }); } catch (e) { return null; }
  }
  async function shareImage() {
    var li = state.ui.lastImage; if (!li) return;
    var file = imageFile();
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: docTitle(), text: summaryText() });
        return;
      }
      if (navigator.share) { await navigator.share({ title: docTitle(), text: summaryText() }); return; }
      downloadImage();
      showToast('이 브라우저는 공유를 지원하지 않아 이미지로 저장했어요');
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showToast('공유를 열지 못했어요 — 「이미지 저장」을 눌러 카톡에 보내 주세요');
    }
  }
  async function doShare() {
    if (!state.doc.items.length) { showToast('품목을 먼저 담아 주세요'); return; }
    try {
      if (navigator.share) {
        showToast('공유할 이미지를 준비하고 있어요…');
        var blob = await makeCanvasBlob();
        if (blob) {
          if (state.ui.lastImage && state.ui.lastImage.url) URL.revokeObjectURL(state.ui.lastImage.url);
          var url = URL.createObjectURL(blob);
          state.ui.lastImage = { blob: blob, url: url };
          var file = imageFile();
          if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
            try { await navigator.share({ files: [file], title: docTitle(), text: summaryText() }); return; }
            catch (err) { if (err && err.name === 'AbortError') return; }
          }
          try { await navigator.share({ title: docTitle(), text: summaryText() }); return; }
          catch (err2) { if (err2 && err2.name === 'AbortError') return; }
          openSheet(imageSheetHTML(url));
          return;
        }
      }
      // 데스크톱 등 공유 미지원 → 이미지 시트 열기
      await doImage();
    } catch (err) {
      showToast('공유를 열지 못했어요 — 「이미지 저장」을 눌러 주세요');
    }
  }

  /* ============================================================ 회사정보 저장 */
  function handleStampFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || '')) { showToast('이미지 파일만 올릴 수 있어요'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 480;
        var s = Math.min(1, max / Math.max(img.width, img.height));
        var cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * s));
        cv.height = Math.max(1, Math.round(img.height * s));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        var url;
        try { url = cv.toDataURL('image/png'); } catch (e) { url = reader.result; }
        if (url.length > 1200000) { try { url = cv.toDataURL('image/jpeg', 0.85); } catch (e2) { } }
        state.settings.stamp.image = url;
        state.settings.stamp.enabled = true;
        persistSettings();
        renderCompany();
        renderPaper();
        showToast('도장 이미지를 올렸어요');
      };
      img.onerror = function () { showToast('이미지를 읽지 못했어요'); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ============================================================ 이벤트 */
  function handleAct(act, el, e) {
    var d = state.doc;
    switch (act) {
      case 'new-doc': newDoc(); break;
      case 'save':
        if (saveDoc()) showToast(state.tab === 'preview' ? '보관함에 저장했어요' : '보관함에 저장했어요');
        break;
      case 'save-doc':
        if (saveDoc()) showToast('보관함에 저장했어요');
        break;
      case 'save-preview':
        if (saveDoc()) { showToast('보관함에 저장했어요'); setTab('preview'); }
        break;
      case 'goto-write': setTab('write'); break;
      case 'goto-preview': setTab('preview'); break;
      case 'goto-pricebook': setTab('pricebook'); break;
      case 'set-type': setDocType(el.dataset.type); break;
      case 'toggle-customer': state.ui.customerOpen = !state.ui.customerOpen; renderWrite(); break;
      case 'pick-cat': state.ui.category = el.dataset.cat; renderWrite(); break;
      case 'add-preset': addPreset(el.dataset.id); break;
      case 'add-custom': openItemSheet(null); break;
      case 'edit-item': openItemSheet(Number(el.dataset.idx)); break;
      case 'inc-item': bumpQty(Number(el.dataset.idx), 1); break;
      case 'dec-item': bumpQty(Number(el.dataset.idx), -1); break;
      case 'set-vat':
        if (d.vatMode !== el.dataset.vat) { d.vatMode = el.dataset.vat; d.updatedAt = Date.now(); refreshWrite(); }
        break;
      case 'set-discount-type':
        d.discountType = el.dataset.dtype;
        if (d.discountType === 'none') d.discountValue = 0;
        d.updatedAt = Date.now(); refreshWrite();
        if (d.discountType !== 'none') { var inp = $('[data-field="discountValue"]'); if (inp) setTimeout(function () { inp.focus(); }, 30); }
        break;
      case 'set-round': d.roundUnit = Number(el.dataset.unit) || 0; d.updatedAt = Date.now(); refreshWrite(); break;
      case 'sheet-close': closeSheet(); break;
      case 'confirm-ok': acceptConfirm(); break;
      case 'confirm-cancel': closeSheet(); break;
      case 'sheet-del-item':
        if (state.ui.sheetIdx !== null && state.ui.sheetIdx !== undefined) {
          state.doc.items.splice(state.ui.sheetIdx, 1);
          state.doc.updatedAt = Date.now();
          showToast('품목을 뺐어요');
        }
        closeSheet(); refreshWrite(); break;
      case 'sheet-save-pricebook': { var f = $('#itemForm'); if (f) saveItemToPricebook(f); break; }
      /* 보관함 */
      case 'archive-filter': state.ui.archiveFilter = el.dataset.filter; renderArchive(); break;
      case 'archive-open': {
        var id = el.dataset.id;
        if (e && e.target && e.target.closest('button')) break;
        guardUnsaved(function () { loadRecord(id, 'preview', ''); });
        break;
      }
      case 'archive-edit':
        guardUnsaved(function () { loadRecord(el.dataset.id, 'write', '불러왔어요 — 고친 뒤 저장을 누르세요'); });
        break;
      case 'archive-dup':
        guardUnsaved(function () { duplicateRecord(el.dataset.id); });
        break;
      case 'archive-convert':
        guardUnsaved(function () { convertRecord(el.dataset.id); });
        break;
      case 'archive-del': {
        var did = el.dataset.id;
        confirmSheet({ title: '보관함에서 삭제할까요?', message: '삭제한 견적서는 되돌릴 수 없어요.', ok: '삭제', cancel: '취소', danger: true })
          .then(function (ok) {
            if (!ok) return;
            state.history = state.history.filter(function (h) { return h.id !== did; });
            persistHistory();
            if (state.doc.savedId === did) { state.doc.savedId = null; persistDraft(); }
            renderArchive(); renderPaper(); updatePreviewLabels();
            showToast('삭제했어요');
          });
        break;
      }
      /* 내 단가표 */
      case 'pb-cat': state.ui.pbCat = el.dataset.cat; renderPricebook(); break;
      case 'pb-edit': openPbSheet(Number(el.dataset.idx)); break;
      case 'pb-add': openPbSheet(null); break;
      case 'pb-del': {
        if (e) e.stopPropagation();
        var idx = Number(el.dataset.idx);
        var cat = state.pricebook.filter(function (c) { return c.id === state.ui.pbCat; })[0] || state.pricebook[0];
        if (!cat || !cat.items[idx]) break;
        var nm = cat.items[idx].name;
        confirmSheet({ title: '단가표에서 삭제할까요?', message: '「' + nm + '」 품목을 내 단가표에서 지웁니다.', ok: '삭제', cancel: '취소', danger: true })
          .then(function (ok) {
            if (!ok) return;
            cat.items.splice(idx, 1);
            persistPricebook(); renderPricebook(); showToast('단가표에서 지웠어요');
          });
        break;
      }
      case 'pb-reset':
        confirmSheet({ title: '기본 프리셋으로 되돌릴까요?', message: '내 단가표에 고친 내용이 모두 사라지고 기본 예시 단가로 돌아갑니다.', ok: '되돌리기', cancel: '취소', danger: true })
          .then(function (ok) {
            if (!ok) return;
            state.pricebook = GJ.clone(GJ.DEFAULT_PRICEBOOK);
            state.ui.pbCat = null; state.ui.category = null;
            persistPricebook(); renderPricebook(); showToast('기본 단가표로 되돌렸어요');
          });
        break;
      /* 회사정보 */
      case 'company-preset':
        state.settings.company = GJ.clone(GJ.DAONSOFT);
        persistSettings(); renderCompany(); renderPaper(); showToast('다온소프트 정보를 불러왔어요');
        break;
      case 'company-clear':
        confirmSheet({ title: '회사 정보를 비울까요?', message: '상호·사업자번호·주소·계좌 등 공급자 정보를 모두 지웁니다. 직접 입력해서 쓸 수 있어요.', ok: '비우기', cancel: '취소' })
          .then(function (ok) {
            if (!ok) return;
            var c = state.settings.company;
            Object.keys(GJ.DAONSOFT).forEach(function (k) { c[k] = ''; });
            persistSettings(); renderCompany(); renderPaper(); showToast('빈칸으로 시작해요');
          });
        break;
      case 'stamp-style':
        state.settings.stamp.style = el.dataset.style === 'square' ? 'square' : 'circle';
        persistSettings(); renderCompany(); renderPaper();
        break;
      case 'stamp-clear':
        state.settings.stamp.image = '';
        persistSettings(); renderCompany(); renderPaper(); showToast('올린 도장 이미지를 지웠어요');
        break;
      /* 미리보기 내보내기 */
      case 'do-print': doPrint(); break;
      case 'do-image': doImage(); break;
      case 'do-share': doShare(); break;
      case 'do-copy': doCopy(); break;
      case 'do-convert': convertCurrent(); break;
      case 'share-image': shareImage(); break;
      case 'download-image': downloadImage(); break;
      default: break;
    }
  }

  document.addEventListener('click', function (e) {
    var tabBtn = e.target.closest('[data-tab]');
    if (tabBtn && (tabBtn.closest('.topnav') || tabBtn.closest('.tabbar'))) { setTab(tabBtn.dataset.tab); return; }
    var el = e.target.closest('[data-act]');
    if (!el) return;
    handleAct(el.dataset.act, el, e);
  });

  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.id) return;
    if (f.id === 'itemForm') { e.preventDefault(); applyItemForm(f); }
    else if (f.id === 'pbForm') { e.preventDefault(); applyPbForm(f); }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var d = state.doc;

    // 보관함 검색
    if (t.hasAttribute('data-archive-search')) { state.ui.archiveQuery = t.value; updateArchiveList(); return; }

    // 단가표/회사 정보 입력
    if (t.dataset.company !== undefined) {
      state.settings.company[t.dataset.company] = t.value;
      persistSettings();
      var sp = $('[data-stamp-preview]');
      if (sp) sp.innerHTML = GJ.stampHTML(state.settings);
      renderPaper();
      return;
    }
    if (t.dataset.setting === 'defaultTerms') {
      state.settings.defaultTerms = t.value; persistSettings(); return;
    }
    if (t.dataset.settingNum === 'defaultValidDays') {
      state.settings.defaultValidDays = Math.max(0, parseInt(t.value, 10) || 0); persistSettings(); return;
    }

    // 작성 화면 입력
    var field = t.getAttribute('data-field');
    if (!field || !d) return;
    var v = t.value;
    if (field === 'number') { d.number = v.trim(); d.numberAuto = false; }
    else if (field === 'date') {
      d.date = v;
      if (d.numberAuto) {
        d.number = GJ.genNumber(state.history, d.type, v);
        var ni = $('[data-field="number"]'); if (ni) ni.value = d.number;
      }
    }
    else if (field === 'validDays') { d.validDays = Math.max(0, parseInt(v, 10) || 0); }
    else if (field === 'discountValue') { d.discountValue = Math.max(0, Number(v) || 0); }
    else if (field === 'paymentTerms') d.paymentTerms = v;
    else if (field === 'memo') d.memo = v;
    else if (field.indexOf('customer.') === 0) d.customer[field.split('.')[1]] = v;
    d.updatedAt = Date.now();
    syncCalc();
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.dataset.settingCheck === 'stamp.enabled') {
      state.settings.stamp.enabled = !!t.checked;
      persistSettings(); renderCompany(); renderPaper();
      showToast(t.checked ? '견적서에 직인을 찍어요' : '견적서 직인을 꺼뒀어요');
      return;
    }
    if (t.hasAttribute('data-stamp-file')) {
      handleStampFile(t.files && t.files[0]);
      t.value = '';
      return;
    }
    if (t.dataset.field === 'date' && state.doc) { /* input에서 처리됨 */ }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if ($('#sheetRoot').innerHTML) closeSheet(); }
  });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (window.innerWidth >= 1000 && state.tab === 'preview') { state.tab = 'write'; renderCurrent(); }
      fitPaperScale();
    }, 120);
  });
  window.addEventListener('afterprint', function () { fitPaperScale(); });
  window.addEventListener('beforeunload', function () { persistDraft(); });

  /* ============================================================ 시작 */
  function init() {
    state.settings = loadSettings();
    state.pricebook = loadPricebook();
    state.history = loadHistory();
    state.doc = loadDraft() || createNewDoc('quote');
    if (state.doc.items && state.doc.items.length && state.ui.category === null && state.pricebook[0]) state.ui.category = state.pricebook[0].id;
    renderCurrent();
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('./sw.js').catch(function () { });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
