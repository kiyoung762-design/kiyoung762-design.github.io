"""에어패스 v7 검수 — 관리자 지도 마커(Leaflet) · 기사님 배정표 복사 · 에어컨 교체·신규 설치 상담 · 1년 단위 관리.

로컬:  (python3 -m http.server 8145 --directory . &) 후 LD_LIBRARY_PATH=/workspace/.sysroot/root/usr/lib/x86_64-linux-gnu python3 tools/verify_v7.py
라이브: VERIFY_V7_URL=https://kiyoung762-design.github.io/airpass/ ... python3 verify_v7.py
스크린샷: /workspace/downloads/airpass-map/v7-*.png
"""
import asyncio, json, os, sys, time
from pathlib import Path
from playwright.async_api import async_playwright

URL = os.environ.get('VERIFY_V7_URL') or 'http://127.0.0.1:8145/'
if not URL.endswith('/'):
    URL += '/'
OUT = Path(os.environ.get('VERIFY_V7_OUT') or '/workspace/downloads/airpass-map')
OUT.mkdir(parents=True, exist_ok=True)
TAG = os.environ.get('VERIFY_V7_TAG', 'v7-')
RESULTS = []


def check(name, cond, extra=''):
    RESULTS.append({'name': name, 'ok': bool(cond), 'extra': str(extra)[:500]})
    print(('  OK   ' if cond else ' FAIL  ') + name + (('  — ' + str(extra)[:260]) if extra else ''))


def wire(page, errs, tag=''):
    page.on('console', lambda m: errs.append((tag + 'console.' + m.type, m.text)) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errs.append((tag + 'pageerror', str(e))))


async def shot(page, name):
    try:
        await page.evaluate("(() => { const t=document.getElementById('toastRoot'); if(t) t.innerHTML=''; })()")
    except Exception:
        pass
    await page.wait_for_timeout(300)
    await page.screenshot(path=str(OUT / (TAG + name)))


async def open_admin(page):
    for _ in range(5):
        await page.click('#brandBtn')
        await page.wait_for_timeout(60)
    await page.wait_for_selector('.pin-wrap', timeout=5000)
    for ch in '1800':
        await page.click(f'#keypad [data-k="{ch}"]')
        await page.wait_for_timeout(45)
    await page.wait_for_selector('#adStats .ad-stat', timeout=7000)
    await page.wait_for_timeout(250)


async def clip(page):
    try:
        return await page.evaluate('navigator.clipboard.readText()')
    except Exception as e:
        return 'ERR:' + str(e)


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ─────────────────────────── 1) 입주민 ?apt=c444 ─────────────────────────
        print('\n[1] 입주민 전용관 ?apt=c444 — 교체 상담 체크 · 희망일시')
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                        locale='ko-KR', permissions=['clipboard-read', 'clipboard-write'])
        page = await ctx.new_page()
        errs = []
        wire(page, errs, 'A:')
        reqs = []
        page.on('request', lambda r: reqs.append(r.url))
        await page.goto(URL + '?apt=c444', wait_until='networkidle')
        await page.wait_for_selector('label.replace-box', timeout=10000)
        check('전용관 로드 · 교체 상담 체크박스 표시', await page.is_visible('label.replace-box') and await page.evaluate("!!document.getElementById('aptReplace')"))
        check('교체 상담 문구 노출', '노후 에어컨 교체 · 신규 설치' in await page.inner_text('label.replace-box'))
        check('체크 전에는 교체 메모 숨김', await page.is_hidden('#aptReplaceNoteWrap'))
        check('공개 화면에서는 Leaflet 미로드', await page.evaluate('typeof window.L') == 'undefined')
        check('공개 화면에서는 coords.json 미요청', not any('coords.json' in u for u in reqs), [u for u in reqs if 'coords.json' in u])
        await page.click('label.replace-box')
        await page.wait_for_timeout(150)
        check('체크하면 교체 메모 입력칸 표시', await page.is_visible('#aptReplaceNote'))
        check('체크박스 is-on 스타일', await page.evaluate("document.querySelector('label.replace-box').classList.contains('is-on')"))
        await page.fill('#aptReplaceNote', '거실 스탠드 2012년식 교체 희망')
        await page.click('#aptFormMoreBtn')
        await page.wait_for_timeout(120)
        await page.fill('#aptVisitPref', '12/22(일) 오전 10시')
        await page.fill('#aptDongho', '105동 1203호')
        await page.fill('#aptName', '김기영')
        await page.fill('#aptPhone', '010-1234-5678')
        await page.click('[data-act="aptKitPick"][data-kit="plan1y"]')
        await page.wait_for_timeout(200)
        check('1년치 키트 선택 후에도 교체 체크 유지', await page.evaluate("document.getElementById('aptReplace').checked && document.getElementById('aptReplaceNote').value.includes('2012년식')"))
        check('1년치 선택 후 희망일시·전화값 유지', await page.input_value('#aptPhone') == '010-1234-5678' and await page.input_value('#aptVisitPref') == '12/22(일) 오전 10시')
        await page.click('[data-act="aptAcPlus"][data-ac="stand"]')
        await page.wait_for_timeout(120)
        summ = await page.inner_text('#aptCartSum')
        check('신청 요약에 교체 상담·에어컨 세척 표시', ('교체·신규 설치 상담' in summ) and ('스탠드 1대' in summ), summ)
        await page.evaluate("document.querySelector('label.replace-box').scrollIntoView({block:'center'})")
        await page.wait_for_timeout(350)
        await shot(page, 'apt-c444-replace.png')
        await page.click('[data-act="aptCopy"]')
        await page.wait_for_timeout(450)
        txt = await clip(page)
        check('주문서 복사 — 교체 상담 줄', '에어컨 교체·신규 설치 상담: 희망' in txt and '거실 스탠드 2012년식 교체 희망' in txt, txt[:220])
        check('주문서 복사 — 희망일시 줄', '희망일시: 12/22(일) 오전 10시' in txt)
        check('주문서 복사 — 에어컨 세척·동호수', '스탠드 1대' in txt and '동/호수: 105동 1203호' in txt)
        orders = await page.evaluate("JSON.parse(localStorage.getItem('airpass_orders_v1')||'[]')")
        o0 = orders[0] if orders else {}
        check('주문 저장 — replace/replaceNote/visitPref/acClean', o0.get('replace') is True and o0.get('replaceNote') == '거실 스탠드 2012년식 교체 희망' and o0.get('visitPref') == '12/22(일) 오전 10시' and o0.get('acClean', {}).get('stand') == 1, json.dumps(o0, ensure_ascii=False)[:260])
        check('전용관 주문 complexId=c444 · 1년치 정기교체', o0.get('complexId') == 'c444' and any(it.get('type') == 'plan1y' for it in o0.get('items', [])))
        check('A 콘솔/페이지 에러 없음', len(errs) == 0, errs[:4])
        await page.evaluate("localStorage.removeItem('airpass_cart_v1')")  # 다음 일반 주문은 빈 장바구니에서

        # ─────────────────────────── 2) 일반 주문서 — 교체 상담 체크 ──────────────
        print('\n[2] 일반 홈 → 주문서 — 교체 상담 체크 · 희망일시 · 제출')
        errs2 = []
        page2 = await ctx.new_page()
        wire(page2, errs2, 'B:')
        await page2.goto(URL, wait_until='networkidle')
        await page2.wait_for_selector('#homeBody .ccard[data-act="openComplex"]', timeout=10000)
        await page2.click('#homeBody .ccard[data-act="openComplex"]')
        await page2.wait_for_selector('#optList .opt', timeout=5000)
        key = await page2.evaluate("document.querySelector('#optList .opt').dataset.key")
        await page2.click(f'#optList .opt[data-key="{key}"] [data-act="addCart"]')
        await page2.wait_for_timeout(150)
        await page2.click('#sheetCartBtn')
        await page2.wait_for_timeout(300)
        await page2.click('[data-act="openOrder"]')
        await page2.wait_for_selector('label.replace-box', timeout=5000)
        check('일반 주문서에도 교체 상담 체크박스', await page2.is_visible('label.replace-box') and await page2.evaluate("!!document.getElementById('ofReplace')"))
        check('일반 주문서 교체 메모는 숨김 상태', await page2.is_hidden('#ofReplaceNoteWrap'))
        await page2.click('label.replace-box')
        await page2.wait_for_timeout(100)
        check('일반 주문서 — 체크 시 교체 메모 표시', await page2.is_visible('#ofReplaceNote'))
        await page2.fill('#ofReplaceNote', '안방 벽걸이 신규 설치')
        await page2.fill('#ofVisitPref', '평일 오후')
        await page2.fill('#ofPhone', '010-2222-3333')
        await page2.fill('#ofName', '테스터')
        await page2.click('[data-act="submitOrder"]')
        await page2.wait_for_selector('.done-wrap', timeout=5000)
        prev = await page2.inner_text('.order-preview')
        check('주문 완료 미리보기에 교체 상담·희망일시', '🔧 에어컨 교체·신규 설치 상담: 희망 (안방 벽걸이 신규 설치)' in prev and '희망일시: 평일 오후' in prev, prev[:240])
        orders2 = await page2.evaluate("JSON.parse(localStorage.getItem('airpass_orders_v1')||'[]')")
        o1 = orders2[0] if orders2 else {}
        check('일반 주문 저장 — replace/visitPref', o1.get('replace') is True and o1.get('replaceNote') == '안방 벽걸이 신규 설치' and o1.get('visitPref') == '평일 오후', json.dumps(o1, ensure_ascii=False)[:200])
        check('B 콘솔/페이지 에러 없음', len(errs2) == 0, errs2[:4])

        # ─────────────────────────── 3) 관리자 — 목록 · 1년 단위 관리 ─────────────
        print('\n[3] 관리자 PIN 1800 — 화면 전환 탭 · 1년 단위 관리')
        errs3 = []
        page3 = await ctx.new_page()
        wire(page3, errs3, 'C:')
        reqs3 = []
        page3.on('request', lambda r: reqs3.append(r.url))
        await page3.goto(URL, wait_until='networkidle')
        await page3.wait_for_selector('#homeTabs .area-tab', timeout=10000)
        await open_admin(page3)
        tabs = await page3.inner_text('#adViewTabs')
        check('관리자 화면 전환 탭 3개(목록·지도 마커·주문·배정)', ('목록' in tabs) and ('지도 마커' in tabs) and ('주문·배정' in tabs), tabs)
        check('관리자 진입만으로는 Leaflet/좌표 미요청', (await page3.evaluate('typeof window.L') == 'undefined') and not any('coords.json' in u for u in reqs3))
        # 첫 카드 상세 → 상태 계약완료 + 1년 관리 켜고 저장
        await page3.click('#adGrid .ad-card')
        await page3.wait_for_selector('#dtAnnualBtn', timeout=5000)
        cid = await page3.evaluate("document.querySelector('#adGrid .ad-card').dataset.id")
        check('상세 시트에 1년 단위 관리 블록', await page3.is_visible('#dtAnnualBtn') and await page3.is_visible('#dtLastVisit'))
        await page3.click('#dtSeg .seg-btn[data-st="contract"]')
        await page3.wait_for_timeout(180)
        await page3.click('#dtAnnualBtn')
        await page3.wait_for_timeout(120)
        lv = await page3.input_value('#dtLastVisit')
        check('1년 관리 토글 시 기준일 오늘 자동 채움', lv == time.strftime('%Y-%m-%d'), lv)
        await page3.select_option('#dtCycle', '3')
        await page3.wait_for_timeout(120)
        next_txt = await page3.inner_text('#dtNextDue')
        check('3개월 주기 다음 예정일 미리보기', '다음 점검·교체 예정일' in next_txt and 'D-' in next_txt, next_txt)
        await page3.click('[data-act="saveDetail"]')
        await page3.wait_for_timeout(350)
        rec = await page3.evaluate(f"JSON.parse(localStorage.getItem('airpass_crm_v1_{cid}')||'{{}}')")
        check('CRM 저장 — annual/lastVisit/cycleMonths/status', rec.get('annual') is True and rec.get('lastVisit') == lv and rec.get('cycleMonths') == 3 and rec.get('status') == 'contract', json.dumps(rec, ensure_ascii=False)[:220])
        check('상세 저장 후에도 1년 관리 토글 켜짐', await page3.evaluate("document.getElementById('dtAnnualBtn').classList.contains('is-on')"))
        await page3.evaluate("document.getElementById('dtAnnualBox').scrollIntoView({block:'center'})")
        await page3.wait_for_timeout(350)
        await shot(page3, 'admin-detail-annual.png')
        await page3.click('[data-act="closeSheet"]')
        await page3.wait_for_timeout(250)
        card = await page3.inner_text(f'#adGrid .ad-card[data-id="{cid}"]')
        check('목록 카드에 🔄 1년 관리 + 다음 예정일', ('1년 관리' in card) and ('다음 점검·교체' in card), card[:200])
        await page3.click('[data-act="toggleAdmin"][data-key="annualOnly"]')
        await page3.wait_for_timeout(250)
        cnt = await page3.inner_text('#adCount')
        check('1년 관리 고객만 필터 — 1개 단지', '1개 단지' in cnt or '1' in cnt.split('개 중')[1][:6], cnt)
        await page3.click('[data-act="toggleAdmin"][data-key="annualOnly"]')
        await page3.wait_for_timeout(200)
        # 검색으로 c444 찾아 이 단지 접수 주문 확인
        await page3.fill('#adSearch', '중흥3구역')
        await page3.wait_for_timeout(350)
        cards = await page3.evaluate("Array.from(document.querySelectorAll('#adGrid .ad-card')).map(x => x.dataset.id)")
        check('관리자 검색 — 중흥3구역 c444 포함', 'c444' in cards, cards[:5])
        await page3.click('#adGrid .ad-card[data-id="c444"]')
        await page3.wait_for_selector('.dt-ord', timeout=5000)
        dt = await page3.inner_text('.dt-orders')
        check('단지 상세에 이 단지 접수 주문 + 교체 상담 표시', ('접수 주문' in await page3.inner_text('.sheet-body')) and ('교체·신규 상담' in dt) and ('105동 1203호' in dt), dt[:220])
        await shot(page3, 'admin-detail-orders.png')
        await page3.click('[data-act="closeSheet"]')
        await page3.wait_for_timeout(200)
        await page3.click('[data-act="adClearQ"]')
        await page3.wait_for_timeout(250)

        # ─────────────────────────── 4) 관리자 지도 마커 ──────────────────────────
        print('\n[4] 관리자 지도 마커 (Leaflet) — 상태 색상 · 근사 토글 · 마커 클릭')
        await page3.click('[data-act="setAdminView"][data-view="map"]')
        await page3.wait_for_selector('#adMap.leaflet-container', timeout=8000)
        await page3.wait_for_function("document.querySelectorAll('.ap-pin-wrap, .ap-cluster-wrap').length > 0", timeout=8000)
        await page3.wait_for_timeout(600)
        info = await page3.inner_text('#adMapInfo')
        check('지도에 621개 단지 (확정 425·근사 196·좌표없음 8)', ('621개 단지' in info) and ('확정 좌표 425' in info) and ('근사 196' in info) and ('좌표 없음 8' in info), info)
        check('지도 로드 시 leaflet.js·coords.json 요청', any('leaflet.js' in u for u in reqs3) and any('coords.json' in u for u in reqs3))
        legend = await page3.inner_text('#adMapLegend')
        check('범례에 상태 5종 + 전체', all(x in legend for x in ['전체', '미접촉', '전화완료', '제안서발송', '샘플전달', '계약완료']), legend.replace('\n', ' ')[:200])
        n_all = await page3.evaluate("({p:document.querySelectorAll('.ap-pin-wrap').length, c:document.querySelectorAll('.ap-cluster-wrap').length})")
        check('마커/클러스터 렌더', (n_all['p'] + n_all['c']) > 0, n_all)
        await page3.evaluate("(() => { const el=document.getElementById('adViewTabs'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 64); })()")
        await page3.wait_for_timeout(450)
        await shot(page3, 'admin-map-mobile.png')
        # 근사 토글
        await page3.click('#adMapApproxBtn')
        await page3.wait_for_timeout(500)
        info2 = await page3.inner_text('#adMapInfo')
        check('근사 위치 토글 OFF → 근사 0개·확정 425개', ('지도에 425개 단지' in info2) and ('근사 0' in info2), info2)
        await page3.click('#adMapApproxBtn')
        await page3.wait_for_timeout(500)
        info3 = await page3.inner_text('#adMapInfo')
        check('근사 위치 토글 ON 복귀', '621개 단지' in info3, info3)
        # 계약완료 상태만 → 마커 1개 · 클릭하면 영업 카드
        await page3.click('#adMapLegend [data-act="mapStatus"][data-st="contract"]')
        await page3.wait_for_timeout(700)
        info4 = await page3.inner_text('#adMapInfo')
        pins = await page3.evaluate("document.querySelectorAll('.ap-pin-wrap').length")
        check('상태 필터(계약완료) → 지도 1개 단지 · 단일 핀', ('1개 단지' in info4) and pins >= 1, info4 + ' pins=' + str(pins))
        cls = await page3.evaluate("(document.querySelector('.ap-pin')||{}).className || ''")
        check('계약완료 핀은 초록(pin-contract) 색상', 'pin-contract' in cls, cls)
        await page3.click('.ap-pin-wrap')
        await page3.wait_for_selector('.dt-title', timeout=5000)
        dtt = await page3.inner_text('.sheet-body')
        check('마커 클릭 → 단지 영업 카드 열림', ('영업 상태' in dtt) and ('전용 앱 링크 복사' in dtt) and ('전용 앱 열기' in dtt), dtt[:140].replace('\n', ' '))
        await shot(page3, 'admin-map-detail.png')
        await page3.click('[data-act="closeSheet"]')
        await page3.wait_for_timeout(250)
        check('마커 클릭한 핀 강조(is-sel)', await page3.evaluate("!!document.querySelector('.ap-pin-wrap.is-sel')"))
        await page3.click('#adMapLegend [data-act="mapStatus"][data-st="all"]')
        await page3.wait_for_timeout(600)

        # ─────────────────────────── 5) 주문·배정 · 기사님 배정표 복사 ─────────────
        print('\n[5] 주문·배정 — 방문일시 확정 · 기사님 배정표 복사')
        await page3.click('[data-act="setAdminView"][data-view="orders"]')
        await page3.wait_for_selector('.ord-card', timeout=5000)
        cards_txt = await page3.inner_text('#adOrdersWrap')
        check('주문·배정 탭 — 접수 2건 표시', ('접수 2건' in cards_txt) and ('배정확정 0건' in cards_txt), cards_txt[:120].replace('\n', ' '))
        check('주문 카드에 교체 상담·메모·희망일시', ('🔧 교체·신규 상담' in cards_txt) and ('거실 스탠드 2012년식 교체 희망' in cards_txt) and ('희망일시: 12/22(일) 오전 10시' in cards_txt))
        # 확정 전 복사 → 안내 토스트
        await page3.click('#adAssignCopyBtn')
        await page3.wait_for_timeout(250)
        t0 = await page3.inner_text('#toastRoot')
        check('확정 전 배정표 복사 → 안내 토스트', '확정된 배정이 없어요' in t0, t0[:80])
        # c444 주문 찾기
        oid = await page3.evaluate("(JSON.parse(localStorage.getItem('airpass_orders_v1')||'[]').find(o=>o.complexId==='c444')||{}).id||''")
        check('c444 주문 id 확보', bool(oid), oid)
        await page3.fill(f'#ordVisit-{oid}', '12/22(일) 오전 10시')
        await page3.click(f'[data-act="saveAssign"][data-id="{oid}"]')
        await page3.wait_for_timeout(350)
        t1 = await page3.inner_text('#toastRoot')
        check('배정 확정 토스트', '배정 확정' in t1, t1[:80])
        check('주문 카드 배정확정 배지', '배정확정 1건' in await page3.inner_text('#adOrdersWrap'))
        st = await page3.evaluate(f"(JSON.parse(localStorage.getItem('airpass_orders_v1')||'[]').find(o=>o.id==='{oid}')||{{}}).assign||{{}}")
        check('주문 저장 — assign.confirmed/visitAt', st.get('confirmed') is True and st.get('visitAt') == '12/22(일) 오전 10시', st)
        await shot(page3, 'admin-orders-assign.png')
        await page3.click('#adAssignCopyBtn')
        await page3.wait_for_timeout(500)
        t2 = await page3.inner_text('#toastRoot')
        check('배정표 복사 토스트', '기사님 배정표 1건을 복사했어요' in t2, t2[:100])
        sheet_txt = await clip(page3)
        checks = {
            '헤더': '[에어패스 기사님 배정표' in sheet_txt,
            '단지명': '중흥3구역' in sheet_txt,
            '동·호수': '105동 1203호' in sheet_txt,
            '방문일시': '방문일시: 12/22(일) 오전 10시' in sheet_txt,
            '환기필터(1년치)': '1년치 정기교체' in sheet_txt,
            '에어컨 세척': '에어컨 세척: 스탠드 1대' in sheet_txt,
            '교체 상담': '🔧 에어컨 교체·신규 설치 상담: 희망 (거실 스탠드 2012년식 교체 희망)' in sheet_txt,
            '연락처': '010-1234-5678 (김기영)' in sheet_txt,
        }
        for k, ok in checks.items():
            check('배정표 — ' + k, ok, '' if ok else sheet_txt[:400])
        print('  ─ 배정표 원문 ─\n' + '\n'.join('    ' + ln for ln in sheet_txt.split('\n')[:16]))
        # 확정 해제 → 다시 확정
        await page3.click(f'[data-act="unassign"][data-id="{oid}"]')
        await page3.wait_for_timeout(300)
        check('확정 해제 → 배정확정 0건', '배정확정 0건' in await page3.inner_text('#adOrdersWrap'))
        await page3.fill(f'#ordVisit-{oid}', '12/22(일) 오전 10시')
        await page3.click(f'[data-act="saveAssign"][data-id="{oid}"]')
        await page3.wait_for_timeout(300)
        check('다시 배정 확정 → 1건', '배정확정 1건' in await page3.inner_text('#adOrdersWrap'))
        check('C 콘솔/페이지 에러 없음', len(errs3) == 0, errs3[:5])
        await ctx.close()

        # ─────────────────────────── 6) 데스크톱 지도 스크린샷 ────────────────────
        print('\n[6] 데스크톱(1280×900) 관리자 지도')
        ctxd = await browser.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=1,
                                         locale='ko-KR', permissions=['clipboard-read', 'clipboard-write'])
        pd = await ctxd.new_page()
        errsd = []
        wire(pd, errsd, 'D:')
        await pd.goto(URL, wait_until='networkidle')
        await pd.wait_for_selector('#homeTabs .area-tab', timeout=10000)
        await open_admin(pd)
        await pd.click('[data-act="setAdminView"][data-view="map"]')
        await pd.wait_for_selector('#adMap.leaflet-container', timeout=8000)
        await pd.wait_for_function("document.querySelectorAll('.ap-pin-wrap, .ap-cluster-wrap').length > 0", timeout=8000)
        await pd.wait_for_timeout(900)
        await shot(pd, 'admin-map-desktop.png')
        # 클러스터 클릭 → 확대 확인
        z0 = await pd.evaluate("(() => { const el=document.querySelector('.ap-cluster'); return el ? el.textContent : ''; })()")
        if z0:
            await pd.click('.ap-cluster-wrap')
            await pd.wait_for_timeout(900)
            elems = await pd.evaluate("document.querySelectorAll('.ap-pin-wrap, .ap-cluster-wrap').length")
            check('클러스터 클릭 → 확대 재렌더', elems > 0, 'elems=' + str(elems))
        check('D 콘솔/페이지 에러 없음', len(errsd) == 0, errsd[:4])
        await ctxd.close()
        await browser.close()

    ok = sum(1 for r in RESULTS if r['ok'])
    bad = [r for r in RESULTS if not r['ok']]
    print(f'\n=== {ok}/{len(RESULTS)} OK · FAIL {len(bad)} ===')
    for r in bad:
        print('  FAIL:', r['name'], '—', r['extra'][:300])
    Path(OUT / 'results-v7.json').write_text(json.dumps({'url': URL, 'ok': ok, 'total': len(RESULTS), 'results': RESULTS}, ensure_ascii=False, indent=1))
    sys.exit(0 if not bad else 1)


if __name__ == '__main__':
    asyncio.run(main())
