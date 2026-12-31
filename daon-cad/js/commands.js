/* =====================================================================
   도면ON v3.1 — 명령어 커맨드라인 · 표준 도면 단축 명령 46종 · 자동완성
   - 영문 정식명 · 표준 약어 · 한글 명령 모두 지원
   - 표준 도면 명령 흐름: Enter/Space=확정 · 빈 Enter=직전 명령 반복 · Esc=취소
   - 좌표 입력: 절대 x,y · 상대 @dx,dy · 극좌표 @거리<각도
   - 외부 의존성 0
   ===================================================================== */

/* 명령 정의 — id는 app.js의 실행기와 연결된다 */
export const COMMANDS = [
  /* ── 그리기 ── */
  { id: 'line',    group: 'draw',  ko: '선',       desc: '선 그리기 — 연속 클릭 · C=닫기 · U=직전 선분 취소',     aliases: ['L', 'LINE', '선'] },
  { id: 'poly',    group: 'draw',  ko: '폴리선',   desc: '폴리라인 — 꼭짓점 연속 · C=닫기 · Enter=완료',        aliases: ['PL', 'PLINE', 'POLYLINE', '폴리선'] },
  { id: 'rect',    group: 'draw',  ko: '사각형',   desc: '사각형 — 두 모서리 (숫자=정사각형 변)',               aliases: ['REC', 'RECTANG', 'RECTANGLE', '사각형'] },
  { id: 'circle',  group: 'draw',  ko: '원',       desc: '원 — 중심 → 반지름 (D=지름 입력)',                   aliases: ['C', 'CIRCLE', '원'] },
  { id: 'arc',     group: 'draw',  ko: '호',       desc: '3점 호 — 시작 · 중간 · 끝',                          aliases: ['A', 'ARC', '호'] },
  { id: 'text',    group: 'draw',  ko: '문자',     desc: '문자 입력 — 위치 클릭 후 내용 입력',                  aliases: ['T', 'DT', 'TEXT', '문자'] },
  { id: 'polygon', group: 'draw',  ko: '다각형',   desc: '정다각형 — 변 수 → 중심 → 반지름',                    aliases: ['POL', 'POLYGON', '다각형'] },
  { id: 'ellipse', group: 'draw',  ko: '타원',     desc: '타원 — 중심 → 가로 반지름 → 세로 반지름',             aliases: ['EL', 'ELLIPSE', '타원'] },
  { id: 'xline',   group: 'draw',  ko: '보조선',   desc: '무한 기준선 — H(수평)·V(수직) 또는 두 점 방향',        aliases: ['XL', 'XLINE', '보조선'] },
  { id: 'point',   group: 'draw',  ko: '점',       desc: '점 객체 — 클릭 위치마다 (Esc=종료)',                  aliases: ['PO', 'POINT', '점'] },

  /* ── 수정 ── */
  { id: 'erase',    group: 'edit', ko: '삭제',     desc: '선택 객체 삭제 (선택 후 Enter)',                      aliases: ['E', 'ERASE', 'DEL', '삭제'] },
  { id: 'move',     group: 'edit', ko: '이동',     desc: '이동 — 선택 → Enter → 기준점 → 목적점',               aliases: ['M', 'MOVE', '이동'] },
  { id: 'copy',     group: 'edit', ko: '복사',     desc: '복사 — 선택 → Enter → 기준점 → 목적점',               aliases: ['CO', 'CP', 'COPY', '복사'] },
  { id: 'rotate',   group: 'edit', ko: '회전',     desc: '회전 — 선택 → Enter → 기준점 → 각도(°)',              aliases: ['RO', 'ROTATE', '회전'] },
  { id: 'scale',    group: 'edit', ko: '축척',     desc: '축척(배율) — 선택 → Enter → 기준점 → 배율',            aliases: ['SC', 'SCALE', '축척', '배율'] },
  { id: 'offset',   group: 'edit', ko: '오프셋',   desc: '평행 복제 — 거리 입력 → 객체 → 방향',                  aliases: ['O', 'OFFSET', '오프셋'] },
  { id: 'trim',     group: 'edit', ko: '트림',     desc: '자르기 — Enter(전체 경계) → 잘라낼 구간 클릭',          aliases: ['TR', 'TRIM', '트림'] },
  { id: 'extend',   group: 'edit', ko: '연장',     desc: '늘리기 — Enter(전체 경계) → 늘릴 끝 클릭',             aliases: ['EX', 'EXTEND', '연장'] },
  { id: 'mirror',   group: 'edit', ko: '미러',     desc: '대칭 복사 — 선택 → Enter → 대칭축 두 점',              aliases: ['MI', 'MIRROR', '미러', '대칭'] },
  { id: 'fillet',   group: 'edit', ko: '필렛',     desc: '모서리 둥글게 — R=반지름(기본 0) → 두 선 클릭',        aliases: ['F', 'FILLET', '필렛'] },
  { id: 'chamfer',  group: 'edit', ko: '모따기',   desc: '모서리 깎기 — D=거리1,거리2 → 두 선 클릭',             aliases: ['CHA', 'CHAMFER', '모따기'] },
  { id: 'array',    group: 'edit', ko: '배열',     desc: '직사각형·원형 배열 복제',                             aliases: ['AR', 'ARRAY', '배열'] },
  { id: 'explode',  group: 'edit', ko: '분해',     desc: '블록·폴리선을 개별 객체로 분해',                       aliases: ['X', 'EXPLODE', '분해'] },
  { id: 'join',     group: 'edit', ko: '결합',     desc: '맞닿은 선분들을 하나의 폴리선으로 결합',                aliases: ['J', 'JOIN', '결합'] },
  { id: 'hatch',    group: 'edit', ko: '해칭',     desc: '닫힌 도형 내부 해칭 — 패턴·간격',                      aliases: ['H', 'BH', 'HATCH', '해칭'] },
  { id: 'matchprop',group: 'edit', ko: '특성복사', desc: '원본 객체의 레이어·색·선굵기를 대상에 복사',            aliases: ['MA', 'MATCHPROP', '특성복사'] },
  { id: 'purge',    group: 'edit', ko: '정리',     desc: '중복 객체·길이 0 선·빈 해칭 정리',                      aliases: ['PU', 'PURGE', '정리'] },

  /* ── 측정·정보 ── */
  { id: 'dist', group: 'info', ko: '거리',     desc: '두 점 거리 측정 (ΔX · ΔY · 각도)',                     aliases: ['DI', 'DIST', '거리'] },
  { id: 'area', group: 'info', ko: '면적',     desc: '꼭짓점 클릭으로 면적·둘레 측정',                        aliases: ['AA', 'AREA', '면적'] },
  { id: 'list', group: 'info', ko: '정보',     desc: '선택(또는 클릭) 객체의 좌표·길이·면적·레이어 표시',     aliases: ['LI', 'LIST', '정보'] },
  { id: 'id',   group: 'info', ko: '좌표',     desc: '클릭 지점의 X, Y, Z 좌표 표시',                        aliases: ['ID', '좌표'] },
  { id: 'dim',  group: 'info', ko: '치수',     desc: '치수 기입 — 두 점 → 치수선 위치',                       aliases: ['DLI', 'DIM', 'DIMLINEAR', '치수'] },
  { id: 'adim', group: 'info', ko: '자동치수', desc: '선택 객체(또는 전체) 외곽 치수 자동 생성',              aliases: ['ADIM', '자동치수'] },

  /* ── 화면·파일·관리 ── */
  { id: 'zoom',   group: 'view', ko: '줌',     desc: '화면 배율 — E 전체 범위 · A 전체 · P 이전 뷰 · +/- · 숫자', aliases: ['Z', 'ZOOM', '줌'] },
  { id: 'undo',   group: 'view', ko: '취소',   desc: '실행취소 (Ctrl+Z)',                                    aliases: ['U', 'UNDO', '취소'] },
  { id: 'redo',   group: 'view', ko: '복구',   desc: '다시실행 (Ctrl+Y)',                                    aliases: ['REDO', '복구'] },
  { id: 'regen',  group: 'view', ko: '재생성', desc: '공간 인덱스·화면을 다시 작성',                          aliases: ['RE', 'REGEN', '재생성'] },
  { id: 'layer',  group: 'view', ko: '레이어', desc: '레이어 관리 서랍 열기',                                 aliases: ['LA', 'LAYER', '레이어'] },
  { id: 'insert', group: 'view', ko: '블록',   desc: '블록 라이브러리 열기',                                  aliases: ['I', 'INSERT', '블록'] },
  { id: 'plot',   group: 'view', ko: '출력',   desc: '도곽 · 축척 PDF 출력',                                  aliases: ['PLOT', 'PRINT', '출력'] },
  { id: 'mep',    group: 'view', ko: '배관',   desc: '자동 배관·덕트 루팅 및 관경·풍량 계산',                  aliases: ['MEP', '배관'] },
  { id: 'est',    group: 'view', ko: '견적',   desc: '실시간 견적서 · 실행내역서',                            aliases: ['EST', '견적'] },
  { id: 'diff',   group: 'view', ko: '비교',   desc: '도면 신·구 비교 (Rev1 vs Rev2)',                       aliases: ['DIFF', '비교'] },
  { id: 'share',  group: 'view', ko: '공유',   desc: '현장 공유 링크 · QR',                                   aliases: ['SHARE', '공유'] },
  { id: 'save',   group: 'view', ko: '저장',   desc: '프로젝트(.json) 저장',                                  aliases: ['SAVE', '저장'] },
  { id: 'help',   group: 'view', ko: '명령어', desc: '전체 명령어 · 서브옵션 치트시트',                        aliases: ['HELP', '?', '명령어', '도움말'] },

  /* ── v4.0 프로 완전체 ── */
  { id: 'properties', group: 'v4', ko: '속성 패널',  desc: '속성 인스펙터 — 레이어·색·선종류·굵이·좌표·길이·각도·반지름 직접 편집', aliases: ['PR', 'PROPERTIES', '속성', '특성'] },
  { id: 'dimaligned', group: 'v4', ko: '정렬 치수',  desc: '정렬 치수 — 두 점 → 치수선 위치 (DAL)',                  aliases: ['DAL', 'DIMALIGNED', '정렬치수'] },
  { id: 'dimradius',  group: 'v4', ko: '반지름 치수', desc: '반지름 치수 — 원·호 클릭 → 치수선 위치',                 aliases: ['DRA', 'DIMRADIUS', '반지름치수'] },
  { id: 'dimdiameter',group: 'v4', ko: '지름 치수',  desc: '지름 치수 — 원·호 클릭 → 치수선 위치',                   aliases: ['DDI', 'DIMDIAMETER', '지름치수'] },
  { id: 'dimangular', group: 'v4', ko: '각도 치수',  desc: '각도 치수 — 꼭짓점 → 두 변(선) → 호 위치',               aliases: ['DAN', 'DIMANGULAR', '각도치수'] },
  { id: 'leader',     group: 'v4', ko: '지시선',    desc: '지시선(QLEADER) — 화살표점 → 꺾임점 → 문자 입력',         aliases: ['LE', 'QLEADER', 'LEADER', '지시선'] },
  { id: 'dimcont',    group: 'v4', ko: '연쇄 치수',  desc: '연쇄 치수(DCO) — 직전 선형 치수에서 이어서 연속 치수',      aliases: ['DCO', 'DIMCONTINUE', '연쇄치수'] },
  { id: 'dimstyle',   group: 'v4', ko: '치수 스타일', desc: '치수 화살표·문자 크기·소수점 자릿수 설정',                aliases: ['DST', 'DSTYLE', 'DIMSTYLE', '치수스타일'] },
  { id: 'stretch',    group: 'v4', ko: '신축',      desc: '신축(STRETCH) — 선택 창 안의 꼭짓점만 이동',              aliases: ['S', 'STRETCH', '신축'] },
  { id: 'break',      group: 'v4', ko: '끊기',      desc: '끊기(BREAK) — 객체 위 두 점 사이 구간 제거',              aliases: ['BR', 'BREAK', '끊기'] },
  { id: 'align',      group: 'v4', ko: '정렬',      desc: '정렬(ALIGN) — 원본 두 점 → 목표 두 점 (이동·회전·축척)',    aliases: ['AL', 'ALIGN', '정렬'] },
  { id: 'block',      group: 'v4', ko: '블록 정의',  desc: '선택 객체를 이름 있는 새 블록으로 정의 (B)',              aliases: ['B', 'BLOCK', '블록정의'] },
  { id: 'mtext',      group: 'v4', ko: '멀티텍스트', desc: '여러 줄 문자 — 위치 클릭 후 줄바꿈 입력',                 aliases: ['MT', 'MTEXT', '멀티텍스트'] },
  { id: 'table',      group: 'v4', ko: '표',        desc: '도면 내 표 삽입 — 실별 면적표·물량표·사용자 표',            aliases: ['TABLE', 'TB', '표'] },
  { id: 'sheet',      group: 'v4', ko: '도곽 출',   desc: '도곽(타이틀 블록) 축척 PDF 출',                      aliases: ['SHEET', '도곽'] },

  /* ── v4.1 자동설계 · 장비일람표 ── */
  { id: 'autoac',    group: 'v41', ko: '에어컨 자동설계', desc: '실내기·실외기 위치 → 냉매·드레인·통신 배관 자동 설계', aliases: ['AUTOAC', '에어컨자동'] },
  { id: 'autoelec',  group: 'v41', ko: '전기 자동설계',   desc: '분전함 위치 → 전등·전열·냉난방·환기 회로 자동 설계',  aliases: ['AUTOEL', '전기자동'] },
  { id: 'autopl',    group: 'v41', ko: '위생·배관 자동설계', desc: '급수·배수 인입점 → 급수·온수·오수/배수 배관 자동 설계', aliases: ['AUTOPL', '위생자동'] },
  { id: 'equip',     group: 'v41', ko: '장비일람표',      desc: '공용 표준 장비일람표 — 도면 표 삽입 · 엑셀 · 모델표 매핑', aliases: ['EQUIP', '장비일람표', '일람표'] },
];

const BY_TOKEN = new Map();
for (const c of COMMANDS) for (const a of c.aliases) BY_TOKEN.set(a.toUpperCase(), c);

export function lookupCommand(token) {
  const t = String(token || '').trim().toUpperCase();
  if (!t) return null;
  return BY_TOKEN.get(t) || null;
}

export function suggestCommands(input) {
  const q = String(input || '').trim().toUpperCase();
  if (!q || /\s/.test(q)) return [];
  const pre = [], inc = [];
  for (const c of COMMANDS) {
    let best = -1, bestA = '';
    for (const a of c.aliases) {
      const u = a.toUpperCase();
      if (u === q) { best = 0; bestA = a; break; }
      if (u.startsWith(q)) { if (best < 0 || best > 1) { best = 1; bestA = a; } }
      else if (best < 0 && u.includes(q)) { best = 2; bestA = a; }
    }
    if (best === 1) pre.push({ c, alias: bestA });
    else if (best === 0) pre.unshift({ c, alias: bestA });
    else if (best === 2) inc.push({ c, alias: bestA });
  }
  return [...pre, ...inc].slice(0, 8);
}

/* 좌표 문자열 해석 — 절대 x,y · 상대 @dx,dy · 극좌표 @거리<각도(도) */
export function parsePolar(raw, base) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const pol = s.match(/^(@?)\s*([-+]?\d*\.?\d+)\s*<\s*([-+]?\d*\.?\d+)\s*$/);
  if (pol) {
    const rel = pol[1] === '@';
    const d = parseFloat(pol[2]), a = parseFloat(pol[3]) * Math.PI / 180;
    if (!Number.isFinite(d) || !Number.isFinite(a)) return null;
    if (rel) {
      if (!base) return null;
      return { x: base.x + Math.cos(a) * d, y: base.y + Math.sin(a) * d, rel: true, polar: true };
    }
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, rel: false, polar: true };
  }
  const xy = s.match(/^(@?)\s*([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s*$/);
  if (xy) {
    const rel = xy[1] === '@';
    const x = parseFloat(xy[2]), y = parseFloat(xy[3]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (rel) {
      if (!base) return null;
      return { x: base.x + x, y: base.y + y, rel: true };
    }
    return { x, y, rel: false };
  }
  return null;
}

/* ── 명령어 치트시트 HTML ── */
export function cheatSheetHTML() {
  const groups = [
    ['draw', '그리기', '#5fe0b0'],
    ['edit', '수정', '#7cc0ff'],
    ['info', '측정 · 정보', '#f0c46c'],
    ['v4', 'v4.0 고급 (속성 · 치수 · 편집 · 블록 · 표)', '#c9b8ff'],
    ['v41', 'v4.1 자동설계 (에어컨 · 전기 · 위생배관 · 장비일람표)', '#8ff0c9'],
    ['view', '화면 · 파일 · 관리', '#ff9d5c'],
  ];
  const optRows = [
    ['L → C', '선 연속 그리기 중 시작점으로 닫기'],
    ['L → U', '직전 선분 취소'],
    ['C → D', '원: 중심점 → D 입력 → 지름 입력'],
    ['Z → E / A / P', '전체 범위 맞춤 / 전체 보기 / 이전 뷰'],
    ['Z → + / − / 숫자', '확대 / 축소 / 배율 지정 (예: Z 2)'],
    ['F → R → 0', '필렛 반지름 설정 (0 = 직각 코너 연결)'],
    ['CHA → D → d1 → d2', '모따기 거리 두 개 설정'],
    ['O → 거리 → Enter', '오프셋 거리 설정 후 객체 → 방향'],
    ['TR / EX → Enter', '전체 경계 빠른 트림 / 연장'],
    ['M · CO · RO · SC', '선택 → Enter → 기준점 → 목적점/각도/배율'],
    ['POL → 변 수 → 중심 → 반지름', '정다각형 (예: POL → 6 → 0,0 → 500)'],
    ['XL → H / V', '수평 / 수직 무한 기준선'],
    ['@1200<90', '상대 극좌표 — 현재 점에서 위로 1200'],
    ['@500,300', '상대 좌표 — ΔX 500, ΔY 300'],
    ['F3 · F7 · F8', '객체 스냅(OSNAP) · 그리드(GRID) · 직교(ORTHO)'],
    ['F10 · F11', '극좌표 추적(POLAR) · 객체 스냅 추적(OTRACK)'],
    ['드래그 방향', '좌→우 = 윈도우(파란·완전 포함) · 우→좌 = 크로싱(초록·걸침 포함)'],
    ['객체 길게 누르기', '롱프레스 후 드래그 = 선택 객체 이동 (모바일·마우스)'],
    ['PER · QUA · NEA · TAN', '스냅 확장 — 수직 · 사분점 · 최근접 · 접선'],
  ];
  let html = '<div class="cheat-wrap">';
  for (const [g, title, col] of groups) {
    html += `<div class="cheat-group"><div class="cheat-h" style="color:${col}"><i style="background:${col}"></i>${title}</div><div class="cheat-grid">`;
    for (const c of COMMANDS.filter(x => x.group === g)) {
      const keys = c.aliases.filter(a => /^[A-Z?0-9]+$/.test(a)).map(a => `<kbd>${escapeHtml(a)}</kbd>`).join(' ');
      html += `<div class="cheat-row"><div class="cheat-keys">${keys}</div><div class="cheat-desc"><b>${escapeHtml(c.ko)}</b> — ${escapeHtml(c.desc)}</div></div>`;
    }
    html += '</div></div>';
  }
  html += `<div class="cheat-group"><div class="cheat-h" style="color:#c5d3e8"><i style="background:#c5d3e8"></i>표준 서브옵션 · 입력 예시</div><div class="cheat-grid">`;
  for (const [k, d] of optRows) html += `<div class="cheat-row"><div class="cheat-keys"><kbd>${escapeHtml(k)}</kbd></div><div class="cheat-desc">${escapeHtml(d)}</div></div>`;
  html += `</div></div></div>
  <div class="cheat-foot">표준 2D 도면 명령 관행을 그대로 따릅니다 · <b>Enter/Space</b> = 확정 · 빈 <b>Enter/Space</b> = 직전 명령 반복 · <b>Esc</b> = 취소<br>
  좌표: <kbd>0,0</kbd> 절대 · <kbd>@1000,0</kbd> 상대 · <kbd>@1200&lt;90</kbd> 극좌표 · 총 <b>${COMMANDS.length}개</b> 명령 · 약어 ${BY_TOKEN.size}개</div>`;
  return html;
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

/* ── 커맨드라인 UI 컴포넌트 ── */
export class CommandBar {
  constructor(opts = {}) {
    this.root = opts.root;
    this.input = opts.input;
    this.auto = opts.auto;
    this.logEl = opts.log;
    this.labelEl = opts.label;
    this.hintEl = opts.hint;
    this.chev = opts.chev;
    this.foldBtn = opts.foldBtn;
    this.fab = opts.fab;
    this.onRun = opts.onRun || (() => {});
    this.onCancel = opts.onCancel || (() => {});
    this.isActive = opts.isActive || (() => false);
    this.history = [];
    this.hIdx = -1;
    this.sugg = [];
    this.sIdx = -1;
    this.draft = '';
    this.lines = [];

    this.input.addEventListener('keydown', (e) => this._onKey(e));
    this.input.addEventListener('input', () => this._refreshAuto());
    this.input.addEventListener('blur', () => { setTimeout(() => this._closeAuto(), 120); });
    if (opts.runBtn) opts.runBtn.addEventListener('click', () => this.submit(this.input.value));
    if (this.auto) {
      this.auto.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('.cmd-auto-item');
        if (!b) return;
        e.preventDefault();
        const i = parseInt(b.dataset.i, 10);
        const s = this.sugg[i];
        if (s) { this._closeAuto(); this.input.value = ''; this.onRun(s.c.aliases[0]); this.input.focus(); }
      });
    }
    if (opts.helpBtn) opts.helpBtn.addEventListener('click', () => this.onRun('HELP'));
    if (this.chev) this.chev.addEventListener('click', () => this.toggleLog());
    if (this.foldBtn) this.foldBtn.addEventListener('click', () => this.fold(true));
    if (this.fab) this.fab.addEventListener('click', () => { document.body.classList.add('cmd-open'); this.fold(false); this.input.focus(); });
    // 입력창 바깥(모바일) 닫기 버튼: foldBtn 이 모바일에서 접기로 동작
  }

  fold(collapsed) {
    if (!collapsed) {
      document.body.classList.add('cmd-open');
      this.root.classList.remove('folded');
      return;
    }
    if (window.matchMedia('(max-width: 820px)').matches) {
      document.body.classList.remove('cmd-open');
      this.input.blur();
    } else {
      this.root.classList.toggle('folded');
    }
  }
  toggleLog() {
    this.root.classList.toggle('log-hidden');
  }
  setPrompt(label, hint, active) {
    if (this.labelEl) this.labelEl.textContent = label || 'Command:';
    if (this.hintEl) { this.hintEl.textContent = hint || ''; this.hintEl.hidden = !hint; }
    if (this.root) this.root.classList.toggle('active', !!active);
  }
  focus() { this.input.focus(); }

  log(text, cls) {
    const t = String(text || '');
    this.lines.push({ t, cls: cls || '' });
    if (this.lines.length > 40) this.lines.shift();
    if (!this.logEl) return;
    const last3 = this.lines.slice(-3);
    this.logEl.innerHTML = last3.map(l => `<div class="cmd-log-line ${l.cls}">${escapeHtml(l.t)}</div>`).join('');
  }

  _onKey(e) {
    if (e.isComposing || e.keyCode === 229) return; // 한글 IME 조합 중에는 실행하지 않음
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); e.stopPropagation();
      if (e.key === 'Enter' && this.sIdx >= 0 && this.sugg[this.sIdx]) {
        const s = this.sugg[this.sIdx];
        this.input.value = '';
        this._closeAuto();
        this._pushHistory(s.c.aliases[0]);
        this.onRun(s.c.aliases[0]);
        return;
      }
      this.submit(this.input.value);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      this._closeAuto();
      this.input.value = '';
      this.hIdx = -1;
      this.onCancel();
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault(); e.stopPropagation();
      if (this.sIdx > 0) { this.sIdx--; this._renderAuto(); return; }
      if (this.sIdx === 0) { this.sIdx = -1; this._renderAuto(); return; }
      if (!this.history.length) return;
      if (this.hIdx === -1) { this.draft = this.input.value; this.hIdx = this.history.length - 1; }
      else if (this.hIdx > 0) this.hIdx--;
      this.input.value = this.history[this.hIdx] || '';
      this._closeAuto();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault(); e.stopPropagation();
      if (this.sugg.length && this.sIdx < this.sugg.length - 1) { this.sIdx++; this._renderAuto(); return; }
      if (this.hIdx === -1) return;
      if (this.hIdx < this.history.length - 1) { this.hIdx++; this.input.value = this.history[this.hIdx]; }
      else { this.hIdx = -1; this.input.value = this.draft || ''; }
      this._closeAuto();
      return;
    }
    if (e.key === 'Tab') {
      if (this.sugg.length) {
        e.preventDefault(); e.stopPropagation();
        this.input.value = this.sugg[0].c.aliases[0];
        this._closeAuto();
      }
    }
  }

  submit(raw) {
    const text = String(raw == null ? '' : raw).trim();
    if (text) this._pushHistory(text);
    this.input.value = '';
    this.hIdx = -1;
    this._closeAuto();
    this.onRun(text);
  }
  _pushHistory(text) {
    const t = String(text);
    if (this.history[this.history.length - 1] !== t) {
      this.history.push(t);
      if (this.history.length > 60) this.history.shift();
    }
    this.hIdx = -1;
  }
  _refreshAuto() {
    const v = this.input.value;
    if (this.isActive() || /\s/.test(v.trim())) { this._closeAuto(); return; }
    this.sugg = suggestCommands(v);
    this.sIdx = -1;
    this._renderAuto();
  }
  _renderAuto() {
    if (!this.auto) return;
    if (!this.sugg.length) { this._closeAuto(); return; }
    this.auto.innerHTML = this.sugg.map((s, i) => {
      const en = s.c.aliases.filter(a => /^[A-Z?0-9]+$/.test(a)).slice(0, 2).join(' · ');
      const koAliases = s.c.aliases.filter(a => !/^[A-Z?0-9]+$/.test(a));
      const koName = koAliases.length && koAliases[0] !== s.c.ko ? `${s.c.ko} (${koAliases[0]})` : s.c.ko;
      return `<button type="button" class="cmd-auto-item${i === this.sIdx ? ' on' : ''}" data-i="${i}" role="option">
        <span class="ca-alias">${escapeHtml(en || koAliases[0] || '')}</span><span class="ca-ko">${escapeHtml(koName)}</span><span class="ca-desc">${escapeHtml(s.c.desc)}</span></button>`;
    }).join('');
    this.auto.hidden = false;
  }
  _closeAuto() {
    this.sugg = []; this.sIdx = -1;
    if (this.auto) { this.auto.hidden = true; this.auto.innerHTML = ''; }
  }
}
