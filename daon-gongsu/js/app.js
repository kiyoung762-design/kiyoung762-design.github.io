/* =====================================================================
   다온공수 — 현장 공수 달력 · 자동 정산 · 노임명세서 · CSV · 백업
   100% 클라이언트 로컬(localStorage) 저장 · 외부 전송 0
   ===================================================================== */
(function () {
  'use strict';

  const C = window.DGCalc;
  const S = window.DGStore;

  /* ───────────────────────── 상태 ───────────────────────── */
  let state = null;

  const ui = {
    view: 'calendar',
    month: S.monthStr(new Date()),
    siteFilter: 'all',
    workerFilter: 'all',
    mtab: 'sites',
    showAllRecs: false,
    slipWorkerId: null,
    csvSiteId: 'all',
    csvWorkerId: null,
    modal: null // { type:'entry'|'site'|'worker', editingId, date?, form }
  };

  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const TAX_LABEL = { gross: '세전', freelance: '3.3%', daily: '일용직' };
  const TAX_BADGE = { gross: 'gray', freelance: 'blue', daily: 'purple' };

  /* ───────────────────────── 유틸 ───────────────────────── */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function fmtN(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function won(n) { const v = Math.round(Number(n) || 0); return (v < 0 ? '-₩' : '₩') + Math.abs(v).toLocaleString('ko-KR'); }
  function wonComma(n) { const v = Math.round(Number(n) || 0); return (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('ko-KR') + '원'; }
  function wonShort(n) {
    const v = Math.round(Number(n) || 0);
    const a = Math.abs(v);
    const sign = v < 0 ? '-' : '';
    if (a >= 100000000) return sign + (a / 100000000).toFixed(1).replace(/\.0$/, '') + '억';
    if (a >= 10000) return sign + Math.round(a / 10000).toLocaleString('ko-KR') + '만';
    return sign + fmtN(a);
  }
  function parseNum(v) {
    const s = String(v == null ? '' : v).replace(/[^0-9.-]/g, '');
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  }
  function fmtGongsu(n) {
    const v = Math.round((Number(n) || 0) * 100) / 100;
    return String(v);
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function ymOf(dateStr) { return dateStr.slice(0, 7); }
  function daysInMonth(ym) { const p = ym.split('-').map(Number); return new Date(p[0], p[1], 0).getDate(); }
  function firstDow(ym) { const p = ym.split('-').map(Number); return new Date(p[0], p[1] - 1, 1).getDay(); }
  function shiftMonth(ym, delta) {
    const p = ym.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1 + delta, 1);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }
  function monthLabel(ym) { const p = ym.split('-').map(Number); return p[0] + '년 ' + p[1] + '월'; }
  function dateObj(dateStr) { const p = dateStr.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function dateLabel(dateStr) { const p = dateStr.split('-').map(Number); return p[1] + '월 ' + p[2] + '일 (' + WD[dateObj(dateStr).getDay()] + ')'; }
  function mmdd(dateStr) { const p = dateStr.split('-').map(Number); return pad2(p[1]) + '.' + pad2(p[2]); }
  function shortDate(dateStr) { const p = dateStr.split('-').map(Number); return p[1] + '/' + p[2]; }
  function dowOf(dateStr) { return WD[dateObj(dateStr).getDay()]; }

  function siteById(id) { return state.sites.find((s) => s.id === id) || null; }
  function workerById(id) { return state.workers.find((w) => w.id === id) || null; }
  function taxTypeLabel(t) { return TAX_LABEL[t] || '세전'; }

  function initialOf(name) { return String(name || '?').trim().slice(0, 1) || '?'; }

  function persist() {
    const ok = S.save(state);
    if (!ok) toast('저장 실패 — 브라우저 저장 공간을 확인하세요');
    return ok;
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
  }

  /* ───────────────────────── 선택값 보정 ───────────────────────── */
  function defaultWorkerForMonth(ym) {
    if (!state.workers.length) return null;
    const withEntries = state.workers.find((w) => state.entries.some((e) => e.workerId === w.id && ymOf(e.date) === ym));
    return (withEntries || state.workers[0]).id;
  }
  function ensureSelections() {
    if (!state.sites.some((s) => s.id === ui.siteFilter)) ui.siteFilter = 'all';
    if (!state.workers.some((w) => w.id === ui.workerFilter)) ui.workerFilter = 'all';
    if (!state.sites.some((s) => s.id === ui.csvSiteId)) ui.csvSiteId = 'all';
    if (!state.workers.some((w) => w.id === ui.csvWorkerId)) ui.csvWorkerId = defaultWorkerForMonth(ui.month);
    if (!state.workers.some((w) => w.id === ui.slipWorkerId)) ui.slipWorkerId = defaultWorkerForMonth(ui.month);
  }

  /* ───────────────────────── 내비게이션 / 월 이동 ───────────────────────── */
  function renderNav() {
    $$('.nav-btn').forEach((b) => b.classList.toggle('on', b.dataset.view === ui.view));
    $$('.view').forEach((v) => v.classList.toggle('on', v.id === 'view-' + ui.view));
  }
  function setView(view) {
    if (!['calendar', 'manage', 'settle', 'slip', 'settings'].includes(view)) return;
    ui.view = view;
    renderAll();
    window.scrollTo(0, 0);
  }
  function changeMonth(delta) {
    ui.month = shiftMonth(ui.month, delta);
    ui.showAllRecs = false;
    ui.slipWorkerId = null;
    renderAll();
  }
  function goToday() {
    ui.month = S.monthStr(new Date());
    ui.showAllRecs = false;
    ui.slipWorkerId = null;
    renderAll();
  }

  /* ───────────────────────── 1. 공수 달력 ───────────────────────── */
  function renderCalendar() {
    const ym = ui.month;
    $('#calMonthLabel').textContent = monthLabel(ym);

    // 필터 셀렉트
    const fSite = $('#fSite');
    fSite.innerHTML = '<option value="all">전체 현장</option>' +
      state.sites.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    fSite.value = state.sites.some((s) => s.id === ui.siteFilter) ? ui.siteFilter : 'all';
    ui.siteFilter = fSite.value;

    const fWorker = $('#fWorker');
    fWorker.innerHTML = '<option value="all">전체 작업자</option>' +
      state.workers.map((w) => `<option value="${esc(w.id)}">${esc(w.name)} · ${esc(w.role)}</option>`).join('');
    fWorker.value = state.workers.some((w) => w.id === ui.workerFilter) ? ui.workerFilter : 'all';
    ui.workerFilter = fWorker.value;

    const res = C.filterMonth(state, ym, ui.siteFilter, ui.workerFilter);
    const t = res.totals;
    const today = S.todayStr();

    // 오늘 스트립
    const todayEntries = res.entries.filter((e) => e.date === today);
    let todayGongsu = 0, todayLabor = 0;
    todayEntries.forEach((e) => {
      const w = workerById(e.workerId); if (!w) return;
      todayGongsu += Number(e.gongsu) || 0;
      todayLabor += C.laborOf(e, w);
    });
    $('#calToday').innerHTML =
      `<div class="today-strip">📌 오늘 <b>${dateLabel(today)}</b>` +
      (todayEntries.length
        ? `<span>· ${fmtGongsu(todayGongsu)}공수 · ${todayEntries.length}건</span><span class="ts-r">${won(todayLabor)} <span>노임</span></span>`
        : `<span>· 기록 없음</span><span class="ts-r"><span>날짜를 눌러 공수 입력</span></span>`) +
      `</div>`;

    // 요약 카드
    $('#calSummary').innerHTML =
      `<div class="sum-card"><div class="k">📅 이번 달 총 공수</div><div class="v">${fmtGongsu(t.gongsu)}<em>공수</em></div><div class="s">${t.dayCount}일 · ${t.workerCount}명${(ui.siteFilter !== 'all' || ui.workerFilter !== 'all') ? ' · 필터 적용' : ''}</div></div>` +
      `<div class="sum-card blue"><div class="k">💵 총 노임 (세전)</div><div class="v">${won(t.labor)}</div><div class="s">식대·교통비 +${wonShort(t.meal + t.transport)}</div></div>` +
      `<div class="sum-card net"><div class="k">✅ 지급 예정액</div><div class="v">${won(t.net)}</div><div class="s">${t.settledCount ? '완료 ' + wonShort(t.settledNet) + ' · 미지급 ' + wonShort(t.unsettledNet) : '미지급 ' + wonShort(t.unsettledNet)}</div></div>`;

    // 날짜별 집계
    const gByDate = new Map();
    const nByDate = new Map();
    const lByDate = new Map();
    const sitesByDate = new Map();
    const restByDate = new Set();
    res.entries.forEach((e) => {
      const g = Number(e.gongsu) || 0;
      gByDate.set(e.date, (gByDate.get(e.date) || 0) + g);
      nByDate.set(e.date, (nByDate.get(e.date) || 0) + 1);
      const wk = workerById(e.workerId);
      if (wk) lByDate.set(e.date, (lByDate.get(e.date) || 0) + C.laborOf(e, wk));
      if (g <= 0) restByDate.add(e.date);
      const site = siteById(e.siteId);
      if (site) {
        if (!sitesByDate.has(e.date)) sitesByDate.set(e.date, new Set());
        sitesByDate.get(e.date).add(site.color || '#f0b429');
      }
    });

    // 달력 셀
    const first = firstDow(ym);
    const dim = daysInMonth(ym);
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<div class="day empty" aria-hidden="true"></div>';
    for (let d = 1; d <= dim; d++) {
      const date = ym + '-' + pad2(d);
      const dow = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, d).getDay();
      const g = gByDate.get(date) || 0;
      const n = nByDate.get(date) || 0;
      const l = lByDate.get(date) || 0;
      const cls = ['day'];
      if (dow === 0) cls.push('sun');
      if (dow === 6) cls.push('sat');
      if (date === today) cls.push('today');
      if (g > 0 || n > 0) cls.push('has');
      const colors = Array.from(sitesByDate.get(date) || []);
      const dots = colors.slice(0, 2).map((c) => `<i style="background:${esc(c)}"></i>`).join('') +
        (colors.length > 2 ? `<span class="more">+${colors.length - 2}</span>` : '');
      cells += `<button type="button" class="${cls.join(' ')}" data-act="day" data-date="${date}" aria-label="${d}일 공수 입력${n ? ' (기록 ' + n + '건)' : ''}">` +
        `<span class="dn">${d}</span>` +
        (g > 0 ? `<span class="gsum">${fmtGongsu(g)}</span>` : (restByDate.has(date) ? '<span class="rest">휴무</span>' : '')) +
        (n > 0 ? `<span class="mini">${n}명</span>` : '') +
        (l > 0 ? `<span class="wage">${won(l)}</span>` : '') +
        (dots ? `<span class="dots">${dots}</span>` : '') +
        `<span class="add-mark">＋</span>` +
        `</button>`;
    }
    let totalCells = first + dim;
    while (totalCells % 7 !== 0) { cells += '<div class="day empty" aria-hidden="true"></div>'; totalCells++; }
    $('#calGrid').innerHTML = cells;

    // 범례
    $('#calLegend').innerHTML = state.sites.map((s) =>
      `<span class="lg"><i style="background:${esc(s.color || '#f0b429')}"></i>${esc(s.name)}</span>`).join('') +
      `<span class="lg hintx">날짜를 누르면 원터치 입력</span>`;

    // 기록 목록
    const sorted = res.entries.slice().sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return 0;
    });
    const limit = ui.showAllRecs ? sorted.length : 5;
    const list = sorted.slice(0, limit);
    $('#calEntryCount').textContent = sorted.length ? `${sorted.length}건 · ${fmtGongsu(t.gongsu)}공수` : '';
    if (!list.length) {
      $('#calList').innerHTML = `<div class="empty"><span class="big">📅</span>이 달에는 공수 기록이 없습니다.<br><b>날짜를 눌러</b> 0.5 · 1 · 1.5 · 2 공수를 원터치로 입력하세요.</div>`;
    } else {
      $('#calList').innerHTML = list.map((e) => recHtml(e)).join('');
    }
    const more = $('#calListMore');
    if (sorted.length > 5) {
      more.hidden = false;
      more.textContent = ui.showAllRecs ? `접기 (${sorted.length}건)` : `전체 보기 (${sorted.length}건)`;
    } else {
      more.hidden = true;
    }
  }

  function recHtml(e) {
    const w = workerById(e.workerId), s = siteById(e.siteId);
    if (!w || !s) return '';
    const g = Number(e.gongsu) || 0;
    const labor = C.laborOf(e, w);
    const badges = [];
    if (e.night) badges.push('<span class="badge gold">야간</span>');
    if (e.holiday) badges.push('<span class="badge gold">특근</span>');
    return `<button type="button" class="rec" data-act="rec-edit" data-id="${esc(e.id)}">` +
      `<div class="rec-d"><b>${dateObj(e.date).getDate()}</b><span>${dowOf(e.date)}</span></div>` +
      `<div class="rec-main">` +
      `<div class="rec-top"><b>${esc(w.name)}</b><span class="badge ${TAX_BADGE[w.taxType] || 'gray'}">${taxTypeLabel(w.taxType)}</span>${badges.join('')}<span class="rec-g">${g > 0 ? fmtGongsu(g) + '공수' : '휴무'}</span></div>` +
      `<div class="rec-sub"><i style="background:${esc(s.color || '#f0b429')}"></i>${esc(s.name)}${e.memo ? ' · ' + esc(e.memo) : ''}</div>` +
      `</div>` +
      `<div class="rec-amt">${g > 0 ? won(labor) : '0원'}</div>` +
      `</button>`;
  }

  /* ───────────────────────── 2. 현장·팀원 관리 ───────────────────────── */
  function renderManage() {
    const tabS = $('#mtabSites'), tabW = $('#mtabWorkers');
    tabS.textContent = `🏗 현장 ${state.sites.length}`;
    tabW.textContent = `👷 팀원 ${state.workers.length}`;
    tabS.classList.toggle('on', ui.mtab === 'sites');
    tabW.classList.toggle('on', ui.mtab === 'workers');
    tabS.setAttribute('aria-selected', ui.mtab === 'sites' ? 'true' : 'false');
    tabW.setAttribute('aria-selected', ui.mtab === 'workers' ? 'true' : 'false');

    const body = $('#manageBody');
    if (ui.mtab === 'sites') {
      const rows = state.sites.map((s) => {
        const list = state.entries.filter((e) => e.siteId === s.id && ymOf(e.date) === ui.month);
        let labor = 0, gongsu = 0;
        list.forEach((e) => { const w = workerById(e.workerId); if (w) { labor += C.laborOf(e, w); gongsu += Number(e.gongsu) || 0; } });
        return `<div class="item">` +
          `<span class="dotcol" style="background:${esc(s.color || '#f0b429')}"></span>` +
          `<div class="item-main">` +
          `<div class="item-head"><span class="item-name">${esc(s.name)}</span></div>` +
          (s.note ? `<div class="item-sub">${esc(s.note)}</div>` : '') +
          `<div class="item-stats">${list.length ? monthLabel(ui.month) + ' ' + fmtGongsu(gongsu) + '공수 · 노임 ' + won(labor) + ' · ' + list.length + '건' : monthLabel(ui.month) + ' 기록 없음'}</div>` +
          `</div>` +
          `<div class="item-btns">` +
          `<button class="iconbtn" type="button" data-act="site-edit" data-id="${esc(s.id)}" aria-label="${esc(s.name)} 수정">✏️</button>` +
          `<button class="iconbtn del" type="button" data-act="site-del" data-id="${esc(s.id)}" aria-label="${esc(s.name)} 삭제">🗑</button>` +
          `</div></div>`;
      }).join('');
      body.innerHTML =
        (state.sites.length ? rows : `<div class="card"><div class="empty"><span class="big">🏗</span>등록된 현장이 없습니다.<br>아래 <b>현장 추가</b>로 첫 현장을 등록하세요.</div></div>`) +
        `<button class="btn gold add-btn" type="button" data-act="site-add">＋ 현장 추가</button>`;
    } else {
      const rows = state.workers.map((w) => {
        const list = state.entries.filter((e) => e.workerId === w.id && ymOf(e.date) === ui.month);
        const sm = C.settle([w], list, {}).rows[0];
        return `<div class="item">` +
          `<div class="avatar">${esc(initialOf(w.name))}</div>` +
          `<div class="item-main">` +
          `<div class="item-head"><span class="item-name">${esc(w.name)}</span><span class="badge gray">${esc(w.role)}</span><span class="badge ${TAX_BADGE[w.taxType] || 'gray'}">${taxTypeLabel(w.taxType)}</span></div>` +
          `<div class="item-sub">기본 일당 <b style="color:#f1f5f9">${won(w.dailyWage)}</b> · 식대 ${won(w.meal)} · 교통 ${won(w.transport)}<br>${w.account ? '계좌 메모: ' + esc(w.account) + ' <span style="color:#64748b">(로컬 전용)</span>' : '계좌 메모 없음'}</div>` +
          `<div class="item-stats">${sm ? monthLabel(ui.month) + ' ' + fmtGongsu(sm.gongsu) + '공수 · 실수령 ' + won(sm.net) : monthLabel(ui.month) + ' 기록 없음'}</div>` +
          `</div>` +
          `<div class="item-btns">` +
          `<button class="iconbtn" type="button" data-act="worker-edit" data-id="${esc(w.id)}" aria-label="${esc(w.name)} 수정">✏️</button>` +
          `<button class="iconbtn del" type="button" data-act="worker-del" data-id="${esc(w.id)}" aria-label="${esc(w.name)} 삭제">🗑</button>` +
          `</div></div>`;
      }).join('');
      body.innerHTML =
        (state.workers.length ? rows : `<div class="card"><div class="empty"><span class="big">👷</span>등록된 팀원이 없습니다.<br>아래 <b>팀원 추가</b>로 첫 팀원을 등록하세요.</div></div>`) +
        `<button class="btn gold add-btn" type="button" data-act="worker-add">＋ 팀원 추가</button>`;
    }
  }

  /* ───────────────────────── 3. 자동 정산 ───────────────────────── */
  function renderSettle() {
    $('#settleMonthLabel').textContent = monthLabel(ui.month);
    const res = C.settleMonth(state, ui.month);
    const t = res.totals;

    $('#settleSummary').innerHTML =
      `<div class="sum-card"><div class="k">📅 총 공수</div><div class="v">${fmtGongsu(t.gongsu)}<em>공수</em></div><div class="s">${t.dayCount}일 · ${t.workerCount}명</div></div>` +
      `<div class="sum-card blue"><div class="k">💵 총 노임 (세전)</div><div class="v">${won(t.labor)}</div><div class="s">식대·교통비 +${wonShort(t.meal + t.transport)}</div></div>` +
      `<div class="sum-card"><div class="k">➖ 공제 (세금·가불)</div><div class="v">${won(t.tax + t.advance)}</div><div class="s">세금 ${wonShort(t.tax)} · 가불 ${wonShort(t.advance)}</div></div>` +
      `<div class="sum-card net"><div class="k">✅ 실수령 합계</div><div class="v">${won(t.net)}</div><div class="s">${t.settledCount ? '완료 ' + wonShort(t.settledNet) + ' · 미지급 ' + wonShort(t.unsettledNet) : '미지급 ' + wonShort(t.unsettledNet)}</div></div>`;

    renderSiteChart(res.sites);

    const box = $('#settleList');
    if (!res.rows.length) {
      box.innerHTML = `<div class="card"><div class="empty"><span class="big">💰</span>이 달에는 정산할 공수 기록이 없습니다.<br>공수 달력에서 날짜를 눌러 기록을 입력하세요.<div style="margin-top:12px"><button class="btn gold sm" type="button" data-act="nav" data-view="calendar">📅 공수 달력으로</button></div></div></div>`;
      return;
    }
    box.innerHTML = res.rows.map(personCardHtml).join('');
  }

  function renderSiteChart(sites) {
    const box = $('#siteChart');
    if (!sites.length) {
      box.innerHTML = `<div class="empty"><span class="big">📊</span>이 달에는 현장별 인건비 기록이 없습니다.</div>`;
      return;
    }
    const W = Math.max(270, Math.round(box.clientWidth || 320));
    const rowH = 46;
    const H = sites.length * rowH + 4;
    const max = Math.max.apply(null, sites.map((s) => s.total).concat([1]));
    let svg = `<svg class="site-chart" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="현장별 인건비 합계 막대 차트">`;
    sites.forEach((s, i) => {
      const y = i * rowH;
      const bw = Math.max(8, Math.min(W, (s.total / max) * W));
      const maxChars = Math.max(4, Math.floor((W - 118) / 11));
      const nm = s.name.length > maxChars ? s.name.slice(0, Math.max(1, maxChars - 1)) + '…' : s.name;
      svg += `<text x="0" y="${y + 13}" font-size="10.5" font-weight="700" fill="#e2e8f0">${esc(nm)}<tspan fill="#8ea0bd" font-weight="600"> · ${fmtGongsu(s.gongsu)}공수</tspan></text>`;
      svg += `<text x="${W}" y="${y + 13}" text-anchor="end" font-size="10.5" font-weight="800" fill="#f0b429">${won(s.total)}</text>`;
      svg += `<rect x="0" y="${y + 19}" width="${W}" height="13" rx="6.5" fill="#16233a"/>`;
      svg += `<rect x="0" y="${y + 19}" width="${bw.toFixed(1)}" height="13" rx="6.5" fill="${esc(s.color || '#f0b429')}"/>`;
      svg += `<rect x="0" y="${y + 19}" width="${bw.toFixed(1)}" height="5" rx="2.5" fill="#ffffff" opacity=".16"/>`;
    });
    svg += '</svg>';
    box.innerHTML = svg;
  }

  function taxFormula(row) {
    if (row.taxType === 'freelance') {
      return `세금 3.3% = 일당×공수 ${won(row.labor)} × 3.3% = ${won(row.tax)} (소득세 ${won(row.incomeTax)} + 지방소득세 ${won(row.localTax)})`;
    }
    if (row.taxType === 'daily') {
      if (row.tax <= 0) return '일용직 — 일급 150,000원 이하 · 세금 0원';
      return `일용직 세금 = (일급 − 150,000) × 2.7% × ${row.taxedDays}일 = ${won(row.tax)} (6% × (1−55%))`;
    }
    return '세전 — 세금 없음 · 실수령 = 노임 + 식대·교통비 − 가불금';
  }

  function personCardHtml(r) {
    const settledCls = r.settled ? ' done' : '';
    return `<div class="person-card${settledCls}">` +
      `<div class="pc-head">` +
      `<div class="avatar">${esc(initialOf(r.name))}</div>` +
      `<div class="pc-id">` +
      `<div class="pc-name">${esc(r.name)} <span class="badge gray">${esc(r.role)}</span> <span class="badge ${TAX_BADGE[r.taxType] || 'gray'}">${taxTypeLabel(r.taxType)}</span></div>` +
      `<div class="pc-meta">일당 ${won(r.dailyWage)} × ${fmtGongsu(r.gongsu)}공수 · ${r.days}일</div>` +
      `</div>` +
      `<button type="button" class="pay-toggle${settledCls}" data-act="settle-toggle" data-id="${esc(r.workerId)}" aria-pressed="${r.settled ? 'true' : 'false'}" title="눌러서 미지급 ↔ 지급완료 전환">${r.settled ? '✓ 지급완료' : '○ 미지급'}</button>` +
      `</div>` +
      `<div class="pc-nums">` +
      `<div class="pc-num"><div class="k">노임 (일당×공수)</div><div class="v">${won(r.labor)}</div></div>` +
      `<div class="pc-num"><div class="k">식대·교통비</div><div class="v">${won(r.meal + r.transport)}</div></div>` +
      `<div class="pc-num"><div class="k">가불금</div><div class="v${r.advance > 0 ? ' red' : ''}">${r.advance > 0 ? '-' + won(r.advance) : '0원'}</div></div>` +
      `<div class="pc-num"><div class="k">세금 (${taxTypeLabel(r.taxType)})</div><div class="v${r.tax > 0 ? ' red' : ''}">${r.tax > 0 ? '-' + won(r.tax) : '0원'}</div></div>` +
      `<div class="pc-num"><div class="k">총 지급액</div><div class="v">${won(r.grossPay)}</div></div>` +
      `<div class="pc-num"><div class="k">공수</div><div class="v gold">${fmtGongsu(r.gongsu)}공수</div></div>` +
      `</div>` +
      `<div class="pc-formula">${esc(taxFormula(r))}</div>` +
      `<div class="pc-net">` +
      `<div><div class="k">실수령액</div><div class="amount${settledCls}">${won(r.net)}</div></div>` +
      `<div class="pc-net-r"><button type="button" class="link-btn" data-act="slip-go" data-id="${esc(r.workerId)}">노임명세서 보기 →</button></div>` +
      `</div>` +
      `</div>`;
  }

  function toggleSettled(workerId) {
    const ym = ui.month;
    const w = workerById(workerId); if (!w) return;
    if (!state.settled[ym]) state.settled[ym] = {};
    if (state.settled[ym][workerId]) {
      delete state.settled[ym][workerId];
      toast(`${w.name} · ${monthLabel(ym)} 미지급으로 변경`);
    } else {
      state.settled[ym][workerId] = true;
      toast(`${w.name} · ${monthLabel(ym)} 지급완료로 표시`);
    }
    if (!Object.keys(state.settled[ym]).length) delete state.settled[ym];
    persist();
    renderAll();
  }

  /* ───────────────────────── 4. 노임명세서 · CSV ───────────────────────── */
  function renderSlip() {
    $('#slipMonthLabel').textContent = monthLabel(ui.month);
    const sel = $('#slipWorkerSel');
    const paper = $('#slipPaper');

    if (!state.workers.length) {
      sel.innerHTML = '<option value="">팀원 없음</option>';
      paper.innerHTML = `<div class="empty" style="color:#475569"><span class="big">📄</span>등록된 팀원이 없습니다.<br>현장·팀원 관리에서 팀원을 먼저 추가하세요.</div>`;
    } else {
      if (!state.workers.some((w) => w.id === ui.slipWorkerId)) ui.slipWorkerId = defaultWorkerForMonth(ui.month);
      sel.innerHTML = state.workers.map((w) =>
        `<option value="${esc(w.id)}">${esc(w.name)} · ${esc(w.role)} (${taxTypeLabel(w.taxType)})</option>`).join('');
      sel.value = ui.slipWorkerId;
      const data = C.slipForWorker(state, ui.month, ui.slipWorkerId);
      paper.innerHTML = slipHtml(data);
    }

    // CSV 셀렉트
    const csvSite = $('#csvSiteSel');
    csvSite.innerHTML = '<option value="all">전체 현장</option>' +
      state.sites.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    if (ui.csvSiteId !== 'all' && !state.sites.some((s) => s.id === ui.csvSiteId)) ui.csvSiteId = 'all';
    csvSite.value = ui.csvSiteId;

    const csvWorker = $('#csvWorkerSel');
    if (state.workers.length) {
      if (!state.workers.some((w) => w.id === ui.csvWorkerId)) ui.csvWorkerId = defaultWorkerForMonth(ui.month);
      csvWorker.innerHTML = state.workers.map((w) =>
        `<option value="${esc(w.id)}">${esc(w.name)} · ${esc(w.role)}</option>`).join('');
      csvWorker.value = ui.csvWorkerId;
    } else {
      csvWorker.innerHTML = '<option value="">팀원 없음</option>';
    }
  }

  function taxDetailShort(r) {
    if (r.taxType === 'freelance') return `소득세 3% ${fmtN(r.incomeTax)} + 지방소득세 0.3% ${fmtN(r.localTax)}`;
    if (r.taxType === 'daily') return r.tax > 0 ? `(일급−150,000)×2.7% × ${r.taxedDays}일` : '일급 150,000원 이하 · 0원';
    return '세전 · 세금 없음';
  }

  function slipHtml(d) {
    if (!d || !d.worker) return '';
    const w = d.worker;
    const p = ui.month.split('-').map(Number);
    const y = p[0], m = p[1];
    const dim = daysInMonth(ui.month);
    const period = `${y}.${pad2(m)}.01 ~ ${y}.${pad2(m)}.${pad2(dim)}`;
    const r = d.row;

    const head = `<div class="sp-kicker">DAON GONGSU · 노임명세서</div>` +
      `<h1>노임명세서</h1>` +
      `<div class="sp-period">${y}년 ${m}월분 · ${esc(w.name)} (${esc(w.role)} · ${taxTypeLabel(w.taxType)})</div>`;

    const info = `<div class="sp-info">` +
      `<div class="row"><span class="k">성명</span><span class="v">${esc(w.name)}</span></div>` +
      `<div class="row"><span class="k">구분</span><span class="v">${esc(w.role)} · ${taxTypeLabel(w.taxType)}</span></div>` +
      `<div class="row"><span class="k">지급기간</span><span class="v">${period} (${dim}일간)</span></div>` +
      `<div class="row"><span class="k">계좌 메모</span><span class="v">${w.account ? esc(w.account) : '-'}</span></div>` +
      `</div>`;

    if (!r) {
      return head + info +
        `<p style="text-align:center;font-size:12px;color:#64748b;padding:28px 0">이 달에는 ${esc(w.name)}님의 공수 기록이 없습니다.</p>` +
        `<div class="sp-foot">참고용 자동 계산 · 실제 신고·정산은 세무사/국세청 확인 필요 · 100% 내 기기에서만 처리</div>`;
    }

    const shown = d.entries.filter((e) => (Number(e.gongsu) || 0) > 0 || (Number(e.meal) || 0) > 0 || (Number(e.transport) || 0) > 0 || (Number(e.advance) || 0) > 0);
    const rows = shown.map((e) => {
      const site = d.siteName(e.siteId);
      const g = Number(e.gongsu) || 0;
      const labor = C.laborOf(e, w);
      const bits = [];
      const memoStr = e.memo || '';
      if (memoStr) bits.push(memoStr);
      if (e.night && !memoStr.includes('야간')) bits.push('야간');
      if (e.holiday && !memoStr.includes('특근')) bits.push('특근');
      if (Number(e.advance) > 0) bits.push('가불 ' + fmtN(e.advance));
      return `<tr>` +
        `<td>${mmdd(e.date)}</td>` +
        `<td class="l">${esc(site)}</td>` +
        `<td class="r">${fmtGongsu(g)}</td>` +
        `<td class="r">${fmtN(labor)}</td>` +
        `<td class="l">${esc(bits.join(' · ') || '-')}</td>` +
        `</tr>`;
    }).join('');

    const table = `<table class="sp-table">` +
      `<colgroup><col class="c-date"><col class="c-site"><col class="c-g"><col class="c-pay"><col class="c-etc"></colgroup>` +
      `<thead><tr><th>일자</th><th class="l">현장</th><th class="r">공수</th><th class="r">노임(원)</th><th class="l">비고</th></tr></thead>` +
      `<tbody>${rows}</tbody></table>`;

    const sum = `<div class="sp-sum">` +
      `<div class="row"><span class="k">노임 합계 <small>일당 ${fmtN(w.dailyWage)}원 × ${fmtGongsu(r.gongsu)}공수</small></span><span class="v">${wonComma(r.labor)}</span></div>` +
      `<div class="row"><span class="k">식대</span><span class="v">${wonComma(r.meal)}</span></div>` +
      `<div class="row"><span class="k">교통비</span><span class="v">${wonComma(r.transport)}</span></div>` +
      `<div class="row"><span class="k">지급 합계 <small>노임 + 식대 + 교통비</small></span><span class="v">${wonComma(r.grossPay)}</span></div>` +
      `<div class="row ded"><span class="k">가불금 공제</span><span class="v">${r.advance > 0 ? '−' + wonComma(r.advance) : '0원'}</span></div>` +
      `<div class="row ded"><span class="k">${r.taxType === 'gross' ? '세금 <small>세전 · 세금 없음</small>' : '세금 (' + taxTypeLabel(r.taxType) + ') <small>' + esc(taxDetailShort(r)) + '</small>'}</span><span class="v">${r.tax > 0 ? '−' + wonComma(r.tax) : '0원'}</span></div>` +
      `<div class="row net"><span class="k">실수령액</span><span class="v">${wonComma(r.net)}</span></div>` +
      `</div>`;

    const today = S.todayStr();
    const tp = today.split('-').map(Number);
    const sign = `<div class="sp-sign">` +
      `<div>발급일: ${tp[0]}. ${pad2(tp[1])}. ${pad2(tp[2])}. · 정산상태: ${r.settled ? '지급완료' : '미지급'}</div>` +
      `<div class="line">수령인 (서명)</div>` +
      `</div>`;

    const note = `<div class="sp-note">※ 세액은 2026년 기준 세법 일반 공식을 적용한 참고용 자동 계산입니다(10원 미만 절사). 일용직의 지방소득세·소액부징수, 비과세 수당은 반영하지 않았습니다. 실제 원천징수·신고·정산은 세무사 또는 국세청 확인이 필요합니다.</div>`;
    const foot = `<div class="sp-foot">본 명세서는 다온공수에서 기기 내 기록으로 자동 생성한 참고용 문서입니다 · 100% 내 기기에서만 처리</div>`;

    return head + info + table + sum + note + sign + foot;
  }

  function kakaoText(d) {
    const w = d.worker, r = d.row;
    const p = ui.month.split('-').map(Number);
    const dim = daysInMonth(ui.month);
    const lines = [];
    lines.push(`📄 노임명세서 — ${p[0]}년 ${p[1]}월`);
    lines.push(`성명: ${w.name} (${w.role}) · ${taxTypeLabel(w.taxType)}`);
    lines.push(`기간: ${p[0]}.${pad2(p[1])}.01 ~ ${p[0]}.${pad2(p[1])}.${pad2(dim)}`);
    lines.push('');
    lines.push('[작업 내역]');
    const shown = d.entries.filter((e) => (Number(e.gongsu) || 0) > 0 || (Number(e.meal) || 0) > 0 || (Number(e.transport) || 0) > 0 || (Number(e.advance) || 0) > 0);
    shown.forEach((e) => {
      const g = Number(e.gongsu) || 0;
      const labor = C.laborOf(e, w);
      const bits = [];
      const memoStr = e.memo || '';
      if (memoStr) bits.push(memoStr);
      if (e.night && !memoStr.includes('야간')) bits.push('야간');
      if (e.holiday && !memoStr.includes('특근')) bits.push('특근');
      lines.push(`· ${shortDate(e.date)} (${dowOf(e.date)}) ${d.siteName(e.siteId)} · ${fmtGongsu(g)}공수 · ${fmtN(labor)}원${bits.length ? ' · ' + bits.join(' ') : ''}`);
    });
    lines.push('');
    lines.push('[정산]');
    lines.push(`· 노임 합계 (${fmtN(w.dailyWage)}원 × ${fmtGongsu(r.gongsu)}공수): ${wonComma(r.labor)}`);
    lines.push(`· 식대: ${wonComma(r.meal)}`);
    lines.push(`· 교통비: ${wonComma(r.transport)}`);
    lines.push(`· 가불금: ${r.advance > 0 ? '-' + wonComma(r.advance) : '0원'}`);
    lines.push(`· 세금 (${taxTypeLabel(r.taxType)}): ${r.tax > 0 ? '-' + wonComma(r.tax) : '0원'}`);
    lines.push(`· 실수령액: ${wonComma(r.net)}`);
    lines.push('');
    lines.push('※ 참고용 자동 계산 · 실제 신고·정산은 세무사/국세청 확인 필요');
    return lines.join('\n');
  }

  async function copyKakao() {
    const d = C.slipForWorker(state, ui.month, ui.slipWorkerId);
    if (!d || !d.row) return toast('복사할 공수 기록이 없습니다');
    const text = kakaoText(d);
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (err) { ok = false; }
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
    }
    toast(ok ? '카톡용 노임명세서를 복사했습니다' : '복사 실패 — 화면의 명세서를 길게 눌러 복사하세요');
  }

  function csvCell(v) {
    const s = String(v == null ? '' : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function sanitizeFile(name) {
    return String(name || '다운로드').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || '다운로드';
  }
  function downloadBlob(filename, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(() => { try { a.remove(); } catch (e) {} URL.revokeObjectURL(url); }, 900);
  }

  /** CSV 행별 세금을 정산 합계와 똑같이 배분 (비례 배분 + 마지막 행 보정) */
  function allocateEntryTaxes(entries) {
    const map = new Map();
    const wmap = new Map(state.workers.map((w) => [w.id, w]));
    const byWorker = new Map();
    entries.forEach((e) => {
      if (!byWorker.has(e.workerId)) byWorker.set(e.workerId, []);
      byWorker.get(e.workerId).push(e);
    });
    byWorker.forEach((list, wid) => {
      const w = wmap.get(wid); if (!w) return;
      if (w.taxType === 'gross') { list.forEach((e) => map.set(e.id, 0)); return; }
      if (w.taxType === 'freelance') {
        const total = C.taxBreakdown(w, list).tax;
        const totalLabor = list.reduce((s, e) => s + C.laborOf(e, w), 0);
        let assigned = 0;
        list.forEach((e, i) => {
          let t;
          if (i === list.length - 1) t = total - assigned;
          else { t = Math.floor((total * C.laborOf(e, w)) / (totalLabor || 1) / 10) * 10; assigned += t; }
          map.set(e.id, Math.max(0, t));
        });
        return;
      }
      // daily: 같은 날짜끼리 묶어 일급 기준 세금을 비례 배분
      const byDate = new Map();
      list.forEach((e) => {
        if (!byDate.has(e.date)) byDate.set(e.date, []);
        byDate.get(e.date).push(e);
      });
      byDate.forEach((dayList) => {
        const totalLabor = dayList.reduce((s, e) => s + C.laborOf(e, w), 0);
        const total = C.floor10(Math.max(0, totalLabor - C.DAILY_DEDUCTION) * C.DAILY_RATE);
        let assigned = 0;
        dayList.forEach((e, i) => {
          let t;
          if (i === dayList.length - 1) t = total - assigned;
          else { t = Math.floor((total * C.laborOf(e, w)) / (totalLabor || 1) / 10) * 10; assigned += t; }
          map.set(e.id, Math.max(0, t));
        });
      });
    });
    return map;
  }

  function downloadCsv(scope) {
    const ym = ui.month;
    let entries = state.entries.filter((e) => ymOf(e.date) === ym);
    let label = '전체';
    let workerId = null;

    if (scope === 'site') {
      const sid = ui.csvSiteId;
      if (!sid || sid === 'all' || !siteById(sid)) return toast('CSV로 받을 현장을 선택하세요');
      entries = entries.filter((e) => e.siteId === sid);
      label = (siteById(sid) || {}).name || '현장';
    } else if (scope === 'worker') {
      const wid = ui.csvWorkerId;
      if (!wid || !workerById(wid)) return toast('CSV로 받을 작업자를 선택하세요');
      entries = entries.filter((e) => e.workerId === wid);
      workerId = wid;
      label = (workerById(wid) || {}).name || '개인';
    }

    if (!entries.length) return toast('이 달에는 내보낼 공수 기록이 없습니다');

    entries = entries.slice().sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (a.siteId !== b.siteId) return a.siteId < b.siteId ? -1 : 1;
      const wa = workerById(a.workerId), wb = workerById(b.workerId);
      const na = wa ? wa.name : '', nb = wb ? wb.name : '';
      return na < nb ? -1 : na > nb ? 1 : 0;
    });

    const taxMap = allocateEntryTaxes(entries);
    const header = ['일자', '현장', '작업자', '역할', '정산유형', '공수', '일당', '노임', '식대', '교통비', '가불금', '세금', '실수령', '메모'];
    const lines = [header.map(csvCell).join(',')];

    entries.forEach((e) => {
      const w = workerById(e.workerId), s = siteById(e.siteId);
      if (!w || !s) return;
      const labor = C.laborOf(e, w);
      const tax = taxMap.get(e.id) || 0;
      const meal = Number(e.meal) || 0, transport = Number(e.transport) || 0, advance = Number(e.advance) || 0;
      const net = labor + meal + transport - advance - tax;
      const memoBase = e.memo || '';
      const memo = [memoBase, (e.night && !memoBase.includes('야간')) ? '야간' : '', (e.holiday && !memoBase.includes('특근')) ? '특근' : ''].filter(Boolean).join(' / ');
      lines.push([e.date, s.name, w.name, w.role, taxTypeLabel(w.taxType), e.gongsu, w.dailyWage, labor, meal, transport, advance, tax, net, memo].map(csvCell).join(','));
    });

    const settledMap = state.settled[ym] || {};
    const subsetWorkers = workerId ? state.workers.filter((w) => w.id === workerId) : state.workers;
    const sub = C.settle(subsetWorkers, entries, settledMap).totals;
    lines.push(['합계', '', '', '', '', sub.gongsu, '', sub.labor, sub.meal, sub.transport, sub.advance, sub.tax, sub.net, `${entries.length}건`].map(csvCell).join(','));

    const csv = '\ufeff' + lines.join('\r\n') + '\r\n';
    const filename = `다온공수_${ym}_${sanitizeFile(label)}.csv`;
    downloadBlob(filename, new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    toast(`CSV 저장: ${filename} (${entries.length}건)`);
  }

  /* ───────────────────────── 5. 백업·설정 ───────────────────────── */
  function renderSettings() {
    const saved = state.updatedAt ? new Date(state.updatedAt) : null;
    $('#settingsBody').innerHTML =
      `<div class="card set-card">` +
      `<h2>💾 데이터 백업 · 복원</h2>` +
      `<p>현장·팀원·공수 기록·지급완료 상태를 JSON 파일 하나로 내보내고, 다른 기기나 브라우저에서 그대로 불러올 수 있습니다. 파일은 이 기기에서만 만들어지며 어디로도 전송되지 않습니다.</p>` +
      `<div class="btn-row">` +
      `<button class="btn gold" type="button" data-act="export-json">⬇ JSON 내보내기</button>` +
      `<button class="btn" type="button" data-act="import-json">⬆ JSON 불러오기</button>` +
      `</div>` +
      `<input type="file" id="importFile" accept="application/json,.json" hidden>` +
      `<div class="kv-list">` +
      `<div class="kv"><span class="k">현장</span><span class="v">${state.sites.length}곳</span></div>` +
      `<div class="kv"><span class="k">팀원</span><span class="v">${state.workers.length}명</span></div>` +
      `<div class="kv"><span class="k">공수 기록</span><span class="v">${state.entries.length}건</span></div>` +
      `<div class="kv"><span class="k">마지막 저장</span><span class="v">${saved ? saved.toLocaleString('ko-KR') : '-'}</span></div>` +
      `</div>` +
      `</div>` +

      `<div class="card set-card">` +
      `<h2>🔄 데모 · 초기화</h2>` +
      `<p>데모 데이터는 <b>광주 첨단 아파트 환기공사 · 수완지구 에어컨 설치</b> 2곳과 팀원 4명(세전·3.3%·일용직), 이번 달 공수 기록 샘플을 불러옵니다.</p>` +
      `<div class="btn-row">` +
      `<button class="btn" type="button" data-act="demo-load">🔄 데모 데이터 불러오기</button>` +
      `<button class="btn danger" type="button" data-act="reset-all">🗑 전체 초기화</button>` +
      `</div>` +
      `</div>` +

      `<div class="card set-card">` +
      `<h2>🧮 세율 · 계산 안내 (2026년 기준)</h2>` +
      `<div class="tax-list">` +
      `<div class="tax-item"><div class="t"><span class="badge gray">세전</span> 세금 없음</div><div class="f">실수령 = 일당×공수 + 식대 + 교통비 − 가불금</div></div>` +
      `<div class="tax-item"><div class="t"><span class="badge blue">3.3%</span> 사업소득 (프리랜서 · 용역)</div><div class="f">일당×공수 × 3.3% = 소득세 3% + 지방소득세 0.3%</div><div class="e">예: 일당 200,000원 × 1공수 → 세금 6,600원</div></div>` +
      `<div class="tax-item"><div class="t"><span class="badge purple">일용직</span> 일용근로소득 원천징수</div><div class="f">(일급 − 150,000원) × 2.7% (= 6% × (1 − 55%)) · 하루 단위 계산 후 합산</div><div class="e">예: 일당 200,000원 × 1공수 → (200,000 − 150,000) × 2.7% = 1,350원</div></div>` +
      `</div>` +
      `<div class="note-box"><b>참고용 자동 계산 · 실제 신고·정산은 세무사/국세청 확인 필요.</b><br>세액은 10원 미만 절사로 반영했습니다. 일용직의 지방소득세(소득세의 10%)와 1천 원 미만 소액부징수는 계산에 포함하지 않아 실제 원천징수액과 차이가 있을 수 있습니다. 식대·교통비 등 비과세 수당은 세금 계산에서 제외했습니다.</div>` +
      `</div>` +

      `<div class="card set-card">` +
      `<h2>🔒 저장 방식 · 개인정보</h2>` +
      `<p>모든 기록은 이 브라우저의 <b>localStorage</b>에만 저장됩니다. 로그인·회원가입 없음, 광고·분석 도구 없음, 외부 서버 전송 <b>0건</b>, 완전 무료. 브라우저의 사이트 데이터를 삭제하면 기록도 사라지므로 가끔 JSON 백업을 받아 두세요.<br><a href="./privacy.html" target="_blank" rel="noopener">개인정보처리방침 보기 →</a></p>` +
      `</div>` +

      `<div class="card set-card">` +
      `<h2>ℹ️ 앱 정보</h2>` +
      `<div class="kv-list">` +
      `<div class="kv"><span class="k">앱</span><span class="v">다온공수 v1.0</span></div>` +
      `<div class="kv"><span class="k">제공</span><span class="v">다온소프트</span></div>` +
      `<div class="kv"><span class="k">설치</span><span class="v">브라우저 메뉴 → 홈 화면에 추가 (PWA)</span></div>` +
      `<div class="kv"><span class="k">데이터</span><span class="v">100% 로컬 · 오프라인 지원</span></div>` +
      `</div>` +
      `</div>`;
  }

  function exportJson() {
    const payload = Object.assign({}, state, { app: '다온공수', exportedAt: new Date().toISOString() });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const name = `다온공수_백업_${S.todayStr()}.json`;
    downloadBlob(name, blob);
    toast(`JSON 백업 저장: ${name}`);
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = JSON.parse(String(reader.result || ''));
        const next = S.normalize(raw);
        if (!next) { toast('다온공수 백업 JSON 형식이 아닙니다'); return; }
        const msg = `백업을 불러오면 현재 데이터가 덮어써집니다.\n현장 ${next.sites.length}곳 · 팀원 ${next.workers.length}명 · 공수 ${next.entries.length}건\n불러올까요?`;
        if (!window.confirm(msg)) return;
        state = next;
        ui.siteFilter = 'all'; ui.workerFilter = 'all';
        ui.slipWorkerId = null; ui.csvWorkerId = null; ui.csvSiteId = 'all';
        ui.month = S.monthStr(new Date());
        persist(); ensureSelections(); renderAll();
        toast(`백업을 불러왔습니다 (공수 ${next.entries.length}건)`);
      } catch (err) {
        toast('JSON을 읽지 못했습니다 — 파일을 확인하세요');
      } finally {
        const f = $('#importFile'); if (f) f.value = '';
      }
    };
    reader.onerror = () => toast('파일을 읽지 못했습니다');
    reader.readAsText(file, 'utf-8');
  }

  function loadDemo() {
    if (state.sites.length || state.workers.length || state.entries.length) {
      if (!window.confirm('데모 데이터를 불러오면 지금 기록이 모두 데모 샘플로 바뀝니다.\n계속할까요?')) return;
    }
    state = S.buildDemo(new Date());
    ui.month = S.monthStr(new Date());
    ui.siteFilter = 'all'; ui.workerFilter = 'all';
    ui.slipWorkerId = null; ui.csvWorkerId = null; ui.csvSiteId = 'all';
    persist(); ensureSelections(); renderAll();
    toast('데모 데이터를 불러왔습니다');
  }

  function resetAll() {
    if (!window.confirm('정말 전체 초기화할까요?\n현장·팀원·공수 기록·지급완료 상태가 모두 삭제됩니다. (되돌릴 수 없음)\nJSON 백업을 먼저 받아 두세요.')) return;
    state = S.emptyState();
    ui.siteFilter = 'all'; ui.workerFilter = 'all';
    ui.slipWorkerId = null; ui.csvWorkerId = null; ui.csvSiteId = 'all';
    persist(); ensureSelections(); renderAll();
    toast('전체 초기화했습니다');
  }

  /* ───────────────────────── 모달 공통 ───────────────────────── */
  function openModalRoot() {
    const root = $('#modalRoot');
    root.classList.add('open');
    document.body.classList.add('modal-open');
  }
  function closeModal() {
    ui.modal = null;
    const root = $('#modalRoot');
    root.classList.remove('open');
    root.innerHTML = '';
    document.body.classList.remove('modal-open');
  }
  function renderModal() {
    const root = $('#modalRoot');
    if (!ui.modal) { closeModal(); return; }
    const prevScroll = root.querySelector('.sheet') ? root.querySelector('.sheet').scrollTop : 0;
    openModalRoot();
    if (ui.modal.type === 'entry') root.innerHTML = entryModalHtml(ui.modal);
    else if (ui.modal.type === 'site') root.innerHTML = siteModalHtml(ui.modal);
    else if (ui.modal.type === 'worker') root.innerHTML = workerModalHtml(ui.modal);
    const sheet = root.querySelector('.sheet');
    if (sheet && prevScroll) sheet.scrollTop = prevScroll;
  }

  /* ───────────────────────── 공수 입력 모달 ───────────────────────── */
  function openEntryModal(date, editingId) {
    if (!state.sites.length || !state.workers.length) {
      toast('현장과 팀원을 먼저 등록하세요');
      setView('manage');
      return;
    }
    const existing = editingId ? state.entries.find((e) => e.id === editingId) : null;
    const defSite = existing
      ? existing.siteId
      : (state.sites.some((s) => s.id === ui.siteFilter) ? ui.siteFilter : state.sites[0].id);
    const defWorker = existing
      ? existing.workerId
      : (state.workers.some((w) => w.id === ui.workerFilter) ? ui.workerFilter : state.workers[0].id);
    const w = workerById(defWorker) || state.workers[0];
    const form = existing ? {
      siteId: existing.siteId, workerId: existing.workerId, gongsu: Number(existing.gongsu) || 0,
      night: !!existing.night, holiday: !!existing.holiday,
      meal: Number(existing.meal) || 0, transport: Number(existing.transport) || 0,
      advance: Number(existing.advance) || 0, memo: existing.memo || ''
    } : {
      siteId: defSite, workerId: defWorker, gongsu: 1, night: false, holiday: false,
      meal: w.meal || 0, transport: w.transport || 0, advance: 0, memo: ''
    };
    ui.modal = { type: 'entry', date, editingId: editingId || null, form, showEntries: false };
    renderModal();
  }

  const CHIP_META = { '0.5': '반공수', '1': '하루', '1.5': '하루반', '2': '두공수', '0': '0' };

  function dayEntryHtml(e, editingId) {
    const w = workerById(e.workerId), s = siteById(e.siteId);
    if (!w || !s) return '';
    const g = Number(e.gongsu) || 0;
    const labor = C.laborOf(e, w);
    const badges = [];
    if (e.night) badges.push('<span class="badge gold">야간</span>');
    if (e.holiday) badges.push('<span class="badge gold">특근</span>');
    if (editingId === e.id) badges.push('<span class="badge green">편집 중</span>');
    return `<div class="day-entry">` +
      `<div class="de-main">` +
      `<div class="de-t">${esc(w.name)} <span class="badge ${TAX_BADGE[w.taxType] || 'gray'}">${taxTypeLabel(w.taxType)}</span>${badges.join('')}<span class="de-g">${g > 0 ? fmtGongsu(g) + '공수' : '휴무'}</span></div>` +
      `<div class="de-s"><i style="display:inline-block;width:6px;height:6px;border-radius:50%;background:${esc(s.color || '#f0b429')};margin-right:3px"></i>${esc(s.name)}${e.memo ? ' · ' + esc(e.memo) : ''}</div>` +
      `</div>` +
      `<div class="de-r">` +
      `<div class="de-amt">${g > 0 ? won(labor) : '0원'}</div>` +
      `<div class="de-btns">` +
      `<button class="mini-btn" type="button" data-act="day-entry-edit" data-id="${esc(e.id)}">수정</button>` +
      `<button class="mini-btn del" type="button" data-act="day-entry-del" data-id="${esc(e.id)}">삭제</button>` +
      `</div></div></div>`;
  }

  function entryPreview(form, date) {
    const w = workerById(form.workerId) || state.workers[0];
    const g = Math.max(0, Number(form.gongsu) || 0);
    const labor = w ? Math.round(g * (Number(w.dailyWage) || 0)) : 0;
    const meal = Math.max(0, Math.round(parseNum(form.meal)));
    const transport = Math.max(0, Math.round(parseNum(form.transport)));
    const advance = Math.max(0, Math.round(parseNum(form.advance)));
    let tax = 0, note = '';
    if (w) {
      const tb = C.taxBreakdown(w, [{ date, gongsu: g }]);
      tax = tb.tax;
      if (w.taxType === 'freelance') {
        note = `3.3% 사업소득: 일당×공수 ${won(labor)} × 3.3% = ${won(tax)} (소득세 3% + 지방소득세 0.3% · 10원 미만 절사)`;
      } else if (w.taxType === 'daily') {
        note = labor > C.DAILY_DEDUCTION
          ? `일용직: (일급 ${won(labor)} − 150,000) × 2.7% = ${won(tax)} (6% × (1−55%) · 하루 단위)`
          : `일용직: 일급 ${won(labor)} ≤ 150,000 → 세금 0원`;
      } else {
        note = '세전 — 세금 없음 · 실수령 = 노임 + 식대·교통비 − 가불금';
      }
    }
    const net = labor + meal + transport - advance - tax;
    return { labor, tax, net, note };
  }
  function entryPreviewHtml(form, date) {
    const p = entryPreview(form, date);
    return `<div class="prev-item"><div class="k">노임 (일당×공수)</div><div class="v">${won(p.labor)}</div></div>` +
      `<div class="prev-item"><div class="k">세금</div><div class="v${p.tax > 0 ? ' red' : ''}">${p.tax > 0 ? '-' + won(p.tax) : '0원'}</div></div>` +
      `<div class="prev-item"><div class="k">예상 실수령</div><div class="v gold">${won(p.net)}</div></div>`;
  }
  function updateEntryPreview() {
    if (!ui.modal || ui.modal.type !== 'entry') return;
    const box = $('#entryPreview'); if (!box) return;
    box.innerHTML = entryPreviewHtml(ui.modal.form, ui.modal.date);
    const note = $('#entryPreviewNote');
    if (note) note.textContent = entryPreview(ui.modal.form, ui.modal.date).note + ' · 참고용 자동 계산';
  }

  function entryModalHtml(m) {
    const f = m.form;
    const allDay = state.entries.filter((e) => e.date === m.date);
    const dayEntries = m.showEntries ? allDay : allDay.slice(0, 2);
    const moreDay = allDay.length - dayEntries.length;
    const g = Number(f.gongsu) || 0;
    const chips = [0.5, 1, 1.5, 2, 0].map((v) => {
      const label = v === 0 ? '휴무' : String(v);
      return `<button type="button" class="chip${g === v ? ' on' : ''}" data-act="chip-gongsu" data-v="${v}" aria-pressed="${g === v ? 'true' : 'false'}"><span>${label}</span><span class="sub">${CHIP_META[String(v)]}</span></button>`;
    }).join('');

    const siteOpts = state.sites.map((s) =>
      `<option value="${esc(s.id)}"${f.siteId === s.id ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
    const workerOpts = state.workers.map((w) =>
      `<option value="${esc(w.id)}"${f.workerId === w.id ? ' selected' : ''}>${esc(w.name)} · ${esc(w.role)} · ${won(w.dailyWage)} (${taxTypeLabel(w.taxType)})</option>`).join('');

    const dayList = allDay.length
      ? `<div class="day-entries-title">이 날의 기록 ${allDay.length}건` +
        (allDay.length > 2 ? `<button class="mini-btn" type="button" data-act="toggle-day-entries">${m.showEntries ? '접기' : '더 보기 +' + moreDay}</button>` : '') +
        `</div><div class="day-entries">${dayEntries.map((e) => dayEntryHtml(e, m.editingId)).join('')}</div>`
      : '';

    return `<div class="modal-backdrop" data-act="modal-close"></div>` +
      `<div class="sheet" role="dialog" aria-modal="true" aria-label="공수 입력">` +
      `<div class="sheet-grip"></div>` +
      `<div class="sheet-head">` +
      `<div class="sheet-title">${dateLabel(m.date)}<small>${m.editingId ? '공수 기록 수정' : '공수 입력'} · 원터치로 공수를 고르고 저장하세요</small></div>` +
      `<button class="close-x" type="button" data-act="modal-close" aria-label="닫기">✕</button>` +
      `</div>` +
      dayList +
      `<form id="entryForm" autocomplete="off" novalidate>` +
      `<div class="field"><div class="f-label"><span>현장</span></div><select class="inp" id="entrySite" aria-label="현장">${siteOpts}</select></div>` +
      `<div class="field"><div class="f-label"><span>작업자</span><small>정산 유형·일당은 팀원 관리에서 변경</small></div><select class="inp" id="entryWorker" aria-label="작업자">${workerOpts}</select></div>` +
      `<div class="field"><div class="f-label"><span>공수 (원터치)</span><small>0.5 · 1 · 1.5 · 2 · 휴무(0)</small></div><div class="chips" role="group" aria-label="공수 선택">${chips}</div></div>` +
      `<div class="field"><div class="tog-row">` +
      `<button type="button" class="tog${f.night ? ' on' : ''}" data-act="tog-night" aria-pressed="${f.night ? 'true' : 'false'}">🌙 야간</button>` +
      `<button type="button" class="tog${f.holiday ? ' on' : ''}" data-act="tog-holiday" aria-pressed="${f.holiday ? 'true' : 'false'}">🔥 특근</button>` +
      `<span class="hint" style="align-self:center">표시용 배지</span>` +
      `</div></div>` +
      `<div class="field num-row">` +
      `<div class="num-field"><div class="f-label"><span>식대</span></div><input class="inp" id="entryMeal" type="text" inputmode="numeric" value="${esc(f.meal)}" aria-label="식대"></div>` +
      `<div class="num-field"><div class="f-label"><span>교통비</span></div><input class="inp" id="entryTransport" type="text" inputmode="numeric" value="${esc(f.transport)}" aria-label="교통비"></div>` +
      `<div class="num-field"><div class="f-label"><span>가불금</span></div><input class="inp" id="entryAdvance" type="text" inputmode="numeric" value="${esc(f.advance)}" aria-label="가불금"></div>` +
      `</div>` +
      `<div class="field"><div class="f-label"><span>메모</span><small>야간 · 특근 · 현장 메모</small></div>` +
      `<input class="inp" id="entryMemo" type="text" maxlength="200" placeholder="예: 야간 마무리 · 자재 대기 · 특근" value="${esc(f.memo)}"></div>` +
      `<div class="preview-box">` +
      `<div class="preview-grid" id="entryPreview">${entryPreviewHtml(f, m.date)}</div>` +
      `<div class="prev-note" id="entryPreviewNote">${esc(entryPreview(f, m.date).note)} · 참고용 자동 계산</div>` +
      `</div>` +
      `<div class="sheet-actions">` +
      (m.editingId ? `<button type="button" class="btn danger" data-act="delete-editing" aria-label="이 기록 삭제">🗑</button>` : '') +
      `<button type="button" class="btn ghost" data-act="modal-close">취소</button>` +
      `<button type="submit" class="btn gold" id="entrySaveBtn">저장</button>` +
      `</div>` +
      `</form>` +
      `</div>`;
  }

  function setGongsu(v) {
    if (!ui.modal || ui.modal.type !== 'entry') return;
    const f = ui.modal.form;
    f.gongsu = v;
    if (v === 0) { f.meal = 0; f.transport = 0; f.advance = 0; }
    renderModal();
  }

  function saveEntryForm() {
    const m = ui.modal;
    if (!m || m.type !== 'entry') return;
    const f = m.form;
    const site = siteById(f.siteId), worker = workerById(f.workerId);
    if (!site) return toast('현장을 선택하세요');
    if (!worker) return toast('작업자를 선택하세요');

    const gongsu = Math.max(0, Math.round((Number(f.gongsu) || 0) * 100) / 100);
    const data = {
      date: m.date, siteId: f.siteId, workerId: f.workerId, gongsu,
      night: !!f.night, holiday: !!f.holiday,
      meal: Math.max(0, Math.round(parseNum(f.meal))),
      transport: Math.max(0, Math.round(parseNum(f.transport))),
      advance: Math.max(0, Math.round(parseNum(f.advance))),
      memo: String(f.memo || '').trim().slice(0, 200)
    };

    if (m.editingId) {
      const idx = state.entries.findIndex((e) => e.id === m.editingId);
      if (idx >= 0) {
        state.entries[idx] = Object.assign({}, state.entries[idx], data, { id: m.editingId });
        toast('공수 기록을 수정했습니다');
      }
    } else {
      const dup = state.entries.find((e) => e.date === data.date && e.siteId === data.siteId && e.workerId === data.workerId);
      if (dup) {
        Object.assign(dup, data);
        toast('같은 날 기존 기록을 업데이트했습니다');
      } else {
        state.entries.push(Object.assign({ id: S.uid('e') }, data));
        toast('공수를 저장했습니다');
      }
    }
    persist();
    ui.month = ymOf(m.date);
    closeModal();
    renderAll();
  }

  function deleteEntry(id) {
    const e = state.entries.find((x) => x.id === id);
    if (!e) return;
    const w = workerById(e.workerId);
    const msg = `${shortDate(e.date)} ${w ? w.name : ''} 공수 기록을 삭제할까요?`;
    if (!window.confirm(msg)) return;
    const date = e.date;
    state.entries = state.entries.filter((x) => x.id !== id);
    persist();
    if (ui.modal && ui.modal.type === 'entry' && ui.modal.date === date) {
      if (ui.modal.editingId === id) openEntryModal(date);
      else renderModal();
    }
    renderAll();
    toast('삭제했습니다');
  }

  /* ───────────────────────── 현장 모달 ───────────────────────── */
  function openSiteModal(id) {
    const ex = id ? siteById(id) : null;
    ui.modal = {
      type: 'site', editingId: id || null,
      form: ex ? { name: ex.name, note: ex.note || '', color: ex.color || '#f0b429' }
        : { name: '', note: '', color: S.COLORS[state.sites.length % S.COLORS.length] }
    };
    renderModal();
  }
  function siteModalHtml(m) {
    const f = m.form;
    const sw = S.COLORS.map((c) =>
      `<button type="button" class="swatch${f.color === c ? ' on' : ''}" style="background:${c}" data-act="swatch" data-color="${c}" aria-label="색상 ${c}"></button>`).join('');
    return `<div class="modal-backdrop" data-act="modal-close"></div>` +
      `<div class="sheet" role="dialog" aria-modal="true" aria-label="현장">` +
      `<div class="sheet-grip"></div>` +
      `<div class="sheet-head">` +
      `<div class="sheet-title">${m.editingId ? '현장 수정' : '현장 추가'}<small>현장 이름과 메모를 적어 주세요</small></div>` +
      `<button class="close-x" type="button" data-act="modal-close" aria-label="닫기">✕</button>` +
      `</div>` +
      `<form id="siteForm" autocomplete="off" novalidate>` +
      `<div class="field"><div class="f-label"><span>현장 이름 (필수)</span></div><input class="inp" id="siteName" type="text" maxlength="60" placeholder="예: 광주 첨단 아파트 환기공사" value="${esc(f.name)}"></div>` +
      `<div class="field"><div class="f-label"><span>메모 · 주소</span><small>선택</small></div><input class="inp" id="siteNote" type="text" maxlength="160" placeholder="예: 첨단3지구 101동 · 전열교환기 48세대" value="${esc(f.note)}"></div>` +
      `<div class="field"><div class="f-label"><span>색상</span><small>달력·차트 표시</small></div><div class="swatches">${sw}</div></div>` +
      `<div class="sheet-actions">` +
      (m.editingId ? `<button type="button" class="btn danger" data-act="delete-site">🗑</button>` : '') +
      `<button type="button" class="btn ghost" data-act="modal-close">취소</button>` +
      `<button type="submit" class="btn gold">저장</button>` +
      `</div>` +
      `</form>` +
      `</div>`;
  }
  function saveSiteForm() {
    const m = ui.modal; if (!m || m.type !== 'site') return;
    const f = m.form;
    const name = String(f.name || '').trim();
    if (!name) return toast('현장 이름을 입력하세요');
    const note = String(f.note || '').trim().slice(0, 160);
    const color = f.color || S.COLORS[0];
    if (m.editingId) {
      const s = siteById(m.editingId); if (!s) return closeModal();
      Object.assign(s, { name, note, color });
      toast('현장을 수정했습니다');
    } else {
      state.sites.push({ id: S.uid('site'), name, note, color });
      toast('현장을 추가했습니다');
    }
    persist();
    closeModal();
    renderAll();
  }
  function deleteSite(id) {
    const s = siteById(id); if (!s) return;
    const cnt = state.entries.filter((e) => e.siteId === id).length;
    const msg = cnt ? `「${s.name}」 현장과 공수 기록 ${cnt}건을 함께 삭제할까요?` : `「${s.name}」 현장을 삭제할까요?`;
    if (!window.confirm(msg)) return;
    state.sites = state.sites.filter((x) => x.id !== id);
    state.entries = state.entries.filter((e) => e.siteId !== id);
    persist(); closeModal(); renderAll();
    toast('현장을 삭제했습니다');
  }

  /* ───────────────────────── 팀원 모달 ───────────────────────── */
  function openWorkerModal(id) {
    const ex = id ? workerById(id) : null;
    ui.modal = {
      type: 'worker', editingId: id || null,
      form: ex ? {
        name: ex.name, role: ex.role || '기공', dailyWage: ex.dailyWage, taxType: ex.taxType || 'gross',
        account: ex.account || '', meal: ex.meal, transport: ex.transport
      } : {
        name: '', role: '기공', dailyWage: 200000, taxType: 'gross', account: '', meal: 0, transport: 0
      }
    };
    renderModal();
  }
  function taxHelpText(t) {
    if (t === 'freelance') return '3.3% 사업소득 — 일당×공수 × 3.3% (소득세 3% + 지방소득세 0.3%)';
    if (t === 'daily') return '일용직 — (일급 − 150,000) × 2.7% (6% × (1−55%), 하루 단위 합산)';
    return '세전 — 세금 없음 (실수령 = 노임 + 식대·교통비 − 가불금)';
  }
  function workerModalHtml(m) {
    const f = m.form;
    const roleBtns = S.ROLES.map((r) =>
      `<button type="button" class="tog${f.role === r ? ' on' : ''}" data-act="wk-role" data-v="${esc(r)}">${esc(r)}</button>`).join('');
    const taxBtns = [['gross', '세전'], ['freelance', '3.3%'], ['daily', '일용직']].map(([v, label]) =>
      `<button type="button" class="${f.taxType === v ? 'on' : ''}" data-act="wk-tax" data-v="${v}">${label}</button>`).join('');
    return `<div class="modal-backdrop" data-act="modal-close"></div>` +
      `<div class="sheet" role="dialog" aria-modal="true" aria-label="팀원">` +
      `<div class="sheet-grip"></div>` +
      `<div class="sheet-head">` +
      `<div class="sheet-title">${m.editingId ? '팀원 수정' : '팀원 추가'}<small>기본 일당과 정산 유형을 정해 주세요</small></div>` +
      `<button class="close-x" type="button" data-act="modal-close" aria-label="닫기">✕</button>` +
      `</div>` +
      `<form id="workerForm" autocomplete="off" novalidate>` +
      `<div class="field"><div class="f-label"><span>이름 (필수)</span></div><input class="inp" id="wkName" type="text" maxlength="30" placeholder="예: 김반장" value="${esc(f.name)}"></div>` +
      `<div class="field"><div class="f-label"><span>역할</span></div><div class="tog-row">${roleBtns}</div></div>` +
      `<div class="field"><div class="f-label"><span>기본 일당 (원)</span><small>1공수 기준</small></div><input class="inp" id="wkWage" type="text" inputmode="numeric" placeholder="예: 200000" value="${esc(f.dailyWage)}"></div>` +
      `<div class="field"><div class="f-label"><span>정산 유형</span><small>세전 · 3.3% · 일용직</small></div><div class="tax-seg">${taxBtns}</div><div class="tax-help">${esc(taxHelpText(f.taxType))}</div></div>` +
      `<div class="field num-row">` +
      `<div class="num-field"><div class="f-label"><span>식대 기본값</span></div><input class="inp" id="wkMeal" type="text" inputmode="numeric" value="${esc(f.meal)}"></div>` +
      `<div class="num-field"><div class="f-label"><span>교통비 기본값</span></div><input class="inp" id="wkTransport" type="text" inputmode="numeric" value="${esc(f.transport)}"></div>` +
      `<div class="num-field"><div class="f-label"><span>계좌 메모</span></div><input class="inp" id="wkAccount" type="text" maxlength="80" placeholder="로컬 전용" value="${esc(f.account)}" style="text-align:left"></div>` +
      `</div>` +
      `<div class="field"><div class="tax-help">계좌 메모는 이 기기 브라우저에만 저장되며 어디로도 전송되지 않습니다.</div></div>` +
      `<div class="sheet-actions">` +
      (m.editingId ? `<button type="button" class="btn danger" data-act="delete-worker">🗑</button>` : '') +
      `<button type="button" class="btn ghost" data-act="modal-close">취소</button>` +
      `<button type="submit" class="btn gold">저장</button>` +
      `</div>` +
      `</form>` +
      `</div>`;
  }
  function saveWorkerForm() {
    const m = ui.modal; if (!m || m.type !== 'worker') return;
    const f = m.form;
    const name = String(f.name || '').trim();
    if (!name) return toast('이름을 입력하세요');
    const dailyWage = Math.max(0, Math.round(parseNum(f.dailyWage)));
    const meal = Math.max(0, Math.round(parseNum(f.meal)));
    const transport = Math.max(0, Math.round(parseNum(f.transport)));
    const data = {
      name, role: f.role || '기공', dailyWage,
      taxType: S.TAX_TYPES.includes(f.taxType) ? f.taxType : 'gross',
      account: String(f.account || '').trim().slice(0, 80), meal, transport
    };
    if (m.editingId) {
      const w = workerById(m.editingId); if (!w) return closeModal();
      Object.assign(w, data);
      toast('팀원 정보를 수정했습니다');
    } else {
      state.workers.push(Object.assign({ id: S.uid('worker') }, data));
      toast('팀원을 추가했습니다');
    }
    persist(); closeModal(); renderAll();
  }
  function deleteWorker(id) {
    const w = workerById(id); if (!w) return;
    const cnt = state.entries.filter((e) => e.workerId === id).length;
    const msg = cnt ? `「${w.name}」 팀원과 공수 기록 ${cnt}건을 함께 삭제할까요?` : `「${w.name}」 팀원을 삭제할까요?`;
    if (!window.confirm(msg)) return;
    state.workers = state.workers.filter((x) => x.id !== id);
    state.entries = state.entries.filter((e) => e.workerId !== id);
    Object.keys(state.settled).forEach((ym) => {
      if (state.settled[ym] && state.settled[ym][id]) delete state.settled[ym][id];
      if (state.settled[ym] && !Object.keys(state.settled[ym]).length) delete state.settled[ym];
    });
    persist(); closeModal(); renderAll();
    toast('팀원을 삭제했습니다');
  }

  /* ───────────────────────── 전체 렌더 ───────────────────────── */
  function renderAll() {
    ensureSelections();
    renderNav();
    renderCalendar();
    renderManage();
    renderSettle();
    renderSlip();
    renderSettings();
  }

  /* ───────────────────────── 이벤트 ───────────────────────── */
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const el = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!el) return;
      const act = el.dataset.act;
      switch (act) {
        case 'nav': setView(el.dataset.view); break;
        case 'month-prev': changeMonth(-1); break;
        case 'month-next': changeMonth(1); break;
        case 'month-today': goToday(); break;
        case 'quick-add': openEntryModal(S.todayStr()); break;
        case 'day': openEntryModal(el.dataset.date); break;
        case 'toggle-recs': ui.showAllRecs = !ui.showAllRecs; renderCalendar(); break;
        case 'rec-edit': {
          const en = state.entries.find((x) => x.id === el.dataset.id);
          if (en) openEntryModal(en.date, en.id);
          break;
        }
        case 'modal-close': closeModal(); break;
        case 'chip-gongsu': setGongsu(Number(el.dataset.v)); break;
        case 'tog-night':
          if (ui.modal && ui.modal.type === 'entry') { ui.modal.form.night = !ui.modal.form.night; renderModal(); }
          break;
        case 'tog-holiday':
          if (ui.modal && ui.modal.type === 'entry') { ui.modal.form.holiday = !ui.modal.form.holiday; renderModal(); }
          break;
        case 'day-entry-edit': {
          const en = state.entries.find((x) => x.id === el.dataset.id);
          if (en && ui.modal && ui.modal.type === 'entry') openEntryModal(en.date, en.id);
          break;
        }
        case 'day-entry-del': deleteEntry(el.dataset.id); break;
        case 'toggle-day-entries':
          if (ui.modal && ui.modal.type === 'entry') { ui.modal.showEntries = !ui.modal.showEntries; renderModal(); }
          break;
        case 'delete-editing':
          if (ui.modal && ui.modal.type === 'entry' && ui.modal.editingId) deleteEntry(ui.modal.editingId);
          break;
        case 'mtab': ui.mtab = el.dataset.tab; renderManage(); break;
        case 'site-add': openSiteModal(); break;
        case 'site-edit': openSiteModal(el.dataset.id); break;
        case 'site-del': deleteSite(el.dataset.id); break;
        case 'delete-site':
          if (ui.modal && ui.modal.type === 'site' && ui.modal.editingId) deleteSite(ui.modal.editingId);
          break;
        case 'swatch':
          if (ui.modal && ui.modal.type === 'site') { ui.modal.form.color = el.dataset.color; renderModal(); }
          break;
        case 'worker-add': openWorkerModal(); break;
        case 'worker-edit': openWorkerModal(el.dataset.id); break;
        case 'worker-del': deleteWorker(el.dataset.id); break;
        case 'delete-worker':
          if (ui.modal && ui.modal.type === 'worker' && ui.modal.editingId) deleteWorker(ui.modal.editingId);
          break;
        case 'wk-role':
          if (ui.modal && ui.modal.type === 'worker') { ui.modal.form.role = el.dataset.v; renderModal(); }
          break;
        case 'wk-tax':
          if (ui.modal && ui.modal.type === 'worker') { ui.modal.form.taxType = el.dataset.v; renderModal(); }
          break;
        case 'demo-load': loadDemo(); break;
        case 'reset-all': resetAll(); break;
        case 'export-json': exportJson(); break;
        case 'import-json': { const f = $('#importFile'); if (f) f.click(); break; }
        case 'settle-toggle': toggleSettled(el.dataset.id); break;
        case 'slip-go': ui.slipWorkerId = el.dataset.id; setView('slip'); break;
        case 'print': window.print(); break;
        case 'copy-kakao': copyKakao(); break;
        case 'csv-all': downloadCsv('all'); break;
        case 'csv-site': downloadCsv('site'); break;
        case 'csv-worker': downloadCsv('worker'); break;
        default: break;
      }
    });

    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'fSite') { ui.siteFilter = t.value; ui.showAllRecs = false; renderAll(); }
      else if (t.id === 'fWorker') { ui.workerFilter = t.value; ui.showAllRecs = false; renderAll(); }
      else if (t.id === 'slipWorkerSel') { ui.slipWorkerId = t.value; renderSlip(); }
      else if (t.id === 'csvSiteSel') { ui.csvSiteId = t.value; }
      else if (t.id === 'csvWorkerSel') { ui.csvWorkerId = t.value; }
      else if (t.id === 'importFile') { handleImportFile(t.files && t.files[0]); }
      else if (t.id === 'entrySite' && ui.modal && ui.modal.type === 'entry') { ui.modal.form.siteId = t.value; }
      else if (t.id === 'entryWorker' && ui.modal && ui.modal.type === 'entry') {
        ui.modal.form.workerId = t.value;
        const w = workerById(t.value);
        if (w && !ui.modal.editingId && Number(ui.modal.form.gongsu) > 0) {
          ui.modal.form.meal = w.meal || 0;
          ui.modal.form.transport = w.transport || 0;
        }
        renderModal();
      }
    });

    document.addEventListener('input', (e) => {
      const t = e.target, m = ui.modal;
      if (!m) return;
      if (m.type === 'entry') {
        if (t.id === 'entryMeal') { m.form.meal = t.value; updateEntryPreview(); }
        else if (t.id === 'entryTransport') { m.form.transport = t.value; updateEntryPreview(); }
        else if (t.id === 'entryAdvance') { m.form.advance = t.value; updateEntryPreview(); }
        else if (t.id === 'entryMemo') { m.form.memo = t.value; }
      } else if (m.type === 'site') {
        if (t.id === 'siteName') m.form.name = t.value;
        else if (t.id === 'siteNote') m.form.note = t.value;
      } else if (m.type === 'worker') {
        if (t.id === 'wkName') m.form.name = t.value;
        else if (t.id === 'wkWage') m.form.dailyWage = t.value;
        else if (t.id === 'wkAccount') m.form.account = t.value;
        else if (t.id === 'wkMeal') m.form.meal = t.value;
        else if (t.id === 'wkTransport') m.form.transport = t.value;
      }
    });

    document.addEventListener('submit', (e) => {
      if (e.target.id === 'entryForm') { e.preventDefault(); saveEntryForm(); }
      else if (e.target.id === 'siteForm') { e.preventDefault(); saveSiteForm(); }
      else if (e.target.id === 'workerForm') { e.preventDefault(); saveWorkerForm(); }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && ui.modal) closeModal();
    });

    let rzTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(rzTimer);
      rzTimer = setTimeout(() => {
        const sv = $('#view-settle');
        if (sv && sv.classList.contains('on')) renderSettle();
      }, 150);
    });
  }

  /* ───────────────────────── 시작 ───────────────────────── */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  function boot() {
    const loaded = S.load();
    if (loaded) {
      state = loaded;
    } else {
      state = S.buildDemo(new Date());
      S.save(state);
    }
    ui.month = S.monthStr(new Date());
    ui.view = 'calendar';
    ensureSelections();
    bindEvents();
    renderAll();
    registerSW();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
