/* ============================================================================
 * 현장견적 PRO — core.js
 * 기본 데이터(프리셋 단가표 · 회사 정보)와 금액 계산 · 원화 한글 표기 공용 함수
 * ==========================================================================*/
(function () {
  'use strict';

  window.GJ = window.GJ || {};

  /* ------------------------------------------------------------------ *
   * 기본 프리셋 단가표 (카테고리 4종)
   * 단가는 실제 시세 예시값이며, 「내 단가표」에서 자유롭게 수정할 수 있습니다.
   * ------------------------------------------------------------------ */
  GJ.DEFAULT_PRICEBOOK = [
    {
      id: 'hvac', name: '환기·전열교환기', emoji: '🌀',
      items: [
        { id: 'hv-01', name: '전열교환기 250CMH', spec: '장비 납품', unit: '대', price: 480000 },
        { id: 'hv-02', name: '전열교환기 500CMH', spec: '장비 납품', unit: '대', price: 720000 },
        { id: 'hv-03', name: '전열교환기 800CMH', spec: '장비 납품', unit: '대', price: 980000 },
        { id: 'hv-04', name: '전열교환기 1000CMH', spec: '장비 납품', unit: '대', price: 1250000 },
        { id: 'hv-05', name: '스파이럴 덕트', spec: 'Φ100~150', unit: 'm', price: 18000 },
        { id: 'hv-06', name: '디퓨저', spec: '원형·사각', unit: '개', price: 45000 },
        { id: 'hv-07', name: '환기 필터 교체', spec: '전열교환기 필터', unit: '개', price: 89000 },
        { id: 'hv-08', name: '덕트 보온', spec: '발포보온 25T', unit: 'm', price: 12000 },
        { id: 'hv-09', name: '시운전·검수', spec: '시공 후 조정·검수', unit: '식', price: 300000 }
      ]
    },
    {
      id: 'ac', name: '시스템에어컨', emoji: '❄️',
      items: [
        { id: 'ac-01', name: '시스템에어컨 실내기', spec: '4WAY 천장형', unit: '대', price: 620000 },
        { id: 'ac-02', name: '시스템에어컨 실외기', spec: '6~16HP', unit: '대', price: 1850000 },
        { id: 'ac-03', name: '냉매배관', spec: '압롤·단열 포함', unit: 'm', price: 22000 },
        { id: 'ac-04', name: '앵글·거치대', spec: '실외기용', unit: '식', price: 80000 },
        { id: 'ac-05', name: '드레인 배관', spec: 'PVC 32A', unit: 'm', price: 15000 },
        { id: 'ac-06', name: '타공·보양', spec: '코어타공 1개소', unit: '개', price: 60000 },
        { id: 'ac-07', name: '철거', spec: '기존 에어컨', unit: '대', price: 90000 },
        { id: 'ac-08', name: '냉매 충전', spec: 'R410A', unit: 'kg', price: 18000 }
      ]
    },
    {
      id: 'solar', name: '태양광·전기', emoji: '☀️',
      items: [
        { id: 'so-01', name: '태양광 모듈', spec: '415W 단결정', unit: '장', price: 180000 },
        { id: 'so-02', name: '인버터', spec: '5kW 계통연계', unit: '대', price: 1200000 },
        { id: 'so-03', name: '지지대·구조물', spec: '지붕 압축철', unit: '장', price: 45000 },
        { id: 'so-04', name: '전기인입·시공', spec: '분전반·케이블·접지', unit: '식', price: 1500000 },
        { id: 'so-05', name: '태양광 케이블', spec: 'DC 6sq', unit: 'm', price: 4500 }
      ]
    },
    {
      id: 'gen', name: '일반 설비·인테리어', emoji: '🛠️',
      items: [
        { id: 'gn-01', name: '인건비 1일', spec: '보통인부 1명', unit: '명', price: 180000 },
        { id: 'gn-02', name: '잡자재', spec: '부자재 일체', unit: '식', price: 100000 },
        { id: 'gn-03', name: '출장비', spec: '광주·전남권', unit: '회', price: 50000 },
        { id: 'gn-04', name: '폐기물 처리', spec: '마대·운반 포함', unit: '식', price: 200000 },
        { id: 'gn-05', name: '장비 임대', spec: '리프트 1일', unit: '일', price: 250000 }
      ]
    }
  ];

  /* 다온소프트 기본 프리셋 (기영님 사업자 정보) */
  GJ.DAONSOFT = {
    name: '다온소프트',
    bizNo: '428-17-02859',
    ceo: '김기영',
    phone: '010-3603-1800',
    email: '',
    address: '전남광주통합특별시 광산구 수등로258번길 10, 104동 1203호(신가동, 우미이노스빌아파트)',
    tagline: '전열교환기 · 시스템에어컨 · 태양광',
    bank: '',
    account: '',
    holder: '김기영'
  };

  GJ.DEFAULT_SETTINGS = {
    company: {
      name: '다온소프트', bizNo: '428-17-02859', ceo: '김기영', phone: '010-3603-1800',
      email: '', address: '전남광주통합특별시 광산구 수등로258번길 10, 104동 1203호(신가동, 우미이노스빌아파트)',
      tagline: '전열교환기 · 시스템에어컨 · 태양광', bank: '', account: '', holder: '김기영'
    },
    stamp: { enabled: true, style: 'circle', image: '' },
    defaultValidDays: 14,
    defaultTerms: ''
  };

  /* ------------------------------------------------------------------ *
   * 공용 유틸
   * ------------------------------------------------------------------ */
  GJ.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  GJ.uid = function () {
    return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };
  GJ.pad2 = function (n) { return String(n).padStart(2, '0'); };
  GJ.todayStr = function () {
    var d = new Date();
    return d.getFullYear() + '-' + GJ.pad2(d.getMonth() + 1) + '-' + GJ.pad2(d.getDate());
  };
  GJ.won = function (n) {
    var v = Math.round(Number(n) || 0);
    return v.toLocaleString('ko-KR');
  };
  GJ.fmtQty = function (q) {
    var n = Number(q);
    if (!isFinite(n)) return '1';
    if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
    return String(Math.round(n * 100) / 100);
  };

  /* 날짜 문자열(YYYY-MM-DD) + 일수 → YYYY-MM-DD */
  GJ.addDays = function (dateStr, days) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    if (!m) return '';
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    d.setDate(d.getDate() + (Number(days) || 0));
    return d.getFullYear() + '-' + GJ.pad2(d.getMonth() + 1) + '-' + GJ.pad2(d.getDate());
  };
  GJ.dateKR = function (dateStr) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    if (!m) return dateStr || '';
    return m[1] + '년 ' + Number(m[2]) + '월 ' + Number(m[3]) + '일';
  };
  GJ.validUntil = function (doc) {
    if (!doc || !doc.date) return '';
    return GJ.addDays(doc.date, Number(doc.validDays) || 0);
  };

  /* ------------------------------------------------------------------ *
   * 금액 계산
   *   vatMode: 'excl' 별도 | 'incl' 포함 | 'exempt' 면세
   *   roundUnit: 끝수 절사 단위 (0, 100, 1000, 10000, 100000) — 아래로 버림
   * ------------------------------------------------------------------ */
  GJ.calcTotals = function (doc) {
    var items = (doc && doc.items) || [];
    var itemSum = 0;
    for (var i = 0; i < items.length; i++) {
      var q = Number(items[i].qty) || 0, p = Number(items[i].price) || 0;
      itemSum += Math.round(q * p);
    }
    var discount = 0;
    if (doc.discountType === 'amount') {
      discount = Math.max(0, Math.min(itemSum, Math.round(Number(doc.discountValue) || 0)));
    } else if (doc.discountType === 'percent') {
      var pct = Math.max(0, Math.min(100, Number(doc.discountValue) || 0));
      discount = Math.round(itemSum * pct / 100);
    }
    var after = Math.max(0, itemSum - discount);
    var ru = Math.max(0, Math.round(Number(doc.roundUnit) || 0));
    var supply, vat, gross, total, roundOff = 0;

    if (doc.vatMode === 'exempt') {
      supply = after; vat = 0; gross = after;
      total = ru ? Math.floor(gross / ru) * ru : gross;
      roundOff = gross - total;
    } else if (doc.vatMode === 'incl') {
      gross = after;
      total = ru ? Math.floor(gross / ru) * ru : gross;
      roundOff = gross - total;
      supply = Math.round(total / 1.1);
      vat = total - supply;
    } else { /* excl */
      supply = after;
      vat = Math.round(supply * 0.1);
      gross = supply + vat;
      total = ru ? Math.floor(gross / ru) * ru : gross;
      roundOff = gross - total;
    }
    return { itemSum: itemSum, discount: discount, supply: supply, vat: vat, gross: gross, roundOff: roundOff, total: total };
  };

  /* 합계 표에 들어가는 줄들 (공급가액 · 할인 · 부가세 · 절사) — 합계금액은 별도 */
  GJ.totalsRows = function (doc, T) {
    var rows = [];
    if (doc.vatMode === 'incl') {
      rows.push({ k: '품목 합계 (VAT 포함)', v: GJ.won(T.itemSum) });
      if (T.discount) rows.push({ k: '할인', v: '-' + GJ.won(T.discount) });
      if (T.roundOff) rows.push({ k: '끝수 절사', v: '-' + GJ.won(T.roundOff) });
    } else {
      rows.push({ k: doc.vatMode === 'exempt' ? '공급가액 (면세)' : '공급가액', v: GJ.won(T.itemSum) });
      if (T.discount) rows.push({ k: '할인', v: '-' + GJ.won(T.discount) });
      if (doc.vatMode === 'excl') rows.push({ k: '부가세 (10%)', v: GJ.won(T.vat) });
      if (T.roundOff) rows.push({ k: '끝수 절사', v: '-' + GJ.won(T.roundOff) });
    }
    return rows;
  };

  GJ.vatNote = function (doc, T) {
    if (doc.vatMode === 'incl') return '부가가치세 포함 (공급가액 ' + GJ.won(T.supply) + ' + 부가세 ' + GJ.won(T.vat) + ')';
    if (doc.vatMode === 'exempt') return '부가가치세 면세';
    return '부가가치세 별도';
  };

  /* ------------------------------------------------------------------ *
   * 숫자 → 한글 금액 (일금 ○○○원정)
   * ------------------------------------------------------------------ */
  var DIG = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  var UNIT4 = ['', '십', '백', '천'];
  function fourDigit(n) {
    var s = '';
    for (var i = 3; i >= 0; i--) {
      var d = Math.floor(n / Math.pow(10, i)) % 10;
      if (d) s += (d === 1 && i > 0 ? '' : DIG[d]) + UNIT4[i];
    }
    return s;
  }
  GJ.wonToKorean = function (num) {
    var n = Math.round(Math.abs(Number(num) || 0));
    if (n === 0) return '일금 영원정';
    var eok = Math.floor(n / 1e8);
    var man = Math.floor((n % 1e8) / 1e4);
    var won = n % 1e4;
    var s = '';
    if (eok) s += fourDigit(eok) + '억';
    if (man) s += fourDigit(man) + '만';
    if (won) s += fourDigit(won);
    return '일금 ' + s + '원정';
  };

  /* ------------------------------------------------------------------ *
   * 새 문서 기본값
   * ------------------------------------------------------------------ */
  GJ.newDoc = function (settings, type) {
    var date = GJ.todayStr();
    return {
      id: GJ.uid(), savedId: null,
      type: type || 'quote',
      number: '', numberAuto: true,
      date: date,
      validDays: (settings && settings.defaultValidDays) || 14,
      customer: { name: '', ceo: '', bizNo: '', phone: '', address: '' },
      items: [],
      vatMode: 'excl',
      discountType: 'none', discountValue: 0,
      roundUnit: 0,
      paymentTerms: (settings && settings.defaultTerms) || '',
      memo: '',
      createdAt: Date.now(), updatedAt: Date.now()
    };
  };

  /* 같은 날짜·종류의 다음 번호 */
  GJ.genNumber = function (history, type, dateStr) {
    var d = String(dateStr || GJ.todayStr()).replace(/-/g, '');
    var prefix = type === 'statement' ? 'T' : 'Q';
    var taken = {};
    (history || []).forEach(function (h) { if (h && h.number) taken[h.number] = true; });
    var seq = 1;
    var num;
    do {
      num = prefix + '-' + d + '-' + GJ.pad2(seq);
      seq++;
    } while (taken[num] && seq < 999);
    return num;
  };
})();
