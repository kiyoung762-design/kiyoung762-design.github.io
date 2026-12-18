"""에어패스 필터찾기 검수 — 로컬 서버 + Playwright(390×844 · 1280×900) 기능 테스트 + 스크린샷.
실행:  LD_LIBRARY_PATH=/workspace/.sysroot/root/usr/lib/x86_64-linux-gnu python3 tools/verify.py
"""
import asyncio, functools, json, os, re, sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = str(Path(__file__).resolve().parent.parent)
OUT = Path(os.environ.get('VERIFY_OUT') or '/workspace/downloads/airpass-filter')
PORT = int(os.environ.get('VERIFY_PORT') or 8141)
URL = os.environ.get('VERIFY_URL') or f'http://127.0.0.1:{PORT}/'
if os.environ.get('VERIFY_URL'):
    OUT = Path('/workspace/downloads/airpass-filter/live')
OUT.mkdir(parents=True, exist_ok=True)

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


async def shot(page, name):
    try:
        await page.evaluate("(() => { const t=document.getElementById('toastRoot'); if(t) t.innerHTML=''; })()")
    except Exception:
        pass
    await page.wait_for_timeout(320)
    await page.screenshot(path=str(OUT / name))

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
    await page.wait_for_selector('#adStats .ad-stat', timeout=5000)

async def mobile_flow(browser):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                    locale='ko-KR', permissions=['clipboard-read', 'clipboard-write'])
    page = await ctx.new_page()
    errs = []
    wire(page, errs, 'M:')
    await page.goto(URL, wait_until='networkidle')
    await page.wait_for_selector('#homeTabs .area-tab', timeout=8000)

    # 1. 홈
    tabs = await page.eval_on_selector_all('#homeTabs .area-tab', 'els => els.map(e => e.textContent.trim())')
    check('홈: 권역 탭 8개', len(tabs) == 8, tabs)
    check('홈: 데이터 629개 단지', '629' in (await page.inner_text('.hero-meta')), await page.inner_text('.hero-meta'))
    check('홈: 전체 탭 카운트 629', any('전체' in t and '629' in t for t in tabs), tabs[0])
    quick = await page.eval_on_selector_all('.quick-card', 'els => els.map(e => e.textContent.trim())')
    check('홈: 지역별로 찾기 카드', len(quick) >= 6, quick[:3])
    await shot(page, '01-home-mobile.png')

    # 2. 검색
    await page.fill('#homeSearch', '힐스테이트')
    await page.wait_for_timeout(300)
    rc = await page.inner_text('#homeBody .r-count')
    n_search = await page.eval_on_selector_all('#homeBody .ccard', 'els => els.length')
    m = re.search(r'결과\s*([\d,]+)\s*개', rc)
    check('검색: 힐스테이트 결과 있음', n_search > 0 and m and int(m.group(1).replace(',', '')) > 0, rc)
    await shot(page, '02-search-mobile.png')

    # 3. 단지 상세 시트
    first_name = await page.inner_text('#homeBody .ccard .ccard-name')
    await page.click('#homeBody .ccard')
    await page.wait_for_selector('.sheet .cplx-title', timeout=4000)
    title = await page.inner_text('.sheet .cplx-title')
    check('단지 상세: 카드와 같은 단지', title == first_name, title)
    stats = await page.inner_text('.sheet .stat-row')
    check('단지 상세: 규격·대수·지역 스탯 3개', len(await page.query_selector_all('.sheet .stat')) == 3, stats.replace('\n', ' | '))
    comps = await page.eval_on_selector_all('.sheet .comp .comp-name', 'els => els.map(e => e.textContent.trim())')
    check('단지 상세: 호환 필터 3종(프리/헤파/활성탄)', len(comps) == 3 and '프리필터' in comps[0] and '헤파필터' in comps[1], comps)
    opts = await page.query_selector_all('.sheet .opt')
    check('단지 상세: 주문 옵션 6개', len(opts) == 6, len(opts))
    await shot(page, '03-complex-sheet-mobile.png')

    # 4. 옵션 담기
    await page.click('.sheet .opt .opt-add')
    await page.wait_for_timeout(200)
    qv = await page.inner_text('.sheet .opt.is-in .qty b')
    check('담기: 옵션 행이 수량 스텝퍼로 바뀜', qv.strip() == '1', qv)
    badge = await page.inner_text('#cartBadge')
    check('담기: 탭 배지 1', badge.strip() == '1', badge)
    await page.click('.sheet .opt:nth-child(2) .opt-add')  # 프리필터 추가
    await page.wait_for_timeout(200)
    badge = await page.inner_text('#cartBadge')
    check('담기: 두 번째 옵션 배지 2', badge.strip() == '2', badge)
    # 수량 +
    await page.click('.sheet .opt.is-in .qty [data-act="qtyPlus"]')
    await page.wait_for_timeout(150)
    badge = await page.inner_text('#cartBadge')
    check('담기: 수량 + → 배지 3', badge.strip() == '3', badge)
    foot = await page.inner_text('#sheetCartBtn')
    check('단지 상세 하단: 장바구니 버튼 갱신', '3' in foot, foot)

    # 5. 장바구니
    await page.click('#sheetCartBtn')
    await page.wait_for_selector('#view-cart .cart-item', timeout=4000)
    items = await page.query_selector_all('#view-cart .cart-item')
    check('장바구니: 품목 2줄', len(items) == 2, len(items))
    await shot(page, '04-cart-mobile.png')

    # 6. 주문서
    await page.click('#view-cart [data-act="openOrder"]')
    await page.wait_for_selector('#ofPhone', timeout=4000)
    await page.fill('#ofDongho', '105동 1203호')
    await page.fill('#ofName', '김기영')
    await page.fill('#ofPhone', '010-1234-5678')
    await page.fill('#ofNote', '프리필터 먼저 받아보고 싶어요')
    await page.wait_for_timeout(350)
    await shot(page, '05-order-form-mobile.png')
    await page.click('[data-act="submitOrder"]')
    await page.wait_for_selector('.order-id', timeout=4000)
    oid = (await page.inner_text('.order-id')).strip()
    check('주문: 주문번호 생성', bool(re.match(r'^AP-\d{6}-\d{4}$', oid)), oid)
    sms = await page.get_attribute('.done-actions a[href^="sms:"]', 'href')
    tel = await page.get_attribute('.done-actions a[href^="tel:"]', 'href')
    check('주문: 문자 링크에 판매자 번호 01036031800', sms and sms.startswith('sms:01036031800?body='), sms[:60] if sms else None)
    check('주문: 전화 링크 tel:01036031800', tel == 'tel:01036031800', tel)
    prev = await page.inner_text('.order-preview')
    check('주문: 미리보기에 단지·옵션·동호수·연락처', first_name in prev and '기본 1세트' in prev and '105동 1203호' in prev and '010-1234-5678' in prev, prev[:160])
    check('주문: 미리보기에 주문번호', oid in prev)
    await page.wait_for_timeout(400)
    await shot(page, '06-order-done-mobile.png')
    # 복사 버튼
    await page.click('[data-act="copyOrderText"]')
    await page.wait_for_timeout(250)
    toast = await page.inner_text('#toastRoot')
    check('주문: 주문서 복사 토스트', '복사' in toast, toast)
    await page.click('.done-actions [data-act="closeSheet"]')
    await page.wait_for_timeout(200)
    check('주문 후: 장바구니 비움(배지 숨김)', await page.eval_on_selector('#cartBadge', 'e => e.hidden'))

    # 7. 주문내역
    await page.click('#tabbar .tab[data-tab="orders"]')
    await page.wait_for_selector('#view-orders .order-card', timeout=4000)
    otext = await page.inner_text('#view-orders .order-card')
    check('주문내역: 방금 주문 표시', oid in otext and first_name in otext, otext[:80].replace('\n', ' '))
    await shot(page, '07-orders-mobile.png')

    # 8. 모델로 찾기 — 센도리
    await page.click('#tabbar .tab[data-tab="model"]')
    await page.wait_for_selector('#brandChips .chip', timeout=4000)
    brands = await page.eval_on_selector_all('#brandChips .chip', 'els => els.map(e => e.textContent.trim())')
    check('모델: 브랜드 칩에 센도리·정민 포함', '센도리' in brands and '정민' in brands, brands)
    await page.click('#brandChips .chip[data-brand="센도리"]')
    await page.wait_for_timeout(250)
    rows = await page.query_selector_all('.model-row')
    check('모델: 센도리 모델 목록 20개', len(rows) == 20, len(rows))
    sb = await page.inner_text('#modelResult .site-box')
    check('모델: 센도리 기사 확인 지역(순천 신대지구)', '순천 신대지구' in sb and '중흥건설' in sb, sb[:80].replace('\n', ' '))
    await shot(page, '08-model-cendori-list-mobile.png')
    await page.click('.model-row[data-model="V0150HDC-BC"]')
    await page.wait_for_selector('.model-hit', timeout=3000)
    hit = await page.inner_text('.model-hit')
    check('센도리 V0150HDC-BC: 필터 구성 고성능필터(H13)+프리필터', '고성능필터(H13) + 프리필터' in hit, hit[:120].replace('\n', ' '))
    check('센도리: 교체주기 프리 3개월·고성능 6개월', '프리필터 3개월 · 고성능필터 6개월' in hit, hit[:200].replace('\n', ' '))
    check('센도리: 정품 참고가 20,600원~', '20,600원~' in hit and '센도리몰에서 보기' in hit)
    check('센도리: 주문 옵션 5개', len(await page.query_selector_all('.model-hit .opt')) == 5)
    await shot(page, '09-model-cendori-hit-mobile.png')

    # 9. 모델로 찾기 — 정민
    await page.click('#brandChips .chip[data-brand="정민"]')
    await page.wait_for_timeout(250)
    rows = await page.query_selector_all('.model-row')
    check('모델: 정민 모델 목록 7개', len(rows) == 7, len(rows))
    boxes = await page.inner_text('#modelResult')
    check('정민: 참고 시세·주요 시공사 안내', '2~3만 원대' in boxes and '일신건영' in boxes and 'SK' in boxes, boxes[:160].replace('\n', ' '))
    await shot(page, '10-model-jeongmin-list-mobile.png')
    await page.click('.model-row[data-model="PHES-150P-JMBP/2"]')
    await page.wait_for_selector('.model-hit', timeout=3000)
    hit = await page.inner_text('.model-hit')
    check('정민 PHES-150P-JMBP/2: 모델명·시세·실측 안내', 'PHES-150P-JMBP/2' in hit and '호환 세트 2~3만원대' in hit and '실측' in hit, hit[:200].replace('\n', ' '))
    await shot(page, '11-model-jeongmin-hit-mobile.png')
    await page.click('#brandChips .chip[data-brand="하츠"]')
    await page.wait_for_timeout(200)
    await page.click('#brandChips .chip[data-brand=""]')
    await page.wait_for_timeout(200)
    await page.fill('#modelQ', 'HRD-150')
    await page.wait_for_timeout(250)
    hit = await page.inner_text('.model-hit')
    check('모델: 힘펠 HRD-150 → 290×235×25mm', '290×235×25' in hit and '힘펠 HRD-150' in hit, hit[:120].replace('\n', ' '))
    await page.fill('#modelQ', 'V0250HDC')
    await page.wait_for_timeout(250)
    hit = await page.inner_text('#modelResult')
    check('모델: 부분 검색 V0250HDC → V0250HDC-B/-BC', 'V0250HDC-B' in hit and 'V0250HDC-BC' in hit, hit[-160:].replace('\n', ' '))
    await page.fill('#modelQ', 'V0250DWM')
    await page.wait_for_timeout(250)
    hit = await page.inner_text('#modelResult')
    check('모델: 부분 검색 V0250DWM → V0250DWMDC-E', 'V0250DWMDC-E' in hit and '집진필터 + 프리필터' in hit, hit[:160].replace('\n', ' '))
    await page.fill('#modelQ', '존재하지않는모델')
    await page.wait_for_timeout(250)
    miss = await page.inner_text('#modelResult')
    check('모델: 없는 모델 → 문의 버튼', '등록되지 않은 모델' in miss and '이 모델 문의하기' in miss, miss[:100].replace('\n', ' '))
    await page.fill('#modelQ', '')

    # 10. 지역별 나눔
    await page.click('#tabbar .tab[data-tab="home"]')
    await page.wait_for_selector('#homeTabs .area-tab')
    await page.fill('#homeSearch', '')
    await page.wait_for_timeout(250)
    await page.click('#homeTabs .area-tab[data-area="honam"]')
    await page.wait_for_timeout(250)
    rc = await page.inner_text('#homeBody .r-count')
    check('지역: 광주·전남 80개 단지', '80' in rc, rc)
    await page.click('#homeSub .chip[data-sido="광주"]')
    await page.wait_for_timeout(250)
    rc = await page.inner_text('#homeBody .r-count')
    check('지역: 광주 46개 단지', '46' in rc, rc)
    dl = await page.eval_on_selector_all('#homeDistrict option', 'els => els.length')
    check('지역: 세부 지역(구·군) 셀렉트', dl > 1, dl)
    await page.select_option('#homeDistrict', index=1)
    await page.wait_for_timeout(250)
    rc2 = await page.inner_text('#homeBody .r-count')
    check('지역: 세부 지역 선택 시 결과 줄어듦', rc2 != rc, rc2)
    await shot(page, '12-region-mobile.png')
    await page.click('[data-act="resetFront"]')
    await page.wait_for_timeout(200)
    # 검색: 순천 → 에어패스 단지 + 센도리 기사 확인
    await page.fill('#homeSearch', '순천')
    await page.wait_for_timeout(300)
    body = await page.inner_text('#homeBody')
    check('검색: 순천 → 센도리 기사 확인 지역 표시', '순천 신대지구' in body and '기사로 확인된 센도리' in body, body[:150].replace('\n', ' '))
    await shot(page, '12b-search-suncheon-mobile.png')
    await page.click('[data-act="clearQ"]')
    await page.wait_for_timeout(200)

    # 11. 관리자 PIN
    for _ in range(5):
        await page.click('#brandBtn')
        await page.wait_for_timeout(60)
    await page.wait_for_selector('.pin-wrap', timeout=4000)
    await shot(page, '13-pin-mobile.png')
    await pin_enter(page, '1234')
    perr = await page.inner_text('#pinErr')
    check('PIN: 틀린 PIN → 오류 문구', 'PIN이 맞지' in perr, perr)
    await pin_enter(page, '1800')
    await page.wait_for_selector('#adStats .ad-stat', timeout=5000)
    st = await page.inner_text('#adStats')
    check('관리자: 통계 713 / 466,548', '713' in st and '466,548' in st, st[:120].replace('\n', ' '))
    check('관리자: 통계 629 / 432,929', '629' in st and '432,929' in st, st[:200].replace('\n', ' '))
    check('관리자: 연락처 확보 394', '394' in st, st.replace('\n', ' ')[:250])
    cards = await page.query_selector_all('#adGrid .ad-card')
    check('관리자: 첫 목록 30개(더 보기)', len(cards) == 30, len(cards))
    cnt = await page.inner_text('#adCount')
    check('관리자: 목록 카운트 629', '629' in cnt, cnt)
    await shot(page, '14-admin-mobile.png')

    # 12. 관리자 검색 → c294 카드 확인(전화·팩스)
    await page.fill('#adSearch', '포항신문덕')
    await page.wait_for_timeout(300)
    cards = await page.query_selector_all('#adGrid .ad-card')
    check('관리자 검색: 포항신문덕코아루 1건', len(cards) == 1, len(cards))
    card = '#adGrid .ad-card[data-id="c294"]'
    ctext = await page.inner_text(card)
    check('카드: 전화번호 표시 054-292-0600', '054-292-0600' in ctext, ctext.replace('\n', ' ')[:160])
    check('카드: 전화 원터치 tel: 링크', (await page.get_attribute(card + ' a.ad-cbtn.call', 'href')) == 'tel:0542920600')
    check('카드: 전화 복사 버튼', (await page.get_attribute(card + ' [data-copy="054-292-0600"]', 'data-copy')) == '054-292-0600')
    check('카드: 팩스 미등록 + 입력 버튼', '미등록' in ctext and await page.query_selector(card + ' [data-focus="fax"]') is not None)
    await shot(page, '15-admin-card-contact-mobile.png')

    # 13. 상세 → 팩스 입력·저장
    await page.click(card + ' [data-act="openDetail"][data-focus="fax"]')
    await page.wait_for_selector('#dtFax', timeout=4000)
    dtitle = await page.inner_text('.sheet .dt-title')
    check('상세: 단지명', dtitle == '포항신문덕코아루', dtitle)
    check('상세: 전화 입력값', (await page.input_value('#dtPhone')) == '054-292-0600')
    check('상세: 팩스 입력칸 비어 있음', (await page.input_value('#dtFax')) == '')
    await page.fill('#dtFax', '054-292-0601')
    await page.fill('#dtMemo', '3/2 통화 — 담당자 부재, 3/5 오전 재통화')
    await page.wait_for_timeout(400)
    await shot(page, '16-admin-detail-mobile.png')
    await page.click('[data-act="saveDetail"]')
    await page.wait_for_timeout(400)
    toast = await page.inner_text('#toastRoot')
    check('상세: 저장 토스트', '저장했어요' in toast, toast[-60:])
    check('상세: 저장 후 팩스 유지', (await page.input_value('#dtFax')) == '054-292-0601')
    check('상세: 전화 tel 링크 유지', (await page.get_attribute('#dtCall', 'href')) == 'tel:0542920600')
    # 상태 변경
    await page.click('#dtSeg [data-st="called"]')
    await page.wait_for_timeout(300)
    on = await page.eval_on_selector('#dtSeg .seg-btn.is-on', 'e => e.dataset.st')
    check('상세: 상태 전화완료 저장', on == 'called', on)
    # 제안 멘트 복사
    await page.click('[data-act="copyScript"]')
    await page.wait_for_timeout(300)
    toast = await page.inner_text('#toastRoot')
    check('상세: 제안 멘트 복사 토스트', '제안 멘트' in toast, toast[-80:])
    await page.click('.sheet [data-act="closeSheet"]')
    await page.wait_for_timeout(300)
    ctext = await page.inner_text(card)
    check('카드: 팩스 054-292-0601 표시 + 복사 버튼', '054-292-0601' in ctext and await page.query_selector(card + ' [data-copy="054-292-0601"]') is not None, ctext.replace('\n', ' ')[:200])
    check('카드: 상태 배지 전화완료', '전화완료' in ctext)
    check('카드: 메모 표시', '3/2 통화' in ctext)
    await shot(page, '17-admin-card-after-edit-mobile.png')

    # 14. 필터·정렬
    await page.click('[data-act="adClearQ"]')
    await page.wait_for_timeout(250)
    await page.click('#adToggles [data-key="noPhone"]')
    await page.wait_for_timeout(250)
    cnt = await page.inner_text('#adCount')
    check('관리자 필터: 전화번호 미등록 235', '235' in cnt, cnt)
    await page.click('#adToggles [data-key="noPhone"]')
    await page.wait_for_timeout(200)
    await page.click('#adToggles [data-key="edited"]')
    await page.wait_for_timeout(250)
    cnt = await page.inner_text('#adCount')
    check('관리자 필터: 내가 수정한 단지만 1', '총 629개 중 1개' in cnt.replace(' ', ' ') or ' 1개' in cnt or '1</b>' in cnt, cnt)
    await page.click('#adToggles [data-key="edited"]')
    await page.wait_for_timeout(200)
    await page.select_option('#adStatus', 'called')
    await page.wait_for_timeout(250)
    cnt = await page.inner_text('#adCount')
    check('관리자 필터: 상태 전화완료 1건', '중 1개' in cnt, cnt)
    await page.select_option('#adStatus', 'all')
    await page.select_option('#adSpec', '200CMH')
    await page.wait_for_timeout(250)
    cnt = await page.inner_text('#adCount')
    check('관리자 필터: 규격 200CMH 107건(150·200CMH 합짐 단지 포함)', '107' in cnt, cnt)
    await page.select_option('#adSpec', 'all')
    await page.select_option('#adSort', 'no')
    await page.wait_for_timeout(250)
    first_id = await page.get_attribute('#adGrid .ad-card', 'data-id')
    check('관리자 정렬: 번호 순 첫 카드 c1', first_id == 'c1', first_id)
    await page.select_option('#adSort', 'qty')
    await page.wait_for_timeout(200)

    # 관리자 지역 탭
    await page.click('#adTabs .area-tab[data-area="honam"]')
    await page.wait_for_timeout(250)
    cnt = await page.inner_text('#adCount')
    check('관리자 지역: 광주·전남 80개', '80' in cnt, cnt)
    await page.click('#adSido .chip[data-sido="광주"]')
    await page.wait_for_timeout(250)
    cnt = await page.inner_text('#adCount')
    check('관리자 지역: 광주 46개', '46' in cnt, cnt)
    await page.click('#adTabs .area-tab[data-area="all"]')
    await page.wait_for_timeout(200)

    # 15. 설정: 판매자 전화번호 변경 → 앞단 즉시 반영
    await page.click('[data-act="openSettings"]')
    await page.wait_for_selector('#setPhone', timeout=4000)
    check('설정: 기본 판매자 번호 010-3603-1800', (await page.input_value('#setPhone')) == '010-3603-1800', await page.input_value('#setPhone'))
    check('설정: 구글 로그인 버튼 영역 존재', await page.query_selector('#pklSlot #pklAuth') is not None)
    await page.wait_for_timeout(400)
    await shot(page, '18-admin-settings-mobile.png')
    await page.fill('#setPhone', '010-9999-8888')
    await page.click('.sheet-foot [data-act="saveSettings"]')
    await page.wait_for_timeout(300)
    toast = await page.inner_text('#toastRoot')
    check('설정: 저장 토스트', '저장했어요' in toast, toast[-80:])
    await page.click('.sheet [data-act="closeSheet"]')
    await page.wait_for_timeout(200)
    await page.click('[data-act="exitAdmin"]')
    await page.wait_for_timeout(400)
    foot_ph = await page.inner_text('#frontFoot .fc-phone')
    foot_href = await page.get_attribute('#frontFoot .fc-phone', 'href')
    check('앞단 반영: 푸터 전화번호 010-9999-8888', '010-9999-8888' in foot_ph and foot_href == 'tel:01099998888', foot_ph + ' / ' + str(foot_href))
    await page.fill('#homeSearch', '포항신문덕')
    await page.wait_for_timeout(300)
    await page.click('#homeBody .ccard')
    await page.wait_for_selector('.sheet .cplx-title', timeout=4000)
    t_href = await page.get_attribute('.sheet-foot a.btn-mint', 'href')
    check('앞단 반영: 단지 상세 전화 문의 링크 새 번호', t_href == 'tel:01099998888', t_href)
    # 옵션 담고 주문서에도 새 번호 반영
    await page.click('.sheet .opt .opt-add')
    await page.wait_for_timeout(150)
    await page.click('#sheetCartBtn')
    await page.wait_for_selector('#view-cart [data-act="openOrder"]', timeout=3000)
    await page.click('#view-cart [data-act="openOrder"]')
    await page.wait_for_selector('#ofPhone', timeout=3000)
    form_txt = await page.inner_text('.sheet-body')
    check('앞단 반영: 주문서 판매자 번호 새 번호', '010-9999-8888' in form_txt, form_txt[-120:].replace('\n', ' '))
    await page.click('.sheet [data-act="closeSheet"]')
    await page.wait_for_timeout(150)

    # 16. 설정 복구 + PIN 변경 테스트
    await open_admin(page)
    await page.click('[data-act="openSettings"]')
    await page.wait_for_selector('#setPhone', timeout=3000)
    await page.fill('#setPhone', '010-3603-1800')
    await page.click('.sheet-foot [data-act="saveSettings"]')
    await page.wait_for_timeout(200)
    await page.fill('#setPin', '1234')
    await page.click('[data-act="savePin"]')
    await page.wait_for_timeout(250)
    await page.click('.sheet [data-act="closeSheet"]')
    await page.wait_for_timeout(200)
    await page.click('[data-act="exitAdmin"]')
    await page.wait_for_timeout(300)
    for _ in range(5):
        await page.click('#brandBtn'); await page.wait_for_timeout(50)
    await page.wait_for_selector('.pin-wrap', timeout=3000)
    await pin_enter(page, '1234')
    await page.wait_for_selector('#adStats .ad-stat', timeout=4000)
    check('PIN 변경: 새 PIN 1234로 진입', True)
    await page.click('[data-act="openSettings"]')
    await page.wait_for_selector('#setPin', timeout=3000)
    await page.fill('#setPin', '1800')
    await page.click('[data-act="savePin"]')
    await page.wait_for_timeout(200)
    await page.click('.sheet [data-act="closeSheet"]')
    await page.wait_for_timeout(150)
    await page.click('[data-act="exitAdmin"]')
    await page.wait_for_timeout(300)

    # 17. 새로고침 후 저장 유지(localStorage)
    await page.reload(wait_until='networkidle')
    await page.wait_for_selector('#homeTabs .area-tab', timeout=6000)
    await open_admin(page)
    await page.fill('#adSearch', '포항신문덕')
    await page.wait_for_timeout(300)
    ctext = await page.inner_text('#adGrid .ad-card[data-id="c294"]')
    check('새로고침 후: 팩스·상태·메모 유지', '054-292-0601' in ctext and '전화완료' in ctext and '3/2 통화' in ctext, ctext.replace('\n', ' ')[:120])
    await page.click('[data-act="adClearQ"]')
    await page.wait_for_timeout(200)

    # 콘솔 에러
    check('모바일: 콘솔 에러 0', len(errs) == 0, errs[:5])
    await ctx.close()
    return errs

async def desktop_flow(browser):
    ctx = await browser.new_context(viewport={'width': 1280, 'height': 900}, locale='ko-KR')
    page = await ctx.new_page()
    errs = []
    wire(page, errs, 'D:')
    await page.goto(URL, wait_until='networkidle')
    await page.wait_for_selector('#homeTabs .area-tab', timeout=8000)
    await shot(page, '20-desktop-home.png')
    await page.fill('#homeSearch', '세종')
    await page.wait_for_timeout(300)
    check('데스크톱: 검색 결과', len(await page.query_selector_all('#homeBody .ccard')) > 0)
    await shot(page, '21-desktop-search.png')
    await page.click('#homeBody .ccard')
    await page.wait_for_selector('.sheet .cplx-title', timeout=4000)
    box = await page.eval_on_selector('.sheet', 'e => { const r = e.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y)}; }')
    check('데스크톱: 시트가 가운데 모달(폭 ≤ 660)', abs(box['x'] + box['w'] / 2 - 640) < 40 and box['w'] <= 660, box)
    await page.wait_for_timeout(350)
    await shot(page, '22-desktop-sheet.png')
    await page.click('.sheet [data-act="closeSheet"]')
    await page.wait_for_timeout(150)
    # 관리자 (데스크톱)
    await page.click('#adminLink')
    await page.wait_for_selector('.pin-wrap', timeout=3000)
    await pin_enter(page, '1800')
    await page.wait_for_selector('#adStats .ad-stat', timeout=4000)
    cols = await page.eval_on_selector('#adGrid', 'e => getComputedStyle(e).gridTemplateColumns.split(" ").length')
    check('데스크톱: 관리자 카드 2열 그리드', cols == 2, cols)
    await shot(page, '23-desktop-admin.png')
    await page.click('[data-act="openSettings"]')
    await page.wait_for_selector('#setPhone', timeout=3000)
    await page.wait_for_timeout(400)
    await shot(page, '24-desktop-settings.png')
    check('데스크톱: 콘솔 에러 0', len(errs) == 0, errs[:5])
    await ctx.close()
    return errs

async def main():
    if not os.environ.get('VERIFY_URL'):
        serve()
    all_errs = []
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'])
        all_errs += await mobile_flow(browser)
        all_errs += await desktop_flow(browser)
        await browser.close()
    ok = sum(1 for r in RESULTS if r['ok']); bad = len(RESULTS) - ok
    print(f'\n=== 결과: {ok} 통과 / {bad} 실패 (총 {len(RESULTS)}) ===')
    (OUT / 'verify-results.json').write_text(json.dumps({'results': RESULTS, 'errors': all_errs}, ensure_ascii=False, indent=1), encoding='utf-8')
    if bad:
        print('실패 목록:')
        for r in RESULTS:
            if not r['ok']:
                print(' -', r['name'], '|', r['extra'][:200])
        sys.exit(1)

if __name__ == '__main__':
    asyncio.run(main())
