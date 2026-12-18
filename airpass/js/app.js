/* ══════════════════════════════════════════════════════════════════════════
   에어패스 필터찾기 + 영업 CRM
   · 앞단: 입주민·관리사무소용 아파트 검색 → 규격·호환 필터·교체주기 → 장바구니 → 주문/문의
   · 뒷단: 관리자 PIN → 629개 단지(원장 633행) 영업 CRM (상태·전화·팩스·입주자대표 연락처·영업·회의 메모·제안 멘트)
   · 지역은 지도 없이 권역 탭 → 시·도 칩 → 세부 지역(구·군) 셀렉트로 나눈다.
   · 저장: localStorage 우선 + 구글 로그인 시 Firestore(users/<uid>/airpass_*) 동기화
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── 작은 도우미 ─────────────────────────────────────────────────────── */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, '');
  const digits = (s) => String(s == null ? '' : s).replace(/[^0-9+]/g, '');
  const telHref = (p) => 'tel:' + digits(p);
  const smsHref = (p, body) => 'sms:' + digits(p).replace(/\+/g, '') + '?body=' + encodeURIComponent(body);
  const won = (n) => Number(n || 0).toLocaleString('ko-KR');
  const pad2 = (n) => String(n).padStart(2, '0');
  const ymd = (d) => { d = d || new Date(); return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); };
  const ymdDash = (d) => { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
  const fmtDot = (d) => d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
  const fmtDT = (ts) => { const d = new Date(ts); return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  const fmtDate = (ts) => { const d = new Date(ts); return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()); };
  const josa = (w, a, b) => { w = String(w || ''); if (!w) return b; const c = w.charCodeAt(w.length - 1); if (c < 0xAC00 || c > 0xD7A3) return b; return ((c - 0xAC00) % 28) ? a : b; };
  const qtyShort = (n) => { n = Number(n || 0); if (n >= 10000) return (Math.round(n / 1000) / 10).toFixed(1).replace(/\.0$/, '') + '만'; return won(n); };
  const rnd = (len) => { const b = new Uint8Array(len || 4); if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(b); else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256); return Array.from(b).map((x) => '0123456789'[x % 10]).join(''); };

  const ICON = {
    search: '<svg class="s-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    chev: '<svg class="ccard-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 4h3l1.6 4-2 1.4a12 12 0 0 0 6.5 6.5l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 3.5 6.2 2 2 0 0 1 5.5 4z"/></svg>',
    fax: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8V4h10v4"/><rect x="4" y="8" width="16" height="9" rx="2"/><path d="M7 14h10v6H7z"/></svg>',
    rep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.2" r="3.3"/><path d="M5.2 19.5c0-3.3 3-5.5 6.8-5.5s6.8 2.2 6.8 5.5"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2.2"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".8" fill="currentColor"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4l10-10-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9"/></svg>',
    sms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5 3.5V7A1.5 1.5 0 0 1 4 5.5z"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14 3.5V7.5h4"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h2.2l2.2 10.5a2 2 0 0 0 2 1.6h7.3a2 2 0 0 0 2-1.5L21 8.5H7.1"/><circle cx="10.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6.5a4 4 0 0 0-5.4 5.4L4 17l3 3 5.1-5.1a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.6-.6-.6-2.6 2.5-2.1z"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4l-1.4 1.4"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.4-1.4"/></svg>',
    qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2"/><path d="M14 14h2.6v2.6H14zM19.6 14v.01M14 19.6v-1.2M17.4 17.4h3.2v3.2h-3.2z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="M7.5 11l4.5 4.5 4.5-4.5"/><path d="M5 19.5h14"/></svg>',
    ac: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="8.5" rx="2.6"/><path d="M6.5 10.3h11"/><path d="M8 16.5c0 1.4-1 1.9-1 2.7M12 16.5v2.9M16 16.5c0 1.4 1 1.9 1 2.7"/></svg>'
  };

  /* ── 상수 ────────────────────────────────────────────────────────────── */
  const LS = {
    settings: 'airpass_settings_v1',
    pin: 'airpass_pin_v1',
    cart: 'airpass_cart_v1',
    orders: 'airpass_orders_v1',
    crm: 'airpass_crm_v1_'
  };
  const DEFAULT_PIN = '1800';
  const DEFAULT_SETTINGS = {
    sellerPhone: '010-3603-1800',
    sellerName: '에어패스 필터찾기',
    contactName: '김기영',
    hours: '평일 09:00~18:00',
    updatedAt: 0
  };
  const STATUS = [
    { k: 'new', label: '미접촉' },
    { k: 'called', label: '전화완료' },
    { k: 'proposal', label: '제안서발송' },
    { k: 'sample', label: '샘플전달' },
    { k: 'contract', label: '계약완료' }
  ];
  const STATUS_MAP = Object.fromEntries(STATUS.map((s) => [s.k, s]));
  const ORDER_TYPES = [
    { k: 'set1', label: '기본 1세트', sub: '프리필터 1 + 주필터(헤파·고성능) 1 · 1회 교체분' },
    { k: 'pre1', label: '프리필터 1매', sub: '큰 먼지·털 먼지 · 2~3개월 (센도리 권장 3개월)' },
    { k: 'hepa1', label: '주필터 1매', sub: '헤파(H13)·고성능·집진 · 6개월마다' },
    { k: 'carbon1', label: '활성탄 필터 1매', sub: '냄새·유해가스 흡착 (추가 옵션)' },
    { k: 'plan1y', label: '1년치 정기교체 (2세트)', sub: '1년치 · 6개월 간격 2번 (프리+헤파 세트)' },
    { k: 'plan1y4', label: '1년치 정기교체 (4세트)', sub: '1년치 · 3개월 간격 4번 (프리+헤파 세트)' }
  ];
  const BADGE_TEXT = { set1: '기본 1세트', pre1: '프리필터', hepa1: '주필터', carbon1: '활성탄', plan1y: '1년 정기(2세트)', plan1y4: '1년 정기(4세트)', ask: '모델 확인 문의' };
  const ORDER_TYPE_MAP = Object.fromEntries(ORDER_TYPES.map((t) => [t.k, t]));
  const AC_CLEAN = [
    { k: 'wall', label: '벽걸이 에어컨', short: '벽걸이', sub: '완전 분해 세척' },
    { k: 'stand', label: '스탠드 에어컨', short: '스탠드', sub: '완전 분해 세척' },
    { k: 'ceiling', label: '천장형 시스템에어컨', short: '시스템', sub: '천장형 · 분해 세척' }
  ];
  const AC_CLEAN_MAP = Object.fromEntries(AC_CLEAN.map((a) => [a.k, a]));
  const MAP_PIN_CLASS = { new: 'pin-new', called: 'pin-called', proposal: 'pin-proposal', sample: 'pin-sample', contract: 'pin-contract' };
  const MAP_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const FILTER_PARTS = [
    { badge: 'G4', cls: 'pre', name: '프리필터', grade: 'G4', desc: '큰 먼지·털 먼지를 1차로 걸러요', cycle: '2~3개월', cycleSub: '물세척 가능' },
    { badge: 'H13', cls: 'hepa', name: '헤파필터', grade: 'H13', desc: '미세먼지·초미세먼지를 99% 이상 포집', cycle: '6개월', cycleSub: '오염 심하면 3~4개월' },
    { badge: '선택', cls: 'carbon', name: '활성탄 필터', grade: '옵션', desc: '냄새·생활 악취·유해가스를 흡착', cycle: '6개월', cycleSub: '추가 옵션' }
  ];
  const CLOUD = { crm: 'airpass_complex', meta: 'airpass_meta', orders: 'airpass_orders' };
  const APP_BASE_URL = 'https://kiyoung762-design.github.io/airpass/';
  const aptLink = (id) => APP_BASE_URL + '?apt=' + encodeURIComponent(id);
  const DEFAULT_DOC_TITLE = '에어패스 필터찾기 — 우리 아파트 전열교환기 필터 검색·주문';
  const DEFAULT_DOC_DESC = '아파트 이름이나 지역으로 검색하면 납품된 전열교환기 규격과 호환 필터, 권장 교체주기를 바로 알려드리고 주문·문의까지 연결합니다.';

  /* ── 상태 ────────────────────────────────────────────────────────────── */
  const S = {
    loaded: false,
    items: [], byId: new Map(), meta: null, models: null, sidoArea: {}, cendori: null, jeongmin: null, mc: null,
    tab: 'home',
    aptId: '', aptMissing: '', aptLastOrderId: '', aptSavedSig: '',
    aptForm: { dongho: '', name: '', phone: '', note: '', visitPref: '', replace: false, replaceNote: '', ac: { wall: 0, stand: 0, ceiling: 0 } },
    orderAc: { wall: 0, stand: 0, ceiling: 0 }, orderReplace: { on: false, note: '' }, homeAc: { wall: 0, stand: 0, ceiling: 0 },
    aptKitMoreOpen: false, aptFormMoreOpen: false,
    front: { area: 'all', sido: '', district: '', spec: '', q: '', maker: '', limit: 24 },
    model: { brand: '', q: '', w: '', h: '', d: '' },
    cart: [], cartMeta: {},
    orders: [],
    settings: Object.assign({}, DEFAULT_SETTINGS),
    pin: DEFAULT_PIN,
    crm: {},
    admin: { open: false, authed: false, view: 'list', area: 'all', sido: '', district: '', q: '', status: 'all', spec: 'all', sort: 'qty', noPhone: false, noFax: false, noRep: false, edited: false, annualOnly: false, mapApprox: true, limit: 30, built: false, _mapKey: '', _mapFitted: false },
    coords: null, approxSet: null, map: null, mapLayer: null, mapMarkers: {}, mapSel: '',
    sheet: null, pinBuf: '', confirmReset: false, user: null, syncing: false
  };

  /* ── 저장소 ──────────────────────────────────────────────────────────── */
  function loadJSON(k, def) { try { const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function loadLocal() {
    S.settings = Object.assign({}, DEFAULT_SETTINGS, loadJSON(LS.settings, {}) || {});
    try { S.pin = localStorage.getItem(LS.pin) || DEFAULT_PIN; } catch (e) { S.pin = DEFAULT_PIN; }
    S.cart = loadJSON(LS.cart, []) || [];
    S.orders = loadJSON(LS.orders, []) || [];
    S.crm = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf(LS.crm) === 0) {
          const id = k.slice(LS.crm.length);
          const v = loadJSON(k, null);
          if (v && typeof v === 'object') S.crm[id] = v;
        }
      }
    } catch (e) { }
  }
  function crmSave(id, patch) {
    const c = S.byId.get(id); if (!c) return null;
    const cur = Object.assign({ status: '', phone: (c.phone || ''), fax: '', rep: '', memo: '', annual: false, lastVisit: '', cycleMonths: 6, updatedAt: 0 }, S.crm[id] || {});
    const next = Object.assign({}, cur, patch, { updatedAt: Date.now() });
    // 빈 문자열 정리
    next.phone = String(next.phone || '').trim();
    next.fax = String(next.fax || '').trim();
    next.rep = String(next.rep || '').trim();
    next.memo = String(next.memo || '');
    next.status = next.status || '';
    next.annual = !!next.annual;
    next.lastVisit = /^\d{4}-\d{2}-\d{2}$/.test(String(next.lastVisit || '')) ? String(next.lastVisit) : '';
    next.cycleMonths = Number(next.cycleMonths) === 3 ? 3 : 6;
    S.crm[id] = next;
    saveJSON(LS.crm + id, next);
    cloudPutCrm(id);
    return next;
  }
  function phoneOf(c) { const r = S.crm[c.id]; return r && typeof r.phone === 'string' ? r.phone : (c.phone || ''); }
  function faxOf(c) { const r = S.crm[c.id]; return r ? (r.fax || '') : ''; }
  function repOf(c) { const r = S.crm[c.id]; return r ? String(r.rep || '').trim() : ''; }
  function statusOf(c) { const r = S.crm[c.id]; return (r && r.status) || 'new'; }
  function memoOf(c) { const r = S.crm[c.id]; return (r && r.memo) || ''; }
  /* ── 1년 단위 관리 (1년 정기관리 고객 · 다음 점검/교체 예정일) ───────────── */
  function annualOf(c) { const r = S.crm[c.id]; return !!(r && r.annual); }
  function cycleOf(c) { const r = S.crm[c.id]; return r && Number(r.cycleMonths) === 3 ? 3 : 6; }
  function lastVisitOf(c) { const r = S.crm[c.id]; return (r && r.lastVisit) || ''; }
  function addMonthsClamped(d, m) {
    const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const day = out.getDate(); out.setMonth(out.getMonth() + m);
    if (out.getDate() !== day) out.setDate(0);
    return out;
  }
  function nextDueOf(c) {
    if (!annualOf(c)) return null;
    const lv = lastVisitOf(c); if (!/^\d{4}-\d{2}-\d{2}$/.test(lv)) return null;
    const d = new Date(lv + 'T00:00:00'); if (isNaN(d)) return null;
    return addMonthsClamped(d, cycleOf(c));
  }
  function daysUntil(d) {
    const t = new Date(); const a = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const b = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((b - a) / 86400000);
  }
  function dueInfo(c) {
    if (!annualOf(c)) return null;
    const d = nextDueOf(c);
    if (!d) return { text: '기준일(최근 관리일) 입력 필요', cls: '' };
    const n = daysUntil(d);
    return { text: '다음 점검·교체 ' + fmtDot(d) + (n < 0 ? ' · ' + (-n) + '일 지남' : n === 0 ? ' · 오늘(D-DAY)' : ' · D-' + n), cls: n <= 30 ? 'soon' : '' };
  }
  function dueTextFrom(annual, lv, cyc) {
    if (!annual) return '토글을 켜고 기준일을 넣으면 다음 점검·교체 예정일이 계산돼요';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(lv || ''))) return '기준일(최근 관리일)을 넣으면 다음 예정일이 계산돼요';
    const d = new Date(lv + 'T00:00:00'); if (isNaN(d)) return '날짜를 다시 확인해 주세요';
    const nd = addMonthsClamped(d, Number(cyc) === 3 ? 3 : 6);
    const n = daysUntil(nd);
    return '다음 점검·교체 예정일 ' + fmtDot(nd) + (n < 0 ? ' (' + (-n) + '일 지남)' : n === 0 ? ' (오늘)' : ' (D-' + n + ')');
  }
  function crmQueryMatch(c, qn) {
    if (!qn) return false;
    const r = S.crm[c.id]; if (!r) return false;
    return norm(r.rep || '').indexOf(qn) >= 0 || norm(r.memo || '').indexOf(qn) >= 0;
  }

  /* ── 클라우드(Firestore, 구글 로그인 시) ─────────────────────────────── */
  function cloudPutCrm(id) { if (window.PKL && PKL.user && PKL.user() && S.crm[id]) PKL.put(CLOUD.crm, id, S.crm[id]); }
  function cloudPutSettings() { if (window.PKL && PKL.user && PKL.user()) PKL.put(CLOUD.meta, 'settings', S.settings); }
  function cloudPutOrder(o) { if (window.PKL && PKL.user && PKL.user()) PKL.put(CLOUD.orders, o.id, o); }

  let authHost = null, authBox = null;
  function initAuth() {
    authHost = document.createElement('div'); authHost.id = 'pklAuthHost'; authHost.hidden = true;
    authBox = document.createElement('div'); authBox.id = 'pklAuth';
    authHost.appendChild(authBox); document.body.appendChild(authHost);
    if (!window.PKL) return;
    try { PKL.mount(authBox, { key: 'airpass', toast: (m) => toast(m) }); } catch (e) { }
    try {
      PKL.onUser(function (u) {
        S.user = u || null;
        updateCloudText();
        if (u) cloudSync();
      });
    } catch (e) { }
  }
  function cloudBoxText() {
    const s = S.settings;
    if (S.user) return '로그인됨 · <b>' + esc(S.user.displayName || S.user.email || '내 계정') + '</b><br>영업 상태·전화/팩스·입주자대표 연락처·영업·회의 메모·설정이 클라우드에 백업되고 다른 기기와 이어져요.';
    return '이 기기에만 저장 중이에요.<br>구글 계정으로 로그인하면 다른 기기와 이어져요.';
  }
  function updateCloudText() {
    const el = document.getElementById('cloudText');
    if (el) el.innerHTML = cloudBoxText();
  }
  async function cloudSync() {
    if (!window.PKL || !PKL.user || !PKL.user() || S.syncing) return;
    S.syncing = true;
    try {
      const res = await Promise.all([PKL.pull(CLOUD.crm), PKL.pull(CLOUD.meta), PKL.pull(CLOUD.orders)]);
      const rc = res[0] || {}, rm = res[1] || {}, ro = res[2] || {};
      let changed = false, up = 0, down = 0;
      // CRM
      Object.keys(rc).forEach((id) => {
        const r = rc[id] || {}; const l = S.crm[id];
        if (S.byId.has(id) && (!l || (r.updatedAt || 0) > (l.updatedAt || 0))) { S.crm[id] = r; saveJSON(LS.crm + id, r); changed = true; down++; }
      });
      const push = [];
      Object.keys(S.crm).forEach((id) => {
        const l = S.crm[id]; const r = rc[id];
        if (!r || (l.updatedAt || 0) > (r.updatedAt || 0)) { push.push({ id: id, data: l }); up++; }
      });
      if (push.length) await PKL.putMany(CLOUD.crm, push);
      // 설정
      if (rm.settings && (rm.settings.updatedAt || 0) > (S.settings.updatedAt || 0)) {
        S.settings = Object.assign({}, DEFAULT_SETTINGS, rm.settings); saveJSON(LS.settings, S.settings); changed = true;
      } else if ((S.settings.updatedAt || 0) > ((rm.settings && rm.settings.updatedAt) || 0)) {
        PKL.put(CLOUD.meta, 'settings', S.settings);
      }
      // 주문서
      // 주문서 (updatedAt 이 있으면 그것으로 비교 — 관리자 배정·일정 수정이 다른 기기와도 이어지게)
      const stamp = (o) => (o && (o.updatedAt || o.createdAt)) || 0;
      const byId = {}; S.orders.forEach((o) => { byId[o.id] = o; });
      const pushO = [];
      Object.keys(ro).forEach((id) => { const r = ro[id]; if (r && r.id && (!byId[id] || stamp(r) > stamp(byId[id]))) { byId[id] = r; changed = true; } });
      S.orders = Object.values(byId).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      S.orders.forEach((o) => { const r = ro[o.id]; if (!r || stamp(o) > stamp(r)) pushO.push({ id: o.id, data: o }); });
      if (pushO.length) await PKL.putMany(CLOUD.orders, pushO);
      saveJSON(LS.orders, S.orders);
      updateCloudText();
      toast('클라우드 동기화 완료 · 내려받기 ' + down + '건 · 올리기 ' + up + '건');
      if (changed) { renderAdminParts(); if (!S.admin.open) renderView(); if (S.sheet && (S.sheet.type === 'detail' || S.sheet.type === 'complex')) renderSheet(); }
    } catch (e) {
      toast('클라우드 동기화에 실패했어요 · 이 기기 저장은 그대로예요');
    }
    S.syncing = false;
  }

  /* ── 토스트 / 시트 ───────────────────────────────────────────────────── */
  let toastTimer = null;
  function toast(msg) {
    const root = $('#toastRoot'); if (!root) return;
    while (root.children.length >= 2) { try { root.removeChild(root.firstElementChild); } catch (e) { break; } }
    const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { try { el.remove(); } catch (e) { } }, 220); }, 2200);
  }
  async function copyText(text, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); toast(okMsg || '복사했어요'); return true; }
    } catch (e) { }
    try {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      const ok = document.execCommand('copy'); ta.remove();
      toast(ok ? (okMsg || '복사했어요') : '복사하지 못했어요 · 길게 눌러 직접 복사해 주세요');
      return ok;
    } catch (e) { toast('복사하지 못했어요'); return false; }
  }

  function sheetShell(title, body, foot, extra) {
    return '<div class="backdrop" data-act="backdrop">' +
      '<div class="sheet ' + ((extra && extra.cls) || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title || '') + '">' +
      '<div class="sheet-grab"></div>' +
      (title ? '<div class="sheet-head"><h3>' + esc(title) + '</h3><button class="sheet-close" type="button" data-act="closeSheet" aria-label="닫기">' + ICON.close + '</button></div>' : '') +
      '<div class="sheet-body">' + body + '</div>' +
      (foot ? '<div class="sheet-foot">' + foot + '</div>' : '') +
      '</div></div>';
  }
  function closeSheet() {
    if (authBox && authHost && authBox.parentNode !== authHost) authHost.appendChild(authBox);
    S.sheet = null; S.pinBuf = ''; S.confirmReset = false;
    $('#modalRoot').innerHTML = '';
    document.body.classList.remove('no-scroll');
  }
  function openSheetObj(o) { S.sheet = o; renderSheet(); }

  function renderSheet() {
    const root = $('#modalRoot');
    if (!S.sheet) { root.innerHTML = ''; document.body.classList.remove('no-scroll'); return; }
    document.body.classList.add('no-scroll');
    const t = S.sheet.type;
    if (t === 'complex') {
      const c = S.byId.get(S.sheet.id); if (!c) { closeSheet(); return; }
      root.innerHTML = sheetShell('필터 안내 · 주문', complexSheetBody(c), complexSheetFoot(c));
    } else if (t === 'mfr') {
      const x = mcById(S.sheet.id); if (!x) { closeSheet(); return; }
      root.innerHTML = sheetShell('납품 확인 단지', mcSheetBody(x), mcSheetFoot(x));
    } else if (t === 'order') {
      const items = S.sheet.items || [];
      root.innerHTML = sheetShell(S.sheet.title || '주문 · 문의', orderFormBody(items), '<button class="btn btn-primary btn-block" type="button" data-act="submitOrder">' + ICON.check + ' 주문서 만들기</button>');
      const ph = document.getElementById('ofPhone'); if (ph) ph.focus();
      bindOrderReplaceUi();
    } else if (t === 'orderDone') {
      root.innerHTML = sheetShell('', orderDoneBody(S.sheet.order), '', { cls: 'sheet-done' });
    } else if (t === 'pin') {
      root.innerHTML = sheetShell('', pinBody(), '');
      updatePinDots();
    } else if (t === 'qr') {
      const c = S.byId.get(S.sheet.id); if (!c) { closeSheet(); return; }
      root.innerHTML = sheetShell('전용 앱 QR 코드', qrBodyHtml(c), '<button class="btn btn-primary btn-block" type="button" data-act="saveQrPoster" data-id="' + c.id + '">' + ICON.download + ' QR 이미지 저장</button>');
      paintQrModal(c);
    } else if (t === 'settings') {
      root.innerHTML = sheetShell('관리자 설정', settingsBody(), '<button class="btn btn-primary btn-block" type="button" data-act="saveSettings">' + ICON.check + ' 설정 저장</button>');
      const slot = document.getElementById('pklSlot'); if (slot && authBox) { slot.appendChild(authBox); }
      const f = document.getElementById('importFile');
      if (f) f.addEventListener('change', onImportFile);
    } else if (t === 'detail') {
      const c = S.byId.get(S.sheet.id); if (!c) { closeSheet(); return; }
      root.innerHTML = sheetShell('단지 상세 · 영업 관리', adminDetailBody(c), '');
      const lvEl = document.getElementById('dtLastVisit'), cyEl = document.getElementById('dtCycle');
      const refreshNext = function () {
        const ab = document.getElementById('dtAnnualBtn');
        const on = !!(ab && ab.classList.contains('is-on'));
        const nd = document.getElementById('dtNextDue');
        if (nd) nd.textContent = dueTextFrom(on, lvEl ? lvEl.value : '', cyEl ? cyEl.value : 6);
      };
      if (lvEl) lvEl.addEventListener('change', refreshNext);
      if (cyEl) cyEl.addEventListener('change', refreshNext);
      if (S.sheet.focus) {
        const fid = ({ phone: 'dtPhone', fax: 'dtFax', rep: 'dtRep', memo: 'dtMemo' })[S.sheet.focus] || 'dtPhone';
        const el = document.getElementById(fid);
        if (el) { try { el.scrollIntoView({ block: 'center' }); el.focus(); } catch (e) { } }
      }
    }
  }

  /* ── 데이터 로드 ─────────────────────────────────────────────────────── */
  async function boot() {
    loadLocal();
    initAuth();
    renderTabbar();
    showTab('home');
    try {
      const [c, m, md, cd, jd, mc] = await Promise.all([
        fetch('data/complexes.json').then((r) => r.json()),
        fetch('data/meta.json').then((r) => r.json()),
        fetch('data/models.json').then((r) => r.json()),
        fetch('data/cendori.json').then((r) => r.json()).catch(() => null),
        fetch('data/jeongmin.json').then((r) => r.json()).catch(() => null),
        fetch('data/manufacturer_complexes.json').then((r) => r.json()).catch(() => null)
      ]);
      S.items = c.items || []; S.meta = m; S.models = md; S.cendori = cd; S.jeongmin = jd; S.mc = mc;
      [cd, jd].forEach((x) => { if (x && x.models && x.models.length) { S.models.items = (S.models.items || []).concat(x.models); } });
      {
        const br = (S.models.brands || []).slice();
        const add = [];
        if (cd && br.indexOf('센도리') < 0) add.push('센도리');
        if (jd && br.indexOf('정민') < 0) add.push('정민');
        if (add.length) { const at = br.indexOf('하츠'); br.splice(at >= 0 ? at + 1 : 0, 0, ...add); }
        S.models.brands = br;
      }
      S.byId = new Map(S.items.map((x) => [x.id, x]));
      const map = {}; S.items.forEach((x) => { map[x.sido] = x.area; }); S.sidoArea = map;
      const want = readAptParam();
      if (want) { if (S.byId.has(want)) S.aptId = want; else S.aptMissing = want; }
      applyBranding();
      if (S.aptId) ensureAptPreselect(S.byId.get(S.aptId));
      S.loaded = true;
      renderView();
    } catch (e) {
      $('#view-home').innerHTML = '<div class="empty"><div class="em-ico">' + ICON.info + '</div><b>단지 데이터를 불러오지 못했어요</b><p>인터넷 연결을 확인한 뒤 새로고침해 주세요.</p></div>';
    }
  }

  /* ── 상단 탭바 ───────────────────────────────────────────────────────── */
  function renderTabbar() { bindTabbar(); }
  function bindTabbar() {
    $$('#tabbar .tab').forEach((b) => {
      if (b.dataset.bound) return; b.dataset.bound = '1';
      b.addEventListener('click', () => showTab(b.dataset.tab));
    });
  }
  function showTab(tab) {
    S.tab = tab;
    ['home', 'model', 'cart', 'orders'].forEach((t) => { const v = $('#view-' + t); if (v) v.hidden = (t !== tab); });
    $$('#tabbar .tab').forEach((b) => b.classList.toggle('is-on', b.dataset.tab === tab));
    renderView();
    try { window.scrollTo({ top: 0 }); } catch (e) { }
  }
  function renderView() {
    if (!S.loaded) return;
    if (S.tab === 'home') renderHome();
    else if (S.tab === 'model') renderModel();
    else if (S.tab === 'cart') renderCart();
    else if (S.tab === 'orders') renderOrders();
    updateBadge();
  }
  function updateBadge() {
    const n = S.cart.reduce((a, b) => a + (b.qty || 0), 0);
    const b = $('#cartBadge'); if (!b) return;
    b.hidden = !n; b.textContent = n > 99 ? '99+' : String(n);
  }

  /* ══════════════════════════════════════════════════════════════════════
     앞단 — 아파트 찾기
     ══════════════════════════════════════════════════════════════════════ */
  function areaTabsHtml(scope) {
    const cur = scope === 'admin' ? S.admin.area : S.front.area;
    return (S.meta.areas || []).map((a) =>
      '<button type="button" class="area-tab ' + (cur === a.id ? 'is-on' : '') + '" role="tab" aria-selected="' + (cur === a.id) + '" data-act="pickArea" data-scope="' + scope + '" data-area="' + a.id + '">' + esc(a.label) + ' <span class="cnt">' + a.count + '</span></button>'
    ).join('');
  }
  function sidosInArea(area) { return (S.meta.sidos || []).filter((s) => !area || area === 'all' || S.sidoArea[s.sido] === area); }
  function districtList(sido) { return ((S.meta.districts || {})[sido]) || []; }
  function sidoChipsHtml(scope) {
    const st = scope === 'admin' ? S.admin : S.front;
    const list = sidosInArea(st.area);
    if (list.length <= 1) return '';
    return '<button type="button" class="chip ' + (!st.sido ? 'is-on' : '') + '" data-act="pickSido" data-scope="' + scope + '" data-sido="">시·도 전체</button>' +
      list.map((s) => '<button type="button" class="chip ' + (st.sido === s.sido ? 'is-on' : '') + '" data-act="pickSido" data-scope="' + scope + '" data-sido="' + esc(s.sido) + '">' + esc(s.sido === '미상' ? '기타' : s.sido) + ' <span class="cnt">' + s.count + '</span></button>').join('');
  }
  function matchQuery(c, qn) {
    if (!qn) return true;
    return norm(c.name).indexOf(qn) >= 0 || norm(c.builder).indexOf(qn) >= 0 || norm(c.region).indexOf(qn) >= 0 ||
      norm(c.specText).indexOf(qn) >= 0 || c.nos.some((n) => String(n).indexOf(qn) >= 0);
  }
  function frontList() {
    const f = S.front; const qn = norm(f.q);
    return S.items.filter((c) => {
      if (f.area !== 'all' && c.area !== f.area) return false;
      if (f.sido && c.sido !== f.sido) return false;
      if (f.district && (c.district || '기타') !== f.district) return false;
      if (f.spec && !c.specs.some((s) => s.spec === f.spec)) return false;
      return matchQuery(c, qn);
    }).sort((a, b) => b.qty - a.qty || a.nos[0] - b.nos[0]);
  }
  function complexCardHtml(c) {
    return '<button type="button" class="ccard" data-act="openComplex" data-id="' + c.id + '">' +
      '<div class="ccard-main">' +
      '<div class="ccard-name">' + esc(c.name) + '</div>' +
      '<div class="ccard-meta">' + esc(c.region || '지역 미상') + ' · ' + esc(c.builder) + '</div>' +
      '<div class="ccard-pills"><span class="pill pill-blue">' + esc(c.specText) + '</span><span class="pill pill-mint">' + won(c.qty) + '대</span>' +
      (c.merged ? '<span class="pill pill-gray">원장 2줄</span>' : '') + '</div>' +
      '</div>' + ICON.chev + '</button>';
  }
  /* ── 제조사 확인 단지(센도리·정민) ───────────────────────────────────── */
  function mcItems() { return (S.mc && S.mc.items) || []; }
  function mcById(id) { return mcItems().find((x) => x.id === id) || null; }
  function mcBrandCount(brand) { return mcItems().filter((x) => x.manufacturer === brand).length; }
  function mcMatchFilters(x) {
    const f = S.front;
    if (f.area && f.area !== 'all' && x.area !== f.area) return false;
    if (f.sido && x.sido !== f.sido) return false;
    if (f.district && (x.district || '기타') !== f.district) return false;
    if (f.maker && x.manufacturer !== f.maker) return false;
    const qn = norm(f.q);
    if (qn && ![x.name, x.region, x.manufacturer, x.model, x.builder, x.address, x.sourceNote].some((v) => norm(v).indexOf(qn) >= 0)) return false;
    return true;
  }
  function mcList() { return mcItems().filter(mcMatchFilters); }
  function mcMetaText(x) { return [x.region, x.households ? won(x.households) + '세대' : '', x.built || ''].filter(Boolean).join(' · '); }
  function mcCardHtml(x) {
    return '<button type="button" class="ccard mcard" data-act="openMfr" data-mid="' + esc(x.id) + '">' +
      '<div class="ccard-main">' +
      '<div class="ccard-name"><span class="mfr-badge mfr-' + (x.manufacturer === '센도리' ? 'sd' : 'jm') + '">' + esc(x.manufacturer) + '</span>' + esc(x.name) + '</div>' +
      '<div class="ccard-meta">' + esc(mcMetaText(x)) + '</div>' +
      '<div class="ccard-pills"><span class="pill pill-mint">납품 확인</span>' +
        (x.model ? '<span class="pill pill-blue">모델 ' + esc(x.model) + '</span>' : '<span class="pill pill-gray">모델 미확인</span>') +
        (x.status && x.status !== '입주' ? '<span class="pill pill-amber">' + esc(x.status) + '</span>' : '') +
      '</div></div>' + ICON.chev + '</button>';
  }
  function mcSectionHtml(list, headTitle) {
    if (!S.mc) return '';
    const f = S.front;
    const chips = '<button type="button" class="chip ' + (!f.maker ? 'is-on' : '') + '" data-act="pickMaker" data-maker="">전체 <span class="cnt">' + mcItems().length + '</span></button>' +
      ['센도리', '정민'].map((b) => '<button type="button" class="chip ' + (f.maker === b ? 'is-on' : '') + '" data-act="pickMaker" data-maker="' + b + '">' + b + ' <span class="cnt">' + mcBrandCount(b) + '</span></button>').join('');
    return '<div class="mfr-sec" id="mfrSec">' +
      '<div class="sec-head"><h2>' + esc(headTitle || '센도리·정민 납품 단지') + '</h2><span class="sec-sub">공개 출처 확인 ' + list.length + '곳</span></div>' +
      '<div class="chip-row mfr-chips" role="group" aria-label="제조사 선택(센도리·정민)">' + chips + '</div>' +
      (list.length
        ? '<div class="clist">' + list.slice(0, 24).map(mcCardHtml).join('') + '</div>'
        : '<div class="mfr-empty">' + (f.maker ? esc(f.maker) + ' 납품 확인 단지가 이 조건에 없어요.' : '공개 출처로 확인된 단지가 이 조건에 없어요.') + ' 제조사 칩을 눌러 전체를 볼 수 있어요.</div>') +
      '<p class="site-fine">관리사무소 연락처정보 · K-apt 수의계약 · 입주민 후기 · 입주자모집공고로 제조사가 확인된 단지예요. 모델명은 출처에 적힌 곳만 표시했고, 나머지는 기기 명판의 모델명으로 확인해 주세요.</p>' +
      '</div>';
  }
  function mcSheetBody(x) {
    const badge = '<span class="mfr-badge mfr-' + (x.manufacturer === '센도리' ? 'sd' : 'jm') + '">' + esc(x.manufacturer) + '</span>';
    const rows = [
      ['지역', x.region + (x.address ? ' · ' + x.address : '')],
      ['단지 규모', (x.households ? won(x.households) + '세대' : '세대수 미확인') + (x.dong ? ' · ' + x.dong + '개동' : '') + (x.built ? ' · ' + x.built : '')],
      ['시공사', x.builder || '-'],
      ['전열교환기', x.manufacturer + ' · ' + (x.model ? x.model : '모델 미확인')],
      ['상태', x.status || '입주']
    ];
    return '<div class="cplx-head">' +
      '<div class="cplx-region">' + badge + ' 납품 확인 단지</div>' +
      '<div class="cplx-title">' + esc(x.name) + '</div>' +
      '<div class="cplx-sub">' + esc(x.sourceType) + ' 기준</div>' +
      '<div class="mh-lines mfr-rows">' + rows.map((r) => '<div class="mh-line"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join('') + '</div>' +
      '<div class="info-note">' + ICON.info + '<span>' + esc(x.modelNote || '모델 미확인 — 기기 명판의 모델명으로 확인해 주세요.') + '</span></div>' +
      '</div>' +
      '<div class="block-title"><h4>확인 출처</h4><span>' + esc(x.sourceLabel || '') + '</span></div>' +
      '<div class="site-box" style="margin-top:0"><ul class="site-list"><li><b>' + esc(x.sourceType) + '</b>' +
        '<div class="site-note">' + esc(x.sourceNote) + '</div>' +
        '<a href="' + esc(x.sourceUrl) + '" target="_blank" rel="noopener">원문 보기 ↗</a>' +
        (x.extraUrls || []).map((u, i) => ' <a href="' + esc(u) + '" target="_blank" rel="noopener">참고 ' + (i + 1) + ' ↗</a>').join('') +
      '</li></ul></div>' +
      '<p class="site-fine">위 출처는 2026-12-19에 확인한 내용이에요. 같은 단지라도 모델·연식에 따라 필터 규격이 다를 수 있어요.</p>';
  }
  function mcSheetFoot(x) {
    return (x.model ? '<button class="btn btn-primary" style="flex:1" type="button" data-act="mfrFindModel" data-brand="' + esc(x.manufacturer) + '" data-model="' + esc(x.model) + '">모델 ' + esc(x.model) + ' 필터 보기 →</button>' : '') +
      '<button class="btn ' + (x.model ? 'btn-ghost' : 'btn-primary') + '" style="flex:1" type="button" data-act="pickBrandGo" data-brand="' + esc(x.manufacturer) + '">' + esc(x.manufacturer) + ' 모델로 찾기 →</button>';
  }
  function makerCountHtml(brand) {
    if (!S.mc || !mcBrandCount(brand)) return '';
    return '<div class="mfr-link-row"><button class="btn btn-xs btn-soft" type="button" data-act="pickMakerGo" data-maker="' + esc(brand) + '">' + esc(brand) + ' 납품 확인 단지 ' + mcBrandCount(brand) + '곳 보기 →</button></div>';
  }

  function footHtml() {
    const s = S.settings, m = S.meta;
    return '<div class="foot" id="frontFoot">' +
      '<div class="foot-contact"><a class="fc-phone" href="' + telHref(s.sellerPhone) + '">' + ICON.phone + esc(s.sellerPhone) + '</a><span>' + esc(s.hours || '') + '</span></div>' +
      '<div>자료: (주)에어패스 아파트 환기장비 납품실적 대장 — 전체 713개 단지 · 466,548대 중 상세 ' + m.ledger.detailCards + '개 단지 · ' + won(m.ledger.detailQty) + '대 수록</div>' +
      '<div>이 앱은 납품 실적 자료를 바탕으로 한 필터 안내·주문 서비스이며, (주)에어패스 공식 앱이 아닙니다.</div>' +
      '</div>';
  }

  function renderHome() {
    const m = S.meta, f = S.front, s = S.settings;
    const v = $('#view-home');
    if (S.aptId && S.byId.get(S.aptId)) { renderAptHome(); return; }
    let missHtml = '';
    if (S.aptMissing) {
      missHtml = '<div class="info-note amber" id="aptMissingNote">' + ICON.info + '<span>전용 링크의 단지(<b>' + esc(S.aptMissing) + '</b>)를 찾을 수 없어요. 전체 단지 검색으로 안내할게요 — 아래에서 아파트 이름이나 지역으로 찾아 주세요.</span></div>';
      S.aptMissing = '';
    }
    v.innerHTML =
      missHtml +
      '<div class="hero">' +
        '<h1>우리 아파트 <span class="hl">전열교환기 필터</span>,<br>규격 찾고 바로 주문하세요</h1>' +
        '<p class="hero-sub">아파트 이름이나 지역을 검색하면 납품된 환기장비 규격과 호환 필터, 권장 교체주기를 바로 알려드려요. <b>에어컨 완전 분해 세척</b>도 함께 신청할 수 있어요.</p>' +
        '<div class="searchbox ' + (f.q ? 'has-q' : '') + '" id="homeSearchBox">' + ICON.search +
          '<input id="homeSearch" type="search" enterkeyhint="search" autocomplete="off" value="' + esc(f.q) + '" placeholder="아파트 이름 · 지역 (예: 힐스테이트)" aria-label="아파트 이름 또는 지역 검색">' +
          '<button class="s-clear" type="button" data-act="clearQ" aria-label="검색어 지우기">✕</button>' +
        '</div>' +
        '<div class="hero-meta"><span>전국 ' + m.ledger.detailCards + '개 단지</span><span>·</span><span>' + won(m.ledger.detailQty) + '대 납품 실적</span><span>·</span><span>환기필터 · 에어컨 세척 공동구매</span></div>' +
      '</div>' +
      '<div id="homeAcSlot"></div>' +
      '<div class="area-tabs" id="homeTabs" role="tablist" aria-label="지역 선택"></div>' +
      '<div class="subfilters" id="homeSub"></div>' +
      '<div id="homeBody"></div>' +
      footHtml();

    const inp = $('#homeSearch');
    inp.addEventListener('input', function () {
      f.q = inp.value; f.limit = 24;
      $('#homeSearchBox').classList.toggle('has-q', !!f.q);
      renderHomeParts();
    });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
    renderHomeParts();
  }

  function renderHomeParts() {
    if (!S.loaded) return;
    const m = S.meta, f = S.front;
    const active = !!(f.q.trim() || f.area !== 'all' || f.sido || f.district || f.spec);
    const acSlot = $('#homeAcSlot');
    if (acSlot) {
      if (active) acSlot.innerHTML = '';
      else { acSlot.innerHTML = acShowcaseHtml(S.homeAc, 'home', 'home'); updateHomeAcUi(); }
    }
    $('#homeTabs').innerHTML = areaTabsHtml('front');
    let sub = '';
    const sidosHtml = sidoChipsHtml('front');
    if (sidosHtml) sub += '<div class="chip-row">' + sidosHtml + '</div>';
    const dl = f.sido ? districtList(f.sido) : [];
    if (f.sido && dl.length > 1) {
      sub += '<div class="filter-line"><div class="sel-wrap"><select id="homeDistrict" aria-label="세부 지역 선택">' +
        '<option value="">' + esc(f.sido) + ' 전체</option>' +
        dl.map((d) => '<option value="' + esc(d.name) + '" ' + (f.district === d.name ? 'selected' : '') + '>' + esc(d.name) + ' (' + d.count + ')</option>').join('') +
        '</select></div></div>';
    }
    $('#homeSub').innerHTML = sub;
    const ds = $('#homeDistrict');
    if (ds) ds.addEventListener('change', function () { f.district = ds.value; f.limit = 24; renderHomeParts(); });

    const body = $('#homeBody');
    if (active) {
      const list = frontList();
      const mlist = S.mc ? mcList() : [];
      const mfrHtml = (S.mc && (mlist.length || f.maker)) ? mcSectionHtml(mlist) : '';
      const bits = [];
      if (f.q.trim()) bits.push('‘<b>' + esc(f.q.trim()) + '</b>’');
      if (f.spec) bits.push('규격 <b>' + esc(f.spec) + '</b>');
      const head = '<div class="result-line"><div class="r-count">' + (bits.length ? bits.join(' · ') + ' ' : '') + '결과 <b>' + list.length + '</b>개 단지 · ' + won(list.reduce((a, c) => a + c.qty, 0)) + '대' +
        (f.sido ? ' · ' + esc(f.sido) + (f.district ? ' ' + esc(f.district) : '') : '') + '</div>' +
        '<button class="btn btn-xs btn-ghost" type="button" data-act="resetFront">조건 초기화</button></div>';
      if (!list.length) {
        if (mfrHtml) {
          body.innerHTML = head + mfrHtml + '<p class="site-fine" style="margin:10px 4px 0">위 단지는 공개 출처로 센도리·정민 납품이 확인된 곳이에요. 에어패스 납품 대장에는 없는 단지라 정확한 규격은 기기 명판의 모델명이나 실측으로 확인해 주세요.</p>' + pressSitesHtml(pressSitesFor(f.q));
        } else {
          body.innerHTML = head + '<div class="empty"><div class="em-ico">' + ICON.search + '</div><b>검색 결과가 없어요</b><p>아파트 이름을 줄여서 검색하거나,<br>지역 탭에서 골라 보세요. 목록에 없어도 모델명으로 찾을 수 있어요.</p><button class="btn btn-soft btn-sm" type="button" data-act="gotoModel">모델명으로 찾기</button></div>' + pressSitesHtml(pressSitesFor(f.q));
        }
      } else {
        const shown = list.slice(0, f.limit);
        const ps = pressSitesFor(f.q);
        body.innerHTML = head + mfrHtml + '<div class="clist">' + shown.map(complexCardHtml).join('') + '</div>' +
          (list.length > shown.length ? '<div class="ad-more-wrap"><button class="btn btn-ghost btn-sm" type="button" data-act="frontMore">더 보기 (' + (list.length - shown.length) + '개 남음)</button></div>' : '') +
          (ps.length ? pressSitesHtml(ps) : '');
      }
      return;
    }
    // 처음 화면 — 지역별·규격별·대수 순
    const areas = (m.areas || []).filter((a) => a.id !== 'all' && a.count > 0);
    const top5 = S.items.slice().sort((a, b) => b.qty - a.qty).slice(0, 5);
    body.innerHTML =
      '<div class="sec-head"><h2>지역별로 찾기</h2><span class="sec-sub">시·도별 · 지도 없이 목록으로</span></div>' +
      '<div class="quick-grid">' + areas.map((a) => '<button type="button" class="quick-card" data-act="pickArea" data-scope="front" data-area="' + a.id + '"><strong>' + esc(a.label) + '</strong><span>' + a.count + '개 단지 · ' + qtyShort(a.qty) + '대</span><span class="q-arrow">→</span></button>').join('') + '</div>' +
      '<div class="sec-head"><h2>규격별로 찾기</h2><span class="sec-sub">풍량(CMH)</span></div>' +
      '<div class="spec-row">' + (m.specs || []).filter((s) => s.spec !== '미상').map((s) => '<button type="button" class="chip" data-act="pickSpec" data-spec="' + esc(s.spec) + '">' + esc(s.spec) + ' <span class="cnt">' + s.count + '</span></button>').join('') +
      (S.cendori ? '<button type="button" class="chip" data-act="pickBrandGo" data-brand="센도리">센도리 모델로 찾기 →</button>' : '') + '</div>' +
      (S.mc ? mcSectionHtml(mcList()) : '') +
      '<div class="sec-head"><h2>납품 대수 많은 단지</h2><span class="sec-sub">TOP 5</span></div>' +
      '<div class="clist">' + top5.map(complexCardHtml).join('') + '</div>';
  }

  /* ══════════════════════════════════════════════════════════════════════
     전용관(단지별 앱 모드) — ?apt=<id> / #apt=<id>
     · 그 단지의 납품 규격·키트를 화면에 바로 띄우고, 동·호수/연락처만 받아
       문자 주문·주문서 복사·전화 상담까지 한 화면에서 끝낸다.
     ══════════════════════════════════════════════════════════════════════ */
  function readAptParam() {
    try {
      const sp = new URLSearchParams(location.search || '');
      let v = sp.get('apt');
      if (!v && location.hash) {
        const m = location.hash.replace(/^#/, '').match(/(?:^|&)apt=([^&]+)/);
        if (m) { try { v = decodeURIComponent(m[1]); } catch (e) { v = m[1]; } }
      }
      v = String(v || '').trim();
      return /^[A-Za-z0-9_-]+$/.test(v) ? v : '';
    } catch (e) { return ''; }
  }
  function aptShortName(c) {
    const full = String((c && c.name) || '').trim();
    const dropWord = /(?:주택재개발|주택재건축|재개발|재건축|정비사업|도시개발사업|도시개발|지구단위계획)$/;
    const s = full
      .replace(/\b[A-Za-z]{1,3}\s?[-·]?\s?\d(?:[\d·.\-~]*\d)?/g, ' ')
      .split(/\s+/)
      .filter((p) => p && !dropWord.test(p) && !/^\d+(?:[-·]\d+)+$/.test(p))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    return (s.length >= 4 && s.length <= 24) ? s : full;
  }
  function applyBranding() {
    const c = S.aptId ? S.byId.get(S.aptId) : null;
    const st = $('.brand-name strong'), em = $('.brand-name em'), btn = $('#brandBtn');
    const desc = document.querySelector('meta[name="description"]');
    const tabHome = $('#tabbar .tab[data-tab="home"] span:last-child');
    if (c) {
      const short = aptShortName(c);
      document.title = short + ' · 환기필터·에어컨 세척 전용관 — 에어패스 필터찾기';
      if (st) st.textContent = short + ' 전용관';
      if (em) em.textContent = '입주민 전용 · 환기필터·에어컨 세척';
      if (btn) btn.setAttribute('aria-label', short + ' 전용관 처음 화면');
      if (desc) desc.setAttribute('content', short + ' 입주민 전용 환기필터·에어컨 세척 공동구매 — 납품 규격 ' + c.specText + '에 맞는 호환 필터와 에어컨 완전 분해 세척을 골라 동·호수와 연락처만 입력하고 바로 주문하세요.');
      if (tabHome) tabHome.textContent = '우리 단지';
      document.body.classList.add('apt-mode');
    } else {
      document.title = DEFAULT_DOC_TITLE;
      if (st) st.textContent = '에어패스 필터찾기';
      if (em) em.textContent = '아파트 전열교환기 필터 검색·주문';
      if (btn) btn.setAttribute('aria-label', '에어패스 필터찾기 처음 화면');
      if (desc) desc.setAttribute('content', DEFAULT_DOC_DESC);
      if (tabHome) tabHome.textContent = '찾기';
      document.body.classList.remove('apt-mode');
    }
  }
  function ensureAptPreselect(c) {
    if (!c || S.cart.length) return;
    const key = 'c:' + c.id + ':set1';
    S.cartMeta[key] = { complexId: c.id, place: c.name, specText: c.specText, type: 'set1' };
    S.cart.push({ key: key, qty: 1, complexId: c.id, place: c.name, specText: c.specText, type: 'set1' });
    saveJSON(LS.cart, S.cart);
  }
  function aptCtx(c) { return { keyBase: 'c:' + c.id, complexId: c.id, place: c.name, specText: c.specText }; }
  const AC_MAX_UNITS = 9;
  function acZero() { return { wall: 0, stand: 0, ceiling: 0 }; }
  function acNorm(v) {
    const out = acZero();
    if (!v) return out;
    if (Array.isArray(v)) { v.forEach((k) => { if (k in out) out[k] = 1; }); return out; }
    AC_CLEAN.forEach((a) => { const n = parseInt(v[a.k], 10); out[a.k] = (isFinite(n) && n > 0) ? Math.min(AC_MAX_UNITS, n) : 0; });
    return out;
  }
  function acTotal(ac) { const o = acNorm(ac); return AC_CLEAN.reduce((s, a) => s + o[a.k], 0); }
  function acLineText(ac) {
    const o = acNorm(ac);
    return AC_CLEAN.filter((a) => o[a.k] > 0).map((a) => a.short + ' ' + o[a.k] + '대').join(', ');
  }
  function acRowHtml(a, ac, prefix) {
    const n = Number((acNorm(ac))[a.k] || 0);
    return '<div class="ac-row ' + (n > 0 ? 'is-on' : '') + '" data-ac-prefix="' + prefix + '" data-ac="' + a.k + '">' +
      '<span class="ac-row-ico" aria-hidden="true">' + ICON.ac + '</span>' +
      '<span class="ac-row-main"><b>' + esc(a.label) + '</b><small>' + esc(a.sub) + '</small></span>' +
      '<div class="ac-step" role="group" aria-label="' + esc(a.label) + ' 대수">' +
        '<button type="button" class="ac-step-btn" data-act="' + prefix + 'AcMinus" data-ac="' + a.k + '" aria-label="' + esc(a.label) + ' 1대 빼기"' + (n <= 0 ? ' aria-disabled="true"' : '') + '>−</button>' +
        '<b class="ac-step-n" aria-live="polite">' + n + '대</b>' +
        '<button type="button" class="ac-step-btn plus" data-act="' + prefix + 'AcPlus" data-ac="' + a.k + '" aria-label="' + esc(a.label) + ' 1대 더하기"' + (n >= AC_MAX_UNITS ? ' aria-disabled="true"' : '') + '>＋</button>' +
      '</div></div>';
  }
  function acRowsHtml(ac, prefix) { return '<div class="ac-rows">' + AC_CLEAN.map((a) => acRowHtml(a, ac, prefix)).join('') + '</div>'; }
  function acSectionHtml(ac, prefix) {
    return '<div class="ac-block"><div class="ac-head"><b>에어컨 분해 세척 함께 신청</b><span>대수를 고르세요 · 공구 특가 문의</span></div>' +
      acRowsHtml(ac, prefix) +
      '<div class="ac-note">방문 시 필터 교체와 동시 진행 · 견적 상담</div></div>';
  }
  /* 메인 화면용 — ❄️ 에어컨 완전 분해 세척 (공동구매 특가) · 종류별 − / + 대수 */
  function acShowcaseHtml(ac, prefix, mode) {
    const foot = mode === 'home'
      ? '<div class="ac-show-foot"><button type="button" class="btn btn-soft btn-block ac-ask-btn" id="homeAcAskBtn" data-act="homeAcAsk">에어컨 세척 견적 문의하기 →</button></div>'
      : '<div class="ac-show-foot"><div class="ac-foot-note" id="acShowFoot"></div></div>';
    return '<section class="ac-show" id="acShow' + (mode === 'home' ? 'Home' : 'Apt') + '" aria-label="에어컨 완전 분해 세척 공동구매 특가">' +
      '<div class="ac-show-head">' +
        '<span class="ac-show-snow" aria-hidden="true">❄️</span>' +
        '<div class="ac-show-ht"><h3>에어컨 완전 분해 세척 <em>공동구매 특가</em></h3><p>방문 시 필터 교체와 동시 진행 · −／＋로 대수 선택</p></div>' +
      '</div>' +
      acRowsHtml(ac, prefix) +
      foot +
      '</section>';
  }
  function paintAcRows(prefix, ac) {
    const o = acNorm(ac);
    $$('.ac-row[data-ac-prefix="' + prefix + '"]').forEach((row) => {
      const k = row.dataset.ac; const n = o[k] || 0;
      row.classList.toggle('is-on', n > 0);
      const nb = row.querySelector('.ac-step-n'); if (nb) nb.textContent = n + '대';
      const minus = row.querySelector('[data-act="' + prefix + 'AcMinus"]'); if (minus) minus.setAttribute('aria-disabled', n <= 0 ? 'true' : 'false');
      const plus = row.querySelector('[data-act="' + prefix + 'AcPlus"]'); if (plus) plus.setAttribute('aria-disabled', n >= AC_MAX_UNITS ? 'true' : 'false');
    });
  }
  function stepAc(ac, key, delta) {
    const o = acNorm(ac); if (!(key in o)) return o;
    o[key] = Math.max(0, Math.min(AC_MAX_UNITS, o[key] + delta));
    return o;
  }
  function updateHomeAcUi() {
    const btn = document.getElementById('homeAcAskBtn'); if (!btn) return;
    const n = acTotal(S.homeAc);
    btn.textContent = n ? '선택한 에어컨 세척 ' + n + '대 견적 문의하기 →' : '에어컨 세척 견적 문의하기 →';
    btn.classList.toggle('is-off', !n);
  }
  function aptCartItems() { return S.cart.filter((i) => i.complexId === S.aptId && i.type !== 'ask' && i.type !== 'acclean'); }
  function aptDraftOrder() {
    const c = S.byId.get(S.aptId); if (!c) return null;
    const items = aptCartItems();
    const ac = acNorm(S.aptForm.ac);
    const f = S.aptForm || {};
    if (!items.length && !acTotal(ac) && !f.replace) return null;
    const now = Date.now();
    return {
      id: 'AP-' + ymd(new Date(now)).slice(2) + '-',
      createdAt: now,
      place: c.name, complexId: c.id, hasComplex: true,
      items: items.map((it) => ({ label: typeLabel(it.type), spec: it.specText || '', type: it.type, qty: it.qty })),
      dongho: String(f.dongho || '').trim(), name: String(f.name || '').trim(),
      phone: String(f.phone || '').trim(), note: String(f.note || '').trim(),
      visitPref: String(f.visitPref || '').trim(),
      replace: !!f.replace, replaceNote: f.replace ? String(f.replaceNote || '').trim() : '',
      acClean: ac,
      sellerPhone: S.settings.sellerPhone
    };
  }
  function aptBuildOrder() {
    const draft = aptDraftOrder();
    if (!draft) return { err: 'kit' };
    const dg = digits(draft.phone).replace(/\+/g, '');
    if (dg.length < 9 || dg.length > 11) return { err: 'phone' };
    draft.id = draft.id + rnd(4);
    return { order: draft };
  }
  function showAptPhoneErr() {
    const pe = document.getElementById('aptPhoneErr'); if (pe) pe.classList.add('show');
    const pi = document.getElementById('aptPhone'); if (pi) pi.focus();
  }
  function saveAptOrderOnce(order) {
    const sig = [order.phone, order.dongho, order.name, order.note, order.visitPref, order.replace ? 'R' + order.replaceNote : '', acLineText(order.acClean), order.items.map((i) => i.type + 'x' + i.qty).join(',')].join('|');
    if (S.aptSavedSig === sig && S.aptLastOrderId) {
      const prev = S.orders.find((o) => o.id === S.aptLastOrderId);
      if (prev) return prev;
    }
    S.aptSavedSig = sig; S.aptLastOrderId = order.id;
    S.orders.unshift(order); if (S.orders.length > 50) S.orders = S.orders.slice(0, 50);
    saveJSON(LS.orders, S.orders);
    cloudPutOrder(order);
    return order;
  }
  function aptMainKit(c) {
    const k1 = 'c:' + c.id + ':plan1y', k2 = 'c:' + c.id + ':set1';
    if (cartQty(k1) > 0 && cartQty(k2) === 0) return 'plan1y';
    return 'set1';
  }
  function setAptKitQty(key, delta) {
    const c = S.byId.get(S.aptId); if (!c) return;
    const full = 'c:' + c.id + ':' + key;
    let ex = S.cart.find((i) => i.key === full);
    if (!ex) {
      if (delta <= 0) return;
      const meta = S.cartMeta[full] || { complexId: c.id, place: c.name, specText: c.specText, type: key };
      S.cart.push(Object.assign({ key: full, qty: 0 }, meta));
      ex = S.cart.find((i) => i.key === full);
    }
    ex.qty = Math.max(0, Math.min(99, ex.qty + delta));
    if (ex.qty <= 0) S.cart = S.cart.filter((i) => i.key !== full);
    saveJSON(LS.cart, S.cart);
    refreshOptRow(full);
    updateBadge();
    if (S.tab === 'cart' && !S.sheet) renderCart();
  }
  function pickAptKit(key) {
    const c = S.byId.get(S.aptId); if (!c) return;
    const full = 'c:' + c.id + ':' + key;
    const other = key === 'plan1y' ? 'set1' : 'plan1y';
    S.cart = S.cart.filter((i) => i.key !== ('c:' + c.id + ':' + other));
    if (cartQty(full) <= 0) {
      const meta = S.cartMeta[full] || { complexId: c.id, place: c.name, specText: c.specText, type: key };
      S.cart.push(Object.assign({ key: full, qty: 1 }, meta));
    }
    saveJSON(LS.cart, S.cart);
    updateBadge();
    renderAptHome();
  }
  function updateAptKitUi() {
    const c = S.aptId ? S.byId.get(S.aptId) : null; if (!c) return;
    const main = aptMainKit(c);
    const mainQ = cartQty('c:' + c.id + ':' + main);
    $$('#aptKitPick .kit-card').forEach((b) => {
      const on = b.dataset.kit === main && mainQ > 0;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const row = $('#aptKitQtyRow'); if (row) row.dataset.key = 'c:' + c.id + ':' + main;
    const qn = $('#aptKitSelQty'); if (qn) qn.textContent = String(mainQ);
    const t = ORDER_TYPE_MAP[main];
    const nm = $('#aptKitSelName'); if (nm && t) nm.textContent = t.label;
    const sb = $('#aptKitSelSub'); if (sb && t) sb.textContent = t.sub;
    const tot = aptCartItems().reduce((s, i) => s + i.qty, 0);
    const tm = $('#aptKitTotal'); if (tm) tm.textContent = tot ? '환기필터 ' + tot + '개 선택' : '환기필터 선택 없음';
  }
  function aptOrderSummaryText() {
    const parts = aptCartItems().map((it) => typeLabel(it.type) + ' × ' + it.qty);
    const ac = acLineText(S.aptForm.ac);
    if (ac) parts.push('에어컨 세척 ' + ac);
    if (S.aptForm.replace) parts.push('🔧 에어컨 교체·신규 설치 상담');
    return parts.length ? parts.join(' · ') : '';
  }
  /* ── 🔧 노후 에어컨 교체 · 신규 설치 상담 체크박스(전용관 · 일반 주문서 공용) ── */
  function replaceBoxHtml(prefix, on, note) {
    const cbId = prefix === 'apt' ? 'aptReplace' : 'ofReplace';
    const ntId = prefix === 'apt' ? 'aptReplaceNote' : 'ofReplaceNote';
    return '<label class="replace-box ' + (on ? 'is-on' : '') + '" for="' + cbId + '">' +
      '<input type="checkbox" id="' + cbId + '" class="replace-input"' + (on ? ' checked' : '') + '>' +
      '<span class="replace-tick" aria-hidden="true">' + ICON.check + '</span>' +
      '<span class="replace-txt"><b>🔧 노후 에어컨 교체 · 신규 설치도 상담받고 싶어요</b><small>교체·신규 설치 견적도 함께 안내해 드려요 (선택)</small></span>' +
      '</label>' +
      '<div class="field replace-note" id="' + ntId + 'Wrap"' + (on ? '' : ' hidden') + '>' +
        '<label for="' + ntId + '">교체·신규 설치 상담 메모 (선택)</label>' +
        '<input class="input" id="' + ntId + '" autocomplete="off" value="' + esc(note || '') + '" placeholder="예: 거실 스탠드 2012년식 교체 희망 / 안방 벽걸이 신규 설치">' +
      '</div>';
  }
  function bindOrderReplaceUi() {
    const cb = document.getElementById('ofReplace'); if (!cb) return;
    const box = cb.closest('.replace-box');
    const wrap = document.getElementById('ofReplaceNoteWrap');
    const nt = document.getElementById('ofReplaceNote');
    if (nt) S.orderReplace.note = nt.value;
    cb.addEventListener('change', function () {
      S.orderReplace.on = !!cb.checked;
      if (wrap) wrap.hidden = !cb.checked;
      if (box) box.classList.toggle('is-on', !!cb.checked);
      if (nt) S.orderReplace.note = nt.value;
    });
    if (nt) nt.addEventListener('input', function () { S.orderReplace.note = nt.value; });
  }
  function updateAptOrderUi() {
    if (!S.aptId) return;
    const sum = $('#aptCartSum');
    if (sum) {
      const txt = aptOrderSummaryText();
      sum.innerHTML = txt ? '<b>신청 내용</b>' + esc(txt) : '<b>신청 내용 없음</b>위에서 환기필터나 에어컨 세척을 골라 주세요.';
    }
    const acFoot = $('#acShowFoot');
    if (acFoot) {
      const ac = acLineText(S.aptForm.ac);
      acFoot.innerHTML = ac ? '<b>선택 완료</b> · ' + esc(ac) : '에어컨은 선택 사항 — ＋ 를 눌러 대수를 고르세요';
    }
    updateAptKitUi();
    const btn = $('#aptSmsBtn');
    const draft = aptDraftOrder();
    if (btn) {
      btn.href = draft ? smsHref(S.settings.sellerPhone, orderText(draft)) : '#';
      btn.classList.toggle('is-off', !draft);
    }
  }
  function renderAptHome() {
    const c = S.byId.get(S.aptId); if (!c) { S.aptId = ''; renderHome(); return; }
    const s = S.settings;
    const v = $('#view-home');
    const ctx = aptCtx(c);
    const f = S.aptForm;
    const short = aptShortName(c);
    ORDER_TYPES.forEach((t) => { S.cartMeta[ctx.keyBase + ':' + t.k] = { complexId: c.id, place: c.name, specText: c.specText, type: t.k }; });
    v.innerHTML =
      '<header class="apt-hero apt-hero-mini">' +
        '<div class="apt-kicker">' + ICON.check + ' 입주민 전용 · 환기필터·에어컨 세척 공동구매</div>' +
        '<h1 class="apt-name" title="' + esc(c.name) + '">' + esc(short) + '</h1>' +
        '<div class="apt-facts"><span><b>' + esc(c.specText) + '</b></span><span><b>' + won(c.qty) + '대</b></span><span>' + esc(c.sido === '미상' ? '기타' : c.sido) + (c.district ? ' ' + esc(c.district) : '') + '</span></div>' +
        '<p class="apt-sub">' + esc(c.builder) + ' 시공 · (주)에어패스 환기장비 납품 단지</p>' +
      '</header>' +
      '<section class="apt-block" id="aptChoice" aria-label="공동구매 선택">' +
        '<div class="blk-head"><h2>공동구매 선택</h2><span class="blk-sub" id="aptKitTotal"></span></div>' +
        '<h3 class="blk-subhead">환기필터 <small>1회분 / 1년치</small></h3>' +
        '<div class="kit-pick" id="aptKitPick">' +
          '<button type="button" class="kit-card" data-act="aptKitPick" data-kit="set1" aria-pressed="false">' +
            '<span class="kit-t">1회분</span><span class="kit-d">기본 1세트<br>프리필터 + 헤파(H13)</span></button>' +
          '<button type="button" class="kit-card" data-act="aptKitPick" data-kit="plan1y" aria-pressed="false">' +
            '<span class="kit-tag">1년치</span><span class="kit-t">1년치</span><span class="kit-d">정기교체 패키지<br>2세트 · 6개월 간격</span></button>' +
        '</div>' +
        '<div class="kit-qty-row" id="aptKitQtyRow" data-key="' + ctx.keyBase + ':set1">' +
          '<div class="kit-qty-info"><b id="aptKitSelName">기본 1세트</b><span id="aptKitSelSub"></span></div>' +
          '<div class="qty"><button type="button" data-act="aptKitMinus" aria-label="수량 빼기">−</button><b id="aptKitSelQty">0</b><button type="button" data-act="aptKitPlus" aria-label="수량 더하기">＋</button></div>' +
        '</div>' +
        '<button type="button" class="kit-more-link" id="aptKitMoreBtn" data-act="aptKitMore" aria-expanded="' + (S.aptKitMoreOpen ? 'true' : 'false') + '">' + (S.aptKitMoreOpen ? '다른 구성 접기 ▴' : '다른 구성 보기 (개별 필터 · 4세트) ▾') + '</button>' +
        '<div id="aptKitDetails" class="kit-details"' + (S.aptKitMoreOpen ? '' : ' hidden') + '>' +
          '<div id="optList" class="apt-opts">' +
            '<div class="kit-group-head"><b>1회 교체</b><span>개별 필터</span></div>' +
            ['set1', 'pre1', 'hepa1', 'carbon1'].map((k) => optRowHtml(ctx, k)).join('') +
            '<div class="kit-group-head plan"><b>1년치 정기교체</b><span>2~4세트 패키지</span></div>' +
            ['plan1y', 'plan1y4'].map((k) => optRowHtml(ctx, k, 'opt-plan')).join('') +
          '</div>' +
          '<p class="kit-details-note">모델명을 알면 더 정확히 확인할 수 있어요. <button type="button" class="link-btn" data-act="gotoModel">모델명으로 찾기 →</button></p>' +
        '</div>' +
        acShowcaseHtml(f.ac, 'apt', 'apt') +
      '</section>' +
      '<section class="apt-block" id="aptOrderBlock" aria-label="주문 정보 입력">' +
        '<div class="blk-head"><h2>주문 정보</h2><span class="blk-sub">문자로 신청</span></div>' +
        '<div class="apt-sum" id="aptCartSum"></div>' +
        '<div class="field"><label for="aptDongho">동 · 호수</label><input class="input" id="aptDongho" autocomplete="off" value="' + esc(f.dongho) + '" placeholder="예: 105동 1203호"></div>' +
        '<div class="field"><label for="aptPhone">연락처 (필수)</label><input class="input" id="aptPhone" type="tel" inputmode="tel" autocomplete="tel" value="' + esc(f.phone) + '" placeholder="010-0000-0000"><div class="form-error" id="aptPhoneErr">연락처를 정확히 입력해 주세요 (예: 010-1234-5678)</div></div>' +
        replaceBoxHtml('apt', !!f.replace, f.replaceNote) +
        '<button type="button" class="apt-more-link" id="aptFormMoreBtn" data-act="aptFormMore" aria-expanded="' + (S.aptFormMoreOpen ? 'true' : 'false') + '">' + (S.aptFormMoreOpen ? '이름 · 요청사항 · 희망일시 접기 ▴' : '이름 · 요청사항 · 희망일시 입력 (선택) ▾') + '</button>' +
        '<div id="aptFormMore"' + (S.aptFormMoreOpen ? '' : ' hidden') + '>' +
          '<div class="field"><label for="aptName">주문자명 (선택)</label><input class="input" id="aptName" autocomplete="name" value="' + esc(f.name) + '" placeholder="예: 김기영"></div>' +
          '<div class="field"><label for="aptVisitPref">희망 방문일시 (선택)</label><input class="input" id="aptVisitPref" autocomplete="off" value="' + esc(f.visitPref || '') + '" placeholder="예: 12/22 토요일 오전 / 평일 오후"></div>' +
          '<div class="field"><label for="aptNote">요청사항 (선택)</label><textarea class="textarea" id="aptNote" placeholder="예: 프리필터만 먼저 받아보고 싶어요 / 방문 교체 문의">' + esc(f.note) + '</textarea></div>' +
        '</div>' +
        '<div class="apt-actions">' +
          '<a class="btn btn-primary btn-block apt-submit" id="aptSmsBtn" href="#" data-act="aptSms">' + ICON.sms + ' 공동구매 신청하기 (문자)</a>' +
        '</div>' +
        '<div class="apt-sub-actions"><button type="button" class="link-btn" data-act="aptCopy">주문서 복사</button><i>·</i><a class="link-btn" href="' + telHref(s.sellerPhone) + '">' + ICON.phone + ' 전화 상담 ' + esc(s.sellerPhone) + '</a></div>' +
        '<p class="apt-fine">신청 버튼을 누르면 문자 앱에 주문 내용이 채워져요. 전송만 누르시면 돼요.</p>' +
      '</section>' +
      footHtml() +
      '<div class="apt-foot-link"><button type="button" class="apt-all-link" data-act="exitApt">전체 단지 검색으로 보기 →</button></div>';

    ['aptDongho:dongho', 'aptName:name', 'aptPhone:phone', 'aptNote:note', 'aptVisitPref:visitPref'].forEach((pair) => {
      const [id, key] = pair.split(':');
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function () {
        S.aptForm[key] = el.value;
        if (key === 'phone') { const pe = document.getElementById('aptPhoneErr'); if (pe) pe.classList.remove('show'); }
        updateAptOrderUi();
      });
    });
    const rcb = document.getElementById('aptReplace'), rnt = document.getElementById('aptReplaceNote'), rwrap = document.getElementById('aptReplaceNoteWrap'), rbox = rcb ? rcb.closest('.replace-box') : null;
    if (rcb) {
      rcb.addEventListener('change', function () {
        S.aptForm.replace = !!rcb.checked;
        if (rwrap) rwrap.hidden = !rcb.checked;
        if (rbox) rbox.classList.toggle('is-on', !!rcb.checked);
        updateAptOrderUi();
      });
    }
    if (rnt) rnt.addEventListener('input', function () { S.aptForm.replaceNote = rnt.value; });
    updateAptKitUi();
    updateAptOrderUi();
  }
  function exitApt() {
    S.aptId = '';
    try { history.replaceState(null, '', location.pathname); } catch (e) { }
    applyBranding();
    S.front.q = ''; S.front.area = 'all'; S.front.sido = ''; S.front.district = ''; S.front.spec = ''; S.front.maker = ''; S.front.limit = 24;
    if (S.tab !== 'home') showTab('home'); else renderHome();
    try { window.scrollTo({ top: 0 }); } catch (e) { }
  }

  /* ── 단지 상세(고객) ─────────────────────────────────────────────────── */
  function cartQty(key) { const x = S.cart.find((i) => i.key === key); return x ? x.qty : 0; }
  function complexSheetBody(c) {
    const specs = c.specs && c.specs.length ? c.specText : c.spec;
    let html = '<div class="cplx-head">' +
      '<div class="cplx-region">' + esc(c.region || '지역 미상') + '</div>' +
      '<div class="cplx-title">' + esc(c.name) + '</div>' +
      '<div class="cplx-sub">NO. ' + c.nos.join('·') + ' · ' + esc(c.builder) + '</div>' +
      '<div class="stat-row">' +
        '<div class="stat"><span>납품 규격</span><b class="sm">' + esc(specs) + '</b></div>' +
        '<div class="stat"><span>납품 대수</span><b>' + won(c.qty) + '대</b></div>' +
        '<div class="stat"><span>지역</span><b class="sm">' + esc(c.sido === '미상' ? '기타' : c.sido) + (c.district ? ' ' + esc(c.district) : '') + '</b></div>' +
      '</div>' +
      '<div class="info-note">' + ICON.info + '<span>이 단지에는 (주)에어패스 환기장비 <b>' + esc(specs) + '</b> 기준 <b>' + won(c.qty) + '대</b>가 납품된 기록이 있어요. 같은 풍량(CMH)이라도 제조사·연식에 따라 필터 치수가 다르니, 기기 명판의 모델명을 한 번 확인해 주세요.</span></div>' +
      (c.merged ? '<div class="info-note mint">' + ICON.info + '<span>원장에 같은 단지가 NO. ' + c.nos.join('·') + ' 두 줄(규격별)로 기록되어 있어 한 카드로 묶어 보여드려요.</span></div>' : '') +
      '</div>';
    html += '<div class="block-title"><h4>호환 필터 · 권장 교체주기</h4><span>3~6개월 주기 권장</span></div>';
    html += FILTER_PARTS.map((p) =>
      '<div class="comp"><span class="comp-badge ' + p.cls + '">' + esc(p.badge) + '</span>' +
      '<div class="comp-main"><div class="comp-name">' + esc(p.name) + '<small>' + esc(p.grade) + '</small></div><div class="comp-desc">' + esc(p.desc) + '</div></div>' +
      '<div class="comp-cycle">' + esc(p.cycle) + '<small>' + esc(p.cycleSub) + '</small></div></div>'
    ).join('');
    html += '<div class="block-title"><h4>필터 담기</h4><span>가격·배송비는 주문 후 안내</span></div>';
    const ctx = { keyBase: 'c:' + c.id, complexId: c.id, place: c.name, specText: c.specText };
    ORDER_TYPES.forEach((t) => { S.cartMeta[ctx.keyBase + ':' + t.k] = { complexId: c.id, place: c.name, specText: c.specText, type: t.k }; });
    html += '<div id="optList">' + ORDER_TYPES.map((t) => optRowHtml(ctx, t.k)).join('') + '</div>';
    html += '<p style="margin:12px 2px 0;font-size:12px;color:var(--ink-3);font-weight:600;line-height:1.55">모델명을 알면 필터 치수를 더 정확히 확인할 수 있어요. <button type="button" class="btn btn-xs btn-ghost" style="margin-left:4px" data-act="gotoModel">모델명으로 찾기 →</button></p>';
    return html;
  }
  function optRowHtml(ctx, type, extraCls, tag) {
    const key = ctx.keyBase + ':' + type;
    const t = ORDER_TYPE_MAP[type];
    const q = cartQty(key);
    return '<div class="opt ' + (q ? 'is-in ' : '') + (extraCls || '') + '" data-key="' + esc(key) + '">' +
      '<div class="opt-main"><div class="opt-name">' + esc(t.label) + (tag ? '<span class="opt-tag">' + esc(tag) + '</span>' : '') + '</div><div class="opt-sub">' + esc(t.sub) + '</div></div>' +
      '<div class="opt-side">' + (q ? qtyHtml(key, q) : '<button class="btn btn-soft btn-xs opt-add" type="button" data-act="addCart" data-key="' + esc(key) + '">＋ 담기</button>') + '</div>' +
      '</div>';
  }
  function qtyHtml(key, q) {
    return '<div class="qty"><button type="button" data-act="qtyMinus" data-key="' + esc(key) + '" aria-label="수량 빼기">−</button><b>' + q + '</b><button type="button" data-act="qtyPlus" data-key="' + esc(key) + '" aria-label="수량 더하기">+</button></div>';
  }
  function complexSheetFoot(c) {
    const n = S.cart.reduce((a, b) => a + b.qty, 0);
    const s = S.settings;
    return '<a class="btn btn-mint" style="flex:none" href="' + telHref(s.sellerPhone) + '">' + ICON.phone + ' 전화 문의</a>' +
      '<button class="btn btn-primary" style="flex:1" type="button" data-act="goCart" id="sheetCartBtn">' + (n ? '장바구니 ' + n + '개 · 주문하기' : '장바구니 보기') + '</button>';
  }
  function refreshOptRow(key) {
    const q = cartQty(key);
    $$('.opt').forEach((row) => {
      if (row.dataset.key !== key) return;
      row.classList.toggle('is-in', !!q);
      const slot = row.querySelector('.opt-side'); if (!slot) return;
      slot.innerHTML = q ? qtyHtml(key, q) : '<button class="btn btn-soft btn-xs opt-add" type="button" data-act="addCart" data-key="' + esc(key) + '">＋ 담기</button>';
    });
    const btn = document.getElementById('sheetCartBtn');
    if (btn) { const n = S.cart.reduce((a, b) => a + b.qty, 0); btn.textContent = n ? '장바구니 ' + n + '개 · 주문하기' : '장바구니 보기'; }
    updateBadge();
    if (S.aptId) updateAptOrderUi();
  }
  function cartAdd(key) {
    const meta = S.cartMeta[key] || S.sheetMeta && S.sheetMeta[key];
    if (!meta) return;
    const ex = S.cart.find((i) => i.key === key);
    if (ex) ex.qty += 1; else S.cart.push(Object.assign({ key: key, qty: 1 }, meta));
    saveJSON(LS.cart, S.cart);
    refreshOptRow(key);
    if (S.tab === 'cart' && !S.sheet) renderCart();
    toast((ORDER_TYPE_MAP[meta.type] ? ORDER_TYPE_MAP[meta.type].label : '필터') + ' 담았어요');
  }
  function cartQtyChange(key, delta) {
    const ex = S.cart.find((i) => i.key === key); if (!ex) return;
    ex.qty += delta;
    if (ex.qty <= 0) S.cart = S.cart.filter((i) => i.key !== key);
    saveJSON(LS.cart, S.cart);
    refreshOptRow(key);
    updateBadge();
    if (S.sheet && S.sheet.type === 'complex') { /* row refreshed above */ }
    if (S.tab === 'cart') renderCart();
  }
  function cartRemove(key) {
    S.cart = S.cart.filter((i) => i.key !== key);
    saveJSON(LS.cart, S.cart); updateBadge();
    if (S.tab === 'cart') renderCart();
    if (S.sheet && S.sheet.type === 'complex') refreshOptRow(key);
  }

  /* ══════════════════════════════════════════════════════════════════════
     앞단 — 모델명으로 찾기
     ══════════════════════════════════════════════════════════════════════ */
  function renderBrandChips() {
    const el = $('#brandChips'); if (!el) return;
    const b = S.model.brand;
    el.innerHTML = '<button type="button" class="chip ' + (!b ? 'is-on' : '') + '" data-act="pickBrand" data-brand="">전체</button>' +
      (S.models.brands || []).map((x) => '<button type="button" class="chip ' + (b === x ? 'is-on' : '') + '" data-act="pickBrand" data-brand="' + esc(x) + '">' + esc(x) + '</button>').join('');
  }
  function modelHits() {
    const st = S.model, qn = norm(st.q);
    if (st.brand === '기타') return [];
    return (S.models.items || []).filter((it) => {
      if (st.brand && it.brand !== st.brand) return false;
      if (!qn) return true;
      return norm(it.model).indexOf(qn) >= 0 || norm(it.brand).indexOf(qn) >= 0 || norm(it.cmh).indexOf(qn) >= 0 ||
        norm(it.size).indexOf(qn) >= 0 || norm(it.series).indexOf(qn) >= 0 || norm(it.filterText).indexOf(qn) >= 0;
    });
  }
  function renderModel() {
    const md = S.models, st = S.model;
    const v = $('#view-model');
    v.innerHTML =
      '<div class="panel">' +
        '<h2>모델명으로 필터 찾기</h2>' +
        '<p class="lead">아파트 목록에 없거나 힘펠·경동나비엔·하츠·센도리·정민 등 다른 브랜드의 전열교환기라도, 모델명이나 필터 치수로 호환 필터를 찾을 수 있어요.</p>' +
        '<div class="field"><label>전열교환기 브랜드</label><div id="brandChips" style="display:flex;gap:6px;flex-wrap:wrap"></div></div>' +
        '<div class="field"><label for="modelQ">모델명</label><input class="input" id="modelQ" autocomplete="off" value="' + esc(st.q) + '" placeholder="예: HRD-150, V0150HDC-B, PHES-150P-JMBP/2"></div>' +
        '<div class="field"><label>또는 필터 치수 직접 입력 (mm)</label>' +
          '<div class="dim-row"><input class="input" id="dimW" inputmode="numeric" autocomplete="off" placeholder="가로" value="' + esc(st.w) + '"><input class="input" id="dimH" inputmode="numeric" autocomplete="off" placeholder="세로" value="' + esc(st.h) + '"><input class="input" id="dimD" inputmode="numeric" autocomplete="off" placeholder="두께" value="' + esc(st.d) + '"></div>' +
        '</div>' +
      '</div>' +
      '<div id="modelResult"></div>' +
      '<div class="panel" style="margin-top:10px">' +
        '<h4 style="font-size:15px;font-weight:800">모델명 확인 방법</h4>' +
        '<ul class="guide-list">' + (md.guide || []).map((g) => '<li>' + esc(g) + '</li>').join('') + '</ul>' +
        '<p style="font-size:11.5px;color:var(--ink-3);font-weight:600;margin-top:6px;line-height:1.5">' + esc(md.note) + '</p>' +
      '</div>';
    renderBrandChips();
    const q = $('#modelQ');
    q.addEventListener('input', function () { st.q = q.value; renderModelResult(); });
    ['dimW: w', 'dimH: h', 'dimD: d'].forEach((pair) => {
      const [id, key] = pair.split(': ');
      const el = document.getElementById(id);
      el.addEventListener('input', function () { st[key] = el.value.replace(/[^0-9]/g, ''); renderModelResult(); });
    });
    renderModelResult();
  }
  function renderModelResult() {
    const box = $('#modelResult'); if (!box) return;
    const st = S.model, md = S.models;
    const hits = modelHits();
    const w = parseInt(st.w || '0', 10), h = parseInt(st.h || '0', 10), d = parseInt(st.d || '0', 10);
    const hasDim = w > 0 && h > 0 && d > 0;
    const dimStr = hasDim ? (w + '×' + h + '×' + d + ' mm') : '';
    let html = '';
    if (hits.length > 4) {
      html += '<div class="panel" style="margin-top:10px"><div style="font-size:14.5px;font-weight:800;margin-bottom:6px">‘' + esc([st.brand, st.q.trim()].filter(Boolean).join(' ')) + '’ 모델 ' + hits.length + '개 — 하나를 고르면 필터 정보가 나와요</div>' +
        '<div class="model-list">' + hits.map((it) => '<button type="button" class="model-row" data-act="pickModel" data-model="' + esc(it.model) + '"><span class="mr-model">' + esc(it.model) + '</span><span class="mr-meta">' + esc(it.cmh) + 'CMH · ' + esc(it.filterText || (it.size ? it.size + 'mm' : '')) + '</span></button>').join('') + '</div></div>';
    } else {
      hits.forEach((it) => { html += modelHitCardHtml(it); });
    }
    if (hasDim) {
      const pseudo = { key: 'dim:' + dimStr, complexId: null, place: '필터 치수 문의', specText: dimStr, type: 'ask', label: '직접 입력한 치수 확인 문의', qty: 1 };
      html += '<div class="model-miss"><b style="color:var(--ink);font-size:14.5px">직접 입력한 필터 치수 · ' + esc(dimStr) + '</b><br>이 치수로 맞는 필터를 확인해 드려요. 문의를 남겨 주세요.' +
        '<div style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-act="modelAsk" data-place="필터 치수 문의" data-spec="' + esc(dimStr) + '">이 치수로 문의하기</button></div></div>';
    }
    if (st.brand || st.q.trim()) {
      if (!hits.length) {
        const label = [st.brand, st.q.trim()].filter(Boolean).join(' ');
        html += '<div class="model-miss"><b style="color:var(--ink);font-size:14.5px">‘' + esc(label) + '’ — 아직 등록되지 않은 모델이에요.</b><br>모델명(또는 가로×세로×두께 실측 치수)을 남겨 주시면 확인해서 맞는 필터를 안내해 드려요.' +
          '<div style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-act="modelAsk" data-place="모델 확인 문의 · ' + esc(label) + '" data-spec="">이 모델 문의하기</button></div></div>';
      } else if (hits.length && !hasDim) {
        html += '<p style="margin:12px 4px 0;font-size:12px;color:var(--ink-3);font-weight:600">찾는 모델이 없나요? 모델명을 남기면 확인해서 안내해 드려요. <button class="btn btn-xs btn-ghost" type="button" data-act="modelAsk" data-place="모델 확인 문의 · ' + esc([st.brand, st.q.trim()].filter(Boolean).join(' ')) + '" data-spec="">문의하기</button></p>';
      }
    } else if (!hasDim) {
      html += '<div class="model-miss" style="border-style:solid;border-color:var(--line)"><b style="color:var(--ink);font-size:14.5px">브랜드를 고르거나 모델명을 입력해 보세요.</b><br>위 목록에 없는 브랜드·모델도 문의로 접수하면 확인해서 안내해 드려요.</div>';
    }
    box.innerHTML = html + brandInfoHtml(st.brand);
  }
  function brandData(brand) { if (brand === '센도리') return S.cendori; if (brand === '정민') return S.jeongmin; return null; }
  function brandInfoHtml(brand) {
    const d = brandData(brand); if (!d) return '';
    if (brand === '센도리') return pressSitesHtml(d.pressSites) + makerCountHtml('센도리') + (d.sourceNote ? '<p class="site-fine" style="margin:8px 4px 0">' + esc(d.sourceNote) + '</p>' : '');
    if (brand === '정민') {
      return '<div class="site-box">' +
        '<div class="site-title">정민 전열교환기 참고 정보 <small>(JEONGMIN · 하츠 OEM 포함)</small></div>' +
        '<div class="site-note" style="margin-top:6px;font-size:12.5px;color:var(--ink);font-weight:700">참고 시세 · ' + esc(d.priceText) + '</div>' +
        '<div class="site-note">' + esc(d.brandNote) + '</div>' +
        '<div class="site-note" style="margin-top:6px"><b style="color:var(--ink)">주요 납품·시공사 참고</b> · ' + (d.builders || []).map(esc).join(' · ') + '</div>' +
        '<div class="site-fine">' + esc(d.builderNote || '') + ' · ' + esc(d.priceNote || '') + '</div>' +
        '</div>' + makerCountHtml('정민');
    }
    return '';
  }
  function modelHitCardHtml(it) {
    const keyBase = 'm:' + it.brand + ':' + it.model;
    const place = it.brand + ' ' + it.model;
    const hasSize = !!it.size;
    const specText = hasSize ? (it.size + 'mm') : (it.filterText || '');
    const types = hasSize ? ['set1', 'pre1', 'hepa1', 'carbon1'] : ['set1', 'pre1', 'hepa1', 'plan1y', 'plan1y4'];
    const ctx = { keyBase: keyBase, complexId: null, place: place, specText: specText };
    const bd = brandData(it.brand);
    types.forEach((t) => { S.cartMeta[keyBase + ':' + t] = { complexId: null, place: place, specText: specText, type: t }; });
    let head = '';
    if (hasSize) {
      head = '<div class="mh-size"><b>' + esc(it.size) + '</b><span>mm · 필터 규격(가로×세로×두께)</span></div>' +
        '<div class="mh-line">전열교환기 ' + esc(it.cmh) + 'CMH급 · 주문 전 기기 명판 모델명을 한 번 더 확인해 주세요.</div>';
    } else {
      const extraNote = it.priceKind === 'ask' ? ((S.cendori && S.cendori.askNote) || '') : (it.priceKind === 'market' && bd ? (bd.priceNote || '') : '');
      head = '<div class="mh-lines">' +
        '<div class="mh-line"><span>필터 구성</span><b>' + esc(it.filterText || '-') + '</b></div>' +
        '<div class="mh-line"><span>교체주기</span><b>' + esc(it.cycleText || '-') + '</b></div>' +
        '<div class="mh-line"><span>풍량 · 형태</span><b>' + esc(it.cmh) + 'CMH · ' + esc(it.series || '-') + '</b></div>' +
        '</div>' +
        '<div class="mh-price"><span>' + (it.priceKind === 'market' ? '참고 시세' : '정품 참고가') + '</span><b>' + esc(it.price || '가격문의') + '</b>' +
          (extraNote ? '<em>' + esc(extraNote) + '</em>' : '') +
          (it.url ? '<a href="' + esc(it.url) + '" target="_blank" rel="noopener">센도리몰에서 보기 ↗</a>' : '') + '</div>' +
        '<div class="mh-fine">' + esc(it.productName || '') + (it.priceKind === 'price' && S.cendori ? ' · ' + esc(S.cendori.priceNote) : '') + '</div>' +
        ((it.brand === '정민' && bd && bd.brandNote) ? '<div class="info-note" style="margin-top:8px">' + ICON.info + '<span>' + esc(bd.brandNote) + '</span></div>' : '');
    }
    return '<div class="model-hit">' +
      '<div class="mh-top">' + ICON.check + ' 등록된 모델이에요</div>' +
      '<div class="mh-model">' + esc(place) + '</div>' + head +
      '<div style="margin-top:10px">' + types.map((t) => optRowHtml(ctx, t)).join('') + '</div>' +
      '</div>';
  }
  function pressSitesHtml(sites) {
    if (!sites || !sites.length) return '';
    return '<div class="site-box">' +
      '<div class="site-title">📰 기사로 확인된 센도리 공급 지역 <small>(참고 · 단지별 모델 미확인)</small></div>' +
      '<ul class="site-list">' + sites.map((s) => '<li><b>' + esc(s.name) + '</b> <span>' + esc(s.builder) + ' · ' + esc(s.region) + '</span>' +
        ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.source || '기사') + ' ↗</a>' +
        '<div class="site-note">' + esc(s.note) + '</div></li>').join('') + '</ul>' +
      '<p class="site-fine">' + esc((S.cendori && S.cendori.pressNote) || '') + '</p></div>';
  }
  function pressSitesFor(qstr) {
    const qn = norm(qstr || ''); if (!qn || !S.cendori) return [];
    return (S.cendori.pressSites || []).filter((s) => (s.keys || []).some((k) => qn.indexOf(norm(k)) >= 0 || norm(k).indexOf(qn) >= 0) || norm(s.region).indexOf(qn) >= 0 || norm(s.name).indexOf(qn) >= 0);
  }

  /* ══════════════════════════════════════════════════════════════════════
     앞단 — 장바구니 · 주문 · 주문내역
     ══════════════════════════════════════════════════════════════════════ */
  function typeLabel(type) { const t = ORDER_TYPE_MAP[type]; return t ? t.label : (type === 'ask' ? '모델 확인 문의' : (type === 'acclean' ? '에어컨 분해 세척 문의' : '필터')); }
  function cartItemSub(it) { return (it.place || '') + (it.specText ? ' · ' + it.specText : ''); }

  function renderCart() {
    const v = $('#view-cart');
    if (!S.cart.length) {
      v.innerHTML = '<div class="empty"><div class="em-ico">' + ICON.cart + '</div><b>장바구니가 비어 있어요</b><p>아파트를 찾아 우리 집 전열교환기 규격에 맞는 필터를 담아 보세요.</p><button class="btn btn-primary btn-sm" type="button" data-act="goHome">아파트 찾기</button></div>';
      return;
    }
    const total = S.cart.reduce((a, b) => a + b.qty, 0);
    v.innerHTML =
      '<div class="sec-head" style="margin-top:4px"><h2>장바구니</h2><span class="sec-sub">' + S.cart.length + '개 품목 · 총 ' + total + '개</span></div>' +
      S.cart.map((it) =>
        '<div class="cart-item">' +
          '<div class="cart-main"><div class="ci-name">' + esc(typeLabel(it.type)) + '</div><div class="ci-sub">' + esc(it.place || '') + '</div>' +
          '<div class="ci-spec"><span class="pill pill-blue">' + esc(it.specText || '') + '</span></div></div>' +
          qtyHtml(it.key, it.qty) +
          '<button class="cart-remove" type="button" data-act="cartRemove" data-key="' + esc(it.key) + '" aria-label="삭제">' + ICON.x + '</button>' +
        '</div>'
      ).join('') +
      '<div class="cart-sum"><div class="cs-row"><span>총 수량</span><b>' + total + '개</b></div><div class="cs-row"><span>가격·배송비</span><b>주문 후 안내</b></div>' +
      '<div class="cs-note">주문서를 만들면 문자·전화로 바로 보낼 수 있어요. 단지와 규격은 자동으로 들어가요.</div></div>' +
      '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn btn-ghost" type="button" data-act="goHome">＋ 더 담기</button><button class="btn btn-primary" style="flex:1" type="button" data-act="openOrder">주문 · 문의하기</button></div>' +
      '<div class="foot" style="margin-top:18px"><div class="foot-contact"><a class="fc-phone" href="' + telHref(S.settings.sellerPhone) + '">' + ICON.phone + esc(S.settings.sellerPhone) + '</a><span>' + esc(S.settings.hours || '') + '</span></div></div>';
  }

  function placeOfItems(items) {
    if (!items.length) return '';
    const first = items[0];
    if (first.complexId) {
      const ids = Array.from(new Set(items.map((i) => i.complexId).filter(Boolean)));
      if (ids.length === 1) { const c = S.byId.get(ids[0]); return c ? c.name : ''; }
      return ids.map((id) => { const c = S.byId.get(id); return c ? c.name : ''; }).filter(Boolean).join(', ');
    }
    return first.place || '모델 문의';
  }
  function openOrder(itemsOverride, acInit) {
    let items = itemsOverride && itemsOverride.length ? itemsOverride : S.cart;
    if (itemsOverride && itemsOverride.length) {
      // pseudo item → cart 형식으로
      items = itemsOverride.map((it) => ({ key: it.key, complexId: null, place: it.place, specText: it.specText || '', type: it.type || 'ask', qty: it.qty || 1, label: it.label }));
    }
    if (!items.length) { toast('먼저 필터를 담아 주세요'); return; }
    S.orderAc = acNorm(acInit);
    S.orderReplace = { on: false, note: '' };
    S.sheet = { type: 'order', items: items, title: items[0].complexId ? '주문 · 문의' : (items[0].type === 'acclean' ? '에어컨 세척 문의' : '모델 문의') };
    renderSheet();
  }
  function orderFormBody(items) {
    const hasComplex = !!items[0].complexId;
    const place = placeOfItems(items);
    const rows = items.map((it) =>
      '<div class="sb-item"><span>' + esc(typeLabel(it.type)) + (it.specText ? ' · ' + esc(it.specText) : '') + '</span><b>× ' + it.qty + '</b></div>').join('');
    return '<div class="sum-box" style="margin-bottom:4px"><div style="font-size:12px;font-weight:800;color:var(--blue-d);margin-bottom:4px">' + esc(place || '') + '</div>' + rows + '</div>' +
      (hasComplex ? '' : '<div class="field"><label for="ofApt">아파트 · 단지명 (선택)</label><input class="input" id="ofApt" autocomplete="off" placeholder="예: 수완 진흥더루벤스 105동"></div>') +
      (hasComplex ? '<div class="field"><label for="ofDongho">동 · 호수 (선택)</label><input class="input" id="ofDongho" autocomplete="off" placeholder="예: 105동 1203호"></div>' : '') +
      '<div class="field"><label for="ofName">주문자명 (선택)</label><input class="input" id="ofName" autocomplete="name" placeholder="예: 김기영"></div>' +
      '<div class="field"><label for="ofPhone">연락처 (필수)</label><input class="input" id="ofPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000"><div class="form-error" id="ofPhoneErr">연락처를 정확히 입력해 주세요 (예: 010-1234-5678)</div></div>' +
      '<div class="field"><label for="ofNote">요청사항 (선택)</label><textarea class="textarea" id="ofNote" placeholder="예: 프리필터만 먼저 받아보고 싶어요 / 방문 교체 문의"></textarea></div>' +
      '<div class="field"><label for="ofVisitPref">희망 방문일시 (선택)</label><input class="input" id="ofVisitPref" autocomplete="off" placeholder="예: 12/22 토요일 오전 / 평일 오후"></div>' +
      replaceBoxHtml('of', !!S.orderReplace.on, S.orderReplace.note) +
      acSectionHtml(S.orderAc, 'order') +
      '<p style="margin:10px 2px 0;font-size:11.5px;color:var(--ink-3);font-weight:600;line-height:1.5">주문서를 만들면 이 기기에 저장되고, 문자·전화로 보낼 수 있어요.<br>판매자 연락처: ' + esc(S.settings.sellerPhone) + '</p>';
  }
  function orderLogoItem(it) { return { label: typeLabel(it.type), spec: it.specText || '', type: it.type, qty: it.qty }; }
  function submitOrder() {
    const sheet = S.sheet; if (!sheet || sheet.type !== 'order') return;
    const items = sheet.items;
    const hasComplex = !!items[0].complexId;
    const phoneEl = document.getElementById('ofPhone');
    const phone = (phoneEl.value || '').trim();
    const dg = digits(phone).replace(/\+/g, '');
    if (dg.length < 9 || dg.length > 11) { $('#ofPhoneErr').classList.add('show'); phoneEl.focus(); return; }
    const dongho = hasComplex ? ((document.getElementById('ofDongho') || {}).value || '').trim() : '';
    const apt = hasComplex ? '' : ((document.getElementById('ofApt') || {}).value || '').trim();
    const name = ((document.getElementById('ofName') || {}).value || '').trim();
    const note = ((document.getElementById('ofNote') || {}).value || '').trim();
    const visitPref = ((document.getElementById('ofVisitPref') || {}).value || '').trim();
    const replace = !!S.orderReplace.on;
    const replaceNote = replace ? (((document.getElementById('ofReplaceNote') || {}).value || '').trim()) : '';
    const now = Date.now();
    const order = {
      id: 'AP-' + ymd(new Date(now)).slice(2) + '-' + rnd(4),
      createdAt: now,
      place: placeOfItems(items) + (apt ? ' / ' + apt : ''),
      hasComplex: hasComplex,
      items: items.map(orderLogoItem),
      dongho: dongho, name: name, phone: phone, note: note,
      visitPref: visitPref, replace: replace, replaceNote: replaceNote,
      acClean: acNorm(S.orderAc),
      sellerPhone: S.settings.sellerPhone
    };
    S.orderAc = acZero(); S.orderReplace = { on: false, note: '' };
    S.orders.unshift(order); if (S.orders.length > 50) S.orders = S.orders.slice(0, 50);
    saveJSON(LS.orders, S.orders);
    cloudPutOrder(order);
    if (!hasComplex) { /* 모델 문의는 장바구니와 별개 */ } else { S.cart = []; saveJSON(LS.cart, S.cart); updateBadge(); }
    S.sheet = { type: 'orderDone', order: order };
    renderSheet();
    toast('주문서를 저장했어요 · 문자로 보내 주세요');
  }
  function orderText(o) {
    const lines = ['[에어패스 필터 주문] ' + o.id, '· 단지/모델: ' + (o.place || '-')];
    (o.items || []).forEach((it) => { lines.push('· ' + it.label + ' × ' + it.qty + (it.spec ? ' (' + it.spec + ')' : '')); });
    if (acTotal(o.acClean) > 0) lines.push('· 에어컨 분해 세척 함께 신청: ' + acLineText(o.acClean) + ' (방문 시 동시 진행 · 견적 상담)');
    if (o.replace) lines.push('· 🔧 에어컨 교체·신규 설치 상담: 희망' + (o.replaceNote ? ' (' + o.replaceNote + ')' : ''));
    if (o.visitPref) lines.push('· 희망일시: ' + o.visitPref);
    if (o.dongho) lines.push('· 동/호수: ' + o.dongho);
    if (o.name) lines.push('· 주문자: ' + o.name);
    lines.push('· 연락처: ' + o.phone);
    if (o.note) lines.push('· 요청: ' + o.note);
    return lines.join('\n');
  }
  function orderDoneBody(o) {
    const s = S.settings;
    const text = orderText(o);
    return '<div class="done-wrap">' +
      '<div class="done-ico">' + ICON.check + '</div>' +
      '<h4>주문서가 준비됐어요</h4>' +
      '<p>문자로 바로 보내거나, 복사해서 카톡으로 보내세요.</p>' +
      '<div class="order-id">' + esc(o.id) + '</div>' +
      '<div class="order-preview">' + esc(text) + '</div>' +
      '<div class="done-actions">' +
        '<a class="btn btn-primary btn-block" href="' + smsHref(s.sellerPhone, text) + '">' + ICON.sms + ' 문자로 주문 보내기</a>' +
        '<div class="row2"><button class="btn btn-soft" type="button" data-act="copyOrderText" data-id="' + esc(o.id) + '">' + ICON.copy + ' 주문서 복사</button>' +
        '<a class="btn btn-mint" href="' + telHref(s.sellerPhone) + '">' + ICON.phone + ' 전화 상담</a></div>' +
        '<button class="btn btn-ghost btn-block" type="button" data-act="closeSheet">닫기</button>' +
      '</div>' +
      '<p style="font-size:11.5px;color:var(--ink-3);margin-top:10px;font-weight:600">문자 앱에 주문 내용이 미리 채워져요. 전송 버튼만 눌러 주세요.</p>' +
      '</div>';
  }
  function renderOrders() {
    const v = $('#view-orders');
    if (!S.orders.length) {
      v.innerHTML = '<div class="empty"><div class="em-ico">' + ICON.doc + '</div><b>아직 주문 내역이 없어요</b><p>필터를 담아 주문서를 만들면 여기에 쌓여요.</p><button class="btn btn-primary btn-sm" type="button" data-act="goHome">아파트 찾기</button></div>';
      return;
    }
    v.innerHTML = '<div class="sec-head" style="margin-top:4px"><h2>주문 내역</h2><span class="sec-sub">이 기기에 저장된 주문서</span></div>' +
      S.orders.map((o) => {
        const first = o.items && o.items[0];
        const more = o.items && o.items.length > 1 ? ' 외 ' + (o.items.length - 1) + '건' : '';
        const text = orderText(o);
        return '<div class="order-card"><div class="oc-top"><span class="oc-id">' + esc(o.id) + '</span><span class="oc-date">' + fmtDT(o.createdAt) + '</span></div>' +
          '<div class="oc-title">' + esc(o.place || '-') + '</div>' +
          '<div class="oc-lines">' + (first ? esc(first.label) + ' × ' + first.qty : '') + esc(more) + (o.dongho ? ' · ' + esc(o.dongho) : '') + (acTotal(o.acClean) > 0 ? ' · 에어컨 세척 ' + acTotal(o.acClean) + '대' : '') + (o.replace ? ' · 🔧 교체상담' : '') + (o.visitPref ? ' · 희망 ' + esc(o.visitPref) : '') + '</div>' +
          '<div class="oc-actions"><a class="btn btn-xs btn-primary" href="' + smsHref(S.settings.sellerPhone, text) + '">' + ICON.sms + ' 문자로 보내기</a>' +
          '<button class="btn btn-xs btn-soft" type="button" data-act="copyOrderText" data-id="' + esc(o.id) + '">' + ICON.copy + ' 복사</button>' +
          '<a class="btn btn-xs btn-ghost" href="' + telHref(S.settings.sellerPhone) + '">' + ICON.phone + ' 전화</a></div></div>';
      }).join('');
  }

  /* ══════════════════════════════════════════════════════════════════════
     관리자 — PIN · 영업 CRM
     ══════════════════════════════════════════════════════════════════════ */
  function pinBody() {
    return '<div class="pin-wrap" id="pinWrap">' +
      '<div class="pin-ico">' + ICON.lock + '</div>' +
      '<h4>관리자 모드</h4>' +
      '<p>영업 CRM에 들어가려면 관리자 PIN을 입력하세요.</p>' +
      '<div class="pin-dots" id="pinDots"></div>' +
      '<div class="pin-err" id="pinErr"></div>' +
      '<div class="keypad" id="keypad">' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => '<button type="button" data-act="pinKey" data-k="' + n + '">' + n + '</button>').join('') +
        '<button type="button" class="fn" data-act="pinKey" data-k="del">지우기</button>' +
        '<button type="button" data-act="pinKey" data-k="0">0</button>' +
        '<button type="button" class="ok" data-act="pinKey" data-k="ok">확인</button>' +
      '</div>' +
      '</div>';
  }
  function updatePinDots() {
    const dots = document.getElementById('pinDots'); if (!dots) return;
    const n = Math.max(4, S.pin.length);
    let h = '';
    for (let i = 0; i < n; i++) h += '<i class="' + (i < S.pinBuf.length ? 'on' : '') + '"></i>';
    dots.innerHTML = h;
  }
  function pinKey(k) {
    if (k === 'del') { S.pinBuf = S.pinBuf.slice(0, -1); updatePinDots(); return; }
    if (k === 'ok') { verifyPin(); return; }
    if (S.pinBuf.length >= 6) return;
    S.pinBuf += k; updatePinDots();
    if (S.pinBuf.length === S.pin.length) setTimeout(verifyPin, 140);
  }
  function verifyPin() {
    const err = document.getElementById('pinErr');
    if (S.pinBuf === S.pin) { S.pinBuf = ''; closeSheet(); enterAdmin(); return; }
    if (err) err.textContent = 'PIN이 맞지 않아요. 다시 입력해 주세요.';
    const w = document.getElementById('pinWrap');
    if (w) { w.classList.add('shake'); setTimeout(() => w.classList.remove('shake'), 320); }
    S.pinBuf = ''; updatePinDots();
  }
  function enterAdmin() {
    S.admin.open = true; S.admin.authed = true; S.admin.built = false;
    $('#topbar').hidden = true; $('#frontMain').hidden = true; $('#tabbar').hidden = true;
    $('#adminView').hidden = false;
    document.body.classList.add('admin-open');
    renderAdmin();
    try { window.scrollTo({ top: 0 }); } catch (e) { }
  }
  function exitAdmin() {
    S.admin.open = false; S.admin.authed = false;
    if (S.map) { try { S.map.remove(); } catch (e) { } S.map = null; S.mapLayer = null; S.mapMarkers = {}; S.mapSel = ''; }
    S.admin.view = 'list'; S.admin._mapKey = ''; S.admin._mapFitted = false;
    $('#adminView').hidden = true; $('#adminView').innerHTML = '';
    $('#topbar').hidden = false; $('#frontMain').hidden = false; $('#tabbar').hidden = false;
    document.body.classList.remove('admin-open');
    renderView();
    try { window.scrollTo({ top: 0 }); } catch (e) { }
  }

  function renderAdmin() {
    const v = $('#adminView');
    v.innerHTML =
      '<div class="admin-top">' +
        '<button class="a-back" type="button" data-act="exitAdmin">← 고객 화면</button>' +
        '<div class="a-title">영업 CRM<small>에어패스 납품단지 · 필터 영업관리</small></div>' +
        '<button class="a-btn" type="button" data-act="openOrdersView" aria-label="기사님 배정표" title="주문·배정">📋</button>' +
        '<button class="a-btn" type="button" data-act="openSettings" aria-label="관리자 설정">' + ICON.gear + '</button>' +
      '</div>' +
      '<div class="admin-body">' +
        '<div class="ad-stats" id="adStats"></div>' +
        '<div class="ad-note" id="adNote"></div>' +
        '<div class="ad-viewtabs" id="adViewTabs" role="tablist" aria-label="관리자 화면 전환"></div>' +
        '<div class="area-tabs" id="adTabs" style="margin:12px -14px 0;padding:2px 14px 4px"></div>' +
        '<div class="ad-filterbar" id="adFilterBar">' +
          '<div class="ad-search" id="adSearchBox">' + ICON.search + '<input id="adSearch" type="search" enterkeyhint="search" autocomplete="off" value="' + esc(S.admin.q) + '" placeholder="단지명 · 발주처 · 지역 · 번호 검색" aria-label="단지 검색"><button class="s-clear" type="button" data-act="adClearQ" aria-label="검색어 지우기">✕</button></div>' +
          '<div class="chip-row" id="adSido" style="margin:0;padding:0"></div>' +
          '<div id="adDistLine"></div>' +
          '<div class="ad-selects">' +
            '<div class="sel-wrap"><select id="adStatus" aria-label="영업 상태">' +
              '<option value="all">상태 전체</option>' + STATUS.map((s) => '<option value="' + s.k + '">' + s.label + '</option>').join('') + '</select></div>' +
            '<div class="sel-wrap"><select id="adSpec" aria-label="규격">' +
              '<option value="all">규격 전체</option>' + (S.meta.specs || []).filter((s) => s.spec !== '미상').map((s) => '<option value="' + esc(s.spec) + '">' + esc(s.spec) + ' (' + s.count + ')</option>').join('') + '</select></div>' +
            '<div class="sel-wrap"><select id="adSort" aria-label="정렬">' +
              '<option value="qty">대수 많은 순</option><option value="qtyAsc">대수 적은 순</option><option value="no">번호(NO) 순</option><option value="name">단지명 순</option><option value="recent">최근 수정 순</option><option value="phone">전화번호 있는 순</option></select></div>' +
          '</div>' +
          '<div class="chip-row" id="adToggles" style="margin:0;padding:0"></div>' +
        '</div>' +
        '<div class="result-line" id="adCount"></div>' +
        '<div class="ad-grid" id="adGrid"></div>' +
        '<div class="ad-more-wrap" id="adMore"></div>' +
        '<div id="adMapWrap" class="ad-mapwrap" hidden>' +
          '<div class="map-bar">' +
            '<div class="map-legend" id="adMapLegend"></div>' +
            '<button type="button" class="toggle-chip" id="adMapApproxBtn" data-act="toggleMapApprox">근사(시·군·구) 위치 포함</button>' +
          '</div>' +
          '<div id="adMap" class="ad-map" aria-label="전국 단지 지도 (영업 상태별 색상)"></div>' +
          '<div class="map-tip" id="adMapInfo"></div>' +
          '<p class="ad-note" style="margin:6px 2px 0">● 미접촉 회색 · 전화완료 하늘 · 제안서발송 남보라 · 샘플전달 주황 · 계약완료 초록 · 반투명 점은 시·군·구 중심으로 찍은 근사 위치예요. 마커를 누르면 단지 영업 카드가 열리고 전용 앱(?apt=) 링크·QR까지 바로 있어요.</p>' +
        '</div>' +
        '<div id="adOrdersWrap" class="ad-orders" hidden></div>' +
      '</div>';

    const inp = $('#adSearch');
    inp.addEventListener('input', function () { S.admin.q = inp.value; S.admin.limit = 30; $('#adSearchBox').classList.toggle('has-q', !!inp.value); renderAdminParts(); });
    $('#adStatus').addEventListener('change', function (e) { S.admin.status = e.target.value; S.admin.limit = 30; renderAdminParts(); });
    $('#adSpec').addEventListener('change', function (e) { S.admin.spec = e.target.value; S.admin.limit = 30; renderAdminParts(); });
    $('#adSort').addEventListener('change', function (e) { S.admin.sort = e.target.value; renderAdminParts(); });
    renderAdminParts();
  }

  function adminList() {
    const a = S.admin, qn = norm(a.q);
    const list = S.items.filter((c) => {
      if (a.area !== 'all' && c.area !== a.area) return false;
      if (a.sido && c.sido !== a.sido) return false;
      if (a.district && (c.district || '기타') !== a.district) return false;
      if (a.spec !== 'all' && !c.specs.some((s) => s.spec === a.spec)) return false;
      if (a.status !== 'all' && statusOf(c) !== a.status) return false;
      if (a.noPhone && phoneOf(c)) return false;
      if (a.noFax && faxOf(c)) return false;
      if (a.noRep && repOf(c)) return false;
      if (a.edited && !S.crm[c.id]) return false;
      if (a.annualOnly && !annualOf(c)) return false;
      return matchQuery(c, qn) || crmQueryMatch(c, qn);
    });
    const cmps = {
      qty: (x, y) => y.qty - x.qty || x.nos[0] - y.nos[0],
      qtyAsc: (x, y) => x.qty - y.qty || x.nos[0] - y.nos[0],
      no: (x, y) => x.nos[0] - y.nos[0],
      name: (x, y) => x.name.localeCompare(y.name, 'ko'),
      recent: (x, y) => ((S.crm[y.id] && S.crm[y.id].updatedAt) || 0) - ((S.crm[x.id] && S.crm[x.id].updatedAt) || 0) || x.nos[0] - y.nos[0],
      phone: (x, y) => (phoneOf(y) ? 1 : 0) - (phoneOf(x) ? 1 : 0) || y.qty - x.qty
    };
    list.sort(cmps[a.sort] || cmps.qty);
    return list;
  }
  function adminStats() {
    const l = S.meta.ledger;
    let contract = 0, progress = 0, untouched = 0, edited = 0, annual = 0, dueSoon = 0;
    S.items.forEach((c) => {
      const st = statusOf(c);
      if (st === 'contract') contract++;
      else if (st === 'called' || st === 'proposal' || st === 'sample') progress++;
      else untouched++;
      if (S.crm[c.id]) edited++;
      if (annualOf(c)) { annual++; const nd = nextDueOf(c); if (nd && daysUntil(nd) <= 30) dueSoon++; }
    });
    const phones = S.items.filter((c) => phoneOf(c)).length;
    const faxes = S.items.filter((c) => faxOf(c)).length;
    const reps = S.items.filter((c) => repOf(c)).length;
    return '<div class="ad-stat"><span>전체 실적 (시트 1~713)</span><b>' + won(l.totalCount) + '<small>개 단지</small></b><em>' + won(l.totalQty) + '대 · 일괄 집계 131,074대 포함</em></div>' +
      '<div class="ad-stat"><span>상세 CRM</span><b>' + l.detailCards + '<small>개 단지</small></b><em>' + won(l.detailQty) + '대 · 원장 ' + l.detailRows + '행(중복 ' + l.mergedCount + '쌍 합침)</em></div>' +
      '<div class="ad-stat"><span>연락처 확보</span><b>' + phones + '<small>/ ' + l.detailCards + '</small></b><em>전화 미등록 ' + (l.detailCards - phones) + ' · 팩스 ' + faxes + '건 · 입주자대표 ' + reps + '건</em></div>' +
      '<div class="ad-stat"><span>내 영업 진행</span><b>' + contract + '<small>건 계약</small></b><em>진행 ' + progress + ' · 미접촉 ' + untouched + ' · 수정 ' + edited + ' · 🔄 1년 관리 ' + annual + (dueSoon ? ' (점검 임박 ' + dueSoon + ')' : '') + '</em></div>';
  }
  function adToggleHtml(key, label, on) {
    return '<button type="button" class="toggle-chip ' + (on ? 'is-on' : '') + '" data-act="toggleAdmin" data-key="' + key + '">' + (on ? ICON.check : '') + esc(label) + '</button>';
  }
  function adViewTabsHtml() {
    const a = S.admin, n = S.orders.length, c = S.orders.filter((o) => o.assign && o.assign.confirmed).length;
    const tab = (v, label) => '<button type="button" role="tab" aria-selected="' + (a.view === v) + '" class="ad-vtab ' + (a.view === v ? 'is-on' : '') + '" data-act="setAdminView" data-view="' + v + '">' + label + '</button>';
    return tab('list', '목록') + tab('map', '🗺️ 지도 마커') + tab('orders', '📋 주문·배정' + (n ? ' <span class="vtab-n">' + (c ? c + '/' : '') + n + '</span>' : ''));
  }
  function renderAdminParts() {
    if (!S.meta) return;
    const a = S.admin;
    $('#adStats').innerHTML = adminStats();
    const l = S.meta.ledger;
    $('#adNote').textContent = '※ NO. ' + (l.aggregateRange || '214~293') + ' 구간 ' + l.aggregateCount + '개 단지(' + won(l.aggregateQty) + '대)는 시트에 개별 명단 없이 일괄 집계로만 있습니다. 전화·팩스·입주자대표 연락처가 빈 단지는 [입력]을 눌러 바로 저장하고, 영업·회의 메모(제안서 전달일·입대의 안건 상정 여부)도 카드에서 관리하세요.';
    $('#adViewTabs').innerHTML = adViewTabsHtml();
    const isOrders = a.view === 'orders', isMap = a.view === 'map', isList = !isOrders && !isMap;
    ['#adTabs', '#adFilterBar', '#adGrid', '#adMore'].forEach((sel) => { const el = $(sel); if (el) el.hidden = !isList; });
    ['#adCount', '#adMapWrap', '#adOrdersWrap'].forEach((sel) => { const el = $(sel); if (el) el.hidden = true; });
    if (isOrders) {
      const ow = $('#adOrdersWrap'); if (ow) ow.hidden = false;
      renderAdminOrders();
      return;
    }
    const cf = $('#adCount'); if (cf) cf.hidden = false;
    const mw = $('#adMapWrap'); if (mw) mw.hidden = !isMap;
    const stSel = $('#adStatus'); if (stSel) stSel.value = a.status;
    $('#adTabs').innerHTML = areaTabsHtml('admin');
    $('#adSido').innerHTML = sidoChipsHtml('admin');
    const dl = a.sido ? districtList(a.sido) : [];
    $('#adDistLine').innerHTML = (a.sido && dl.length > 1)
      ? '<div class="filter-line"><div class="sel-wrap"><select id="adDistrict" aria-label="세부 지역"><option value="">' + esc(a.sido) + ' 전체</option>' + dl.map((d) => '<option value="' + esc(d.name) + '" ' + (a.district === d.name ? 'selected' : '') + '>' + esc(d.name) + ' (' + d.count + ')</option>').join('') + '</select></div></div>'
      : '';
    const dsel = $('#adDistrict'); if (dsel) dsel.addEventListener('change', function () { a.district = dsel.value; a.limit = 30; renderAdminParts(); });
    $('#adToggles').innerHTML = adToggleHtml('noPhone', '전화번호 미등록', a.noPhone) + adToggleHtml('noFax', '팩스번호 미등록', a.noFax) + adToggleHtml('noRep', '입주자대표 미등록', a.noRep) + adToggleHtml('edited', '내가 수정한 단지만', a.edited) + adToggleHtml('annualOnly', '🔄 1년 관리 고객만', a.annualOnly);

    const list = adminList();
    if (isMap) {
      $('#adCount').innerHTML = '<div class="r-count">지도에 <b>' + list.length + '</b>개 단지 표시 · 현재 조건</div>' +
        '<span style="font-size:11.5px;color:var(--ink-3);font-weight:700">마커를 누르면 영업 카드</span>';
      renderAdminMap(list);
      return;
    }
    const shown = list.slice(0, a.limit);
    $('#adCount').innerHTML = '<div class="r-count">총 <b>' + S.items.length + '</b>개 중 <b>' + list.length + '</b>개 단지 · <b>' + won(list.reduce((x, c) => x + c.qty, 0)) + '</b>대</div>' +
      '<span style="font-size:11.5px;color:var(--ink-3);font-weight:700">' + esc(({ qty: '대수 많은 순', qtyAsc: '대수 적은 순', no: '번호 순', name: '단지명 순', recent: '최근 수정 순', phone: '전화번호 있는 순' })[a.sort] || '') + '</span>';
    $('#adGrid').innerHTML = shown.map(adminCardHtml).join('') || '<div class="empty"><div class="em-ico">' + ICON.search + '</div><b>조건에 맞는 단지가 없어요</b><p>검색어나 필터를 바꿔 보세요.</p></div>';
    $('#adMore').innerHTML = list.length > shown.length
      ? '<button class="btn btn-ghost btn-sm" type="button" data-act="adMore">더 보기 (' + (list.length - shown.length) + '개 남음)</button>' : '';
  }
  function adminCardHtml(c) {
    const st = STATUS_MAP[statusOf(c)] || STATUS_MAP.new;
    const ph = phoneOf(c), fx = faxOf(c), rep = repOf(c), memo = memoOf(c);
    const basePhone = c.phone || '';
    const repTel = digits(rep).replace(/[^0-9]/g, '').length >= 9;
    return '<article class="ad-card" data-act="openDetail" data-id="' + c.id + '">' +
      '<div class="ad-card-top"><span class="ad-no">NO. ' + c.nos.join('·') + '</span>' +
        (c.merged ? '<span class="pill pill-gray">2줄 합침</span>' : '') + (c.dupName ? '<span class="pill pill-gray">동명 2건</span>' : '') +
        '<span class="ad-spacer"></span><span class="st-badge st-' + st.k + '">' + st.label + '</span></div>' +
      '<h3 class="ad-card-name">' + esc(c.name) + '</h3>' +
      '<div class="ad-card-meta">' + esc(c.builder) + ' · ' + esc(c.region || '지역 미상') + '</div>' +
      '<div class="ad-card-pills"><span class="pill pill-blue">' + esc(c.specText) + '</span><span class="pill pill-mint">' + won(c.qty) + '대</span></div>' +
      (annualOf(c) ? (() => { const di = dueInfo(c) || { text: '', cls: '' }; return '<div class="ad-annual ' + (di.cls || '') + '"><span class="pill pill-annual">🔄 1년 관리</span><b>' + esc(di.text) + '</b></div>'; })() : '') +
      aptShareButtonsHtml(c, false) +
      '<div class="ad-contacts">' +
        '<div class="ad-crow"><span class="ad-clabel">' + ICON.phone + '전화</span>' +
          '<span class="ad-cval ' + (ph ? '' : 'empty-val') + '">' + (ph ? esc(ph) : '미등록') + '</span>' +
          (ph
            ? '<a class="ad-cbtn call" href="' + telHref(ph) + '" data-act="stop">' + ICON.phone + '전화</a><button type="button" class="ad-cbtn copy" data-act="copy" data-copy="' + esc(ph) + '" data-label="전화번호">' + ICON.copy + '복사</button>'
            : '<button type="button" class="ad-cbtn copy" data-act="openDetail" data-id="' + c.id + '" data-focus="phone">' + ICON.edit + '입력</button>') +
        '</div>' +
        '<div class="ad-crow"><span class="ad-clabel">' + ICON.fax + '팩스</span>' +
          '<span class="ad-cval ' + (fx ? '' : 'empty-val') + '">' + (fx ? esc(fx) : '미등록') + '</span>' +
          (fx
            ? '<button type="button" class="ad-cbtn copy" data-act="copy" data-copy="' + esc(fx) + '" data-label="팩스번호">' + ICON.copy + '복사</button>'
            : '<button type="button" class="ad-cbtn copy" data-act="openDetail" data-id="' + c.id + '" data-focus="fax">' + ICON.edit + '입력</button>') +
        '</div>' +
        (rep
          ? '<div class="ad-rep"><div class="ad-rep-head"><span class="ad-clabel">' + ICON.rep + '입주대표</span><span class="ad-rep-sp"></span>' +
              (repTel ? '<a class="ad-cbtn call" href="' + telHref(rep) + '" data-act="stop">' + ICON.phone + '전화</a>' : '') +
              '<button type="button" class="ad-cbtn copy" data-act="copy" data-copy="' + esc(rep) + '" data-label="입주자대표 연락처">' + ICON.copy + '복사</button></div>' +
              '<div class="ad-rep-val">' + esc(rep) + '</div></div>'
          : '<div class="ad-crow ad-crow-rep"><span class="ad-clabel">' + ICON.rep + '입주대표</span>' +
              '<span class="ad-cval empty-val">미등록</span>' +
              '<button type="button" class="ad-cbtn copy" data-act="openDetail" data-id="' + c.id + '" data-focus="rep">' + ICON.edit + '입력</button></div>') +
      '</div>' +
      (memo ? '<div class="ad-memo"><b class="ad-memo-k">영업·회의</b>' + esc(memo) + '</div>' : '') +
      '<div class="ad-card-more"><button type="button" class="ad-card-open" data-act="openDetail" data-id="' + c.id + '">상태 · 메모 · 연락처 관리 →</button>' +
        (S.crm[c.id] ? '<span class="ad-toast-saved">수정됨</span>' : (basePhone ? '' : '')) + '</div>' +
      '</article>';
  }
  function adminDetailBody(c) {
    const st = statusOf(c), ph = phoneOf(c), fx = faxOf(c), rep = repOf(c), memo = memoOf(c);
    const repTel = digits(rep).replace(/[^0-9]/g, '').length >= 9;
    const phHint = ph ? (c.phone && ph === c.phone ? '시트에 있던 번호예요. 바꾸면 이 기기에 저장돼요.' : '직접 입력·수정한 번호예요.') : (c.phone ? '' : '시트에 번호가 없어요. 직접 입력해 저장하세요.');
    return '<div class="cplx-head"><div class="cplx-region">NO. ' + c.nos.join('·') + ' · ' + esc(c.region || '지역 미상') + '</div>' +
      '<div class="dt-title">' + esc(c.name) + '</div>' +
      '<div class="dt-meta">' + esc(c.builder) + ' · ' + esc(c.specText) + ' · ' + won(c.qty) + '대</div>' +
      (c.merged ? '<div class="info-note">' + ICON.info + '<span>원장에 같은 단지가 NO. ' + c.nos.join('·') + ' 두 줄로 기록되어 한 카드로 묶었어요.</span></div>' : '') +
      (c.dupName ? '<div class="info-note">' + ICON.info + '<span>같은 이름의 단지가 원장에 2건 있어요. 관리사무소 전화번호가 다르면 각각 따로 관리해 주세요.</span></div>' : '') +
      '</div>' +
      aptShareButtonsHtml(c, true) +
      '<div class="block-title" style="margin-top:10px"><h4>영업 상태</h4><span>탭하면 바로 저장</span></div>' +
      '<div class="seg" id="dtSeg">' + STATUS.map((s) => '<button type="button" class="seg-btn ' + (st === s.k ? 'is-on' : '') + '" data-act="setStatus" data-st="' + s.k + '" data-id="' + c.id + '" data-st="' + s.k + '">' + s.label + '</button>').join('') + '</div>' +
      '<div class="edit-row"><label for="dtPhone">관리사무소 전화번호</label>' +
        '<div class="edit-flex"><input class="input" id="dtPhone" type="tel" inputmode="tel" autocomplete="off" value="' + esc(ph) + '" placeholder="예: 062-675-8820">' +
        '<a class="btn btn-mint btn-sm" href="' + (ph ? telHref(ph) : '#') + '" data-act="stop" id="dtCall" aria-label="전화 걸기">' + ICON.phone + '전화</a>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="copyField" data-field="dtPhone">' + ICON.copy + '복사</button></div>' +
        '<div class="field-hint">' + phHint + '</div></div>' +
      '<div class="edit-row"><label for="dtFax">팩스번호</label>' +
        '<div class="edit-flex"><input class="input" id="dtFax" type="tel" inputmode="tel" autocomplete="off" value="' + esc(fx) + '" placeholder="예: 062-675-8821">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="copyField" data-field="dtFax">' + ICON.copy + '복사</button></div>' +
        '<div class="field-hint">' + (fx ? '저장된 팩스번호예요.' : '팩스번호가 아직 없어요. 입력해 저장하면 카드에 바로 보여요.') + '</div></div>' +
      '<div class="edit-row"><label for="dtRep">입주자대표 연락처 <span class="lbl-sub">입주자대표회의 회장·담당자</span></label>' +
        '<div class="edit-flex"><input class="input" id="dtRep" type="text" autocomplete="off" value="' + esc(rep) + '" placeholder="예: 입주자대표회의 회장 홍길동 010-1234-5678">' +
        '<a class="btn btn-mint btn-sm" href="' + (repTel ? telHref(rep) : '#') + '" data-act="stop" id="dtRepCall" aria-label="입주자대표에게 전화 걸기">' + ICON.phone + '전화</a>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="copyField" data-field="dtRep">' + ICON.copy + '복사</button></div>' +
        '<div class="field-hint">' + (rep ? '저장된 입주자대표 연락처예요. 카드에도 바로 보여요.' : '직책·성명과 번호를 함께 적어 두면 제안서 전달·입대의 안건 상정 때 바로 연락할 수 있어요.') + '</div></div>' +
      '<div class="edit-row"><label for="dtMemo">영업·회의 메모</label>' +
        '<textarea class="textarea" id="dtMemo" placeholder="예: 12/22 제안서 전달 · 1월 입대의 안건 상정 여부 · 3/2 통화 담당자 부재">' + esc(memo) + '</textarea></div>' +
      '<div class="block-title" style="margin-top:16px"><h4>1년 단위 관리</h4><span>정기 점검·교체 주기</span></div>' +
      '<div class="annual-box" id="dtAnnualBox">' +
        '<button type="button" class="toggle-chip ' + (annualOf(c) ? 'is-on' : '') + '" id="dtAnnualBtn" data-act="toggleAnnualUi" aria-pressed="' + (annualOf(c) ? 'true' : 'false') + '">' + (annualOf(c) ? ICON.check : '') + '1년 정기관리 고객</button>' +
        '<div class="annual-grid">' +
          '<div class="field"><label for="dtLastVisit">최근 관리일 (기준일)</label><input class="input" id="dtLastVisit" type="date" value="' + esc(lastVisitOf(c)) + '"></div>' +
          '<div class="field"><label for="dtCycle">점검 주기</label><div class="sel-wrap"><select id="dtCycle" aria-label="점검 주기"><option value="6"' + (cycleOf(c) === 6 ? ' selected' : '') + '>6개월 주기</option><option value="3"' + (cycleOf(c) === 3 ? ' selected' : '') + '>3개월 주기</option></select></div></div>' +
        '</div>' +
        '<div class="annual-next" id="dtNextDue">' + esc(dueTextFrom(annualOf(c), lastVisitOf(c), cycleOf(c))) + '</div>' +
        '<div class="field-hint">저장 버튼을 누르면 1년 정기관리 고객으로 표시되고, 카드에 다음 점검·교체 예정일이 D-day로 보여요.</div>' +
      '</div>' +
      ordersForComplexHtml(c) +
      '<div class="set-row" style="margin-top:12px">' +
        '<button type="button" class="btn btn-primary" data-act="saveDetail" data-id="' + c.id + '">' + ICON.check + '저장</button>' +
        '<button type="button" class="btn btn-soft" data-act="copyScript" data-id="' + c.id + '">' + ICON.copy + '제안 멘트 복사</button></div>' +
      '<p style="margin:10px 2px 0;font-size:11.5px;color:var(--ink-3);font-weight:600;line-height:1.5">저장하면 이 기기의 카드·고객 화면(같은 기기)에 바로 반영되고, 구글 로그인 시 클라우드에도 올라가요.</p>';
  }
  function saveDetail(id) {
    const phEl = $('#dtPhone'), fxEl = $('#dtFax'), rpEl = $('#dtRep'), mmEl = $('#dtMemo');
    if (!phEl || !fxEl || !rpEl || !mmEl) return;
    const annBtn = $('#dtAnnualBtn');
    const annual = !!(annBtn && annBtn.classList.contains('is-on'));
    const lvEl = $('#dtLastVisit'), cyEl = $('#dtCycle');
    crmSave(id, {
      phone: phEl.value.trim(), fax: fxEl.value.trim(), rep: rpEl.value.trim(), memo: mmEl.value,
      annual: annual, lastVisit: lvEl ? lvEl.value : '', cycleMonths: cyEl ? Number(cyEl.value) : 6
    });
    toast(annual ? '저장했어요 · 1년 정기관리 고객으로 표시했어요' : '저장했어요');
    renderAdminParts();
    S.sheet = { type: 'detail', id: id, saved: true };
    renderSheet();
  }
  function proposalText(c) {
    const s = S.settings, ph = phoneOf(c);
    const lines = [
      '안녕하세요, ' + c.name + ' 관리사무소 담당자님.',
      '아파트 전열교환기 필터·케어 담당 ' + (s.contactName || '') + '입니다.',
      c.name + josa(c.name, '은', '는') + ' (주)에어패스 환기장비 ' + c.specText + ' 기준 ' + won(c.qty) + '대가 납품된 단지로 기록되어 있어 연락드립니다.',
      '전열교환기 필터는 3~6개월 주기로 교체할 때 환기 효율과 실내 공기질을 유지할 수 있습니다.',
      '관리사무소·입주민 대상 필터 납품과 정기 교체 상담이 가능하오니, 편하실 때 회신 부탁드립니다.',
      '',
      (s.sellerName ? s.sellerName + ' · ' : '') + (s.contactName || '') + ' · ' + s.sellerPhone
    ];
    return lines.join('\n');
  }

  /* ── 관리자 — 주문·기사 배정 ─────────────────────────────────────────── */
  function stampOf(o) { return (o && (o.updatedAt || o.createdAt)) || 0; }
  function orderUpdate(id, patch) {
    const o = S.orders.find((x) => x.id === id); if (!o) return null;
    Object.assign(o, patch, { updatedAt: Date.now() });
    saveJSON(LS.orders, S.orders);
    cloudPutOrder(o);
    return o;
  }
  function orderItemsSummary(o) {
    const parts = (o.items || []).map((it) => it.label + ' × ' + it.qty);
    if (acTotal(o.acClean)) parts.push('에어컨 세척 ' + acLineText(o.acClean));
    if (o.replace) parts.push('🔧 교체·신규 상담');
    return parts.join(' · ') || '-';
  }
  function ordersForComplex(c) {
    if (!c) return [];
    return S.orders.filter((o) => (o.complexId && o.complexId === c.id) || (!o.complexId && o.place && c.name && String(o.place).indexOf(c.name) >= 0));
  }
  function ordersForComplexHtml(c) {
    const list = ordersForComplex(c);
    if (!list.length) return '';
    return '<div class="block-title" style="margin-top:16px"><h4>이 단지 접수 주문</h4><span>' + list.length + '건</span></div>' +
      '<div class="dt-orders">' + list.map((o) => {
        const asg = o.assign || {};
        return '<div class="dt-ord">' +
          '<div class="dt-ord-top"><b>' + esc(o.id) + '</b><span>' + fmtDT(o.createdAt) + '</span>' + (asg.confirmed ? '<span class="oc-badge is-confirmed">배정확정</span>' : '<span class="oc-badge">접수됨</span>') + '</div>' +
          '<div class="dt-ord-line">' + esc(orderItemsSummary(o)) + '</div>' +
          '<div class="dt-ord-meta">' + esc([o.dongho, o.name, o.phone].filter(Boolean).join(' · ') || '입력 정보 없음') + '</div>' +
          ((asg.visitAt || o.visitPref) ? '<div class="dt-ord-meta">방문: ' + esc(asg.visitAt || ('희망 ' + o.visitPref)) + '</div>' : '') +
          (o.replace && o.replaceNote ? '<div class="dt-ord-meta">🔧 교체 메모: ' + esc(o.replaceNote) + '</div>' : '') +
          (o.note ? '<div class="dt-ord-meta">요청: ' + esc(o.note) + '</div>' : '') +
          '</div>';
      }).join('') + '</div>';
  }
  function orderedForAdmin() {
    return S.orders.slice().sort((a, b) => {
      const ca = (a.assign && a.assign.confirmed) ? 1 : 0, cb = (b.assign && b.assign.confirmed) ? 1 : 0;
      if (ca !== cb) return cb - ca;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }
  function adminOrderCardHtml(o) {
    const asg = o.assign || {};
    const confirmed = !!asg.confirmed;
    const acTxt = acTotal(o.acClean) ? acLineText(o.acClean) : '';
    const items = (o.items || []).map((it) => it.label + ' × ' + it.qty);
    const planY = (o.items || []).some((it) => it.type === 'plan1y' || it.type === 'plan1y4');
    return '<article class="ord-card ' + (confirmed ? 'is-confirmed' : '') + '" data-oid="' + esc(o.id) + '">' +
      '<div class="ord-top"><span class="oc-id">' + esc(o.id) + '</span><span class="oc-date">' + fmtDT(o.createdAt) + ' 접수</span><span class="oc-badge ' + (confirmed ? 'is-confirmed' : '') + '">' + (confirmed ? '✓ 배정확정' : '접수됨') + '</span></div>' +
      '<div class="ord-title">' + esc(o.place || '-') + (o.dongho ? ' <em>' + esc(o.dongho) + '</em>' : '') + '</div>' +
      '<div class="ord-contacts">' + (o.name ? '<span class="ord-name">' + esc(o.name) + '</span>' : '') +
        (o.phone ? '<a class="ad-cbtn call" href="' + telHref(o.phone) + '" data-act="stop">' + ICON.phone + esc(o.phone) + '</a>' +
          '<button type="button" class="ad-cbtn copy" data-act="copy" data-copy="' + esc(o.phone) + '" data-label="연락처">' + ICON.copy + '복사</button>' : '<span class="ad-cval empty-val">연락처 없음</span>') +
      '</div>' +
      '<div class="ord-lines">' + (items.length ? items.map((x) => '<span class="ord-chip">' + esc(x) + '</span>').join('') : '') +
        (acTxt ? '<span class="ord-chip ac">❄️ ' + esc(acTxt) + '</span>' : '') +
        (o.replace ? '<span class="ord-chip rep">🔧 교체·신규 상담</span>' : '') +
        (planY ? '<span class="ord-chip plan">🔄 1년치 정기교체</span>' : '') +
      '</div>' +
      (o.replace && o.replaceNote ? '<div class="ord-memo">🔧 교체 상담 메모: ' + esc(o.replaceNote) + '</div>' : '') +
      (o.visitPref ? '<div class="ord-memo">희망일시: ' + esc(o.visitPref) + '</div>' : '') +
      (o.note ? '<div class="ord-memo">요청사항: ' + esc(o.note) + '</div>' : '') +
      '<div class="ord-assign">' +
        '<label for="ordVisit-' + esc(o.id) + '">방문일시 (확정)</label>' +
        '<div class="ord-assign-row">' +
          '<input class="input" id="ordVisit-' + esc(o.id) + '" value="' + esc(asg.visitAt || '') + '" placeholder="예: 12/22(일) 오전 10시" autocomplete="off">' +
          '<button type="button" class="btn ' + (confirmed ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-act="saveAssign" data-id="' + esc(o.id) + '">' + ICON.check + (confirmed ? '저장' : '배정 확정') + '</button>' +
          (confirmed ? '<button type="button" class="btn btn-ghost btn-sm" data-act="unassign" data-id="' + esc(o.id) + '">확정 해제</button>' : '') +
        '</div>' +
      '</div>' +
      '</article>';
  }
  function renderAdminOrders() {
    const box = $('#adOrdersWrap'); if (!box) return;
    const list = orderedForAdmin();
    const confN = list.filter((o) => o.assign && o.assign.confirmed).length;
    const head = '<div class="ad-orders-head">' +
        '<div class="aoh-t"><b>접수 주문 · 기사 배정</b><span>접수 ' + list.length + '건 · 배정확정 ' + confN + '건</span></div>' +
        '<button type="button" class="btn btn-primary btn-sm" id="adAssignCopyBtn" data-act="copyAssignSheet">' + ICON.copy + ' 기사님 배정표 복사</button>' +
      '</div>' +
      '<p class="ad-orders-note">전화로 일정을 잡은 주문에 <b>방문일시</b>를 넣고 [배정 확정]을 누르세요. 확정된 주문만 배정표에 담겨 카톡에 바로 붙여넣을 수 있어요.</p>';
    if (!list.length) {
      box.innerHTML = head + '<div class="empty"><div class="em-ico">' + ICON.doc + '</div><b>아직 접수된 주문이 없어요</b><p>입주민이 전용 앱(?apt=)이나 주문서로 신청하면 여기에 모여요.</p></div>';
      return;
    }
    box.innerHTML = head + '<div class="ad-orders-list">' + list.map(adminOrderCardHtml).join('') + '</div>';
  }
  function assignSheetText() {
    const list = S.orders.filter((o) => o.assign && o.assign.confirmed)
      .sort((a, b) => String(a.assign.visitAt || '').localeCompare(String(b.assign.visitAt || '')) || (a.createdAt || 0) - (b.createdAt || 0));
    if (!list.length) return '';
    const lines = ['[에어패스 기사님 배정표 · ' + fmtDate(Date.now()) + ']', '배정 ' + list.length + '건'];
    list.forEach((o, i) => {
      const a = o.assign || {};
      lines.push('');
      lines.push((i + 1) + '. ' + (o.place || '-') + (o.dongho ? ' ' + o.dongho : ''));
      lines.push('   · 방문일시: ' + (a.visitAt || (o.visitPref ? '희망 ' + o.visitPref : '미정')));
      lines.push('   · 환기필터: ' + ((o.items || []).length ? o.items.map((it) => it.label + ' × ' + it.qty).join(', ') : '없음'));
      lines.push('   · 에어컨 세척: ' + (acTotal(o.acClean) ? acLineText(o.acClean) : '없음'));
      if (o.replace) lines.push('   · 🔧 에어컨 교체·신규 설치 상담: 희망' + (o.replaceNote ? ' (' + o.replaceNote + ')' : ''));
      lines.push('   · 연락처: ' + (o.phone || '-') + (o.name ? ' (' + o.name + ')' : ''));
      if (o.note) lines.push('   · 요청: ' + String(o.note).replace(/\s*\n\s*/g, ' / '));
      lines.push('   · 주문번호: ' + o.id);
    });
    return lines.join('\n');
  }

  /* ── 관리자 — 지도 마커 (Leaflet 지연 로드 · 관리자 화면 전용) ───────── */
  let leafletP = null;
  function ensureLeaflet() {
    if (window.L && L.map) return Promise.resolve(true);
    if (leafletP) return leafletP;
    leafletP = new Promise((resolve) => {
      try {
        if (!document.getElementById('leafletCss')) {
          const lk = document.createElement('link'); lk.id = 'leafletCss'; lk.rel = 'stylesheet'; lk.href = 'vendor/leaflet.css';
          document.head.appendChild(lk);
        }
        const sc = document.createElement('script'); sc.src = 'vendor/leaflet.js'; sc.async = true;
        sc.onload = () => resolve(!!(window.L && L.map));
        sc.onerror = () => { leafletP = null; resolve(false); };
        document.head.appendChild(sc);
      } catch (e) { leafletP = null; resolve(false); }
    });
    return leafletP;
  }
  function loadCoords() {
    if (S.coords) return Promise.resolve(S.coords);
    return fetch('data/coords.json').then((r) => r.json()).then((d) => {
      S.coords = d; S.approxSet = new Set(d.approx || []); return d;
    }).catch(() => null);
  }
  function approxLatLng(id, lat, lng) {
    let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 100000;
    const ang = (h % 360) * Math.PI / 180;
    const r = 0.006 + ((Math.floor(h / 360) % 7) * 0.0018);
    return [lat + Math.sin(ang) * r, lng + Math.cos(ang) * r * 1.25];
  }
  function renderMapLegend() {
    const box = $('#adMapLegend'); if (!box) return;
    const counts = {}; STATUS.forEach((s) => { counts[s.k] = 0; });
    S.items.forEach((c) => { const st = statusOf(c); counts[st] = (counts[st] || 0) + 1; });
    const cur = S.admin.status;
    let h = '<button type="button" class="lg-chip ' + (cur === 'all' ? 'is-on' : '') + '" data-act="mapStatus" data-st="all">전체 <b>' + S.items.length + '</b></button>';
    STATUS.forEach((s) => {
      h += '<button type="button" class="lg-chip ' + (cur === s.k ? 'is-on' : '') + '" data-act="mapStatus" data-st="' + s.k + '"><i class="lg-dot ' + MAP_PIN_CLASS[s.k] + '"></i>' + s.label + ' <b>' + (counts[s.k] || 0) + '</b></button>';
    });
    box.innerHTML = h;
  }
  function renderAdminMap(list) {
    const wrap = $('#adMapWrap'); if (!wrap || wrap.hidden) return;
    const a = S.admin;
    Promise.all([ensureLeaflet(), loadCoords()]).then(([ok, coords]) => {
      if (S.admin.view !== 'map') return;
      const el = $('#adMap'); if (!el) return;
      if (!ok || !coords) { el.innerHTML = '<div class="map-fail">지도를 불러오지 못했어요. 인터넷 연결을 확인한 뒤 다시 열어 주세요.</div>'; return; }
      if (!S.map) {
        S.map = L.map(el, { zoomControl: true, attributionControl: true, minZoom: 6, maxZoom: 18 });
        L.tileLayer(MAP_TILE_URL, { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(S.map);
        S.mapLayer = L.layerGroup().addTo(S.map);
        S.map.setView([36.3, 127.8], 7);
        S.map.on('zoomend', function () { if (S.mapData) mapPaintMarkers(); });
      }
      const approxSet = S.approxSet || new Set();
      let nApprox = 0, nNoCoord = 0;
      const data = [], pins = [];
      list.forEach((c) => {
        const pt = coords.pts && coords.pts[c.id]; if (!pt) { nNoCoord++; return; }
        const isApprox = approxSet.has(c.id);
        if (isApprox && !a.mapApprox) return;
        const ll = isApprox ? approxLatLng(c.id, pt[0], pt[1]) : [pt[0], pt[1]];
        const st = statusOf(c);
        data.push({ c: c, ll: ll, isApprox: isApprox, st: st, annual: annualOf(c) });
        pins.push(ll); if (isApprox) nApprox++;
      });
      S.mapData = data;
      const key = [a.area, a.sido, a.district, a.q, a.status, a.spec, a.annualOnly, a.mapApprox].join('|');
      if (pins.length && (a._mapKey !== key || !a._mapFitted)) {
        try {
          S.map.fitBounds(L.latLngBounds(pins).pad(0.02), { maxZoom: 12 });
          if (S.map.getZoom() < 7) S.map.setZoom(7);
        } catch (e) { S.map.setView([36.3, 127.8], 7); }
        a._mapFitted = true;
      } else if (!pins.length) {
        S.map.setView([36.3, 127.8], 7);
      }
      a._mapKey = key;
      mapPaintMarkers();
      renderMapLegend();
      const ab = $('#adMapApproxBtn');
      if (ab) { ab.classList.toggle('is-on', !!a.mapApprox); ab.textContent = (a.mapApprox ? '✓ ' : '') + '근사(시·군·구) 위치 포함'; }
      const info = $('#adMapInfo');
      if (info) info.innerHTML = '지도에 <b>' + data.length + '</b>개 단지 · 확정 좌표 ' + (data.length - nApprox) + ' · 근사 ' + nApprox + (nNoCoord ? ' · 좌표 없음 ' + nNoCoord : '') + ' · 숫자 마커를 누르면 확대돼요';
      setTimeout(function () {
        try { S.map.invalidateSize(); } catch (e) { }
        mapPaintMarkers();
      }, 90);
    });
  }
  const MAP_CLUSTER_PX = 44;
  function mapPaintMarkers() {
    if (!S.map || !S.mapLayer || !S.mapData) return;
    S.mapLayer.clearLayers();
    S.mapMarkers = {}; S.mapClusterOf = {};
    const zoom = S.map.getZoom();
    const cells = {};
    S.mapData.forEach((p) => {
      const xy = S.map.project(L.latLng(p.ll[0], p.ll[1]), zoom);
      const key = Math.floor(xy.x / MAP_CLUSTER_PX) + ':' + Math.floor(xy.y / MAP_CLUSTER_PX);
      (cells[key] = cells[key] || []).push(p);
    });
    Object.keys(cells).forEach((key) => {
      const grp = cells[key];
      if (grp.length === 1) {
        const p = grp[0];
        const mk = L.marker(p.ll, {
          icon: L.divIcon({
            className: 'ap-pin-wrap ' + MAP_PIN_CLASS[p.st] + (p.isApprox ? ' is-approx' : '') + (p.annual ? ' is-annual' : ''),
            html: '<span class="ap-pin ' + MAP_PIN_CLASS[p.st] + '"></span>',
            iconSize: p.isApprox ? [14, 14] : [18, 18], iconAnchor: p.isApprox ? [7, 7] : [9, 9]
          }),
          title: p.c.name + (p.isApprox ? ' (시·군·구 근사 위치)' : ''), riseOnHover: true
        });
        mk.on('click', function () { openDetailById(p.c.id); });
        S.mapMarkers[p.c.id] = mk;
        S.mapLayer.addLayer(mk);
      } else {
        const cnt = {}; grp.forEach((p) => { cnt[p.st] = (cnt[p.st] || 0) + 1; });
        let dom = 'new', mx = -1; Object.keys(cnt).forEach((k) => { if (cnt[k] > mx) { mx = cnt[k]; dom = k; } });
        const lat = grp.reduce((s, p) => s + p.ll[0], 0) / grp.length, lng = grp.reduce((s, p) => s + p.ll[1], 0) / grp.length;
        const sz = grp.length >= 100 ? 48 : grp.length >= 10 ? 40 : 34;
        const allApprox = grp.every((p) => p.isApprox);
        const mk = L.marker([lat, lng], {
          icon: L.divIcon({
            className: 'ap-cluster-wrap' + (allApprox ? ' is-approx' : ''),
            html: '<span class="ap-cluster ' + MAP_PIN_CLASS[dom] + '" style="width:' + sz + 'px;height:' + sz + 'px;font-size:' + (grp.length >= 100 ? 13 : 12) + 'px">' + grp.length + '</span>',
            iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2]
          }),
          title: '이 지역 단지 ' + grp.length + '곳 — 누르면 확대', zIndexOffset: 500
        });
        mk.on('click', function () {
          if (S.map.getZoom() >= 16 || grp.length === 1) { openDetailById(grp[0].c.id); return; }
          try { S.map.fitBounds(L.latLngBounds(grp.map((p) => p.ll)).pad(0.45), { maxZoom: Math.min(16, S.map.getZoom() + 3) }); } catch (e) { }
        });
        grp.forEach((p) => { S.mapClusterOf[p.c.id] = mk; });
        S.mapLayer.addLayer(mk);
      }
    });
    if (S.mapSel) {
      const selM = S.mapMarkers[S.mapSel] || S.mapClusterOf[S.mapSel];
      if (selM) { try { const pe = selM.getElement(); if (pe) pe.classList.add('is-sel'); } catch (e) { } }
    }
  }
  function openDetailById(id) {
    if (!S.byId.has(id)) return;
    try {
      if (S.mapSel) {
        const prev = S.mapMarkers[S.mapSel] || (S.mapClusterOf && S.mapClusterOf[S.mapSel]);
        if (prev) { const pe = prev.getElement(); if (pe) pe.classList.remove('is-sel'); }
      }
      S.mapSel = id;
      const cur = S.mapMarkers[id] || (S.mapClusterOf && S.mapClusterOf[id]);
      if (cur) { const me = cur.getElement(); if (me) me.classList.add('is-sel'); }
    } catch (e) { }
    S.sheet = { type: 'detail', id: id };
    renderSheet();
  }

  /* ── 관리자 — 단지별 전용 앱 공유(링크·QR) ─────────────────────────── */
  function aptShareButtonsHtml(c, withOpen) {
    return '<div class="ad-share' + (withOpen ? ' dt-share' : '') + '">' +
      '<button type="button" class="ad-sbtn link" data-act="copyAptLink" data-id="' + c.id + '">' + ICON.link + '전용 앱 링크 복사</button>' +
      '<button type="button" class="ad-sbtn qr" data-act="openQr" data-id="' + c.id + '">' + ICON.qr + '전용 QR 코드</button>' +
      (withOpen ? '<a class="ad-sbtn open" href="' + esc(aptLink(c.id)) + '" target="_blank" rel="noopener" data-act="stop">전용 앱 열기 ↗</a>' : '') +
      '</div>';
  }
  function makeQr(url) {
    if (typeof qrcode !== 'function') return null;
    try { const qr = qrcode(0, 'M'); qr.addData(url); qr.make(); return qr; } catch (e) { return null; }
  }
  function drawQrCanvas(g, qr, ox, oy, cell, dark, light, quiet) {
    quiet = quiet == null ? 4 : quiet;
    const n = qr.getModuleCount();
    const size = (n + quiet * 2) * cell;
    if (light) { g.fillStyle = light; g.fillRect(ox, oy, size, size); }
    g.fillStyle = dark;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) g.fillRect(ox + (c + quiet) * cell, oy + (r + quiet) * cell, cell, cell);
    return size;
  }
  function qrBodyHtml(c) {
    const url = aptLink(c.id);
    const qr = makeQr(url);
    return '<div class="qr-card">' +
      '<div class="qr-kicker">입주민 전용 · 환기필터 공동구매</div>' +
      '<div class="qr-name">' + esc(c.name) + '</div>' +
      '<div class="qr-meta">' + esc(c.region || '지역 미상') + ' · ' + esc(c.builder) + ' · ' + esc(c.specText) + ' · ' + won(c.qty) + '대</div>' +
      '<div class="qr-box" id="qrBox">' + (qr ? '<canvas id="qrCanvas" aria-label="' + esc(c.name) + ' 전용 앱 QR 코드"></canvas>' : '<div class="qr-fail">QR 라이브러리를 불러오지 못했어요</div>') + '</div>' +
      '<div class="qr-url" id="qrUrl">' + esc(url) + '</div>' +
      '<div class="qr-tip">관리사무소 게시판·승강기 안내문·전단지에 이 QR을 넣으면 입주민이 바로 <b>' + esc(aptShortName(c)) + '</b> 전용 주문 화면으로 열려요.</div>' +
      '</div>' +
      '<div class="qr-actions">' +
        '<button class="btn btn-ghost btn-sm" type="button" data-act="copyAptLink" data-id="' + c.id + '">' + ICON.link + '링크 복사</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-act="saveQrOnly" data-id="' + c.id + '">' + ICON.download + 'QR만 저장</button>' +
      '</div>';
  }
  function paintQrModal(c) {
    const cv = document.getElementById('qrCanvas'); if (!cv) return;
    const qr = makeQr(aptLink(c.id)); if (!qr) return;
    const n = qr.getModuleCount(); const cell = 16;
    cv.width = cv.height = (n + 8) * cell;
    drawQrCanvas(cv.getContext('2d'), qr, 0, 0, cell, '#0F2433', '#FFFFFF', 4);
  }
  function wrapCanvasLines(g, text, maxW) {
    const out = []; let cur = '';
    Array.from(String(text || '')).forEach((ch) => {
      const test = cur + ch;
      if (cur && g.measureText(test).width > maxW) { out.push(cur); cur = ch; } else cur = test;
    });
    if (cur) out.push(cur);
    return out;
  }
  function buildQrPosterCanvas(c) {
    const W = 1080, H = 1440;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
    const url = aptLink(c.id);
    const qr = makeQr(url);
    g.fillStyle = '#F2F8FB'; g.fillRect(0, 0, W, H);
    const grad = g.createLinearGradient(0, 0, W, 360);
    grad.addColorStop(0, '#0A9BD4'); grad.addColorStop(1, '#12B3A0');
    g.fillStyle = grad; g.fillRect(0, 0, W, 360);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(255,255,255,.92)';
    g.font = '700 34px ' + FONT;
    g.fillText('입주민 전용 · 환기필터 공동구매', 70, 100);
    g.fillStyle = '#FFFFFF';
    g.font = '800 60px ' + FONT;
    const nameLines = wrapCanvasLines(g, c.name, W - 140).slice(0, 2);
    let ty = 184;
    nameLines.forEach((ln) => { g.fillText(ln, 70, ty); ty += 72; });
    g.font = '600 33px ' + FONT; g.fillStyle = 'rgba(255,255,255,.94)';
    g.fillText([c.region || '지역 미상', c.builder, c.specText + ' · ' + won(c.qty) + '대'].join(' · '), 70, Math.min(ty + 4, 344));
    // QR 카드
    const cardX = 150, cardY = 412, cardW = 780, cardH = 800;
    g.fillStyle = '#FFFFFF';
    const rr = 44;
    g.beginPath();
    g.moveTo(cardX + rr, cardY); g.lineTo(cardX + cardW - rr, cardY); g.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + rr);
    g.lineTo(cardX + cardW, cardY + cardH - rr); g.quadraticCurveTo(cardX + cardW, cardY + cardH, cardX + cardW - rr, cardY + cardH);
    g.lineTo(cardX + rr, cardY + cardH); g.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - rr);
    g.lineTo(cardX, cardY + rr); g.quadraticCurveTo(cardX, cardY, cardX + rr, cardY); g.closePath(); g.fill();
    if (qr) {
      const n = qr.getModuleCount();
      const cell = Math.floor(700 / (n + 8));
      const qs = (n + 8) * cell;
      drawQrCanvas(g, qr, cardX + Math.round((cardW - qs) / 2), cardY + Math.round((cardH - qs) / 2), cell, '#0F2433', null, 4);
    }
    g.textAlign = 'center';
    g.fillStyle = '#47606F'; g.font = '600 30px ' + FONT;
    g.fillText(url, W / 2, 1292);
    g.fillStyle = '#0F2433'; g.font = '800 42px ' + FONT;
    g.fillText('주문·문의 ' + (c.sellerPhone || S.settings.sellerPhone), W / 2, 1358);
    g.fillStyle = '#688391'; g.font = '600 28px ' + FONT;
    g.fillText('에어패스 필터찾기 · ' + (S.settings.hours || ''), W / 2, 1400);
    return cv;
  }
  function safeFile(s) { return String(s || '').replace(/[\\/:*?"<>|\s]+/g, '').slice(0, 30); }
  function downloadCanvas(cv, name) {
    const done = (blob) => {
      if (!blob) { toast('이미지를 만들지 못했어요'); return; }
      try {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
        document.body.appendChild(a); a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 900);
        toast('QR 이미지를 저장했어요');
      } catch (e) { toast('이미지를 저장하지 못했어요'); }
    };
    try { if (cv.toBlob) cv.toBlob(done, 'image/png'); else done(null); } catch (e) { toast('이미지를 저장하지 못했어요'); }
  }
  function saveQrPoster(c) {
    const cv = buildQrPosterCanvas(c);
    downloadCanvas(cv, '에어패스_전용QR_' + safeFile(aptShortName(c)) + '_' + c.id + '.png');
  }
  function saveQrOnly(c) {
    const qr = makeQr(aptLink(c.id)); if (!qr) { toast('QR을 만들지 못했어요'); return; }
    const n = qr.getModuleCount(); const cell = 24;
    const cv = document.createElement('canvas'); cv.width = cv.height = (n + 8) * cell;
    drawQrCanvas(cv.getContext('2d'), qr, 0, 0, cell, '#0F2433', '#FFFFFF', 4);
    downloadCanvas(cv, '에어패스_QR_' + c.id + '.png');
  }

  /* ── 관리자 설정 ─────────────────────────────────────────────────────── */
  function settingsBody() {
    const s = S.settings;
    return '<div class="set-block">' +
        '<h5>고객센터 전화번호 (판매자 번호)</h5>' +
        '<div class="sb-desc">고객 화면의 [전화 문의]·[문자로 주문 보내기]·주문서에 이 번호가 쓰여요. 바꾸면 저장 즉시 앞단 링크에 반영됩니다.</div>' +
        '<div class="field"><input class="input" id="setPhone" type="tel" inputmode="tel" autocomplete="off" value="' + esc(s.sellerPhone) + '" placeholder="010-3603-1800" aria-label="고객센터 전화번호"><div class="form-error" id="setPhoneErr">전화번호를 정확히 입력해 주세요 (예: 010-3603-1800)</div></div>' +
        '<div class="field"><label for="setSellerName">상호 · 브랜드명</label><input class="input" id="setSellerName" autocomplete="off" value="' + esc(s.sellerName) + '" placeholder="예: 에어패스 필터찾기"></div>' +
        '<div class="field"><label for="setContactName">담당자명</label><input class="input" id="setContactName" autocomplete="off" value="' + esc(s.contactName) + '" placeholder="예: 김기영"></div>' +
        '<div class="field"><label for="setHours">상담 시간</label><input class="input" id="setHours" autocomplete="off" value="' + esc(s.hours) + '" placeholder="예: 평일 09:00~18:00"></div>' +
        '<div class="field-hint">저장하면 이 기기에 즉시 저장되고, 구글 로그인 시 클라우드에도 올라가요. 고객 화면 미리보기: ' + esc(s.sellerPhone) + '</div>' +
      '</div>' +
      '<div class="set-block"><h5>관리자 PIN</h5><div class="sb-desc">관리자 모드에 들어갈 때 쓰는 숫자 PIN (4~6자리).</div>' +
        '<div class="edit-flex" style="margin-top:8px"><input class="input" id="setPin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="새 PIN"><button type="button" class="btn btn-soft btn-sm" style="min-height:48px" data-act="savePin">PIN 변경</button></div>' +
      '</div>' +
      '<div class="set-block"><h5>클라우드 동기화 (Firebase)</h5>' +
        '<div class="sb-desc">구글 계정으로 로그인하면 영업 상태·전화/팩스·입주자대표 연락처·영업·회의 메모·설정·주문서가 내 계정(giyeong-apps)에 백업되고 다른 기기와 이어져요.</div>' +
        '<div class="cloud-box"><div class="cb-text" id="cloudText">' + cloudBoxText() + '</div><div id="pklSlot"></div></div>' +
      '</div>' +
      '<div class="set-block"><h5>백업 · 초기화</h5>' +
        '<div class="set-row"><button type="button" class="btn btn-ghost btn-sm" data-act="exportJson">' + ICON.doc + 'JSON 내보내기</button>' +
        '<label class="btn btn-ghost btn-sm" style="cursor:pointer">' + ICON.doc + 'JSON 불러오기<input type="file" id="importFile" accept=".json,application/json" hidden></label></div>' +
        '<div class="set-row"><button type="button" class="btn btn-danger btn-sm btn-block" data-act="resetCrm">' + (S.confirmReset ? '정말 초기화할까요? 한 번 더 누르면 초기화' : 'CRM 수정값 초기화 (상태·전화·팩스·입주자대표·메모)') + '</button></div>' +
      '</div>' +
      '<div class="set-block"><div class="sb-desc">데이터 기준: (주)에어패스 아파트 환기장비 납품실적 · 2026-12-18<br>전체 713개 단지 · 466,548대 중 상세 ' + S.meta.ledger.detailCards + '개 단지 · ' + won(S.meta.ledger.detailQty) + '대 수록 (원장 ' + S.meta.ledger.detailRows + '행, 중복 ' + S.meta.ledger.mergedCount + '쌍 합침)</div></div>';
  }
  function saveSettings() {
    const ph = ($('#setPhone').value || '').trim();
    const dg = digits(ph).replace(/\+/g, '');
    if (dg.length < 9 || dg.length > 12) { $('#setPhoneErr').classList.add('show'); $('#setPhone').focus(); return; }
    $('#setPhoneErr').classList.remove('show');
    S.settings = Object.assign({}, S.settings, {
      sellerPhone: ph,
      sellerName: ($('#setSellerName').value || '').trim() || DEFAULT_SETTINGS.sellerName,
      contactName: ($('#setContactName').value || '').trim(),
      hours: ($('#setHours').value || '').trim(),
      updatedAt: Date.now()
    });
    saveJSON(LS.settings, S.settings);
    cloudPutSettings();
    toast('저장했어요 · 고객 화면 전화·문자 링크에 바로 반영됩니다');
    // 화면 갱신 (설정 시트는 유지, 미리보기 문구만)
    const hint = $('#setPhone').closest('.set-block').querySelector('.field-hint');
    if (hint) hint.textContent = '저장하면 이 기기에 즉시 저장되고, 구글 로그인 시 클라우드에도 올라가요. 고객 화면 미리보기: ' + S.settings.sellerPhone;
  }
  function savePin() {
    const v = ($('#setPin').value || '').replace(/[^0-9]/g, '');
    if (v.length < 4 || v.length > 6) { toast('PIN은 숫자 4~6자리로 정해 주세요'); return; }
    S.pin = v; try { localStorage.setItem(LS.pin, v); } catch (e) { }
    $('#setPin').value = '';
    toast('관리자 PIN을 바꿨어요');
  }
  function exportJson() {
    const data = { app: 'airpass-filter', exportedAt: new Date().toISOString(), settings: S.settings, crm: S.crm, orders: S.orders };
    try {
      const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'airpass-crm-backup-' + ymd() + '.json';
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('백업 파일을 만들었어요 (' + Object.keys(S.crm).length + '개 단지)');
    } catch (e) { toast('백업 파일을 만들지 못했어요'); }
  }
  function onImportFile(e) {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = function () {
      try {
        const d = JSON.parse(String(rd.result || '{}'));
        let n = 0;
        if (d.crm && typeof d.crm === 'object') {
          Object.keys(d.crm).forEach((id) => {
            if (!S.byId.has(id)) return;
            const r = d.crm[id] || {}; const l = S.crm[id];
            if (!l || (r.updatedAt || 0) >= (l.updatedAt || 0)) { S.crm[id] = r; saveJSON(LS.crm + id, r); cloudPutCrm(id); n++; }
          });
        }
        if (d.settings && (d.settings.updatedAt || 0) > (S.settings.updatedAt || 0)) { S.settings = Object.assign({}, DEFAULT_SETTINGS, d.settings); saveJSON(LS.settings, S.settings); cloudPutSettings(); }
        if (Array.isArray(d.orders)) {
          const ids = new Set(S.orders.map((o) => o.id));
          d.orders.forEach((o) => { if (o && o.id && !ids.has(o.id)) { S.orders.push(o); ids.add(o.id); cloudPutOrder(o); } });
          S.orders.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); saveJSON(LS.orders, S.orders);
        }
        toast('불러왔어요 · 단지 ' + n + '건 반영');
        renderAdminParts();
        if (S.sheet && S.sheet.type === 'settings') renderSheet();
      } catch (err) { toast('백업 파일을 읽지 못했어요'); }
    };
    rd.readAsText(f);
  }
  function resetCrm() {
    if (!S.confirmReset) { S.confirmReset = true; renderSheet(); return; }
    Object.keys(S.crm).forEach((id) => { try { localStorage.removeItem(LS.crm + id); } catch (e) { } if (window.PKL && PKL.user && PKL.user() && PKL.del) PKL.del(CLOUD.crm, id).catch(function () { }); });
    S.crm = {}; S.confirmReset = false;
    toast('CRM 수정값을 초기화했어요 (시트 원본 번호는 그대로)');
    renderSheet(); renderAdminParts();
  }

  /* ══════════════════════════════════════════════════════════════════════
     이벤트 (위임)
     ══════════════════════════════════════════════════════════════════════ */
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'backdrop') { if (e.target === el) closeSheet(); return; }
    if (act === 'stop') return;
    switch (act) {
      case 'openPin': S.pinBuf = ''; S.sheet = { type: 'pin' }; renderSheet(); break;
      case 'closeSheet': closeSheet(); break;
      case 'clearQ': S.front.q = ''; S.front.limit = 24; { const i = document.getElementById('homeSearch'); if (i) { i.value = ''; i.focus(); } const b = $('#homeSearchBox'); if (b) b.classList.remove('has-q'); } renderHomeParts(); break;
      case 'adClearQ': S.admin.q = ''; S.admin.limit = 30; { const i = document.getElementById('adSearch'); if (i) { i.value = ''; i.focus(); } const b = $('#adSearchBox'); if (b) b.classList.remove('has-q'); } renderAdminParts(); break;
      case 'pickArea': {
        const scope = el.dataset.scope, id = el.dataset.area;
        if (scope === 'admin') { S.admin.area = id; S.admin.sido = ''; S.admin.district = ''; S.admin.limit = 30; renderAdminParts(); }
        else { S.front.area = id; S.front.sido = ''; S.front.district = ''; S.front.limit = 24; renderHomeParts(); }
        break;
      }
      case 'pickSido': {
        const scope = el.dataset.scope, s = el.dataset.sido || '';
        if (scope === 'admin') { S.admin.sido = s; S.admin.district = ''; S.admin.limit = 30; renderAdminParts(); }
        else { S.front.sido = s; S.front.district = ''; S.front.limit = 24; renderHomeParts(); }
        break;
      }
      case 'pickSpec': S.front.spec = (S.front.spec === el.dataset.spec ? '' : el.dataset.spec); S.front.limit = 24; renderHomeParts(); break;
      case 'resetFront': S.front = { area: 'all', sido: '', district: '', spec: '', q: '', maker: '', limit: 24 }; renderHome(); break;
      case 'pickMaker': { const mk = el.dataset.maker || ''; S.front.maker = (S.front.maker === mk && mk !== '') ? '' : mk; renderHomeParts(); break; }
      case 'pickMakerGo': {
        S.front.maker = el.dataset.maker || ''; S.front.q = ''; S.front.area = 'all'; S.front.sido = ''; S.front.district = ''; S.front.spec = ''; S.front.limit = 24;
        closeSheet(); if (S.tab !== 'home') showTab('home'); else renderHome();
        try { const sec = document.getElementById('mfrSec'); if (sec) sec.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e1) { }
        break;
      }
      case 'openMfr': { S.sheet = { type: 'mfr', id: el.dataset.mid }; renderSheet(); break; }
      case 'mfrFindModel': S.model.brand = el.dataset.brand || ''; S.model.q = el.dataset.model || ''; closeSheet(); showTab('model'); break;
      case 'frontMore': S.front.limit += 24; renderHomeParts(); break;
      case 'openComplex': { S.sheet = { type: 'complex', id: el.dataset.id }; renderSheet(); break; }
      case 'gotoModel': closeSheet(); showTab('model'); break;
      case 'goCart': closeSheet(); showTab('cart'); break;
      case 'goHome': S.front.q = ''; if (S.tab === 'home') renderHome(); else showTab('home'); break;
      case 'addCart': cartAdd(el.dataset.key); break;
      case 'qtyPlus': cartQtyChange(el.dataset.key, 1); break;
      case 'qtyMinus': cartQtyChange(el.dataset.key, -1); break;
      case 'cartRemove': cartRemove(el.dataset.key); break;
      case 'openOrder': openOrder(); break;
      case 'submitOrder': submitOrder(); break;
      case 'copyOrderText': { const o = S.orders.find((x) => x.id === el.dataset.id); if (o) copyText(orderText(o), '주문서를 복사했어요 · 카톡에 붙여넣어 보내세요'); break; }
      case 'pickBrand': S.model.brand = (S.model.brand === el.dataset.brand ? '' : el.dataset.brand); S.model.q = ''; { const mi = document.getElementById('modelQ'); if (mi) mi.value = ''; } renderBrandChips(); renderModelResult(); break;
      case 'pickBrandGo': S.model.brand = el.dataset.brand || ''; S.model.q = ''; closeSheet(); showTab('model'); break;
      case 'pickModel': S.model.q = el.dataset.model || ''; { const mi = document.getElementById('modelQ'); if (mi) mi.value = S.model.q; } renderModelResult(); try { const mr = document.getElementById('modelResult'); if (mr) mr.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e1) { } break;
      case 'modelAsk': {
        const place = el.dataset.place || '모델 확인 문의', spec = el.dataset.spec || '';
        openOrder([{ key: 'ask', complexId: null, place: place, specText: spec, type: 'ask', label: '모델 확인 문의', qty: 1 }]);
        break;
      }
      case 'copy': if (el.dataset.copy) copyText(el.dataset.copy, (el.dataset.label || '내용') + '를 복사했어요'); break;
      case 'copyField': { const f = document.getElementById(el.dataset.field); const v = f ? f.value.trim() : ''; if (!v) { toast('복사할 내용이 없어요'); break; } const fl = el.dataset.field; copyText(v, (fl === 'dtFax' ? '팩스번호' : fl === 'dtRep' ? '입주자대표 연락처' : '전화번호') + '를 복사했어요'); break; }
      case 'openDetail': { S.sheet = { type: 'detail', id: el.dataset.id, focus: el.dataset.focus || '' }; renderSheet(); break; }
      case 'setStatus': {
        const id = el.dataset.id, st = el.dataset.st;
        crmSave(id, { status: st });
        $$('#dtSeg .seg-btn').forEach((b) => b.classList.toggle('is-on', b.dataset.st === st));
        toast('‘' + (STATUS_MAP[st] ? STATUS_MAP[st].label : st) + '’(으)로 저장했어요');
        renderAdminParts();
        break;
      }
      case 'saveDetail': saveDetail(el.dataset.id); break;
      case 'copyScript': { const c = S.byId.get(el.dataset.id); if (c) copyText(proposalText(c), '제안 멘트를 복사했어요 · 문자·카톡에 붙여넣으세요'); break; }
      case 'exitAdmin': exitAdmin(); break;
      case 'exitApt': exitApt(); break;
      case 'aptSms': {
        const r = aptBuildOrder();
        if (r.err === 'kit') { e.preventDefault(); toast('필터 키트를 먼저 하나 이상 담아 주세요'); break; }
        if (r.err === 'phone') { e.preventDefault(); showAptPhoneErr(); break; }
        saveAptOrderOnce(r.order);
        break;
      }
      case 'aptCopy': {
        const r = aptBuildOrder();
        if (r.err === 'kit') { toast('필터 키트를 먼저 하나 이상 담아 주세요'); break; }
        if (r.err === 'phone') { showAptPhoneErr(); break; }
        saveAptOrderOnce(r.order);
        copyText(orderText(r.order), '주문서 ' + r.order.id + ' 복사했어요 · 문자·카톡에 붙여넣어 보내세요');
        break;
      }
      case 'aptKitPick': pickAptKit(el.dataset.kit); break;
      case 'aptKitPlus': { const r = el.closest('#aptKitQtyRow'); if (r) { setAptKitQty(String(r.dataset.key || '').split(':').pop(), 1); break; } }
      case 'aptKitMinus': { const r = el.closest('#aptKitQtyRow'); if (r) { setAptKitQty(String(r.dataset.key || '').split(':').pop(), -1); break; } }
      case 'aptKitMore': {
        S.aptKitMoreOpen = !S.aptKitMoreOpen;
        const box = document.getElementById('aptKitDetails'); const btn = document.getElementById('aptKitMoreBtn');
        if (box) box.hidden = !S.aptKitMoreOpen;
        if (btn) { btn.setAttribute('aria-expanded', S.aptKitMoreOpen ? 'true' : 'false'); btn.textContent = S.aptKitMoreOpen ? '다른 구성 접기 ▴' : '다른 구성 보기 (개별 필터 · 4세트) ▾'; }
        break;
      }
      case 'aptFormMore': {
        S.aptFormMoreOpen = !S.aptFormMoreOpen;
        const box = document.getElementById('aptFormMore'); const btn = document.getElementById('aptFormMoreBtn');
        if (box) box.hidden = !S.aptFormMoreOpen;
        if (btn) { btn.setAttribute('aria-expanded', S.aptFormMoreOpen ? 'true' : 'false'); btn.textContent = S.aptFormMoreOpen ? '이름 · 요청사항 · 희망일시 접기 ▴' : '이름 · 요청사항 · 희망일시 입력 (선택) ▾'; }
        break;
      }
      case 'aptAcPlus': { S.aptForm.ac = stepAc(S.aptForm.ac, el.dataset.ac, 1); paintAcRows('apt', S.aptForm.ac); updateAptOrderUi(); break; }
      case 'aptAcMinus': { S.aptForm.ac = stepAc(S.aptForm.ac, el.dataset.ac, -1); paintAcRows('apt', S.aptForm.ac); updateAptOrderUi(); break; }
      case 'homeAcPlus': { S.homeAc = stepAc(S.homeAc, el.dataset.ac, 1); paintAcRows('home', S.homeAc); updateHomeAcUi(); break; }
      case 'homeAcMinus': { S.homeAc = stepAc(S.homeAc, el.dataset.ac, -1); paintAcRows('home', S.homeAc); updateHomeAcUi(); break; }
      case 'orderAcPlus': { S.orderAc = stepAc(S.orderAc, el.dataset.ac, 1); paintAcRows('order', S.orderAc); break; }
      case 'orderAcMinus': { S.orderAc = stepAc(S.orderAc, el.dataset.ac, -1); paintAcRows('order', S.orderAc); break; }
      case 'homeAcAsk': {
        const total = acTotal(S.homeAc);
        if (!total) { toast('세척할 에어컨 종류를 먼저 선택해 주세요'); break; }
        const sel = acNorm(S.homeAc);
        openOrder([{ key: 'ac:' + acLineText(sel).replace(/\s+/g, ''), complexId: null, place: '에어컨 분해 세척 문의', specText: '', type: 'acclean', label: '에어컨 분해 세척 문의', qty: total }], sel);
        break;
      }
      case 'copyAptLink': { const c = S.byId.get(el.dataset.id); if (c) copyText(aptLink(c.id), '‘' + aptShortName(c) + '’ 전용 앱 링크를 복사했어요'); break; }
      case 'openQr': { if (S.byId.has(el.dataset.id)) { S.sheet = { type: 'qr', id: el.dataset.id }; renderSheet(); } break; }
      case 'saveQrPoster': { const c = S.byId.get(el.dataset.id); if (c) saveQrPoster(c); break; }
      case 'saveQrOnly': { const c = S.byId.get(el.dataset.id); if (c) saveQrOnly(c); break; }
      case 'openSettings': S.sheet = { type: 'settings' }; renderSheet(); break;
      case 'saveSettings': saveSettings(); break;
      case 'savePin': savePin(); break;
      case 'exportJson': exportJson(); break;
      case 'resetCrm': resetCrm(); break;
      case 'toggleAdmin': { const k = el.dataset.key; S.admin[k] = !S.admin[k]; S.admin.limit = 30; renderAdminParts(); break; }
      case 'adMore': S.admin.limit += 30; renderAdminParts(); break;
      case 'setAdminView': { const v = el.dataset.view || 'list'; S.admin.view = v; if (v === 'map') S.admin._mapKey = ''; renderAdminParts(); try { window.scrollTo({ top: 0 }); } catch (e1) { } break; }
      case 'openOrdersView': { S.admin.view = 'orders'; renderAdminParts(); try { window.scrollTo({ top: 0 }); } catch (e1) { } break; }
      case 'mapStatus': { S.admin.status = el.dataset.st || 'all'; renderAdminParts(); break; }
      case 'toggleMapApprox': { S.admin.mapApprox = !S.admin.mapApprox; renderAdminParts(); break; }
      case 'toggleAnnualUi': {
        const on = !el.classList.contains('is-on');
        el.classList.toggle('is-on', on);
        el.setAttribute('aria-pressed', on ? 'true' : 'false');
        el.innerHTML = (on ? ICON.check : '') + '1년 정기관리 고객';
        const lv = document.getElementById('dtLastVisit');
        if (on && lv && !lv.value) lv.value = ymdDash(new Date());
        const cy = document.getElementById('dtCycle');
        const nd = document.getElementById('dtNextDue');
        if (nd) nd.textContent = dueTextFrom(on, lv ? lv.value : '', cy ? cy.value : 6);
        break;
      }
      case 'saveAssign': {
        const id = el.dataset.id; const inp = document.getElementById('ordVisit-' + id);
        const visitAt = inp ? inp.value.trim() : '';
        const o = S.orders.find((x) => x.id === id); if (!o) break;
        const was = !!(o.assign && o.assign.confirmed);
        if (!was && !visitAt) { toast('방문일시를 먼저 입력해 주세요'); if (inp) inp.focus(); break; }
        orderUpdate(id, { assign: Object.assign({ crew: '' }, o.assign || {}, { visitAt: visitAt, confirmed: true }) });
        toast(was ? '방문일시를 저장했어요' : '배정 확정 · 배정표에 들어갔어요');
        renderAdminParts();
        break;
      }
      case 'unassign': {
        const id = el.dataset.id; const o = S.orders.find((x) => x.id === id); if (!o) break;
        orderUpdate(id, { assign: Object.assign({ crew: '' }, o.assign || {}, { confirmed: false }) });
        toast('배정 확정을 해제했어요');
        renderAdminParts();
        break;
      }
      case 'copyAssignSheet': {
        const txt = assignSheetText();
        if (!txt) { toast('확정된 배정이 없어요 · 주문 카드에 방문일시를 넣고 [배정 확정]을 눌러 주세요'); break; }
        const n = S.orders.filter((o) => o.assign && o.assign.confirmed).length;
        copyText(txt, '기사님 배정표 ' + n + '건을 복사했어요 · 카톡에 붙여넣으세요');
        break;
      }
      case 'pinKey': pinKey(el.dataset.k); break;
      default: break;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (S.sheet && S.sheet.type === 'pin') {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); pinKey(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); pinKey('del'); }
      else if (e.key === 'Enter') { e.preventDefault(); pinKey('ok'); }
      return;
    }
    if (e.key === 'Escape' && S.sheet) closeSheet();
  });

  /* 로고 5번 탭 → 관리자 PIN */
  let logoTaps = 0, logoTimer = null;
  function bindLogo() {
    const b = $('#brandBtn'); if (!b) return;
    b.addEventListener('click', function () {
      logoTaps++; clearTimeout(logoTimer); logoTimer = setTimeout(() => { logoTaps = 0; }, 2200);
      if (logoTaps >= 5) { logoTaps = 0; clearTimeout(logoTimer); S.pinBuf = ''; S.sheet = { type: 'pin' }; renderSheet(); return; }
      if (S.tab !== 'home') showTab('home'); else { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e2) { } }
    });
  }

  /* ── 시작 ────────────────────────────────────────────────────────────── */
  bindLogo();
  boot();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }
})();
