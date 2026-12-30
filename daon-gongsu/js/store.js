/* =====================================================================
   다온공수 — 로컬 저장소(localStorage) + JSON 검증 + 데모 데이터
   모든 데이터는 이 기기 브라우저 안에서만 저장·처리된다. (외부 전송 0)
   ===================================================================== */
(function () {
  'use strict';

  const KEY = 'daon-gongsu-v1';
  const COLORS = ['#f0b429', '#4da3ff', '#34d399', '#a78bfa', '#f472b6', '#fb923c'];
  const ROLES = ['반장', '기공', '조공', '기타'];
  const TAX_TYPES = ['gross', 'freelance', 'daily'];

  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateStr(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
  function todayStr(d) { return dateStr(d || new Date()); }
  function monthStr(d) { const x = d || new Date(); return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}`; }

  function emptyState() {
    return { version: 1, sites: [], workers: [], entries: [], settled: {}, updatedAt: Date.now() };
  }

  function validColor(c) {
    return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : COLORS[0];
  }
  function nonNegInt(v) { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0; }

  /** 불러온/가져온 JSON을 안전하게 정리하고 검증 */
  function normalize(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (!Array.isArray(raw.sites) || !Array.isArray(raw.workers) || !Array.isArray(raw.entries)) return null;

    const usedIds = new Set();
    const uniqId = (id, prefix) => {
      let v = String(id || '');
      if (!v || usedIds.has(v)) v = uid(prefix);
      usedIds.add(v);
      return v;
    };

    const sites = raw.sites.filter((s) => s && typeof s.name === 'string' && s.name.trim()).map((s) => ({
      id: uniqId(s.id, 'site'),
      name: String(s.name).trim().slice(0, 60),
      note: String(s.note || '').slice(0, 160),
      color: validColor(s.color)
    }));

    const workers = raw.workers.filter((w) => w && typeof w.name === 'string' && w.name.trim()).map((w) => ({
      id: uniqId(w.id, 'worker'),
      name: String(w.name).trim().slice(0, 30),
      role: ROLES.includes(w.role) ? w.role : (String(w.role || '').slice(0, 12) || '기공'),
      dailyWage: nonNegInt(w.dailyWage),
      taxType: TAX_TYPES.includes(w.taxType) ? w.taxType : 'gross',
      account: String(w.account || '').slice(0, 80),
      meal: nonNegInt(w.meal),
      transport: nonNegInt(w.transport)
    }));

    const siteIds = new Set(sites.map((s) => s.id));
    const workerIds = new Set(workers.map((w) => w.id));
    const entryIds = new Set();
    const entries = raw.entries
      .filter((e) => e && typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
        siteIds.has(String(e.siteId)) && workerIds.has(String(e.workerId)))
      .map((e) => {
        let id = String(e.id || '');
        if (!id || entryIds.has(id)) id = uid('e');
        entryIds.add(id);
        return {
          id,
          date: e.date,
          siteId: String(e.siteId),
          workerId: String(e.workerId),
          gongsu: Math.max(0, Math.round((Number(e.gongsu) || 0) * 100) / 100),
          night: !!e.night,
          holiday: !!e.holiday,
          meal: nonNegInt(e.meal),
          transport: nonNegInt(e.transport),
          advance: nonNegInt(e.advance),
          memo: String(e.memo || '').slice(0, 200)
        };
      });

    const settled = {};
    if (raw.settled && typeof raw.settled === 'object') {
      Object.keys(raw.settled).forEach((ym) => {
        if (!/^\d{4}-\d{2}$/.test(ym)) return;
        const m = raw.settled[ym];
        if (!m || typeof m !== 'object') return;
        const out = {};
        Object.keys(m).forEach((wid) => { if (m[wid] && workerIds.has(wid)) out[wid] = true; });
        if (Object.keys(out).length) settled[ym] = out;
      });
    }

    return { version: 1, sites, workers, entries, settled, updatedAt: Date.now() };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return normalize(parsed);
    } catch (err) {
      console.warn('[다온공수] 저장 데이터를 읽지 못했습니다.', err);
      return null;
    }
  }

  function save(state) {
    try {
      state.updatedAt = Date.now();
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.warn('[다온공수] 저장에 실패했습니다.', err);
      return false;
    }
  }

  /** 데모 데이터 — 광주 첨단 아파트 환기공사 / 수완지구 에어컨 설치 + 팀원 4명 + 이번 달 공수 기록 */
  function buildDemo(now) {
    const base = now || new Date();
    const y = base.getFullYear();
    const m = base.getMonth(); // 0-based
    const todayD = base.getDate();
    const mk = (d) => `${y}-${pad2(m + 1)}-${pad2(d)}`;
    const ym = `${y}-${pad2(m + 1)}`;

    const site1 = 'site-demo-1', site2 = 'site-demo-2';
    const w1 = 'worker-demo-1', w2 = 'worker-demo-2', w3 = 'worker-demo-3', w4 = 'worker-demo-4';

    const sites = [
      { id: site1, name: '광주 첨단 아파트 환기공사', note: '첨단3지구 101동 · 전열교환기 48세대', color: '#f0b429' },
      { id: site2, name: '수완지구 에어컨 설치', note: '수완동 상가 · 시스템에어컨 12대', color: '#4da3ff' }
    ];

    const workers = [
      { id: w1, name: '김반장', role: '반장', dailyWage: 300000, taxType: 'gross', account: '국민 123-456-789012 (샘플)', meal: 10000, transport: 5000 },
      { id: w2, name: '이기공', role: '기공', dailyWage: 220000, taxType: 'freelance', account: '신한 123-456-789012 (샘플)', meal: 10000, transport: 5000 },
      { id: w3, name: '박조공', role: '조공', dailyWage: 160000, taxType: 'daily', account: '농협 123-456-789012 (샘플)', meal: 10000, transport: 0 },
      { id: w4, name: '최기공', role: '기공', dailyWage: 200000, taxType: 'daily', account: '하나 123-456-789012 (샘플)', meal: 10000, transport: 5000 }
    ];

    const wMap = new Map(workers.map((w) => [w.id, w]));
    const entries = [];
    const add = (day, siteId, workerId, gongsu, opts) => {
      const o = opts || {};
      const w = wMap.get(workerId);
      entries.push({
        id: uid('e'), date: mk(day), siteId, workerId, gongsu,
        night: !!o.night, holiday: !!o.holiday,
        meal: o.meal != null ? o.meal : (gongsu > 0 ? w.meal : 0),
        transport: o.transport != null ? o.transport : (gongsu > 0 ? w.transport : 0),
        advance: o.advance || 0,
        memo: o.memo || ''
      });
    };

    // 이번 달 지난 날짜(영업일 기준 샘플)
    const pattern = [1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 15, 16, 17, 18, 19, 22, 23, 24, 26, 29, 30, 31];
    let days = pattern.filter((d) => d <= todayD);
    if (!days.length) days = [Math.max(1, todayD)];
    if (days.length < 3) days = [1, 2, 3].filter((d) => d <= todayD + 2);

    days.forEach((d, i) => {
      // 현장 1: 김반장 · 이기공 · 박조공
      add(d, site1, w1, 1, d === 18 ? { night: true, meal: 15000, memo: '야간 마무리' } : null);
      add(d, site1, w2, (d === 15 || d === 23) ? 1.5 : 1,
        (d === 15 || d === 23) ? { holiday: true, meal: 15000, memo: '특근' } : (d === 10 ? { advance: 100000 } : null));
      add(d, site1, w3, (i % 6 === 5) ? 0.5 : 1, d === 18 ? { advance: 50000 } : null);

      // 현장 2: 최기공 (가끔 현장 1 지원)
      if (i % 4 !== 3) add(d, site2, w4, (d === 10 || d === 24) ? 1.5 : 1, d === 24 ? { holiday: true, memo: '특근' } : null);
      else add(d, site1, w4, 1, null);
    });

    // 우천 휴무 기록 샘플(이번 달 25일이 지났으면 추가)
    if (todayD >= 25) add(25, site2, w4, 0, { memo: '우천 휴무' });

    const settled = {};
    settled[ym] = { [w1]: true };

    return { version: 1, sites, workers, entries, settled, updatedAt: Date.now() };
  }

  window.DGStore = {
    KEY, COLORS, ROLES, TAX_TYPES,
    uid, dateStr, todayStr, monthStr,
    emptyState, normalize, load, save, buildDemo
  };
})();
