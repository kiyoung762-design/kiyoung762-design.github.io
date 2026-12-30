/* =====================================================================
   도면ON — 내장 샘플 도면 2종
   ① 아파트 평면도 샘플 (벽체·문/창·설비·치수·문자·가구)
   ② 기계·설비 배치 샘플 (공조기·냉동기·펌프·수조·배관·치수)
   ===================================================================== */

const P = (x, y) => ({ x, y });

const rect = (layer, x0, y0, x1, y1, extra) => ({
  type: 'poly', layer, closed: true, color: null, lw: null,
  pts: [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], ...(extra || {})
});
const poly = (layer, pts, closed, extra) => ({
  type: 'poly', layer, closed: !!closed, color: null, lw: null,
  pts: pts.map(p => Array.isArray(p) ? P(p[0], p[1]) : p), ...(extra || {})
});
const line = (layer, x1, y1, x2, y2, extra) => ({ type: 'line', layer, color: null, lw: null, x1, y1, x2, y2, ...(extra || {}) });
const circle = (layer, cx, cy, r, extra) => ({ type: 'circle', layer, color: null, lw: null, cx, cy, r, ...(extra || {}) });
const arc = (layer, cx, cy, r, a0, a1, extra) => ({ type: 'arc', layer, color: null, lw: null, cx, cy, r, a0, a1, ...(extra || {}) });
const text = (layer, x, y, str, h, extra) => ({ type: 'text', layer, color: null, lw: null, x, y, text: str, h, rot: 0, ...(extra || {}) });
const dim = (layer, x1, y1, x2, y2, off, h) => ({ type: 'dim', layer, color: null, lw: null, x1, y1, x2, y2, off, text: null, h: h || 180 });

export const DEFAULT_LAYERS = () => ([
  { name: '0', color: '#e6edf7', visible: true, locked: false, frozen: false, lt: 'solid', lw: 0.25 },
  { name: '벽체', color: '#eef2f8', visible: true, locked: false, frozen: false, lt: 'solid', lw: 0.6 },
  { name: '문/창', color: '#5cc8ff', visible: true, locked: false, frozen: false, lt: 'solid', lw: 0.35 },
  { name: '설비', color: '#5fe0b0', visible: true, locked: false, frozen: false, lt: 'solid', lw: 0.35 },
  { name: '가구', color: '#ffb38a', visible: true, locked: false, frozen: false, lt: 'solid', lw: 0.35 },
  { name: '치수', color: '#f0c46c', visible: true, locked: false, frozen: false, lt: 'solid', lw: 0.25 },
  { name: '문자', color: '#c9b8ff', visible: true, locked: false, frozen: false, lt: 'solid', lw: 0.25 }
]);

/* ───────────────────── ① 아파트 평면도 샘플 ───────────────────── */
export function sampleApartment() {
  const E = [];
  const W = (x0, y0, x1, y1) => E.push(rect('벽체', x0, y0, x1, y1));

  // ── 외벽 (두께 240) ──
  // 하단 외벽 (창 2 · 현관문 1)
  [[0, 1200], [3600, 5200], [6200, 8200], [9600, 11400]].forEach(([a, b]) => W(a, 0, b, 240));
  // 상단 외벽 (창 3)
  [[0, 1200], [3200, 5300], [6000, 8200], [10200, 11400]].forEach(([a, b]) => W(a, 8360, b, 8600));
  // 좌측 외벽 (창 1)
  [[0, 1600], [3200, 8600]].forEach(([a, b]) => W(0, a, 240, b));
  // 우측 외벽 (창 1)
  [[0, 6200], [7600, 8600]].forEach(([a, b]) => W(11160, a, 11400, b));

  // ── 내벽 (두께 120) ──
  [[240, 3900], [4800, 5450], [6250, 8500], [9400, 11160]].forEach(([a, b]) => W(a, 5240, b, 5360)); // 수평 내벽(문 3)
  W(4700, 5360, 4820, 8360);   // 침실1 | 욕실
  W(6500, 5360, 6620, 8360);   // 욕실 | 침실2
  [[240, 2000], [3200, 5240]].forEach(([a, b]) => W(7200, a, 7320, b)); // 거실 | 주방 (통로 1200)

  // ── 문 (문/창 레이어 · kind:'door') ──
  const door = (tx0, ty0, tx1, ty1, hx, hy, lx, ly, r, a0, a1) => {
    E.push(rect('문/창', tx0, ty0, tx1, ty1, { kind: 'door' }));
    E.push(line('문/창', hx, hy, lx, ly));
    E.push(arc('문/창', hx, hy, r, a0, a1));
  };
  door(5200, 80, 6200, 160, 5200, 240, 5200, 1240, 1000, 0, 90);      // 현관문
  door(3900, 5270, 4800, 5330, 3900, 5360, 3900, 6260, 900, 0, 90);   // 침실1 문
  door(5450, 5270, 6250, 5330, 6250, 5360, 6250, 6160, 800, 90, 180); // 욕실 문
  door(8500, 5270, 9400, 5330, 9400, 5360, 9400, 6260, 900, 90, 180); // 침실2 문

  // ── 창 (문/창 레이어 · kind:'window') ──
  const win = (x0, y0, x1, y1, lx1, ly1, lx2, ly2) => {
    E.push(rect('문/창', x0, y0, x1, y1, { kind: 'window' }));
    E.push(line('문/창', lx1, ly1, lx2, ly2));
  };
  win(1200, 70, 3600, 170, 1200, 120, 3600, 120);
  win(8200, 70, 9600, 170, 8200, 120, 9600, 120);
  win(1200, 8430, 3200, 8530, 1200, 8480, 3200, 8480);
  win(5300, 8430, 6000, 8530, 5300, 8480, 6000, 8480);
  win(8200, 8430, 10200, 8530, 8200, 8480, 10200, 8480);
  win(70, 1600, 170, 3200, 120, 1600, 120, 3200);
  win(11230, 6200, 11330, 7600, 11280, 6200, 11280, 7600);

  // ── 가구 (레이어 0) ──
  E.push(rect('0', 600, 900, 3600, 1700));                 // 소파
  E.push(rect('0', 600, 1500, 3600, 1700));                 // 소파 등받이
  E.push(line('0', 1600, 900, 1600, 1500));
  E.push(line('0', 2600, 900, 2600, 1500));
  E.push(rect('0', 1300, 2300, 2900, 2900));                // 거실 테이블
  E.push(rect('0', 300, 3000, 560, 4700));                  // TV 콘솔
  E.push(circle('0', 5300, 3200, 600));                     // 식탁
  [[4520, 3200], [6080, 3200], [5300, 2420], [5300, 3980]].forEach(([x, y]) => E.push(circle('0', x, y, 170)));
  E.push(rect('0', 600, 6000, 2200, 8200));                 // 침실1 침대
  E.push(rect('0', 800, 7850, 1350, 8180));
  E.push(rect('0', 1450, 7850, 2000, 8180));
  E.push(rect('0', 4000, 5450, 4650, 7600));                // 침실1 옷장
  E.push(rect('0', 9200, 5900, 10800, 8100));               // 침실2 침대
  E.push(rect('0', 9400, 7750, 9950, 8080));
  E.push(rect('0', 10050, 7750, 10600, 8080));
  E.push(rect('0', 6700, 5450, 7300, 7400));                // 침실2 옷장

  // ── 설비 (욕실·주방) ──
  E.push(rect('설비', 4880, 7560, 6440, 8300));             // 욕조
  E.push(rect('설비', 4970, 7650, 6350, 8210));
  E.push(rect('설비', 5000, 6400, 5260, 6800));             // 변기 물탱크
  E.push(circle('설비', 5500, 6600, 210));                  // 변기
  E.push(rect('설비', 5880, 5420, 6420, 5880));             // 세면대
  E.push(circle('설비', 6150, 5650, 150));
  E.push(rect('설비', 10560, 400, 11100, 4500));            // 주방 카운터
  E.push(rect('설비', 10680, 3500, 10980, 4200));           // 주방 싱크
  E.push(circle('설비', 10830, 3850, 50));
  [[10760, 1150], [10940, 1150], [10760, 1400], [10940, 1400]].forEach(([x, y]) => E.push(circle('설비', x, y, 68))); // 인덕션
  E.push(rect('설비', 7450, 4400, 8150, 5150));             // 냉장고
  E.push(line('설비', 7450, 4780, 8150, 4780));

  // ── 치수 (치수 레이어) ──
  [[0, 1200], [1200, 3600], [3600, 5200], [5200, 6200], [6200, 8200], [8200, 9600], [9600, 11400]]
    .forEach(([a, b]) => E.push(dim('치수', a, 0, b, 0, -450)));
  E.push(dim('치수', 0, 0, 11400, 0, -1050));
  E.push(dim('치수', 0, 0, 0, 8600, 850));
  E.push(dim('치수', 11400, 0, 11400, 8600, -700));
  E.push(dim('치수', 0, 8600, 11400, 8600, 700));

  // ── 문자 (문자 레이어) ──
  E.push(text('문자', 0, 10350, '아파트 평면도 · 84㎡형', 340));
  E.push(text('문자', 0, 9950, '단위: mm · 도면ON 샘플 도면', 150));
  E.push(text('문자', 1600, 4300, '거실', 260));
  E.push(text('문자', 1600, 4010, '34.8㎡', 150));
  E.push(text('문자', 8100, 3100, '주방', 260));
  E.push(text('문자', 8100, 2820, '19.2㎡', 150));
  E.push(text('문자', 2500, 7300, '침실 1', 260));
  E.push(text('문자', 2500, 7020, '13.4㎡', 150));
  E.push(text('문자', 7800, 7300, '침실 2', 260));
  E.push(text('문자', 7800, 7020, '13.6㎡', 150));
  E.push(text('문자', 5520, 7230, '욕실', 200));
  E.push(text('문자', 5520, 7030, '5.0㎡', 120));
  E.push(text('문자', 6450, 700, '현관', 190));

  return { name: '아파트 평면도 샘플', layers: DEFAULT_LAYERS(), currentLayer: '벽체', entities: E, dimTextH: 180, textH: 220 };
}

/* ───────────────────── ② 기계·설비 배치 샘플 ───────────────────── */
export function sampleMech() {
  const E = [];
  const W = (x0, y0, x1, y1) => E.push(rect('벽체', x0, y0, x1, y1));

  // ── 기계실 외벽 (두께 200 · 하단 출입문 1200) ──
  W(0, 0, 5200, 200); W(6400, 0, 12000, 200);
  W(0, 6800, 12000, 7000);
  W(0, 0, 200, 7000);
  W(11800, 0, 12000, 7000);

  // ── 출입문 ──
  E.push(rect('문/창', 5200, 70, 6400, 130, { kind: 'door' }));
  E.push(line('문/창', 5200, 200, 5200, 1400));
  E.push(arc('문/창', 5200, 200, 1200, 0, 90));

  // ── 공조기 AHU-1 / AHU-2 ──
  const ahu = (y0, label) => {
    E.push(rect('설비', 1400, y0, 4400, y0 + 1800));
    E.push(circle('설비', 2300, y0 + 900, 400));
    E.push(circle('설비', 2300, y0 + 900, 80));
    E.push(circle('설비', 3500, y0 + 900, 400));
    E.push(circle('설비', 3500, y0 + 900, 80));
    E.push(line('설비', 2950, y0, 2950, y0 + 1800));
    return label;
  };
  ahu(4000); ahu(1100);

  // ── 냉동기 CH-1 / CH-2 ──
  const chiller = (cx, cy) => {
    E.push(circle('설비', cx, cy, 620));
    E.push(circle('설비', cx, cy, 460));
    E.push(line('설비', cx - 460, cy, cx + 460, cy));
    E.push(line('설비', cx, cy - 460, cx, cy + 460));
  };
  chiller(7400, 5300); chiller(9200, 5300);

  // ── 냉수펌프 P-1 ~ P-3 ──
  [[6800, 'P-1'], [7500, 'P-2'], [8200, 'P-3']].forEach(([cx]) => {
    E.push(circle('설비', cx, 1900, 220));
    E.push(circle('설비', cx, 1900, 55));
    E.push(rect('설비', cx - 300, 1560, cx + 300, 1680));
  });

  // ── 수조 · 제어반 ──
  E.push(rect('설비', 9400, 900, 11400, 2900));
  E.push(rect('설비', 9560, 1060, 11240, 2740));
  E.push(rect('설비', 10400, 5600, 11400, 6400));
  E.push(rect('설비', 10520, 5700, 11280, 6300));

  // ── 배관 (설비 레이어) ──
  const pipe = (x1, y1, x2, y2) => E.push(line('설비', x1, y1, x2, y2));
  pipe(4400, 4900, 5900, 4900);          // AHU-1 토출
  pipe(5900, 4900, 5900, 6520);          // 메인 라이저
  pipe(5900, 6520, 7400, 6520); pipe(7400, 6520, 7400, 5920);   // CH-1 연결
  pipe(5900, 6520, 9200, 6520); pipe(9200, 6520, 9200, 5920);   // CH-2 연결
  pipe(5900, 4900, 5900, 2000); pipe(4400, 2000, 5900, 2000);   // AHU-2 토출
  pipe(5900, 2400, 9000, 2400);          // 펌프 매니폴드
  pipe(6800, 2130, 6800, 2400); pipe(7500, 2130, 7500, 2400); pipe(8200, 2130, 8200, 2400);
  pipe(9000, 2400, 9000, 1900); pipe(9000, 1900, 9400, 1900);   // 수조 연결

  // ── 치수 ──
  [[0, 5200], [5200, 6400], [6400, 12000]].forEach(([a, b]) => E.push(dim('치수', a, 0, b, 0, -350)));
  E.push(dim('치수', 0, 0, 12000, 0, -900));
  E.push(dim('치수', 0, 7000, 12000, 7000, 650));
  E.push(dim('치수', 0, 0, 0, 7000, 800));
  E.push(dim('치수', 12000, 0, 12000, 7000, -700));

  // ── 문자 ──
  E.push(text('문자', 0, 8250, '기계·설비 배치도', 340));
  E.push(text('문자', 0, 7860, '단위: mm · 도면ON 샘플 도면', 150));
  E.push(text('문자', 1450, 5930, '공조기 AHU-1', 180));
  E.push(text('문자', 1450, 3030, '공조기 AHU-2', 180));
  E.push(text('문자', 6900, 6150, '냉동기 CH-1', 170));
  E.push(text('문자', 8700, 6150, '냉동기 CH-2', 170));
  E.push(text('문자', 6715, 1360, 'P-1', 110));
  E.push(text('문자', 7415, 1360, 'P-2', 110));
  E.push(text('문자', 8115, 1360, 'P-3', 110));
  E.push(text('문자', 6300, 6580, '냉수 헤더', 120));
  E.push(text('문자', 6450, 1170, '냉수펌프 P-1~P-3', 150));
  E.push(text('문자', 10550, 3010, '수조', 170));
  E.push(text('문자', 10650, 5940, '제어반', 150));

  return { name: '기계·설비 배치 샘플', layers: DEFAULT_LAYERS(), currentLayer: '설비', entities: E, dimTextH: 180, textH: 220 };
}

export function blankDoc() {
  return { name: '제목 없음', layers: DEFAULT_LAYERS(), currentLayer: '벽체', entities: [], dimTextH: 180, textH: 220 };
}
