"""단지ON — 📊 우리 단지 실거래가(입주민 조회 + 관리자 추가·CSV 일괄등록·삭제) E2E 검증.

BASE 환경변수로 주소를 바꾼다.
  · 비우면 로컬 http://127.0.0.1:8170/apt/ 를 띄워 검증
  · BASE=https://kiyoung762-design.github.io/apt/ 이면 라이브 검증
결과: /workspace/downloads/apt-app/verify-trades-result.json + 스크린샷 49~57

컨텍스트: A = 관리사무소 데스크톱(1280×900) · B = 입주민 모바일(390×844) · C = 모바일 관리자(390×844)
시나리오:
  1) 입주민 홈 「우리 단지 실거래가」 바로가기 → 실거래가 화면(KPI 4종·SVG 차트·목록·출처·국토부 공식 링크)
  2) 거래 유형(전체/매매/전세/월세) · 전용면적(39/59/74/84/109㎡) 필터 + 빈 결과 안내
  3) 관리자 「📊 실거래가」 탭 — 단건 추가(월세) → REST 확인 → 입주민 화면 실시간 반영
  4) CSV 붙여넣기(헤더·따옴표 안 「5억 8,000만원」 금액 파싱) 일괄 등록 → REST 확인
  5) 잘못된 CSV 행 차단(오류 안내, 저장 안 함) · CSV 파일 업로드 → 일괄 등록
  6) 관리자 목록에서 삭제(확인 모달) → REST 삭제 확인, 파일럿 시드 71건만 남김
"""
import asyncio, os, json, sys, threading, functools, urllib.request, urllib.error
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = '/workspace/airpass-filter'
OUT = '/workspace/downloads/apt-app'
os.makedirs(OUT, exist_ok=True)
BASE = os.environ.get('BASE', '').strip()
PORT = 8170
LIVE = bool(BASE)
PW_CHROME = os.environ.get('PW_CHROME', '').strip()

if not LIVE:
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    def serve():
        h = functools.partial(Quiet, directory=ROOT)
        srv = ThreadingHTTPServer(('127.0.0.1', PORT), h)
        srv.serve_forever()
    threading.Thread(target=serve, daemon=True).start()
    BASE = f'http://127.0.0.1:{PORT}/apt/'
if not BASE.endswith('/'):
    BASE += '/'

CODE = 'JH3156'
ADMIN_PIN = '1800'
UNIT_DONG, UNIT_HO = '101', '1203'
PROJECT = 'giyeong-apps'
API_KEY = 'AIzaSyCOt6SBU_DNb_3qNi0wrFjXN8BrtZAFRdg'
SEED_N = 71

res = {'url': BASE, 'checks': [], 'errors': [], 'warns': [], 'screens': [], 'created': {}, 'cleanup': []}


def check(name, cond, extra=''):
    res['checks'].append({'name': name, 'ok': bool(cond), 'extra': str(extra)[:300]})
    print(('  OK  ' if cond else ' FAIL ') + name + ((' — ' + str(extra)[:180]) if extra else ''), flush=True)
    return bool(cond)


def wire(page, tag):
    page.on('console', lambda m: res['errors'].append((tag, 'console.' + m.type, m.text)) if m.type == 'error' else (res['warns'].append((tag, m.text)) if m.type == 'warning' else None))
    page.on('pageerror', lambda e: res['errors'].append((tag, 'pageerror', str(e))))


async def shot(page, name, full=False):
    p = os.path.join(OUT, name)
    await page.screenshot(path=p, full_page=full)
    res['screens'].append(p)
    print('  📸', p, flush=True)


async def no_overflow(page):
    return await page.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1")


def toast_text(page):
    return page.evaluate("() => (document.getElementById('toast') || {}).textContent || ''")


# ── Firestore REST(확인·뒷정리) ───────────────────────────────────────────────
def _token():
    req = urllib.request.Request(
        f'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key={API_KEY}',
        data=json.dumps({'returnSecureToken': True}).encode(), headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read())['idToken']


def _plain(v):
    if 'stringValue' in v: return v['stringValue']
    if 'integerValue' in v: return int(v['integerValue'])
    if 'doubleValue' in v: return float(v['doubleValue'])
    if 'booleanValue' in v: return v['booleanValue']
    if 'nullValue' in v: return None
    if 'arrayValue' in v: return [_plain(x) for x in v['arrayValue'].get('values', [])]
    if 'mapValue' in v: return {k: _plain(x) for k, x in v['mapValue'].get('fields', {}).items()}
    return None


def _trade_url(doc_id=''):
    base = f'https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents/apt_complexes/{CODE}/trades'
    return base + (('/' + doc_id) if doc_id else '') + f'?key={API_KEY}'


def rest_get_trade(doc_id):
    tok = _token()
    req = urllib.request.Request(_trade_url(doc_id), headers={'Authorization': 'Bearer ' + tok})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            d = json.loads(r.read())
            return {k: _plain(v) for k, v in d.get('fields', {}).items()}
    except urllib.error.HTTPError as e:
        return {'_error': e.code}


def rest_list_trades():
    tok = _token()
    req = urllib.request.Request(_trade_url() + '&pageSize=300', headers={'Authorization': 'Bearer ' + tok})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            d = json.loads(r.read())
            out = []
            for doc in d.get('documents', []):
                out.append((doc['name'].split('/')[-1], {k: _plain(v) for k, v in doc.get('fields', {}).items()}))
            return out
    except urllib.error.HTTPError as e:
        print('  rest_list_trades error', e.code, flush=True)
        return []


def rest_delete_trade(doc_id):
    tok = _token()
    req = urllib.request.Request(_trade_url(doc_id), method='DELETE', headers={'Authorization': 'Bearer ' + tok})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code


def launch_kwargs():
    kw = {'args': ['--no-sandbox']}
    if PW_CHROME:
        kw['executable_path'] = PW_CHROME
    return kw


async def rows_kind_texts(page):
    return await page.evaluate("() => Array.from(document.querySelectorAll('#trList .tr-row .tr-kind')).map(e => e.textContent.trim())")


async def main():
    # 이전 실행이 실패해 남은 테스트 거래(관리자 추가분: id tr_*) 정리 — 시드(seed-trade-*)는 유지
    for did, t in rest_list_trades():
        if did.startswith('tr_'):
            print('  stale cleanup', did, rest_delete_trade(did), flush=True)
    seeds = [x for x in rest_list_trades() if x[0].startswith('seed-trade-')]
    check(f'파일럿 실거래 시드 {SEED_N}건 존재(Firestore)', len(seeds) == SEED_N, len(seeds))

    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        b = await pw.chromium.launch(**launch_kwargs())
        ctxA = await b.new_context(viewport={'width': 1280, 'height': 900}, locale='ko-KR', timezone_id='Asia/Seoul')
        ctxB = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                                   locale='ko-KR', timezone_id='Asia/Seoul',
                                   user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
        A = await ctxA.new_page(); B = await ctxB.new_page()
        wire(A, 'A'); wire(B, 'B')
        created_ids = []

        try:
            # ════════════════════════════════════════════════════════════════
            print('\n=== 1. 입주민 모바일 — 홈 바로가기 → 실거래가 화면 ===', flush=True)
            await B.goto(BASE + f'?c={CODE}&u={UNIT_DONG}-{UNIT_HO}', wait_until='load')
            await B.wait_for_selector('.hero', timeout=30000)
            await B.wait_for_function("() => (window.__APTON.trades || []).length >= 71", timeout=40000)
            check('홈: 「우리 단지 실거래가」 바로가기 카드', await B.locator('#btnTrades').count() == 1 and '우리 단지 실거래가' in await B.inner_text('#btnTrades'))
            check('하단 탭바 6개(홈·민원·도면·차량·투표·실거래)', await B.locator('#tabbar .tab').count() == 6 and await B.locator('#tabbar [data-act="go"][data-route="trades"]').count() == 1)
            await B.click('#btnTrades')
            await B.wait_for_selector('#trKpis', timeout=15000)
            await B.wait_for_timeout(500)
            check('실거래가 화면 제목·전체 건수(71)', '우리 단지 실거래가' in await B.inner_text('#view') and (await B.inner_text('#trTotalCnt')).strip() == '71')
            check('탭바 활성 탭 = 실거래', '실거래' in await B.inner_text('#tabbar .tab.is-on'))
            kpi_n = await B.locator('#trKpis .tr-kpi').count()
            kpi_txt = await B.inner_text('#trKpis')
            check('요약 KPI 카드 4종(매매 평균/최고·전세 평균·전세가율·거래 건수)',
                  kpi_n == 4 and all(x in kpi_txt for x in ['최근 매매 평균', '최고 ', '최근 전세 평균', '전세가율', '최근 거래 건수']), kpi_txt.replace('\n', ' | ')[:160])
            check('KPI 기준 안내(전체 평형 기준 · 최근 90일)', '전체 평형 기준' in await B.inner_text('#trKpiScope') and '최근 90일' in await B.inner_text('#trKpiScope'))
            check('가격 흐름 SVG 차트(막대 6개월·매매/전세)', await B.locator('#trChart svg.tr-chart').count() == 1 and await B.locator('#trChart svg.tr-chart rect').count() >= 6)
            rows = await B.locator('#trList .tr-row').count()
            list_txt = await B.inner_text('#trList')
            check('거래 목록: 최신순 50건 표시(전체 71건 안내)', rows == 50 and '최근 50건 표시 · 전체 71건' in await B.inner_text('#view'), rows)
            check('목록 항목: 거래일·면적·층·단지·금액(최신 5억 7,000만원·84.92㎡·18층)',
                  ('2026.12.12' in list_txt) and ('84.92㎡ · 18층 · 1단지' in list_txt) and ('5억 7,000만원' in list_txt) and ('전용 25.7평' in list_txt))
            check('목록 항목: 전세·월세 표기(전세 3억원 / 월세 3,000만 / 월 100만)',
                  ('3억원' in list_txt) and ('3,000만 / 월 100만' in list_txt))
            src = await B.inner_text('.tr-src')
            check('출처·기준일 안내(국토교통부 실거래가 공개시스템 · 2026-12-19)', ('국토교통부 실거래가 공개시스템' in src) and ('2026-12-19' in src))
            href = await B.get_attribute('#trOfficialLink', 'href')
            tgt = await B.get_attribute('#trOfficialLink', 'target')
            span = await B.inner_text('#trOfficialLink')
            check('국토부 공식 링크(rt.molit.go.kr·새 창)', href == 'https://rt.molit.go.kr/' and tgt == '_blank' and ('국토부 실거래가 공개시스템' in span) and ('rt.molit.go.kr' in span), href)
            check('모바일 390px 가로 넘침 없음 — 실거래가(전체)', await no_overflow(B))
            await shot(B, '49-resident-trades-all.png', full=True)

            # ════════════════════════════════════════════════════════════════
            print('\n=== 2. 거래 유형·전용면적 필터 ===', flush=True)
            await B.click('[data-act="tr-kind"][data-k="매매"]')
            await B.wait_for_function("() => (window.__APTON.trKind === '매매') && document.querySelectorAll('#trList .tr-row').length > 0", timeout=10000)
            k = await rows_kind_texts(B)
            check('유형 필터: 매매 → 40건 모두 매매', len(k) == 40 and all(x == '매매' for x in k), len(k))
            check('유형 필터: 매매 선택 시에도 요약 KPI 유지(전세가율 숫자)', '%' in await B.inner_text('#trKpis'))

            await B.click('[data-act="tr-kind"][data-k="전세"]')
            await B.wait_for_function("() => (window.__APTON.trKind === '전세') && document.querySelectorAll('#trList .tr-row').length === 19", timeout=10000)
            k = await rows_kind_texts(B)
            check('유형 필터: 전세 → 19건 모두 전세', len(k) == 19 and all(x == '전세' for x in k), len(k))

            await B.click('[data-act="tr-kind"][data-k="월세"]')
            await B.wait_for_function("() => (window.__APTON.trKind === '월세') && document.querySelectorAll('#trList .tr-row').length === 12", timeout=10000)
            k = await rows_kind_texts(B)
            check('유형 필터: 월세 → 12건 모두 월세(보증금/월세 표기)', len(k) == 12 and all(x == '월세' for x in k) and '/ 월 ' in await B.inner_text('#trList'), len(k))

            await B.click('[data-act="tr-kind"][data-k="전체"]')
            await B.click('[data-act="tr-area"][data-a="84"]')
            await B.wait_for_function("() => (window.__APTON.trArea === '84') && document.querySelectorAll('#trList .tr-row').length === 31", timeout=10000)
            ltxt = await B.inner_text('#trList')
            check('면적 필터: 전용 84㎡ → 31건(84.88/84.92㎡만)', ('84.88㎡' in ltxt) and ('84.92㎡' in ltxt) and ('59.98㎡' not in ltxt) and ('109.79㎡' not in ltxt))
            check('면적 필터: KPI 기준 안내가 전용 84㎡로 바뀜', '전용 84㎡ 기준' in await B.inner_text('#trKpiScope') and '전용 84㎡' in await B.inner_text('#trAreaChips'))
            check('모바일 390px 가로 넘침 없음 — 실거래가(84㎡)', await no_overflow(B))
            await shot(B, '50-resident-trades-84.png', full=True)

            await B.click('[data-act="tr-kind"][data-k="매매"]')
            await B.wait_for_function("() => (window.__APTON.trKind === '매매') && document.querySelectorAll('#trList .tr-row').length === 21", timeout=10000)
            check('복합 필터: 매매 + 전용 84㎡ → 21건', await B.locator('#trList .tr-row').count() == 21)

            await B.click('[data-act="tr-area"][data-a="39"]')
            await B.wait_for_function("() => (window.__APTON.trArea === '39') && document.querySelectorAll('#trList .tr-row').length === 0", timeout=10000)
            check('빈 결과 안내: 매매 + 전용 39㎡ → 「조건에 맞는 실거래가 없어요」', '조건에 맞는 실거래가 없어요' in await B.inner_text('#trList'))
            await shot(B, '51-resident-trades-empty.png', full=False)

            # 필터 초기화(전체/전체)
            await B.click('[data-act="tr-area"][data-a="전체"]')
            await B.click('[data-act="tr-kind"][data-k="전체"]')
            await B.wait_for_function("() => (window.__APTON.trKind === '전체' && window.__APTON.trArea === '전체') && document.querySelectorAll('#trList .tr-row').length === 50", timeout=10000)

            # ════════════════════════════════════════════════════════════════
            print('\n=== 3. 관리자 데스크톱 — 실거래가 관리 · 단건 추가(월세) ===', flush=True)
            await A.goto(BASE, wait_until='load')
            await A.wait_for_selector('#adminLink', timeout=30000)
            await A.click('#adminLink')
            await A.wait_for_selector('#agCode', timeout=12000)
            await A.fill('#agCode', CODE); await A.fill('#agPin', ADMIN_PIN); await A.click('#agSubmit')
            await A.wait_for_selector('#actionQueue', timeout=40000)
            await A.wait_for_function("() => (window.__APTON.trades || []).length >= 71", timeout=40000)
            check('관리자 대시보드 빠른 실행: 📊 실거래가 버튼', await A.locator('.adm-quick [data-act="adm-goto"][data-tab="trades"]').count() == 1)
            await A.click('.adm-quick [data-act="adm-goto"][data-tab="trades"]')
            await A.wait_for_selector('#admTradeList', timeout=15000)
            await A.wait_for_timeout(500)
            adm_txt = await A.inner_text('#adminView')
            n_adm = await A.locator('#admTradeList .tr-row').count()
            check('관리자: 「📊 실거래가 관리」 탭 · 71건 목록', ('실거래가 관리' in adm_txt) and n_adm == 71, n_adm)
            check('관리자: 유형별 건수 칩(매매 40·전세 19·월세 12)', ('매매 40' in adm_txt.replace('\n', ' ')) and ('전세 19' in adm_txt.replace('\n', ' ')) and ('월세 12' in adm_txt.replace('\n', ' ')))
            check('관리자: 탭바에 「📊 실거래가」 추가', await A.locator('.adm-tabs [data-act="adm-tab"][data-tab="trades"]').count() == 1)
            await shot(A, '52-admin-trades.png', full=True)

            # 단건 추가 모달 — 검증(빈 값) → 월세 등록
            await A.click('#btnTradeAdd')
            await A.wait_for_selector('#trArea', timeout=10000)
            check('단건 추가 모달: 유형 3종 칩·계약일·층·면적·금액', await A.locator('[data-chips][data-target="trKindIn"] [data-chip]').count() == 3 and await A.locator('#trDate').count() == 1 and await A.locator('#trFloor').count() == 1 and await A.locator('#trPrice').count() == 1)
            check('단건 추가 모달: 매매 선택 시 월세 칸 숨김', await A.locator('#trRentWrap').is_hidden())
            await A.click('#btnTradeSave')
            await A.wait_for_timeout(400)
            check('단건 추가 검증: 면적 없이 저장 → 안내 토스트', '전용면적' in await toast_text(A), await toast_text(A))
            await A.click('[data-chips][data-target="trKindIn"] [data-chip="월세"]')
            await A.wait_for_timeout(250)
            check('월세 선택 시 보증금·월세 입력칸 표시', (not await A.locator('#trRentWrap').is_hidden()) and '보증금' in await A.inner_text('#trPriceLbl'))
            await A.fill('#trFloor', '19'); await A.fill('#trArea', '84.92'); await A.fill('#trBlock', '1단지(테스트)')
            await A.fill('#trPrice', '3000'); await A.fill('#trRent', '110')
            await shot(A, '53-admin-trade-add-modal.png')
            await A.click('#btnTradeSave')
            await A.wait_for_function("() => (document.getElementById('toast') || {}).textContent.includes('실거래를 등록했어요')", timeout=15000)
            await A.wait_for_function("() => (window.__APTON.trades || []).length === 72", timeout=20000)
            new_id = await A.evaluate("() => { const t = window.__APTON.trades.find(x => x.kind === '월세' && x.date === '2026-12-19' && x.rent === 110); return t ? t.id : ''; }")
            if new_id: created_ids.append(new_id); res['created']['single'] = new_id
            rec = rest_get_trade(new_id) if new_id else {}
            check('단건 등록: Firestore 저장 확인(월세 84.92㎡ 19층 보 3,000/월 110)',
                  rec.get('kind') == '월세' and rec.get('date') == '2026-12-19' and abs(float(rec.get('area', 0)) - 84.92) < 0.01 and rec.get('floor') == 19 and rec.get('price') == 3000 and rec.get('rent') == 110 and rec.get('block') == '1단지(테스트)', rec)

            # 입주민 화면 실시간 반영
            await B.wait_for_function("() => (window.__APTON.trades || []).length === 72", timeout=20000)
            await B.wait_for_timeout(500)
            first_row = await B.inner_text('#trList .tr-row:first-child')
            check('입주민 화면 실시간 반영: 2026.12.19 · 84.92㎡ · 19층 · 3,000만 / 월 110만', ('2026.12.19' in first_row) and ('84.92㎡ · 19층' in first_row) and ('3,000만 / 월 110만원' in first_row), first_row.replace('\n', ' '))
            await shot(B, '56-resident-trades-live.png', full=False)

            # ════════════════════════════════════════════════════════════════
            print('\n=== 4. 관리자 — CSV 붙여넣기 일괄 등록 ===', flush=True)
            await A.click('#btnTradeCsv')
            await A.wait_for_selector('#trCsv', timeout=10000)
            csv_text = ('유형,계약일,전용면적,층,금액(만원),월세(만원),비고\n'
                        '매매,2026.12.18,84.92,12,"5억 8,000만원",,1단지\n'
                        '전세,2026-12-19,59.98,7,29000,,2단지')
            await A.fill('#trCsv', csv_text)
            await A.wait_for_timeout(300)
            prev = await A.inner_text('#trCsvPreview')
            check('CSV 미리보기: 헤더·「5억 8,000만원」 금액 파싱 → 2건 인식', '2건 인식' in prev and '오류' not in prev, prev)
            await shot(A, '54-admin-trade-csv-modal.png')
            await A.click('#btnTradeCsvSave')
            await A.wait_for_function("() => (document.getElementById('toast') || {}).textContent.includes('2건의 실거래를 등록했어요')", timeout=15000)
            await A.wait_for_function("() => (window.__APTON.trades || []).length === 74", timeout=20000)
            got_csv = await A.evaluate("() => window.__APTON.trades.filter(x => x.source === 'CSV').map(x => ({id:x.id, kind:x.kind, date:x.date, floor:x.floor, price:x.price, rent:x.rent, area:x.area, block:x.block}))")
            for g in got_csv:
                created_ids.append(g['id'])
            res['created']['csv'] = [g['id'] for g in got_csv]
            buy_csv = next((g for g in got_csv if g['kind'] == '매매'), {})
            jeon_csv = next((g for g in got_csv if g['kind'] == '전세'), {})
            check('CSV 등록: 매매 2026-12-18 84.92㎡ 12층 5억 8,000만원 → 58000 만원', buy_csv.get('date') == '2026-12-18' and buy_csv.get('floor') == 12 and buy_csv.get('price') == 58000 and buy_csv.get('block') == '1단지', buy_csv)
            check('CSV 등록: 전세 2026-12-19 59.98㎡ 7층 2억 9,000만원', jeon_csv.get('date') == '2026-12-19' and jeon_csv.get('floor') == 7 and jeon_csv.get('price') == 29000 and abs(float(jeon_csv.get('area', 0)) - 59.98) < 0.01, jeon_csv)
            check('CSV 등록: Firestore 반영(REST)', len(got_csv) == 2 and rest_get_trade(buy_csv.get('id', '')).get('price') == 58000)
            await shot(A, '55-admin-trades-after-import.png', full=True)

            # 잘못된 CSV 행 차단
            await A.click('#btnTradeCsv')
            await A.wait_for_selector('#trCsv', timeout=10000)
            await A.fill('#trCsv', '매매,2026-13-40,84,5,50000,,1단지\n월세,2026-12-19,84.92,3,3000,,1단지')
            await A.wait_for_timeout(300)
            prev2 = await A.inner_text('#trCsvPreview')
            check('CSV 오류 미리보기: 잘못된 날짜·월세 누락 → 오류 행 표시', '오류' in prev2 and 'tr-csv-bad' in (await A.get_attribute('#trCsvPreview', 'class') or ''), prev2)
            await A.click('#btnTradeCsvSave')
            await A.wait_for_timeout(600)
            check('CSV 오류 차단: 저장하지 않고 안내 토스트', ('형식이 맞지 않는 행' in await toast_text(A)) and await A.evaluate("() => window.__APTON.trades.length") == 74, await toast_text(A))
            await A.click('.modal-x')
            await A.wait_for_timeout(300)

            # CSV 파일 업로드
            up_path = '/workspace/airpass-filter/apt/tools/_trades_upload_test.csv'
            with open(up_path, 'w', encoding='utf-8') as f:
                f.write('유형,계약일,전용면적,층,금액(만원),월세(만원),비고\n전세,2026-12-19,84.92,15,35000,,1단지\n')
            await A.click('#btnTradeCsv')
            await A.wait_for_selector('#trCsv', timeout=10000)
            await A.set_input_files('#trCsvFile', up_path)
            await A.wait_for_function("() => { const t = document.getElementById('trCsv'); return t && t.value.includes('35000'); }", timeout=10000)
            await A.wait_for_timeout(300)
            prev3 = await A.inner_text('#trCsvPreview')
            check('CSV 파일 업로드: 파일 읽어 미리보기 1건 인식', '1건 인식' in prev3 and '오류' not in prev3, prev3)
            await A.click('#btnTradeCsvSave')
            await A.wait_for_function("() => (document.getElementById('toast') || {}).textContent.includes('1건의 실거래를 등록했어요')", timeout=15000)
            await A.wait_for_function("() => (window.__APTON.trades || []).length === 75", timeout=20000)
            up_doc = await A.evaluate("() => { const t = window.__APTON.trades.find(x => x.source === 'CSV' && x.price === 35000); return t ? {id:t.id, kind:t.kind, date:t.date, floor:t.floor, area:t.area, block:t.block} : null; }")
            if up_doc: created_ids.append(up_doc['id']); res['created']['upload'] = up_doc['id']
            check('CSV 업로드 등록: 전세 84.92㎡ 15층 3억 5,000만원', bool(up_doc) and up_doc.get('kind') == '전세' and up_doc.get('floor') == 15 and up_doc.get('date') == '2026-12-19', up_doc)
            try: os.remove(up_path)
            except Exception: pass

            # ════════════════════════════════════════════════════════════════
            print('\n=== 5. 관리자 — 목록에서 삭제(확인 모달) ===', flush=True)
            for cid in list(created_ids):
                await A.click(f'#admTradeList .tr-row[data-id="{cid}"] [data-act="adm-trade-delete"]')
                await A.wait_for_selector('[data-act="adm-trade-delete-yes"]', timeout=10000)
                await A.click('[data-act="adm-trade-delete-yes"]')
                await A.wait_for_function("(id) => !window.__APTON.trades.some(x => x.id === id)", arg=cid, timeout=15000)
            await A.wait_for_timeout(800)
            left = rest_list_trades()
            stray = [d for d, _ in left if d.startswith('tr_')]
            check('삭제: 관리자 추가 4건 모두 삭제(목록·Firestore)', len(created_ids) == 4 and len(stray) == 0 and len(left) == SEED_N, {'created': created_ids, 'left': len(left), 'stray': stray})
            check('삭제 후 관리자 목록 71건 유지', await A.locator('#admTradeList .tr-row').count() == SEED_N)
            check('데스크톱 1280px 가로 넘침 없음 — 관리자 실거래가', await no_overflow(A))

            # ════════════════════════════════════════════════════════════════
            print('\n=== 6. 모바일 관리자(390×844) ===', flush=True)
            ctxC = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                                       locale='ko-KR', timezone_id='Asia/Seoul',
                                       user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
            C = await ctxC.new_page(); wire(C, 'C')
            await C.goto(BASE + f'?c={CODE}', wait_until='load')
            await C.wait_for_selector('#adminLink', timeout=30000)
            await C.click('#adminLink')
            await C.wait_for_selector('#agPin', timeout=12000)
            if await C.locator('#agCode').count() > 0:
                await C.fill('#agCode', CODE)
            await C.fill('#agPin', ADMIN_PIN); await C.click('#agSubmit')
            await C.wait_for_selector('#actionQueue', timeout=40000)
            await C.wait_for_function("() => (window.__APTON.trades || []).length >= 71", timeout=40000)
            await C.click('.adm-tabs [data-act="adm-tab"][data-tab="trades"]')
            await C.wait_for_selector('#admTradeList', timeout=15000)
            await C.wait_for_timeout(400)
            check('모바일 관리자: 실거래가 관리 목록 표시', await C.locator('#admTradeList .tr-row').count() == SEED_N)
            check('모바일 390px 가로 넘침 없음 — 관리자 실거래가', await no_overflow(C))
            await shot(C, '57-admin-trades-mobile.png', full=False)
            await ctxC.close()

            check('콘솔·페이지 오류 0건', len(res['errors']) == 0, res['errors'][:3])

        finally:
            # 뒷정리: 남은 테스트 거래 삭제
            for cid in set(created_ids):
                rr = rest_delete_trade(cid)
                res['cleanup'].append((cid, rr))
            for d, _ in rest_list_trades():
                if d.startswith('tr_'):
                    res['cleanup'].append((d, rest_delete_trade(d)))
            print('  cleanup', res['cleanup'], flush=True)
            await b.close()


if __name__ == '__main__':
    asyncio.run(main())
    left = rest_list_trades()
    res['result_trades'] = {'total': len(left), 'seed': sum(1 for d, _ in left if d.startswith('seed-trade-')), 'extra': sum(1 for d, _ in left if not d.startswith('seed-trade-'))}
    res['summary'] = {'ok': sum(1 for c in res['checks'] if c['ok']), 'total': len(res['checks']), 'errors': len(res['errors'])}
    out = os.path.join(OUT, 'verify-trades-result.json')
    with open(out, 'w') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print('\n결과:', res['summary']['ok'], '/', res['summary']['total'], '· 오류', res['summary']['errors'], flush=True)
    print('저장:', out, flush=True)
    sys.exit(0 if res['summary']['ok'] == res['summary']['total'] else 1)
