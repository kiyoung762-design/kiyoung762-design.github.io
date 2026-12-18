"""v3 검수 — 단지별 전용관(?apt=id) · 관리자 전용 앱 링크/QR.
로컬:  LD_LIBRARY_PATH=/workspace/.sysroot/root/usr/lib/x86_64-linux-gnu python3 tools/verify_v3.py
라이브: VERIFY_V3_URL=https://kiyoung762-design.github.io/airpass/ LD_LIBRARY_PATH=... python3 tools/verify_v3.py
스크린샷: /workspace/downloads/airpass-filter/v3-*.png
"""
import asyncio, base64, functools, json, os, re, sys, threading, urllib.parse
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

import numpy as np
import cv2
from playwright.async_api import async_playwright

ROOT = str(Path(__file__).resolve().parent.parent)
OUT = Path(os.environ.get('VERIFY_V3_OUT') or '/workspace/downloads/airpass-filter')
PORT = 8145
BASE = os.environ.get('VERIFY_V3_URL') or f'http://127.0.0.1:{PORT}/'
if not BASE.endswith('/'):
    BASE += '/'
OUT.mkdir(parents=True, exist_ok=True)

SHARE_URL_C444 = 'https://kiyoung762-design.github.io/airpass/?apt=c444'
C444_NAME = '중흥3구역S-1·2 주택재개발 제일풍'
C444_SHORT = '중흥3구역 제일풍'


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    h = functools.partial(Quiet, directory=ROOT)
    srv = ThreadingHTTPServer(('127.0.0.1', PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


RESULTS = []


def check(name, cond, extra=''):
    RESULTS.append({'name': name, 'ok': bool(cond), 'extra': str(extra)[:400]})
    print(('  OK   ' if cond else ' FAIL  ') + name + (('  — ' + str(extra)[:300]) if extra else ''))


def wire(page, errs, tag=''):
    page.on('console', lambda m: errs.append((tag + 'console.' + m.type, m.text)) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errs.append((tag + 'pageerror', str(e))))
    page.on('requestfailed', lambda r: errs.append((tag + 'requestfailed', r.url + ' ' + str(r.failure))))


async def shot(page, name, full=False):
    try:
        await page.evaluate("(() => { const t=document.getElementById('toastRoot'); if(t) t.innerHTML=''; })()")
    except Exception:
        pass
    await page.wait_for_timeout(320)
    await page.screenshot(path=str(OUT / name), full_page=full)


async def no_overflow(page):
    return await page.evaluate("(() => { const d=document.documentElement; return {sw: d.scrollWidth, iw: window.innerWidth, bw: document.body.scrollWidth}; })()")


def decode_qr_bytes(data: bytes):
    arr = np.frombuffer(data, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        return ''
    det = cv2.QRCodeDetector()
    val, _, _ = det.detectAndDecode(img)
    if val:
        return val
    h, w = img.shape[:2]
    for fx in (0.5, 2.0, 3.0):
        big = cv2.resize(img, None, fx=fx, fy=fx, interpolation=cv2.INTER_AREA if fx < 1 else cv2.INTER_NEAREST)
        val, _, _ = det.detectAndDecode(big)
        if val:
            return val
    # 포스터: 가운데 QR 카드 영역만 잘라 재시도
    if h >= 1400 and w >= 1000:
        crop = img[420:1260, 120:960]
        val, _, _ = det.detectAndDecode(crop)
        if not val:
            val, _, _ = det.detectAndDecode(cv2.resize(crop, None, fx=1.5, fy=1.5, interpolation=cv2.INTER_NEAREST))
        if val:
            return val
    return ''


async def pin_enter(page, digits):
    for ch in digits:
        await page.click(f'#keypad [data-k="{ch}"]')
        await page.wait_for_timeout(40)
    await page.wait_for_timeout(450)


async def open_admin(page):
    for _ in range(5):
        await page.click('#brandBtn')
        await page.wait_for_timeout(60)
    await page.wait_for_selector('.pin-wrap', timeout=4000)
    await pin_enter(page, '1800')
    await page.wait_for_selector('#adStats .ad-stat', timeout=6000)


async def apt_flow(browser, errs):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR',
                                    permissions=['clipboard-read', 'clipboard-write'], accept_downloads=True)
    page = await ctx.new_page()
    wire(page, errs, 'APT:')
    await page.goto(BASE + '?apt=c444', wait_until='networkidle')
    await page.wait_for_selector('.apt-hero', timeout=10000)
    await page.wait_for_timeout(300)

    # 1. 압축 단지 헤더
    title = await page.title()
    check('전용관: <title>에 단지명+환기필터·에어컨 세척 전용관', C444_SHORT in title and '환기필터' in title and '에어컨 세척' in title and '전용관' in title, title)
    brand = (await page.inner_text('#brandBtn')).replace('\n', ' | ')
    check('전용관: 상단 브랜드가 단지 전용관으로 변경', C444_SHORT in brand and '전용관' in brand and '입주민 전용' in brand, brand)
    kicker = await page.inner_text('.apt-kicker')
    check('전용관: 히어로 배지 "입주민 전용 · 환기필터·에어컨 세척 공동구매"', '입주민 전용' in kicker and '환기필터' in kicker and '에어컨 세척 공동구매' in kicker, kicker)
    hname = (await page.inner_text('.apt-name')).strip()
    check('전용관: 압축 헤더 단지명(중흥3구역 제일풍)', hname == C444_SHORT, hname)
    facts = (await page.inner_text('.apt-facts')).replace('\n', ' ')
    check('전용관: 헤더 요약 150CMH · 1,566대 · 광주 북구', '150CMH' in facts and '1,566대' in facts and '광주 북구' in facts, facts)
    sub = await page.inner_text('.apt-sub')
    check('전용관: 시공사·에어패스 납품 안내 한 줄', '제일건설' in sub and '에어패스' in sub, sub)
    check('전용관: 전국 단지 검색창 숨김(#homeSearch 없음)', await page.query_selector('#homeSearch') is None)
    check('전용관: 권역 탭·지역 탐색 숨김(#homeTabs 없음)', await page.query_selector('#homeTabs') is None)
    tabhome = (await page.inner_text('#tabbar .tab[data-tab="home"]')).strip()
    check('전용관: 탭 이름 "우리 단지"', tabhome == '우리 단지', tabhome)

    # 2. 초간단 3블록 구조 — 헤더 / 선택 / 주문
    nblocks = len(await page.query_selector_all('#view-home .apt-block'))
    check('초간단: 본문 블록 2개(공동구매 선택 + 주문 정보)', nblocks == 2, nblocks)
    check('초간단: 기술 설명(호환 필터 comp·info-note) 메인에서 숨김', len(await page.query_selector_all('#view-home .comp')) == 0 and len(await page.query_selector_all('#view-home .info-note')) == 0)
    check('초간단: 상세 키트 목록은 기본 접힘(#aptKitDetails hidden)', await page.eval_on_selector('#aptKitDetails', 'e => e.hidden'))
    check('초간단: 이름·요청사항 입력은 기본 접힘(#aptFormMore hidden)', await page.eval_on_selector('#aptFormMore', 'e => e.hidden'))
    ov = await no_overflow(page)
    check('전용관: 가로 넘침 없음(390px)', ov['sw'] <= ov['iw'] and ov['bw'] <= ov['iw'], ov)
    await shot(page, 'v3-apt-c444-mobile.png')
    await shot(page, 'v3-apt-c444-mobile-full.png', full=True)

    # 3. 환기필터 — 1회분 vs 1년치 토글 + −／＋
    kc = await page.eval_on_selector_all('#aptKitPick .kit-card', 'els => els.map(e => e.textContent.trim())')
    check('환기필터: 1회분 / 1년치 카드 2개', len(kc) == 2 and '1회분' in kc[0] and '1년치' in kc[1], kc)
    check('환기필터: 기본 1회분(1세트) 미리 선택', await page.eval_on_selector('#aptKitPick .kit-card[data-kit="set1"]', 'e => e.classList.contains("is-on")') and (await page.inner_text('#aptKitSelQty')).strip() == '1' and (await page.inner_text('#cartBadge')).strip() == '1')
    check('환기필터: 선택 이름 기본 1세트', '기본 1세트' in (await page.inner_text('#aptKitSelName')), await page.inner_text('#aptKitSelName'))
    await page.click('#aptKitPick .kit-card[data-kit="plan1y"]')
    await page.wait_for_timeout(300)
    check('환기필터: 1년치 카드 누르면 1년치 패키지 선택', await page.eval_on_selector('#aptKitPick .kit-card[data-kit="plan1y"]', 'e => e.classList.contains("is-on")') and '1년치 정기교체 (2세트)' in (await page.inner_text('#aptKitSelName')) and (await page.inner_text('#aptKitSelQty')).strip() == '1', await page.inner_text('#aptKitSelName'))
    cart1 = await page.evaluate("JSON.parse(localStorage.getItem('airpass_cart_v1')||'[]')")
    keys1 = [x['key'] for x in cart1]
    check('환기필터: 1년치 선택 시 1회분(set1)은 빠지고 plan1y만', keys1 == ['c:c444:plan1y'], keys1)
    await page.click('#aptKitQtyRow [data-act="aptKitPlus"]')
    await page.wait_for_timeout(200)
    check('환기필터: −／＋ 수량 + → 2', (await page.inner_text('#aptKitSelQty')).strip() == '2' and (await page.inner_text('#cartBadge')).strip() == '2')
    await page.click('#aptKitQtyRow [data-act="aptKitMinus"]')
    await page.wait_for_timeout(200)
    check('환기필터: 수량 − → 1', (await page.inner_text('#aptKitSelQty')).strip() == '1')
    await page.click('#aptKitPick .kit-card[data-kit="set1"]')
    await page.wait_for_timeout(300)
    check('환기필터: 1회분으로 되돌리기', await page.eval_on_selector('#aptKitPick .kit-card[data-kit="set1"]', 'e => e.classList.contains("is-on")') and (await page.inner_text('#aptKitSelName')).strip() == '기본 1세트' and '1회 교체분' in (await page.inner_text('#aptKitSelSub')), await page.inner_text('#aptKitSelSub'))
    cart2 = await page.evaluate("JSON.parse(localStorage.getItem('airpass_cart_v1')||'[]')")
    check('환기필터: 되돌리면 plan1y 빠지고 set1만', [x['key'] for x in cart2] == ['c:c444:set1'], [x['key'] for x in cart2])
    # 다른 구성 보기 (접힌 상세)
    await page.click('#aptKitMoreBtn')
    await page.wait_for_timeout(200)
    check('다른 구성 보기: 펼치면 6개 키트·1회/1년치 그룹', not await page.eval_on_selector('#aptKitDetails', 'e => e.hidden') and len(await page.query_selector_all('#optList .opt')) == 6 and '1회 교체' in (await page.inner_text('#optList')) and '1년치 정기교체' in (await page.inner_text('#optList')))
    check('다른 구성 보기: 1년치 정기교체 행 강조(opt-plan) 2개', len(await page.query_selector_all('#optList .opt.opt-plan')) == 2)
    await page.click('#aptKitMoreBtn')
    await page.wait_for_timeout(150)
    check('다른 구성 보기: 다시 접기', await page.eval_on_selector('#aptKitDetails', 'e => e.hidden'))

    # 4. 에어컨 완전 분해 세척 — 메인 화면 3행 −／＋ 대수
    showcase = await page.inner_text('#acShowApt')
    check('메인 쇼케이스: ❄️ 에어컨 완전 분해 세척 · 공동구매 특가', '❄️' in showcase and '에어컨 완전 분해 세척' in showcase and '공동구매 특가' in showcase, showcase[:100].replace('\n', ' | '))
    acrows = await page.eval_on_selector_all('#acShowApt .ac-row .ac-row-main b', 'els => els.map(e => e.textContent.trim())')
    check('메인 쇼케이스: 벽걸이·스탠드·천장형 시스템 3행', acrows == ['벽걸이 에어컨', '스탠드 에어컨', '천장형 시스템에어컨'], acrows)
    init_counts = await page.eval_on_selector_all('#acShowApt .ac-step-n', 'els => els.map(e => e.textContent.trim())')
    check('메인 쇼케이스: 처음엔 0대 × 3', init_counts == ['0대', '0대', '0대'], init_counts)
    check('메인 쇼케이스: 0대일 때 − 비활성(aria-disabled)', (await page.get_attribute('#acShowApt .ac-row[data-ac="wall"] [data-act="aptAcMinus"]', 'aria-disabled')) == 'true')
    pos = await page.evaluate("(() => { const s=document.getElementById('acShowApt'); const r=s.getBoundingClientRect(); const h=document.querySelector('.apt-hero').getBoundingClientRect(); const o=document.getElementById('aptOrderBlock').getBoundingClientRect(); return {top: Math.round(r.top+window.scrollY), heroBottom: Math.round(h.bottom+window.scrollY), orderTop: Math.round(o.top+window.scrollY), visibleTop: Math.round(r.top)}; })()")
    check('메인 쇼케이스: 헤더 아래·주문 블록 위에 배치', pos['heroBottom'] <= pos['top'] < pos['orderTop'], pos)

    # 대수 스텝 — 벽걸이 2대, 스탠드 1대, 시스템 3대
    await page.click('#acShowApt .ac-row[data-ac="wall"] [data-act="aptAcPlus"]')
    await page.click('#acShowApt .ac-row[data-ac="wall"] [data-act="aptAcPlus"]')
    await page.click('#acShowApt .ac-row[data-ac="stand"] [data-act="aptAcPlus"]')
    for _ in range(3):
        await page.click('#acShowApt .ac-row[data-ac="ceiling"] [data-act="aptAcPlus"]')
    await page.wait_for_timeout(200)
    cnts = await page.eval_on_selector_all('#acShowApt .ac-step-n', 'els => els.map(e => e.textContent.trim())')
    check('에어컨 세척: 벽걸이 2대 · 스탠드 1대 · 시스템 3대', cnts == ['2대', '1대', '3대'], cnts)
    check('에어컨 세척: 선택된 행 강조(is-on 3개)', len(await page.query_selector_all('#acShowApt .ac-row.is-on')) == 3)
    foot = await page.inner_text('#acShowFoot')
    check('에어컨 세척: 선택 요약 "벽걸이 2대, 스탠드 1대, 시스템 3대"', '벽걸이 2대, 스탠드 1대, 시스템 3대' in foot, foot)
    sumtxt = await page.inner_text('#aptCartSum')
    check('주문 요약에 필터+에어컨 세척 대수 표시', '기본 1세트 × 1' in sumtxt and '에어컨 세척 벽걸이 2대, 스탠드 1대, 시스템 3대' in sumtxt, sumtxt.replace('\n', ' / '))
    # − 로 조정: 벽걸이 1대, 시스템 2대
    await page.click('#acShowApt .ac-row[data-ac="wall"] [data-act="aptAcMinus"]')
    await page.click('#acShowApt .ac-row[data-ac="ceiling"] [data-act="aptAcMinus"]')
    await page.wait_for_timeout(200)
    cnts2 = await page.eval_on_selector_all('#acShowApt .ac-step-n', 'els => els.map(e => e.textContent.trim())')
    check('에어컨 세척: − 로 대수 줄이기 (1대·1대·2대)', cnts2 == ['1대', '1대', '2대'], cnts2)

    # 5. 주문 정보 — 동·호수, 연락처 + 문자 신청 버튼
    check('주문 블록: 동·호수·연락처 입력칸 바로 보임', await page.is_visible('#aptDongho') and await page.is_visible('#aptPhone'))
    btn_txt = (await page.inner_text('#aptSmsBtn')).strip()
    check('주문 블록: 주 버튼 "공동구매 신청하기 (문자)"', '공동구매 신청하기 (문자)' in btn_txt, btn_txt)
    sublinks = await page.eval_on_selector_all('.apt-sub-actions .link-btn', 'els => els.map(e => e.textContent.trim())')
    check('주문 블록: 보조 링크 주문서 복사·전화 상담', any('주문서 복사' in x for x in sublinks) and any('전화 상담' in x for x in sublinks) and len(sublinks) == 2, sublinks)
    check('주문 블록: 전화 상담 링크 tel:01036031800', (await page.get_attribute('.apt-sub-actions a.link-btn', 'href')) == 'tel:01036031800')
    href0 = await page.get_attribute('#aptSmsBtn', 'href')
    check('전용관: 신청 버튼이 판매자 010-3603-1800 sms: 링크', bool(href0) and href0.startswith('sms:01036031800?body='), (href0 or '')[:60])

    await page.fill('#aptDongho', '105동 1203호')
    await page.fill('#aptPhone', '010-1234-5678')
    await page.click('#aptFormMoreBtn')
    await page.wait_for_timeout(200)
    check('이름·요청사항: 펼치면 입력칸 보임', await page.is_visible('#aptName') and await page.is_visible('#aptNote'))
    await page.fill('#aptName', '김기영')
    await page.fill('#aptNote', '프리필터 먼저 받아보고 싶어요')
    await page.wait_for_timeout(250)
    href = await page.get_attribute('#aptSmsBtn', 'href')
    body = urllib.parse.unquote(href.split('?body=', 1)[1]) if '?body=' in (href or '') else ''
    check('전용관: 문자 본문에 단지명·기본 1세트×1·150CMH', C444_NAME in body and '기본 1세트 × 1' in body and '150CMH' in body, body[:150].replace('\n', ' / '))
    check('전용관: 문자 본문에 에어컨 세척 대수 줄', '· 에어컨 분해 세척 함께 신청: 벽걸이 1대, 스탠드 1대, 시스템 2대 (방문 시 동시 진행 · 견적 상담)' in body, body.replace('\n', ' / '))
    check('전용관: 문자 본문에 동/호수·연락처·요청사항', '동/호수: 105동 1203호' in body and '연락처: 010-1234-5678' in body and '프리필터 먼저' in body, body[-170:].replace('\n', ' / '))
    await page.locator('#aptOrderBlock').scroll_into_view_if_needed()
    await page.wait_for_timeout(200)
    await shot(page, 'v3-apt-c444-form-mobile.png')

    # 6. 잘못된 연락처 검증
    await page.fill('#aptPhone', '123')
    await page.click('[data-act="aptCopy"]')
    await page.wait_for_timeout(250)
    err_vis = await page.eval_on_selector('#aptPhoneErr', 'e => e.classList.contains("show")')
    check('전용관: 연락처 짧으면 오류 문구 표시', err_vis)
    n_orders0 = await page.evaluate("JSON.parse(localStorage.getItem('airpass_orders_v1')||'[]').length")
    check('전용관: 잘못된 연락처는 주문 저장 안 함', n_orders0 == 0, n_orders0)
    await page.fill('#aptPhone', '010-1234-5678')
    await page.wait_for_timeout(200)
    err_vis2 = await page.eval_on_selector('#aptPhoneErr', 'e => e.classList.contains("show")')
    check('전용관: 연락처 고치면 오류 문구 사라짐', not err_vis2)

    # 7. 주문서 복사 → 저장
    await page.click('[data-act="aptCopy"]')
    await page.wait_for_timeout(350)
    toast = await page.inner_text('#toastRoot')
    check('전용관: 주문서 복사 토스트', '복사했어요' in toast and 'AP-' in toast, toast[-90:])
    clip = await page.evaluate('navigator.clipboard.readText()')
    check('전용관: 클립보드 주문서 내용', '[에어패스 필터 주문]' in clip and C444_NAME in clip and '105동 1203호' in clip and '기본 1세트 × 1' in clip, clip[:120].replace('\n', ' / '))
    check('전용관: 클립보드에 에어컨 세척 대수 줄', '· 에어컨 분해 세척 함께 신청: 벽걸이 1대, 스탠드 1대, 시스템 2대 (방문 시 동시 진행 · 견적 상담)' in clip, clip.replace('\n', ' / ')[:300])
    orders = await page.evaluate("JSON.parse(localStorage.getItem('airpass_orders_v1')||'[]')")
    check('전용관: 주문 1건 저장(단지·동호수·연락처)', len(orders) == 1 and orders[0]['place'] == C444_NAME and orders[0]['dongho'] == '105동 1203호' and orders[0]['phone'] == '010-1234-5678', orders[0] if orders else None)
    check('전용관: 주문에 acClean 대수 {wall:1, stand:1, ceiling:2} 저장', bool(orders) and orders[0].get('acClean') == {'wall': 1, 'stand': 1, 'ceiling': 2}, orders[0].get('acClean') if orders else None)
    check('전용관: 주문번호 형식 AP-YYMMDD-XXXX', bool(orders and re.match(r'^AP-\d{6}-\d{4}$', orders[0]['id'])), orders[0]['id'] if orders else '')
    await page.click('[data-act="aptCopy"]')
    await page.wait_for_timeout(300)
    orders2 = await page.evaluate("JSON.parse(localStorage.getItem('airpass_orders_v1')||'[]')")
    check('전용관: 같은 주문 중복 저장 안 함', len(orders2) == 1, len(orders2))

    # 8. 주문내역 탭
    await page.click('#tabbar .tab[data-tab="orders"]')
    await page.wait_for_selector('#view-orders .order-card', timeout=4000)
    otext = (await page.inner_text('#view-orders .order-card')).replace('\n', ' ')
    check('전용관: 주문내역에 방금 주문 표시', C444_NAME in otext and '105동 1203호' in otext, otext[:120])
    check('전용관: 주문내역에 에어컨 세척 4대 표시', '에어컨 세척 4대' in otext, otext[:170])
    await shot(page, 'v3-apt-c444-orders-mobile.png')
    await page.click('#tabbar .tab[data-tab="home"]')
    await page.wait_for_selector('.apt-hero', timeout=4000)
    check('전용관: 돌아와도 입력값·대수 유지', (await page.input_value('#aptDongho')) == '105동 1203호' and (await page.input_value('#aptPhone')) == '010-1234-5678' and (await page.inner_text('#acShowApt .ac-row[data-ac="stand"] .ac-step-n')).strip() == '1대')

    # 9. 전체 단지 검색으로 보기 (하단 작은 링크)
    linktxt = (await page.inner_text('.apt-all-link')).strip()
    check('전용관: 하단 "전체 단지 검색으로 보기" 링크', '전체 단지 검색으로 보기' in linktxt, linktxt)
    await page.click('[data-act="exitApt"]')
    await page.wait_for_selector('#homeSearch', timeout=4000)
    await page.wait_for_timeout(250)
    tabs = await page.eval_on_selector_all('#homeTabs .area-tab', 'els => els.length')
    check('전용관 해제: 전국 검색·권역 탭 복귀', tabs == 8 and await page.query_selector('#homeSearch') is not None, tabs)
    brand2 = (await page.inner_text('#brandBtn')).replace('\n', ' | ')
    check('전용관 해제: 브랜드·타이틀 원복', '에어패스 필터찾기' in brand2 and '에어패스 필터찾기' in (await page.title()) and 'apt=' not in page.url, brand2 + ' / ' + page.url)
    check('전용관 해제: 탭 이름 "찾기" 복귀', (await page.inner_text('#tabbar .tab[data-tab="home"]')).strip() == '찾기')
    await shot(page, 'v3-home-after-exit-mobile.png')

    # 10. #apt=c444 해시 방식
    page2 = await ctx.new_page()
    wire(page2, errs, 'HASH:')
    await page2.goto(BASE + '#apt=c444', wait_until='networkidle')
    await page2.wait_for_selector('.apt-hero', timeout=8000)
    check('해시 #apt=c444: 전용관 열림', '중흥3구역 제일풍' in (await page2.title()) and (await page2.inner_text('.apt-name')).strip() == C444_SHORT)
    await page2.close()

    # 11. 없는 단지 id → 안내 + 전국 검색
    page3 = await ctx.new_page()
    wire(page3, errs, 'BAD:')
    await page3.goto(BASE + '?apt=zzz999', wait_until='networkidle')
    await page3.wait_for_selector('#homeSearch', timeout=8000)
    note = await page3.inner_text('#aptMissingNote') if await page3.query_selector('#aptMissingNote') else ''
    check('없는 단지: 안내 문구 + 전국 검색 표시', '찾을 수 없어요' in note and await page3.query_selector('.apt-hero') is None, note[:100])
    await page3.close()

    # 12. 다른 단지도 같은 모드로 (c1)
    page4 = await ctx.new_page()
    wire(page4, errs, 'C1:')
    await page4.goto(BASE + '?apt=c1', wait_until='networkidle')
    await page4.wait_for_selector('.apt-hero', timeout=8000)
    facts1 = (await page4.inner_text('.apt-facts')).replace('\n', ' ')
    check('전용관 c1: 태안 남문 코아루 · 150CMH · 430대', (await page4.inner_text('.apt-name')).strip() == '태안 남문 코아루' and '150CMH' in facts1 and '430대' in facts1, facts1)
    await page4.close()
    await ctx.close()


async def regular_flow(browser, errs):
    """일반 홈에도 에어컨 세척 쇼케이스(대수 스텝퍼) + 세척 단독 문의 + 주문서 대수 스텝퍼."""
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR',
                                    permissions=['clipboard-read', 'clipboard-write'])
    page = await ctx.new_page()
    wire(page, errs, 'REG:')
    await page.goto(BASE, wait_until='networkidle')
    await page.wait_for_selector('#homeTabs .area-tab', timeout=8000)
    await page.wait_for_timeout(250)

    # 1) 일반 홈 메인 화면에 에어컨 세척 쇼케이스
    home_ac = await page.inner_text('#acShowHome')
    check('일반 홈: ❄️ 에어컨 완전 분해 세척 · 공동구매 특가 쇼케이스', '❄️' in home_ac and '에어컨 완전 분해 세척' in home_ac and '공동구매 특가' in home_ac, home_ac[:90].replace('\n', ' | '))
    check('일반 홈: 3행 대수 스텝퍼', len(await page.query_selector_all('#acShowHome .ac-row')) == 3 and (await page.eval_on_selector_all('#acShowHome .ac-step-n', 'els => els.map(e => e.textContent.trim())')) == ['0대', '0대', '0대'])
    check('일반 홈: 히어로 메타에 환기필터 · 에어컨 세척 공동구매', '에어컨 세척 공동구매' in (await page.inner_text('.hero-meta')))
    await page.click('#acShowHome .ac-row[data-ac="stand"] [data-act="homeAcPlus"]')
    await page.click('#acShowHome .ac-row[data-ac="ceiling"] [data-act="homeAcPlus"]')
    await page.click('#acShowHome .ac-row[data-ac="ceiling"] [data-act="homeAcPlus"]')
    await page.wait_for_timeout(200)
    ask_txt = (await page.inner_text('#homeAcAskBtn')).strip()
    check('일반 홈: 선택 3대 → 문의 버튼 라벨 갱신', '선택한 에어컨 세척 3대' in ask_txt, ask_txt)
    await shot(page, 'v3-home-ac-showcase-mobile.png')
    await page.click('#homeAcAskBtn')
    await page.wait_for_selector('.sheet .ac-block', timeout=4000)
    sheet_title = (await page.inner_text('.sheet-head h3')).strip()
    check('세척 단독 문의: 시트 제목 "에어컨 세척 문의"', sheet_title == '에어컨 세척 문의', sheet_title)
    oc = await page.eval_on_selector_all('.sheet .ac-row[data-ac-prefix="order"] .ac-step-n', 'els => els.map(e => e.textContent.trim())')
    check('세척 단독 문의: 선택 대수가 시트에 그대로 동기화(0·1·2대)', oc == ['0대', '1대', '2대'], oc)
    await page.click('.sheet .ac-row[data-ac-prefix="order"][data-ac="wall"] [data-act="orderAcPlus"]')
    await page.wait_for_timeout(150)
    check('세척 단독 문의: 시트 안 ＋ 로 벽걸이 1대 추가', (await page.inner_text('.sheet .ac-row[data-ac="wall"] .ac-step-n')).strip() == '1대')
    await page.fill('#ofApt', '중흥3구역 제일풍경채 105동')
    await page.fill('#ofPhone', '010-1234-5678')
    await page.wait_for_timeout(150)
    await page.click('[data-act="submitOrder"]')
    await page.wait_for_selector('.order-id', timeout=4000)
    prev = await page.inner_text('.order-preview')
    check('세척 단독 주문: 미리보기에 대수 줄', '· 에어컨 분해 세척 함께 신청: 벽걸이 1대, 스탠드 1대, 시스템 2대 (방문 시 동시 진행 · 견적 상담)' in prev, prev.replace('\n', ' / ')[:280])
    orders = await page.evaluate("JSON.parse(localStorage.getItem('airpass_orders_v1')||'[]')")
    check('세척 단독 주문: acClean {wall:1, stand:1, ceiling:2} 저장', bool(orders) and orders[0].get('acClean') == {'wall': 1, 'stand': 1, 'ceiling': 2}, orders[0].get('acClean') if orders else None)
    check('세척 단독 주문: 항목 "에어컨 분해 세척 문의 × 3"', '에어컨 분해 세척 문의 × 3' in prev, prev[:100].replace('\n', ' / '))
    await page.click('.done-actions [data-act="closeSheet"]')
    await page.wait_for_timeout(200)

    # 2) 일반 주문서에도 에어컨 세척 대수 스텝퍼
    await page.fill('#homeSearch', '중흥3구역')
    await page.wait_for_timeout(300)
    await page.click('#homeBody .ccard')
    await page.wait_for_selector('.sheet .opt .opt-add', timeout=4000)
    await page.click('.sheet .opt .opt-add')
    await page.wait_for_timeout(150)
    await page.click('#sheetCartBtn')
    await page.wait_for_selector('#view-cart [data-act="openOrder"]', timeout=3000)
    await page.click('#view-cart [data-act="openOrder"]')
    await page.wait_for_selector('#ofPhone', timeout=4000)
    await page.wait_for_timeout(200)
    body = await page.inner_text('.sheet-body')
    check('일반 주문서: 에어컨 세척 대수 스텝퍼 3행', '에어컨 분해 세척 함께 신청' in body and len(await page.query_selector_all('.sheet .ac-row[data-ac-prefix="order"]')) == 3)
    await page.fill('#ofDongho', '105동 1203호')
    await page.click('.sheet .ac-row[data-ac="wall"] [data-act="orderAcPlus"]')
    await page.click('.sheet .ac-row[data-ac="wall"] [data-act="orderAcPlus"]')
    await page.click('.sheet .ac-row[data-ac="stand"] [data-act="orderAcPlus"]')
    await page.wait_for_timeout(150)
    check('일반 주문서: ＋ 토글해도 입력값 유지(재렌더 없음)', (await page.input_value('#ofDongho')) == '105동 1203호')
    await page.fill('#ofPhone', '010-1234-5678')
    await page.wait_for_timeout(150)
    await page.locator('.sheet .ac-block').scroll_into_view_if_needed()
    await shot(page, 'v3-order-form-ac-mobile.png')
    await page.click('[data-act="submitOrder"]')
    await page.wait_for_selector('.order-id', timeout=4000)
    prev = await page.inner_text('.order-preview')
    check('일반 주문: 미리보기에 세척 대수 줄(벽걸이 2대, 스탠드 1대)', '· 에어컨 분해 세척 함께 신청: 벽걸이 2대, 스탠드 1대 (방문 시 동시 진행 · 견적 상담)' in prev, prev.replace('\n', ' / ')[:300])
    orders = await page.evaluate("JSON.parse(localStorage.getItem('airpass_orders_v1')||'[]')")
    check('일반 주문: acClean {wall:2, stand:1, ceiling:0} 저장', bool(orders) and orders[0].get('acClean') == {'wall': 2, 'stand': 1, 'ceiling': 0}, orders[0].get('acClean') if orders else None)
    sms = await page.get_attribute('.done-actions a[href^="sms:"]', 'href')
    smsbody = urllib.parse.unquote(sms.split('?body=', 1)[1]) if sms and '?body=' in sms else ''
    check('일반 주문: 문자 링크 본문에도 세척 줄', '에어컨 분해 세척 함께 신청: 벽걸이 2대, 스탠드 1대' in smsbody, smsbody[:140].replace('\n', ' / '))
    await ctx.close()


async def admin_flow(browser, errs):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR',
                                    permissions=['clipboard-read', 'clipboard-write'], accept_downloads=True)
    page = await ctx.new_page()
    wire(page, errs, 'ADM:')
    await page.goto(BASE, wait_until='networkidle')
    await page.wait_for_selector('#homeTabs .area-tab', timeout=8000)
    await open_admin(page)

    # c444 카드 찾기
    await page.fill('#adSearch', '중흥3구역')
    await page.wait_for_timeout(350)
    card = '#adGrid .ad-card[data-id="c444"]'
    await page.wait_for_selector(card, timeout=4000)
    ctext = await page.inner_text(card)
    check('관리자 카드: 전용 앱 링크 복사·전용 QR 코드 버튼', '전용 앱 링크 복사' in ctext and '전용 QR 코드' in ctext, ctext.replace('\n', ' ')[:160])
    ov = await no_overflow(page)
    check('관리자 카드: 가로 넘침 없음(390px)', ov['sw'] <= ov['iw'] and ov['bw'] <= ov['iw'], ov)
    await page.locator(card).scroll_into_view_if_needed()
    await page.wait_for_timeout(200)
    await shot(page, 'v3-admin-card-share-mobile.png')

    # 1. 링크 복사
    await page.click(card + ' [data-act="copyAptLink"]')
    await page.wait_for_timeout(300)
    clip = await page.evaluate('navigator.clipboard.readText()')
    toast = await page.inner_text('#toastRoot')
    check('관리자 카드: 전용 앱 링크 복사 → 클립보드 URL', clip == SHARE_URL_C444, clip)
    check('관리자 카드: 링크 복사 토스트', '링크를 복사했어요' in toast, toast[-70:])
    check('관리자 카드: 링크 복사 눌러도 상세 시트 안 열림', await page.query_selector('.sheet') is None)

    # 2. QR 모달
    await page.click(card + ' [data-act="openQr"]')
    await page.wait_for_selector('.sheet #qrCanvas', timeout=4000)
    await page.wait_for_timeout(300)
    qrname = (await page.inner_text('.sheet .qr-name')).strip()
    qrurl = (await page.inner_text('#qrUrl')).strip()
    check('QR 모달: 단지명·URL 표시', qrname == C444_NAME and qrurl == SHARE_URL_C444, qrname + ' / ' + qrurl)
    sheet_title = (await page.inner_text('.sheet-head h3')).strip()
    check('QR 모달: 제목 "전용 앱 QR 코드"', sheet_title == '전용 앱 QR 코드', sheet_title)
    cssz = await page.evaluate("(() => { const c=document.getElementById('qrCanvas'); const r=c.getBoundingClientRect(); return {w:Math.round(r.width), h:Math.round(r.height), nw:c.width, nh:c.height}; })()")
    check('QR 모달: 캔버스가 화면에 250px 정사각으로 그려짐', 200 <= cssz['w'] <= 280 and cssz['w'] == cssz['h'] and cssz['nw'] > 300, cssz)
    data_url = await page.evaluate("document.getElementById('qrCanvas').toDataURL('image/png')")
    png = base64.b64decode(data_url.split(',', 1)[1])
    decoded = decode_qr_bytes(png)
    check('QR 모달: QR을 디코드하면 전용 URL과 일치', decoded == SHARE_URL_C444, decoded)
    ov = await no_overflow(page)
    check('QR 모달: 가로 넘침 없음', ov['sw'] <= ov['iw'], ov)
    await shot(page, 'v3-admin-qr-modal-mobile.png')

    # 3. QR 이미지 저장(전단지용 포스터) — 다운로드 + 디코드
    async with page.expect_download(timeout=8000) as dl_info:
        await page.click('[data-act="saveQrPoster"]')
    dl = await dl_info.value
    poster_path = OUT / 'v3-sample-poster-c444.png'
    await dl.save_as(str(poster_path))
    poster = poster_path.read_bytes()
    img = cv2.imdecode(np.frombuffer(poster, np.uint8), cv2.IMREAD_COLOR)
    check('QR 저장: 전단지용 포스터 PNG 다운로드(1080×1440)', img is not None and img.shape[1] == 1080 and img.shape[0] == 1440, (dl.suggested_filename, None if img is None else img.shape))
    d2 = decode_qr_bytes(poster)
    check('QR 저장: 포스터 안 QR도 전용 URL', d2 == SHARE_URL_C444, d2)
    check('QR 저장: 파일명에 단지명·id', dl.suggested_filename.endswith('_c444.png') and '전용QR' in dl.suggested_filename, dl.suggested_filename)
    await page.wait_for_timeout(250)

    # 4. QR만 저장
    async with page.expect_download(timeout=8000) as dl2_info:
        await page.click('[data-act="saveQrOnly"]')
    dl2 = await dl2_info.value
    qr_path = OUT / 'v3-sample-qr-c444.png'
    await dl2.save_as(str(qr_path))
    d3 = decode_qr_bytes(qr_path.read_bytes())
    check('QR 저장: QR만 저장 → 디코드 URL 일치', d3 == SHARE_URL_C444, (dl2.suggested_filename, d3))

    # 5. 모달 안 링크 복사
    await page.click('.sheet [data-act="copyAptLink"]')
    await page.wait_for_timeout(250)
    clip2 = await page.evaluate('navigator.clipboard.readText()')
    check('QR 모달: 링크 복사 버튼', clip2 == SHARE_URL_C444, clip2)
    await page.click('.sheet [data-act="closeSheet"]')
    await page.wait_for_timeout(250)

    # 6. 상세 시트 공유 도구
    await page.click(card + ' .ad-card-name')
    await page.wait_for_selector('.sheet .dt-title', timeout=4000)
    await page.wait_for_timeout(200)
    dtx = await page.inner_text('.sheet-body')
    dt_share = await page.query_selector('.sheet .dt-share')
    open_href = await page.get_attribute('.sheet .dt-share a.ad-sbtn.open', 'href')
    check('상세 시트: 공유 버튼 3종(링크 복사·QR·열기)', dt_share is not None and '전용 앱 링크 복사' in dtx and '전용 QR 코드' in dtx and '전용 앱 열기' in dtx, dtx[:80].replace('\n', ' '))
    check('상세 시트: 전용 앱 열기 링크 href', open_href == SHARE_URL_C444, open_href)
    await shot(page, 'v3-admin-detail-share-mobile.png')
    await page.click('.sheet [data-act="openQr"]')
    await page.wait_for_selector('.sheet #qrCanvas', timeout=4000)
    check('상세 시트에서도 QR 모달 열림', (await page.inner_text('.sheet .qr-name')).strip() == C444_NAME)
    await page.click('.sheet [data-act="closeSheet"]')
    await ctx.close()

    # 7. 데스크톱(1280×900) 관리자 QR 모달
    ctxd = await browser.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=1, locale='ko-KR', accept_downloads=True)
    paged = await ctxd.new_page()
    wire(paged, errs, 'DESK:')
    await paged.goto(BASE, wait_until='networkidle')
    await paged.wait_for_selector('#homeTabs .area-tab', timeout=8000)
    await open_admin(paged)
    await paged.fill('#adSearch', '중흥3구역')
    await paged.wait_for_timeout(350)
    cardd = '#adGrid .ad-card[data-id="c444"]'
    await paged.wait_for_selector(cardd, timeout=4000)
    await shot(paged, 'v3-admin-card-share-desktop.png')
    await paged.click(cardd + ' [data-act="openQr"]')
    await paged.wait_for_selector('.sheet #qrCanvas', timeout=4000)
    await paged.wait_for_timeout(300)
    ovd = await no_overflow(paged)
    check('데스크톱 QR 모달: 가로 넘침 없음', ovd['sw'] <= ovd['iw'], ovd)
    await shot(paged, 'v3-admin-qr-modal-desktop.png')
    await ctxd.close()

    # 8. 데스크톱 전용관
    ctxa = await browser.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=1, locale='ko-KR')
    pagea = await ctxa.new_page()
    wire(pagea, errs, 'APTDESK:')
    await pagea.goto(BASE + '?apt=c444', wait_until='networkidle')
    await pagea.wait_for_selector('.apt-hero', timeout=8000)
    await pagea.wait_for_timeout(250)
    ova = await no_overflow(pagea)
    check('데스크톱 전용관: 가로 넘침 없음', ova['sw'] <= ova['iw'], ova)
    await shot(pagea, 'v3-apt-c444-desktop.png')
    await ctxa.close()


async def main():
    srv = None
    if not os.environ.get('VERIFY_V3_URL'):
        srv = serve()
    print('BASE =', BASE)
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=['--no-sandbox'])
        errs = []
        try:
            await apt_flow(browser, errs)
            await regular_flow(browser, errs)
            await admin_flow(browser, errs)
        finally:
            await browser.close()
    check('콘솔 오류 0건', len(errs) == 0, errs[:6])
    ok = sum(1 for r in RESULTS if r['ok'])
    print('\n=== %d / %d OK ===' % (ok, len(RESULTS)))
    fails = [r for r in RESULTS if not r['ok']]
    for f in fails:
        print('FAIL:', f['name'], '—', f['extra'])
    if srv:
        pass
    sys.exit(0 if ok == len(RESULTS) else 1)


if __name__ == '__main__':
    asyncio.run(main())
