/* =====================================================================
   다온공수 — 세액·정산 계산 (순수 함수, 외부 전송 0)
   2026년 기준 대한민국 세법 일반 공식 참고 적용
   · 3.3% 사업소득(프리랜서/용역): 소득세 3% + 지방소득세 0.3% (소득세의 10%)
   · 일용근로소득: (일급여액 − 150,000) × 6% × (1 − 55%) = × 2.7%
     (일급여액 = 일당 × 공수, 하루 단위로 계산해 합산)
   · 세액은 10원 미만 절사
   ===================================================================== */
(function () {
  'use strict';

  const DAILY_DEDUCTION = 150000;       // 일용근로소득 1일 근로소득공제
  const FREELANCE_RATE = 0.033;         // 3.3% (소득세 3% + 지방소득세 0.3%)
  const DAILY_RATE = 0.027;             // 6% × (1 − 55%) = 2.7%

  function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
  function floor10(n) { return Math.floor((n + 1e-7) / 10) * 10; }
  function roundWon(n) { return Math.round(num(n)); }

  function laborOf(entry, worker) {
    return Math.max(0, roundWon(num(entry.gongsu) * num(worker.dailyWage)));
  }

  /**
   * 작업자 1명의 (한 달 또는 하루) 기록 묶음에 대한 세금 계산
   * @returns {{type:string, labor:number, incomeTax:number, localTax:number, tax:number, taxedDays:number, exemptDays:number}}
   */
  function taxBreakdown(worker, entries) {
    const type = worker.taxType || 'gross';
    const list = entries || [];
    const labor = list.reduce((s, e) => s + laborOf(e, worker), 0);

    if (type === 'freelance') {
      const incomeTax = floor10(labor * 0.03);
      const localTax = floor10(incomeTax * 0.1); // 지방소득세 = 소득세의 10% (0.3%)
      return {
        type, labor, incomeTax, localTax, tax: incomeTax + localTax,
        taxedDays: list.filter((e) => laborOf(e, worker) > 0).length, exemptDays: 0
      };
    }

    if (type === 'daily') {
      // 일용직은 하루(날짜) 단위로 합산한 일급여액에 대해 계산
      const byDate = new Map();
      list.forEach((e) => {
        const v = laborOf(e, worker);
        if (v <= 0) return;
        byDate.set(e.date, (byDate.get(e.date) || 0) + v);
      });
      let incomeTax = 0; let taxedDays = 0; let exemptDays = 0;
      byDate.forEach((dailyWage) => {
        const excess = Math.max(0, dailyWage - DAILY_DEDUCTION);
        const t = floor10(excess * DAILY_RATE);
        if (t > 0) { incomeTax += t; taxedDays += 1; } else { exemptDays += 1; }
      });
      return { type, labor, incomeTax, localTax: 0, tax: incomeTax, taxedDays, exemptDays };
    }

    return { type: 'gross', labor, incomeTax: 0, localTax: 0, tax: 0, taxedDays: 0, exemptDays: 0 };
  }

  /** 단일 기록에 대한 예상 세금(입력 미리보기용) */
  function taxForEntry(worker, entry) {
    return taxBreakdown(worker, [entry]).tax;
  }

  /**
   * 작업자·기록 묶음 정산
   * 실수령 = 일당×공수 + 식대 + 교통비 − 가불금 − 세금
   */
  function settle(workers, entries, settledMap) {
    const byWorker = new Map();
    (entries || []).forEach((e) => {
      if (!byWorker.has(e.workerId)) byWorker.set(e.workerId, []);
      byWorker.get(e.workerId).push(e);
    });

    const rows = [];
    (workers || []).forEach((w) => {
      const list = byWorker.get(w.id) || [];
      if (!list.length) return;
      const gongsu = Math.round(list.reduce((s, e) => s + num(e.gongsu), 0) * 100) / 100;
      const labor = list.reduce((s, e) => s + laborOf(e, w), 0);
      const meal = list.reduce((s, e) => s + roundWon(e.meal), 0);
      const transport = list.reduce((s, e) => s + roundWon(e.transport), 0);
      const advance = list.reduce((s, e) => s + roundWon(e.advance), 0);
      if (gongsu <= 0 && meal <= 0 && transport <= 0 && advance <= 0) return;
      const tb = taxBreakdown(w, list);
      const grossPay = labor + meal + transport;
      const net = grossPay - advance - tb.tax;
      const days = new Set(list.filter((e) => num(e.gongsu) > 0).map((e) => e.date)).size;
      rows.push({
        workerId: w.id, name: w.name, role: w.role || '', taxType: tb.type,
        dailyWage: roundWon(w.dailyWage), account: w.account || '',
        gongsu, days, entryCount: list.length,
        labor, meal, transport, advance, grossPay,
        incomeTax: tb.incomeTax, localTax: tb.localTax, tax: tb.tax, taxedDays: tb.taxedDays,
        net, settled: !!(settledMap && settledMap[w.id])
      });
    });

    const totals = {
      gongsu: 0, labor: 0, meal: 0, transport: 0, advance: 0, grossPay: 0,
      incomeTax: 0, localTax: 0, tax: 0, net: 0,
      settledNet: 0, unsettledNet: 0, workerCount: rows.length, dayCount: 0,
      settledCount: 0, unsettledCount: 0
    };
    rows.forEach((r) => {
      totals.gongsu += r.gongsu; totals.labor += r.labor; totals.meal += r.meal; totals.transport += r.transport;
      totals.advance += r.advance; totals.grossPay += r.grossPay; totals.incomeTax += r.incomeTax;
      totals.localTax += r.localTax; totals.tax += r.tax; totals.net += r.net;
      if (r.settled) { totals.settledNet += r.net; totals.settledCount += 1; }
      else { totals.unsettledNet += r.net; totals.unsettledCount += 1; }
    });
    totals.gongsu = Math.round(totals.gongsu * 100) / 100;
    totals.dayCount = new Set((entries || []).filter((e) => num(e.gongsu) > 0).map((e) => e.date)).size;

    return { rows, totals };
  }

  /** 한 달 전체 정산 + 현장별 인건비 합계 */
  function settleMonth(state, ym) {
    const entries = (state.entries || []).filter((e) => e.date.slice(0, 7) === ym);
    const settledMap = (state.settled && state.settled[ym]) || {};
    const base = settle(state.workers, entries, settledMap);

    const siteRows = [];
    (state.sites || []).forEach((site) => {
      const list = entries.filter((e) => e.siteId === site.id);
      if (!list.length) return;
      const workerById = new Map((state.workers || []).map((w) => [w.id, w]));
      let labor = 0, meal = 0, transport = 0, gongsu = 0;
      const wset = new Set();
      list.forEach((e) => {
        const w = workerById.get(e.workerId); if (!w) return;
        gongsu += num(e.gongsu); labor += laborOf(e, w); meal += roundWon(e.meal); transport += roundWon(e.transport);
        if (num(e.gongsu) > 0) wset.add(e.workerId);
      });
      const total = labor + meal + transport;
      if (gongsu <= 0 && total <= 0) return;
      siteRows.push({
        siteId: site.id, name: site.name, color: site.color || '#f0b429',
        gongsu: Math.round(gongsu * 100) / 100, labor, meal, transport,
        total, workerCount: wset.size, entryCount: list.length
      });
    });
    siteRows.sort((a, b) => b.total - a.total);

    return { ym, rows: base.rows, totals: base.totals, sites: siteRows, entries };
  }

  /** 달력 필터용: 특정 달 + 현장/작업자 필터 요약 */
  function filterMonth(state, ym, siteId, workerId) {
    const entries = (state.entries || []).filter((e) =>
      e.date.slice(0, 7) === ym &&
      (!siteId || siteId === 'all' || e.siteId === siteId) &&
      (!workerId || workerId === 'all' || e.workerId === workerId)
    );
    const settledMap = (state.settled && state.settled[ym]) || {};
    const base = settle(state.workers, entries, settledMap);
    return { entries, rows: base.rows, totals: base.totals };
  }

  /** 개인별 노임명세서 데이터 (해당 월·작업자 전체 현장) */
  function slipForWorker(state, ym, workerId) {
    const worker = (state.workers || []).find((w) => w.id === workerId) || null;
    if (!worker) return null;
    const entries = (state.entries || [])
      .filter((e) => e.date.slice(0, 7) === ym && e.workerId === workerId)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const settledMap = (state.settled && state.settled[ym]) || {};
    const base = settle([worker], entries, settledMap);
    const row = base.rows[0] || null;
    const siteName = (id) => ((state.sites || []).find((s) => s.id === id) || {}).name || '현장';
    return { worker, entries, row, siteName, settled: !!(settledMap[workerId]) };
  }

  window.DGCalc = {
    DAILY_DEDUCTION, FREELANCE_RATE, DAILY_RATE,
    num, floor10, roundWon, laborOf, taxBreakdown, taxForEntry,
    settle, settleMonth, filterMonth, slipForWorker
  };
})();
