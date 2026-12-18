"""단지ON — 2-컨텍스트(관리사무소 PC A · 입주민 모바일 B) E2E 검증.

BASE 환경변수로 주소를 바꾼다.
  · 비우면 로컬 http://127.0.0.1:8140/apt/ 를 띄워 검증
  · BASE=https://kiyoung762-design.github.io/apt/ 이면 라이브 검증
결과: /workspace/downloads/apt-app/*.png + result.json
"""
import asyncio, os, json, sys, threading, functools, datetime, urllib.request, urllib.error
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = '/workspace/airpass-filter'
OUT = '/workspace/downloads/apt-app'
os.makedirs(OUT, exist_ok=True)
BASE = os.environ.get('BASE', '').strip()
PORT = 8140
LIVE = bool(BASE)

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

res = {'url': BASE, 'checks': [], 'errors': [], 'warns': [], 'screens': [], 'created': {}, 'downloads': []}


def check(name, cond, extra=''):
    res['checks'].append({'name': name, 'ok': bool(cond), 'extra': str(extra)[:300]})
    print(('  OK  ' if cond else ' FAIL ') + name + ((' — ' + str(extra)[:170]) if extra else ''), flush=True)


def wire(page, tag):
    page.on('console', lambda m: res['errors'].append((tag, 'console.' + m.type, m.text)) if m.type == 'error' else (res['warns'].append((tag, m.text)) if m.type == 'warning' else None))
    page.on('pageerror', lambda e: res['errors'].append((tag, 'pageerror', str(e))))


async def shot(page, name, full=False):
    p = os.path.join(OUT, name)
    await page.screenshot(path=p, full_page=full)
    res['screens'].append(p)
    print('  📸', p, flush=True)


async def wait_text(page, text, timeout=12000):
    await page.wait_for_function("(t) => document.body && document.body.innerText.includes(t)", arg=text, timeout=timeout)


async def no_overflow(page):
    return await page.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1")


# ── Firestore REST 도우미(뒷정리용) ──────────────────────────────────────────
def _token():
    req = urllib.request.Request(
        f'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key={API_KEY}',
        data=json.dumps({'returnSecureToken': True}).encode(), headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read())['idToken']


def rest_delete_all(items):
    """items: [(col, id)] — 익명 토큰으로 삭제 (실패는 조용히)"""
    if not items:
        return []
    tok = _token()
    out = []
    for col, doc_id in items:
        url = f'https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents/apt_complexes/{CODE}/{col}/{doc_id}?key={API_KEY}'
        req = urllib.request.Request(url, method='DELETE', headers={'Authorization': 'Bearer ' + tok})
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                out.append((col, doc_id, r.status))
        except urllib.error.HTTPError as e:
            out.append((col, doc_id, e.code))
    return out


async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        ctxA = await b.new_context(viewport={'width': 1280, 'height': 900}, locale='ko-KR', timezone_id='Asia/Seoul')
        ctxB = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                                   locale='ko-KR', timezone_id='Asia/Seoul',
                                   user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
        await ctxA.grant_permissions(['clipboard-read', 'clipboard-write'])
        await ctxB.grant_permissions(['clipboard-read', 'clipboard-write'])
        A = await ctxA.new_page(); B = await ctxB.new_page()
        wire(A, 'A'); wire(B, 'B')

        # ════════════════════════════════════════════════════════════════
        print('\n=== 1. 입주민(B, 390×844) 온보딩 → 파일럿 단지 → 동·호수 ===', flush=True)
        await B.goto(BASE, wait_until='load')
        await B.wait_for_selector('#obPilot', timeout=20000)
        check('온보딩: 단지 코드 입력칸·체험 버튼', await B.locator('#obCode').count() == 1 and await B.locator('#obPilot').count() == 1)
        check('온보딩: 관리자 모드·새 단지 링크', await B.locator('#obAdmin').count() == 1 and await B.locator('#obCreate').count() == 1)
        await shot(B, '00-onboarding-mobile.png')
        await B.click('#obPilot')
        await B.wait_for_selector('#uDong', timeout=40000)
        check('체험(파일럿) 단지 확인 → 동·호수 입력 화면', '중흥3구역' in await B.inner_text('#view'))
        await B.fill('#uDong', UNIT_DONG); await B.fill('#uHo', UNIT_HO)
        await B.click('#unitSave')
        await B.wait_for_selector('.hero', timeout=15000)
        await wait_text(B, '공지·일정', 15000)
        await wait_text(B, '101동 903호 인테리어 공사', 15000)
        home_txt = await B.inner_text('#view')
        check('홈: 단지명·우리집(101동 1203호) 표시', ('중흥3구역 제일풍경채' in home_txt) and (f'{UNIT_DONG}동 {UNIT_HO}호' in home_txt))
        first_notice = await B.locator('#noticeList .notice-card').first.inner_text()
        check('공지: 고정 공지가 맨 위(정전 안내)', '고정' in first_notice and '정전' in first_notice, first_notice[:40].replace('\n', ' '))
        focus = await B.locator('.hero .report-big').inner_text()
        check('홈: 🚨 주민신고 큰 버튼', '주민신고' in focus and '층간소음' in focus)
        href = await B.get_attribute('#airpassBanner', 'href')
        check('홈: 공동구매 배너 → 에어패스 ?apt= 링크', ('airpass' in href) and ('apt=c444' in href or 'apt=' in href), href)
        check('홈: 공사 안내 카드(101동 903호)', '101동 903호' in home_txt and '인테리어 공사' in home_txt)
        await shot(B, '01-resident-home.png', full=True)

        # 공지 분류 필터 + 상세
        await B.click('[data-act="notice-cat"][data-cat="소독"]')
        await B.wait_for_timeout(250)
        lst = await B.locator('#noticeList .notice-card').all_inner_texts()
        check('공지 분류 필터(소독) 동작', len(lst) >= 1 and all('소독' in x for x in lst), len(lst))
        await B.click('[data-act="notice-cat"][data-cat="전체"]')
        await B.wait_for_timeout(200)
        await B.locator('#noticeList .notice-card').first.click()
        await B.wait_for_selector('.nd-body', timeout=8000)
        check('공지 상세 모달', '한전 변압기' in await B.inner_text('.modal-body'))
        await B.click('.modal-x')
        await B.wait_for_timeout(200)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 2. 🚨 주민신고 (익명 + 위치 메모) ===', flush=True)
        await B.click('#btnReport')
        await B.wait_for_selector('.modal-body [data-chip]', timeout=8000)
        cats = await B.locator('.modal-body [data-chips] .chip').all_inner_texts()
        check('주민신고 유형 6종(무단주차·층간소음·흡연·무단투기·긴급·기타)',
              len(cats) == 6 and any('무단' in c and '주차' in c for c in cats) and any('층간소음' in c for c in cats) and any('흡연' in c for c in cats) and any('무단투기' in c for c in cats) and any('긴급' in c for c in cats), cats)
        await B.click('[data-chip="🔊 층간소음"]')
        await B.fill('#reportLoc', '101동 1203호 위층')
        await B.fill('#reportDetail', '밤 11시 이후 발소리와 가구 끄는 소리가 반복됩니다.')
        await B.check('#reportAnon')
        await shot(B, '02-resident-report-form.png')
        await B.click('#btnReportSubmit')
        await B.wait_for_function("() => !document.querySelector('.modal-ov')", timeout=10000)
        await wait_text(B, '신고가 접수됐어요', 6000)
        rep = await B.evaluate("() => window.__APTON.complaints.filter(c => c.type === '신고' && (c.reportType||'').includes('층간소음')).map(c => ({id:c.id, anonymous:c.anonymous, unitKey:c.unitKey, dong:c.dong, status:c.status, type:c.type, urgent:c.urgent}))")
        check('주민신고 저장: 익명(동·호수 비공개·unitKey=anon)', len(rep) >= 1 and rep[-1]['anonymous'] is True and rep[-1]['unitKey'] == 'anon' and rep[-1]['dong'] == '' and rep[-1]['status'] == '접수', rep[-1] if rep else None)
        if rep: res['created']['report'] = rep[-1]['id']

        # 민원 탭에서 내 신고 확인
        await B.click('#tabbar [data-act="go"][data-route="complaints"]')
        await B.wait_for_function("() => { const t = document.querySelector('#view'); return t && t.innerText.includes('내 민원·신고'); }", timeout=8000)
        ct = await B.inner_text('#view')
        check('민원 탭: 내 민원·신고에 주민신고 표시(접수)', ('층간소음' in ct) and ('주민신고' in ct) and ('접수' in ct))
        await shot(B, '03-resident-complaints-report.png', full=True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 3. 🛠 민원·하자 접수 ===', flush=True)
        await B.click('#btnComplaintNew')
        await B.wait_for_selector('#compTitle', timeout=8000)
        await B.click('[data-chip="조명"]')
        await B.fill('#compTitle', '101동 1203호 현관 앞 센서등 꺼짐')
        await B.fill('#compDetail', '현관 앞 복도 센서등이 계속 꺼져 있어 어두워요.')
        await B.click('#btnComplaintSubmit')
        await B.wait_for_function("() => !document.querySelector('.modal-ov')", timeout=10000)
        await wait_text(B, '현관 앞 센서등 꺼짐', 8000)
        comp = await B.evaluate("() => window.__APTON.complaints.filter(c => c.title.includes('현관 앞 센서등')).map(c => ({id:c.id, status:c.status, unitKey:c.unitKey, type:c.type}))")
        check('민원 접수 저장(접수·내 세대)', len(comp) >= 1 and comp[-1]['status'] == '접수' and comp[-1]['unitKey'] == '101-1203', comp[-1] if comp else None)
        if comp: res['created']['complaint'] = comp[-1]['id']

        # ════════════════════════════════════════════════════════════════
        print('\n=== 4. 🗺 도면·조감도에 콕 찍어 지적 ===', flush=True)
        await B.click('#tabbar [data-act="go"][data-route="map"]')
        await B.wait_for_selector('#mapWrap', timeout=10000)
        plans = await B.locator('[data-act="plan-select"]').all_inner_texts()
        check('내장 도면 2종(단지 조감도·동 내부 공용부·평면도)', len(plans) >= 2 and any('단지 조감도' in p for p in plans) and any('평면도' in p for p in plans), plans)
        img_ok = await B.evaluate("() => { const im = document.querySelector('#mapWrap .map-img'); return !!(im && im.complete && im.naturalWidth > 0); }")
        check('도면 이미지(SVG) 로드', img_ok)
        lbls = await B.locator('#mapWrap .map-lbl').all_inner_texts()
        check('조감도 라벨(101동·주차장·놀이터 등)', any('101동' in x for x in lbls) and any('주차장' in x for x in lbls) and any('놀이터' in x for x in lbls), lbls[:4])
        await shot(B, '04-resident-map-site.png')
        # 평면도로 전환
        await B.click('[data-act="plan-select"][data-plan="builtin-floor"]')
        await B.wait_for_timeout(300)
        lbl2 = await B.locator('#mapWrap .map-lbl').all_inner_texts()
        check('평면도 라벨(엘리베이터·엘리베이터/계단/공동현관)', any('엘리베이터' in x for x in lbl2) and any('공동현관' in x for x in lbl2), lbl2)
        box = await B.locator('#mapWrap').bounding_box()
        # 빈 곳(101호 상단)에 콕
        await B.mouse.click(box['x'] + box['width'] * 0.35, box['y'] + box['height'] * 0.30)
        await B.wait_for_selector('#pinMemo', timeout=8000)
        check('도면 콕 → 핀 지적 입력 시트 열림', await B.locator('#pinMemo').count() == 1)
        await B.fill('#pinMemo', '101호 앞 복도 벽면')
        await B.click('[data-chip="균열"]')
        await B.fill('#pinDesc', '벽면에 가느다란 금이 가 있습니다.')
        await shot(B, '05-resident-pin-report.png')
        await B.click('#btnPinSubmit')
        await B.wait_for_function("() => !document.querySelector('.modal-ov')", timeout=10000)
        await B.wait_for_function("() => document.querySelectorAll('#mapWrap .map-pin').length >= 1", timeout=12000)
        pin = await B.evaluate("() => window.__APTON.complaints.filter(c => c.title === '101호 앞 복도 벽면').map(c => ({id:c.id, planId:c.planId, px:c.px, py:c.py, status:c.status, category:c.category}))")
        check('도면 핀 저장(위치 %·planId·접수)', len(pin) >= 1 and pin[-1]['planId'] == 'builtin-floor' and 30 <= pin[-1]['px'] <= 40 and 25 <= pin[-1]['py'] <= 35 and pin[-1]['status'] == '접수', pin[-1] if pin else None)
        if pin: res['created']['pin'] = pin[-1]['id']
        pins_n = await B.locator('#mapWrap .map-pin').count()
        check('지도 위 핀 표시(기존 샘플 + 새 핀)', pins_n >= 2, pins_n)
        rows = await B.locator('.pin-row').all_inner_texts()
        check('도면 지적 목록에 새 핀', any('101호 앞 복도 벽면' in r for r in rows), rows)
        # 핀 탭 → 상세
        await B.locator('.pin-row', has_text='101호 앞 복도 벽면').click()
        await B.wait_for_selector('.pin-d-title', timeout=8000)
        ptxt = await B.inner_text('.modal-body')
        check('핀 상세: 제목·접수 상태·안내', ('101호 앞 복도 벽면' in ptxt) and ('접수' in ptxt) and ('확인 중' in ptxt))
        await B.click('.modal-x')
        await shot(B, '06-resident-map-pin.png', full=True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 5. 🚗 방문차량 등록 ===', flush=True)
        await B.click('#tabbar [data-act="go"][data-route="cars"]')
        await B.wait_for_selector('#carPlate', timeout=8000)
        await B.fill('#carPlate', '23나 4567')
        await B.click('[data-chip="배달·택배"]')
        await shot(B, '07-resident-cars-form.png')
        await B.click('#btnCarRegister')
        await wait_text(B, '23나 4567', 10000)
        car = await B.evaluate("() => window.__APTON.visitors.filter(v => v.plate.includes('23나')).map(v => ({id:v.id, status:v.status, date:v.date, unitKey:v.unitKey, purpose:v.purpose}))")
        check('방문차량 등록(예약·오늘·내 세대)', len(car) >= 1 and car[-1]['status'] == '예약' and car[-1]['unitKey'] == '101-1203' and car[-1]['purpose'] == '배달·택배', car[-1] if car else None)
        if car: res['created']['car'] = car[-1]['id']
        await shot(B, '08-resident-cars.png', full=True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 6. 🗳 입주민 투표 ===', flush=True)
        await B.click('#tabbar [data-act="go"][data-route="polls"]')
        await B.wait_for_selector('.poll-card', timeout=10000)
        before = await B.evaluate("() => window.__APTON.votes.filter(v => v.pollId === 'sample-poll-led').length")
        await B.click('[data-act="poll-choose"][data-poll="sample-poll-led"][data-opt="o1"]')
        await B.wait_for_timeout(200)
        await B.click('[data-act="poll-vote"][data-poll="sample-poll-led"]')
        await B.wait_for_function("() => window.__APTON.votes.some(v => v.pollId === 'sample-poll-led' && v.unitKey === '101-1203')", timeout=12000)
        await wait_text(B, '투표 완료', 8000)
        after = await B.evaluate("() => window.__APTON.votes.filter(v => v.pollId === 'sample-poll-led').length")
        check('1세대 1표 투표 저장(집계 +1)', after == before + 1, f'{before} → {after}')
        barw = await B.evaluate("() => { const el = document.querySelector('[data-poll=\"sample-poll-led\"] .opt.is-mine .opt-bar i'); return el ? el.style.width : ''; }")
        check('실시간 막대그래프(내 선택 강조)', ('%' in barw), barw)
        ptxt2 = await B.inner_text('#view')
        check('마감된 투표 표시', '마감된 투표' in ptxt2 and '전기차 충전기' in ptxt2)
        await shot(B, '09-resident-polls.png', full=True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 7. 🔨 인테리어 공사 신고 ===', flush=True)
        await B.click('#tabbar [data-act="go"][data-route="complaints"]')
        await B.click('[data-act="comp-tab"][data-tab="reno"]')
        await B.wait_for_selector('#btnRenoNew', timeout=8000)
        await B.click('#btnRenoNew')
        await B.wait_for_selector('#renoStart', timeout=8000)
        await B.click('[data-chip="철거·소음 큰 공사"]')
        await B.fill('#renoDetail', '거실 도배 및 주방 싱크대 교체')
        await B.fill('#renoContact', '010-9876-5432')
        await B.fill('#renoMsg', '3일간 소음이 있을 수 있습니다. 양해 부탁드립니다.')
        await shot(B, '10-resident-reno-form.png')
        await B.click('#btnRenoSubmit')
        await B.wait_for_function("() => !document.querySelector('.modal-ov')", timeout=10000)
        await wait_text(B, '승인 대기', 10000)
        reno = await B.evaluate("() => window.__APTON.renovations.filter(r => r.unitKey === '101-1203').map(r => ({id:r.id, status:r.status, kind:r.kind, workTime:r.workTime}))")
        check('공사 신고 저장(신청·내 세대)', len(reno) >= 1 and reno[-1]['status'] == '신청' and reno[-1]['kind'] == '철거·소음 큰 공사', reno[-1] if reno else None)
        if reno: res['created']['reno'] = reno[-1]['id']
        await shot(B, '11-resident-reno.png', full=True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 8. 관리사무소(A, 1280×900) 인증 → 소장님 한눈에 보기 ===', flush=True)
        await A.goto(BASE + '?c=' + CODE, wait_until='load')
        await A.wait_for_selector('#uDong', timeout=40000)
        check('?c= 초대 링크로 단지 바로 열림(동·호수 단계)', '중흥3구역' in await A.inner_text('#view'))
        await A.wait_for_function("() => window.__APTON && window.__APTON.checks.length >= 8 && window.__APTON.complaints.length >= 3", timeout=20000)
        # 원본 점검 항목 백업(뒷정리 복원용)
        orig_checks = await A.evaluate("() => window.__APTON.checks.map(c => { const o = Object.assign({}, c); delete o.id; return o; })")
        orig_check_ids = await A.evaluate("() => window.__APTON.checks.map(c => c.id)")
        # 로고 5번 탭 → PIN 게이트
        for _ in range(5):
            await A.click('#brandBtn')
        await A.wait_for_selector('#agPin', timeout=8000)
        check('로고 5번 탭 → 관리자 PIN 게이트', await A.locator('#agPin').count() == 1)
        await A.fill('#agPin', '0000'); await A.click('#agSubmit')
        await A.wait_for_selector('#agErr', timeout=8000)
        check('틀린 PIN 거부', 'PIN이 맞지 않아요' in await A.inner_text('#agErr'))
        await shot(A, '12-admin-pin-gate.png')
        await A.fill('#agPin', ADMIN_PIN); await A.click('#agSubmit')
        await A.wait_for_selector('#actionQueue', timeout=15000)
        dash = await A.inner_text('#adminView')
        check('관리자 첫 화면: 「소장님 한눈에 보기」', '소장님 한눈에 보기' in dash)
        kpi = await A.evaluate("() => ({report: document.getElementById('kpiReportN').innerText, minwon: document.getElementById('kpiMinwonN').innerText, reno: document.getElementById('kpiRenoN').innerText, cars: document.getElementById('kpiCarsN').innerText, checks: document.getElementById('kpiChecksN').innerText})")
        check('KPI 5종: 미처리 주민신고 ≥1 / 대기 민원·도면핀 ≥2 / 공사 승인대기 ≥1 / 오늘 방문차량 ≥3 / 시설점검 ≥1',
              int(kpi['report']) >= 1 and int(kpi['minwon']) >= 2 and int(kpi['reno']) >= 1 and int(kpi['cars']) >= 3 and int(kpi['checks']) >= 1, kpi)
        qtxt = await A.inner_text('#actionQueue')
        check('⚡ 지금 바로 처리할 일: 주민신고·공사승인대기·민원 포함', ('층간소음' in qtxt) and ('공사 승인 대기' in qtxt) and ('센서등' in qtxt), qtxt[:120].replace('\n', ' '))
        msum = await A.inner_text('.map-sum')
        check('🗺 도면 핀 현황 요약(도면별 접수·처리중·완료)', ('접수 1 · 처리중 1 · 완료 0' in msum.replace('\n', ' ')) and ('접수 1 · 처리중 0 · 완료 1' in msum.replace('\n', ' ')), msum[:120].replace('\n', ' '))
        await shot(A, '13-admin-dashboard.png', full=True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 9. ⚡ 액션 큐 1탭 처리 + KPI 점프 → 민원·신고 보드 ===', flush=True)
        # 액션 큐에서 층간소음 신고 → 처리중
        qitem = A.locator('#actionQueue .aq-item', has_text='층간소음')
        await qitem.locator('[data-act="adm-comp-status"][data-status="처리중"]').click()
        await A.wait_for_function("() => { const it = [...document.querySelectorAll('#actionQueue .aq-item')].find(x => x.innerText.includes('층간소음')); return it && it.innerText.includes('처리중'); }", timeout=12000)
        check('액션 큐 1탭: 주민신고 접수→처리중', True)
        # KPI 미처리 주민신고 → 필터 점프
        await A.click('#kpiReport')
        await A.wait_for_function("() => window.__APTON.adminTab === 'complaints' && window.__APTON.admCompType === '신고' && window.__APTON.admCompStatus === '미처리'", timeout=8000)
        await A.wait_for_selector('#admCompList .ac-card', timeout=8000)
        cards = await A.locator('#admCompList .ac-card').all_inner_texts()
        check('KPI 점프: 주민신고·미처리 필터로 이동', any('층간소음' in c for c in cards) and all('주민신고' in c for c in cards), len(cards))
        check('주민신고 카드: 익명 표시(동·호수 비공개)', any('익명 신고 (동·호수 비공개)' in c for c in cards))
        card = A.locator('#admCompList .ac-card', has_text='층간소음')
        cid = res['created'].get('report')
        await card.locator(f'#assignee-{cid}').fill('관리팀')
        await card.locator(f'#reply-{cid}').fill('확인했습니다. 해당 세대에 야간 소음 주의 안내문을 전달하겠습니다.')
        await card.locator(f'#save-{cid}').click()
        await wait_text(A, '답변과 메모를 저장했어요', 8000)
        await card.locator('[data-act="adm-comp-status"][data-status="완료"]').click()
        await A.wait_for_function("() => { const c = window.__APTON.complaints.find(x => (x.reportType||'').includes('층간소음')); return c && c.status === '완료'; }", timeout=12000)
        check('민원·신고 보드: 공식 답변 저장 + 완료 처리', True)
        await shot(A, '14-admin-complaints.png', full=True)

        print('  → 입주민(B) 화면에 실시간 반영 확인 ...', flush=True)
        await B.click('#tabbar [data-act="go"][data-route="complaints"]')
        await B.click('[data-act="comp-tab"][data-tab="complaint"]')
        await B.wait_for_function("() => { const t = document.querySelector('#view'); return t && t.innerText.includes('야간 소음 주의 안내문'); }", timeout=15000)
        btxt = await B.inner_text('#view')
        check('실시간 동기화: 입주민 화면에 답변·완료 반영', ('층간소음' in btxt) and ('관리사무소 답변' in btxt) and ('완료' in btxt))
        await shot(B, '15-resident-realtime-reply.png', full=True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 10. 🗺 도면 핀 관제(관리자) → 상태·답변 → 입주민 실시간 ===', flush=True)
        await A.click('[data-act="adm-tab"][data-tab="map"]')
        await A.wait_for_selector('#admMapWrap', timeout=8000)
        await A.click('[data-act="adm-plan-select"][data-plan="builtin-floor"]')
        await A.wait_for_timeout(400)
        ampins = await A.locator('#admMapWrap .map-pin').count()
        check('도면 관제: 평면도 핀 표시(샘플+입주민 핀 ≥2)', ampins >= 2, ampins)
        await A.click('[data-act="adm-map-filter"][data-f="접수"]')
        await A.wait_for_timeout(300)
        a1 = await A.locator('#admMapWrap .map-pin').count()
        check('핀 상태 필터(접수)', a1 == 1, a1)
        await A.click('[data-act="adm-map-filter"][data-f="전체"]')
        await A.wait_for_timeout(300)
        await shot(A, '16-admin-map-pins.png', full=True)
        await A.locator('.pin-row', has_text='101호 앞 복도 벽면').click()
        await A.wait_for_selector('#admPinReply', timeout=8000)
        await A.click('[data-act="adm-pin-status"][data-status="처리중"]')
        await A.wait_for_function("() => { const b = document.querySelector('.modal-body .nd-top .badge'); return b && b.innerText.trim() === '처리중'; }", timeout=12000)
        await A.fill('#admPinReply', '벽면 균열 보수 완료했습니다.')
        await A.click('#btnAdmPinSave')
        await wait_text(A, '답변·메모를 저장했어요', 8000)
        await A.wait_for_function("() => { const c = window.__APTON.complaints.find(x => x.title === '101호 앞 복도 벽면'); return c && (c.reply || '').includes('보수 완료'); }", timeout=12000)
        await A.wait_for_timeout(500)
        await A.click('.modal-x')
        pin_doc = await A.evaluate("() => { const c = window.__APTON.complaints.find(x => x.title === '101호 앞 복도 벽면'); return {status: c.status, reply: c.reply}; }")
        check('핀 관제: 상태 변경(접수→처리중) + 공식 답변', pin_doc['status'] == '처리중' and '보수 완료' in pin_doc['reply'], pin_doc)
        # 입주민 실시간: 핀 상세에 처리중·답변 반영
        await B.click('#tabbar [data-act="go"][data-route="map"]')
        await B.wait_for_selector('#mapWrap', timeout=8000)
        await B.wait_for_function("() => { const p = document.querySelector('#mapWrap .map-pin[aria-label=\"101호 앞 복도 벽면\"]'); return p && p.className.includes('st-prog'); }", timeout=15000)
        check('실시간: 입주민 도면 핀 색깔 처리중(주황)으로 변경', True)
        # 관리자: 완료로 변경
        await A.locator('.pin-row', has_text='101호 앞 복도 벽면').click()
        await A.wait_for_selector('#admPinReply', timeout=8000)
        await A.click('[data-act="adm-pin-status"][data-status="완료"]')
        await A.wait_for_function("() => { const b = document.querySelector('.modal-body .nd-top .badge'); return b && b.innerText.trim() === '완료'; }", timeout=12000)
        await A.wait_for_timeout(400)
        await A.click('.modal-x')
        await B.wait_for_function("() => { const p = document.querySelector('#mapWrap .map-pin[aria-label=\"101호 앞 복도 벽면\"]'); return p && p.className.includes('st-done'); }", timeout=15000)
        await B.locator('.pin-row', has_text='101호 앞 복도 벽면').click()
        await B.wait_for_selector('.pin-d-title', timeout=8000)
        pdtxt = await B.inner_text('.modal-body')
        check('실시간: 입주민 핀 상세에 완료·답변 표시', ('완료' in pdtxt) and ('벽면 균열 보수 완료' in pdtxt))
        await B.click('.modal-x')
        await shot(B, '17-resident-map-live.png', full=True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 11. 🔨 공사 신고 승인·게시 → 입주민 안내 + 승강기 안내문 ===', flush=True)
        await A.click('[data-act="adm-tab"][data-tab="reno"]')
        await A.wait_for_selector('.rn-card', timeout=8000)
        rcard = A.locator('.rn-card', has_text='101동 1203호')
        rid = res['created'].get('reno')
        await rcard.locator(f'#renoNote-{rid}').fill('엘리베이터 보양 확인. 폐기물은 지정 장소에 배출해 주세요.')
        await rcard.locator(f'#renoApprove-{rid}').click()
        await A.wait_for_function("() => { const r = window.__APTON.renovations.find(x => x.unitKey === '101-1203'); return r && r.status === '승인'; }", timeout=12000)
        check('공사 승인·게시 + 관리사무소 안내 메모', True)
        await shot(A, '18-admin-reno.png', full=True)

        await B.click('#tabbar [data-act="go"][data-route="complaints"]')
        await B.click('[data-act="comp-tab"][data-tab="reno"]')
        await B.wait_for_function("() => { const t = document.querySelector('#view'); return t && t.innerText.includes('101동 1203호 인테리어 공사'); }", timeout=15000)
        brtxt = await B.inner_text('#view')
        check('실시간: 입주민 공사 안내에 승인된 공사 게시 + 안내 메모', ('101동 1203호 인테리어 공사' in brtxt) and ('엘리베이터 보양 확인' in brtxt))
        await shot(B, '19-resident-reno-live.png', full=True)
        await B.locator('.rn-mine [data-act="reno-notice"]').click()
        await B.wait_for_selector('.notice-sheet', timeout=8000)
        nt = await B.inner_text('.notice-sheet')
        check('승강기 부착용 안내문: 세대·기간·공사내용·문구', ('인테리어 공사 안내' in nt) and ('101동 1203호' in nt) and ('철거·소음 큰 공사' in nt) and ('양해 부탁드립니다' in nt) and ('2026.' in nt), nt[:80].replace('\n', ' '))
        await shot(B, '20-resident-elevator-notice.png')
        async with B.expect_download(timeout=15000) as dl_info:
            await B.click('#btnRenoPng')
        dl = await dl_info.value
        fname = dl.suggested_filename
        save_p = os.path.join(OUT, '인테리어공사_안내문_101동1203호.png')
        await dl.save_as(save_p)
        res['downloads'].append(save_p)
        check('안내문 이미지(PNG) 저장', ('인테리어공사_안내문' in fname) and os.path.getsize(save_p) > 10000, fname)
        await B.click('.modal-x')

        # ════════════════════════════════════════════════════════════════
        print('\n=== 12. 🔧 시설·안전 정기점검 ===', flush=True)
        await A.click('[data-act="adm-tab"][data-tab="checks"]')
        await A.wait_for_selector('.chk-card', timeout=8000)
        n_checks = await A.locator('.chk-card').count()
        check('점검 항목 8종 기본 제공(승강기·소방·수질·전기·주차장 등)', n_checks >= 8, n_checks)
        summ0 = await A.inner_text('.chk-sum')
        c0 = A.locator('.chk-card').first
        c0id = await c0.get_attribute('data-id')
        await c0.locator('[data-act="adm-check-done"][data-result="완료"]').click()
        await A.wait_for_selector('#chkDate', timeout=8000)
        await A.fill('#chkMemo', '정상 운행 확인')
        await A.click('#btnCheckSave')
        await A.wait_for_function("() => !document.querySelector('.modal-ov')", timeout=10000)
        await A.wait_for_timeout(800)
        chk1 = await A.evaluate("""(id) => { const c = window.__APTON.checks.find(x => x.id === id); const t = new Date(); const p = (n) => String(n).padStart(2, '0'); const today = t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); return {name:c.name, last:c.lastDate, next:c.nextDate, status:c.status, hist:(c.history||[]).length, memo:c.memo, today}; }""", c0id)
        check('점검완료 기록: 최근 점검일=오늘·다음 점검일 자동 계산·이력', chk1['status'] == '완료' and chk1['memo'] == '정상 운행 확인' and chk1['last'] == chk1['today'] and chk1['next'] > chk1['today'] and chk1['hist'] >= 2, chk1)
        c2 = A.locator('.chk-card').nth(1)
        await c2.locator('[data-act="adm-check-done"][data-result="이상"]').click()
        await A.wait_for_selector('#chkDate', timeout=8000)
        await A.fill('#chkMemo', '누수 흔적 확인 — 보수 요청')
        await A.click('#btnCheckSave')
        await A.wait_for_function("() => !document.querySelector('.modal-ov')", timeout=10000)
        await A.wait_for_timeout(800)
        badn = await A.evaluate("() => window.__APTON.checks.filter(c => c.status === '이상').length")
        summ1 = await A.inner_text('.chk-sum')
        check('이상있음 기록 → 점검 요약에 이상 표시', badn >= 1 and ('이상' in summ1), f"bad={badn} {summ1.replace(chr(10),' ')}")
        await shot(A, '21-admin-checks.png', full=True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 13. 📢 공지·일정 관리 → 입주민 실시간 ===', flush=True)
        await A.click('[data-act="adm-tab"][data-tab="notices"]')
        await A.wait_for_selector('#btnNoticeNew', timeout=8000)
        await A.click('#btnNoticeNew')
        await A.wait_for_selector('#noticeTitle', timeout=8000)
        await A.click('[data-chip="소독"]')
        await A.fill('#noticeTitle', '12월 방역소독 안내 (12/23 10:00~16:00)')
        await A.fill('#noticeBody', '12월 23일(화) 10:00~16:00 전 동 공용부 방역소독을 실시합니다. 소독 후 1시간 환기 부탁드립니다.')
        await A.check('#noticePin')
        await shot(A, '22-admin-notice-form.png')
        await A.click('#btnNoticeSave')
        await A.wait_for_function("() => !document.querySelector('.modal-ov')", timeout=10000)
        await wait_text(A, '12월 방역소독 안내 (12/23', 10000)
        nid = await A.evaluate("() => (window.__APTON.notices.find(n => n.title.includes('방역소독 안내 (12/23')) || {}).id || ''")
        if nid: res['created']['notice'] = nid
        check('공지 작성(분류·고정)', bool(nid))

        await B.click('#tabbar [data-act="go"][data-route="home"]')
        await B.wait_for_selector('#noticeList .notice-card', timeout=10000)
        await B.wait_for_function("() => { const f = document.querySelector('#noticeList .notice-card'); return f && f.innerText.includes('방역소독 안내 (12/23'); }", timeout=15000)
        first = await B.locator('#noticeList .notice-card').first.inner_text()
        check('실시간: 입주민 홈 맨 위에 새 고정 공지', ('방역소독' in first) and ('고정' in first), first[:60].replace('\n', ' '))
        await shot(B, '23-resident-home-live-notice.png', full=True)

        # 공지 수정 → 고정 해제 → 삭제
        await A.locator('.notice-adm', has_text='방역소독 안내 (12/23').locator('[data-act="adm-notice-edit"]').click()
        await A.wait_for_selector('#noticeTitle', timeout=8000)
        await A.fill('#noticeTitle', '12월 방역소독 안내 (12/23 10:00~16:00) 최종')
        await A.click('#btnNoticeSave')
        await B.wait_for_function("() => document.body.innerText.includes('방역소독 안내 (12/23 10:00~16:00) 최종')", timeout=15000)
        check('공지 수정 → 입주민 실시간 반영', True)
        await A.locator('.notice-adm', has_text='최종').locator('[data-act="adm-notice-pin"]').click()
        await A.wait_for_timeout(900)
        pinst = await A.evaluate("() => { const n = window.__APTON.notices.find(x => x.title.includes('최종')); return n ? n.pinned : null; }")
        check('공지 고정 해제', pinst is False, pinst)
        await A.locator('.notice-adm', has_text='최종').locator('[data-act="adm-notice-delete"]').click()
        await A.wait_for_selector('[data-act="adm-notice-delete-yes"]', timeout=8000)
        await A.click('[data-act="adm-notice-delete-yes"]')
        await A.wait_for_function("() => window.__APTON.notices.every(n => !n.title.includes('최종'))", timeout=12000)
        check('공지 삭제', True)
        res['created'].pop('notice', None)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 14. 🗳 투표 관리(생성·집계·마감·삭제) ===', flush=True)
        await A.click('[data-act="adm-sub"][data-sub="poll"]')
        await A.wait_for_selector('#btnPollNew', timeout=8000)
        await A.click('#btnPollNew')
        await A.wait_for_selector('#pollTitle', timeout=8000)
        await A.fill('#pollTitle', '12월 입주민 간담회 일정 투표')
        await A.fill('#pollDesc', '간담회를 언제 열까요?')
        opts = A.locator('.poll-opt')
        await opts.nth(0).fill('12/27(토) 오전 10시')
        await opts.nth(1).fill('12/27(토) 오후 7시')
        await A.click('#btnPollSave')
        await A.wait_for_function("() => !document.querySelector('.modal-ov')", timeout=10000)
        await wait_text(A, '12월 입주민 간담회 일정 투표', 10000)
        pid = await A.evaluate("() => (window.__APTON.polls.find(p => p.title.includes('간담회 일정 투표')) || {}).id || ''")
        if pid: res['created']['poll'] = pid
        check('새 투표 만들기(선택지 2개)', bool(pid))

        await B.click('#tabbar [data-act="go"][data-route="polls"]')
        await B.wait_for_function("() => document.body.innerText.includes('12월 입주민 간담회 일정 투표')", timeout=15000)
        await B.click(f'[data-act="poll-choose"][data-poll="{pid}"][data-opt="o1"]')
        await B.wait_for_timeout(200)
        await B.click(f'[data-act="poll-vote"][data-poll="{pid}"]')
        await B.wait_for_function("(pid) => window.__APTON.votes.some(v => v.pollId === pid && v.unitKey === '101-1203')", arg=pid, timeout=12000)
        await wait_text(B, '투표 완료', 8000)
        await A.wait_for_function("(pid) => { const el = document.querySelector(`.poll-adm[data-id=\"${pid}\"]`); return el && el.innerText.includes('1세대 참여') && el.innerText.includes('1표 · 100%'); }", arg=pid, timeout=15000)
        check('투표 집계 실시간 반영(1세대 참여·1표 100%)', True)
        await shot(A, '24-admin-polls.png', full=True)
        # 마감
        await A.locator(f'.poll-adm[data-id="{pid}"] [data-act="adm-poll-close"]').click()
        await A.wait_for_function("(pid) => { const p = window.__APTON.polls.find(x => x.id === pid); return p && p.status === 'closed'; }", arg=pid, timeout=12000)
        await B.wait_for_function("(pid) => { const c = document.querySelector(`.poll-card[data-poll=\"${pid}\"]`); return c && c.innerText.includes('마감된 투표'); }", arg=pid, timeout=15000)
        check('투표 마감 → 입주민 화면 마감 표시', True)
        # 삭제
        await A.locator(f'.poll-adm[data-id="{pid}"] [data-act="adm-poll-delete"]').click()
        await A.wait_for_selector('[data-act="adm-poll-delete-yes"]', timeout=8000)
        await A.click('[data-act="adm-poll-delete-yes"]')
        await A.wait_for_function("(pid) => window.__APTON.polls.every(p => p.id !== pid) && window.__APTON.votes.every(v => v.pollId !== pid)", arg=pid, timeout=15000)
        check('투표 삭제(투표 기록 포함)', True)
        res['created'].pop('poll', None)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 15. 🚗 방문차량 관제(검색·필터·입차·메모) ===', flush=True)
        await A.click('[data-act="adm-tab"][data-tab="cars"]')
        await A.wait_for_selector('#admCarList .ac-card', timeout=8000)
        alln = await A.locator('#admCarList .ac-card').count()
        await A.fill('#admCarSearch', '23나')
        await A.wait_for_timeout(400)
        flt = await A.locator('#admCarList .ac-card').all_inner_texts()
        check('차량번호 검색(23나 → 1건)', len(flt) == 1 and '23나 4567' in flt[0], len(flt))
        await A.fill('#admCarSearch', '101-1203')
        await A.wait_for_timeout(400)
        flt2 = await A.locator('#admCarList .ac-card').all_inner_texts()
        check('동·호수 검색(101-1203)', len(flt2) >= 1 and any('23나 4567' in x for x in flt2), len(flt2))
        await A.fill('#admCarSearch', '')
        await A.wait_for_timeout(300)
        await A.click('[data-act="adm-car-filter"][data-f="오늘"]')
        await A.wait_for_timeout(300)
        todayn = await A.locator('#admCarList .ac-card').count()
        check('오늘 차량 필터', todayn >= 3 and todayn <= alln, f'{todayn}/{alln}')
        await A.click('[data-act="adm-car-filter"][data-f="전체"]')
        await A.wait_for_timeout(300)
        vcard = A.locator('#admCarList .ac-card', has_text='23나 4567')
        await vcard.locator('[data-act="adm-car-status"][data-status="입차"]').click()
        await A.wait_for_function("() => { const v = window.__APTON.visitors.find(x => x.plate.includes('23나')); return v && v.status === '입차'; }", timeout=12000)
        await vcard.locator('[data-act="adm-car-memo"]').click()
        await A.wait_for_selector('#carMemo', timeout=8000)
        await A.fill('#carMemo', '방문 2시간 · 지상 방문객 주차')
        await A.click('#btnCarMemoSave')
        await A.wait_for_function("() => !document.querySelector('.modal-ov')", timeout=10000)
        await A.wait_for_timeout(500)
        check('방문차량 입차 처리 + 메모', True)
        await B.click('#tabbar [data-act="go"][data-route="cars"]')
        await B.wait_for_function("() => { const el = document.querySelector('.car-card'); return document.body.innerText.includes('방문 2시간') && !!document.querySelector('.car-card.st-prog'); }", timeout=15000)
        check('실시간: 입주민 차량 목록에 입차·메모 반영', True)
        await shot(B, '25-resident-car-live.png', full=True)
        await shot(A, '26-admin-cars.png', full=True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 16. 🔑 단지 코드·초대 링크·QR·PIN ===', flush=True)
        await A.click('[data-act="adm-tab"][data-tab="settings"]')
        await A.wait_for_selector('#qrCanvas', timeout=8000)
        await A.wait_for_timeout(300)
        ic = await A.inner_text('#inviteCode'); il = await A.inner_text('#inviteLink')
        check('단지 코드 표시(6자리)', ic.strip() == CODE, ic)
        check('초대 링크 = https://kiyoung762-design.github.io/apt/?c=JH3156', il.strip() == f'https://kiyoung762-design.github.io/apt/?c={CODE}', il)
        qr_ok = await A.evaluate("() => { const cv = document.getElementById('qrCanvas'); if (!cv || !cv.width) return 0; const d = cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; let dark = 0; for (let i=0;i<d.length;i+=4) if (d[i] < 80) dark++; return dark; }")
        check('QR 코드 캔버스 생성', qr_ok > 500, qr_ok)
        await A.click('#btnCopyLink')
        await A.wait_for_timeout(500)
        clip = await A.evaluate('navigator.clipboard.readText()')
        check('초대 링크 복사 → 클립보드 일치', clip == f'https://kiyoung762-design.github.io/apt/?c={CODE}', clip)
        async with A.expect_download(timeout=15000) as dl2_info:
            await A.click('#btnQrSave')
        dl2 = await dl2_info.value
        qr_p = os.path.join(OUT, '단지ON_초대QR_JH3156.png')
        await dl2.save_as(qr_p)
        res['downloads'].append(qr_p)
        check('QR 이미지 저장', ('단지ON_초대QR' in dl2.suggested_filename) and os.path.getsize(qr_p) > 1000, dl2.suggested_filename)
        await shot(A, '27-admin-settings.png', full=True)
        # PIN 변경 → 되돌리기
        h0 = await A.evaluate("() => window.__APTON.adminPinHash")
        await A.fill('#pinCur', ADMIN_PIN); await A.fill('#pinNew', '1801'); await A.fill('#pinNew2', '1801')
        await A.click('#btnPinChange')
        await wait_text(A, '관리자 PIN을 바꿨어요', 10000)
        await A.wait_for_function("(h) => window.__APTON.adminPinHash && window.__APTON.adminPinHash !== h", arg=h0, timeout=12000)
        h1 = await A.evaluate("() => window.__APTON.adminPinHash")
        check('관리자 PIN 변경(해시 갱신)', h1 != h0 and len(h1) == 64, h1[:12])
        await A.fill('#pinCur', '1801'); await A.fill('#pinNew', ADMIN_PIN); await A.fill('#pinNew2', ADMIN_PIN)
        await A.click('#btnPinChange')
        await A.wait_for_function("(h) => window.__APTON.adminPinHash === h", arg=h0, timeout=15000)
        check('관리자 PIN 원래대로 복원(1800)', True)
        # 단지 정보 저장(그대로 저장)
        await A.click('#btnMetaSave')
        await wait_text(A, '단지 정보를 저장했어요', 8000)
        check('단지 정보 저장', True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 17. 새 단지 만들기 모달 확인(생성은 하지 않음) ===', flush=True)
        await A.click('[data-act="adm-tab"][data-tab="dash"]')
        await A.wait_for_timeout(200)
        await A.click('#btnAdminExit')
        await A.wait_for_selector('#uDong', timeout=8000)
        check('관리자 → 입주민 화면 전환 버튼', await A.locator('#uDong').count() == 1)
        await A.click('[data-act="change-complex"]')
        await A.wait_for_selector('[data-act="do-change-complex"]', timeout=8000)
        await A.click('[data-act="do-change-complex"]')
        await A.wait_for_selector('#obCreate', timeout=8000)
        await A.click('#obCreate')
        await A.wait_for_selector('#ccName', timeout=8000)
        check('새 단지 만들기 모달(단지명·세대수·PIN·주소)', await A.locator('#ccUnits').count() == 1 and await A.locator('#ccPin').count() == 1)
        await A.click('.modal-x')

        # ════════════════════════════════════════════════════════════════
        print('\n=== 18. 레이아웃·오류 점검 ===', flush=True)
        for route, name in [('home', '홈'), ('complaints', '민원'), ('map', '도면'), ('cars', '차량'), ('polls', '투표')]:
            await B.click(f'#tabbar [data-act="go"][data-route="{route}"]')
            await B.wait_for_timeout(350)
            ok = await no_overflow(B)
            check(f'모바일 390px 가로 넘침 없음 — {name}', ok)
        # 관리자 각 탭(데스크톱 1280) + 모바일 관리자 한 번
        await A.click('#adminLink')
        await A.wait_for_selector('#agPin', timeout=8000)
        if await A.locator('#agCode').count() > 0:
            await A.fill('#agCode', CODE)
        await A.fill('#agPin', ADMIN_PIN); await A.click('#agSubmit')
        await A.wait_for_selector('#actionQueue', timeout=15000)
        for tab, name in [('dash', '현황'), ('complaints', '민원·신고'), ('map', '도면 관제'), ('reno', '공사'), ('checks', '점검'), ('notices', '공지·투표'), ('cars', '차량'), ('settings', '설정')]:
            await A.click(f'[data-act="adm-tab"][data-tab="{tab}"]')
            await A.wait_for_timeout(300)
            ok = await no_overflow(A)
            check(f'데스크톱 1280px 가로 넘침 없음 — 관리자 {name}', ok)
        await shot(A, '28-admin-desktop-dashboard.png', full=True)
        # 모바일 관리자 화면(반응형)
        await B.click('#adminLink')
        await B.wait_for_selector('#agPin', timeout=8000)
        # B는 이미 로그인 코드가 있으므로 PIN만 물어본다
        await B.fill('#agPin', ADMIN_PIN); await B.click('#agSubmit')
        await B.wait_for_selector('#actionQueue', timeout=15000)
        check('모바일 관리자: 소장님 한눈에 보기 표시', '소장님 한눈에 보기' in await B.inner_text('#adminView'))
        check('모바일 390px 가로 넘침 없음 — 관리자', await no_overflow(B))
        await shot(B, '29-admin-mobile-dashboard.png', full=True)
        await B.click('#btnAdminExit')
        await B.wait_for_timeout(400)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 19. 뒷정리(검증 중 만든 자료 삭제·점검 원복) ===', flush=True)
        # 점검 항목 원복 (관리자 A 페이지의 AptCloud 사용)
        restore = await A.evaluate("""async ([ids, docs]) => {
            let ok = 0;
            for (let i = 0; i < ids.length; i++) {
              try { await window.AptCloud.setDoc('JH3156', 'checks', ids[i], docs[i]); ok++; } catch (e) {}
            }
            return ok;
          }""", [orig_check_ids, orig_checks])
        check('점검 항목 원래대로 복원', restore == len(orig_check_ids), f'{restore}/{len(orig_check_ids)}')
        await A.wait_for_timeout(1200)
        # 만든 문서 삭제
        dels = []
        for k, col in [('report', 'complaints'), ('complaint', 'complaints'), ('pin', 'complaints'), ('reno', 'renovations'), ('car', 'visitors')]:
            if res['created'].get(k):
                dels.append((col, res['created'][k]))
        dels.append(('votes', 'sample-poll-led__101-1203'))
        out = rest_delete_all(dels)
        check('검증 자료 삭제', all(s == 200 for _, _, s in out), out)
        res['cleanup'] = out

        # ── 오류 집계
        check('콘솔·페이지 오류 0건', len(res['errors']) == 0, res['errors'][:5])
        ok_n = sum(1 for c in res['checks'] if c['ok'])
        res['summary'] = {'ok': ok_n, 'total': len(res['checks']), 'errors': len(res['errors'])}
        print(f"\n=== 결과: {ok_n}/{len(res['checks'])} OK · errors {len(res['errors'])} ===", flush=True)
        with open(os.path.join(OUT, 'result.json'), 'w', encoding='utf-8') as f:
            json.dump(res, f, ensure_ascii=False, indent=1)
        await b.close()


if __name__ == '__main__':
    asyncio.run(main())
