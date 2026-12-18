"""단지ON — 🪪 입주자 코드 신청·승인(모바일 신분증 / 전월세 서류 / 카톡 인증) E2E 검증.

BASE 환경변수로 주소를 바꾼다.
  · 비우면 로컬 http://127.0.0.1:8160/apt/ 를 띄워 검증
  · BASE=https://kiyoung762-design.github.io/apt/ 이면 라이브 검증
결과: /workspace/downloads/apt-app/*.png + verify-verification-result.json

컨텍스트: A = 관리사무소 데스크톱(1280×900) · B = 입주민 모바일(390×844)
시나리오:
  1) 자가(소유주) — 신분증 사진 + 카톡 확인 요청 → 신청
  2) 관리자 대시보드 KPI·액션 큐 → 입주 승인 탭 → 서류 사진 확인 → 승인·코드 발급
  3) 승인 즉시 서류 사진이 Firestore에서 삭제됐는지 REST로 확인
  4) 입주민이 코드를 실시간으로 받아 「이 코드로 바로 입장」
  5) 카톡으로 받은 링크(?c=…&u=…)로 원터치 입장
  6) 전세·월세(세입자) — 사진 없이 제출 차단 → 전월세 확인서 업로드 → 반려
"""
import asyncio, os, json, sys, threading, functools, urllib.request, urllib.error
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = '/workspace/airpass-filter'
OUT = '/workspace/downloads/apt-app'
os.makedirs(OUT, exist_ok=True)
BASE = os.environ.get('BASE', '').strip()
PORT = 8160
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
PROJECT = 'giyeong-apps'
API_KEY = 'AIzaSyCOt6SBU_DNb_3qNi0wrFjXN8BrtZAFRdg'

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


async def wait_text(page, text, timeout=15000):
    await page.wait_for_function("(t) => document.body && document.body.innerText.includes(t)", arg=text, timeout=timeout)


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


def rest_get(kind, doc_id=None):
    tok = _token()
    if kind == 'meta':
        url = f'https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents/apt_complexes/{CODE}?key={API_KEY}'
    else:
        url = f'https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents/apt_complexes/{CODE}/verifications/{doc_id}?key={API_KEY}'
    req = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + tok})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            d = json.loads(r.read())
            return {k: _plain(v) for k, v in d.get('fields', {}).items()}
    except urllib.error.HTTPError as e:
        return {'_error': e.code}


def rest_list_verifications():
    tok = _token()
    url = f'https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents/apt_complexes/{CODE}/verifications?pageSize=100&key={API_KEY}'
    req = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + tok})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            d = json.loads(r.read())
            out = []
            for doc in d.get('documents', []):
                out.append((doc['name'].split('/')[-1], {k: _plain(v) for k, v in doc.get('fields', {}).items()}))
            return out
    except urllib.error.HTTPError:
        return []


def rest_delete(doc_id):
    tok = _token()
    url = f'https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents/apt_complexes/{CODE}/verifications/{doc_id}?key={API_KEY}'
    req = urllib.request.Request(url, method='DELETE', headers={'Authorization': 'Bearer ' + tok})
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


async def rest_set_mode(mode):
    tok = _token()
    url = f'https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents/apt_complexes/{CODE}?key={API_KEY}&updateMask.fieldPaths=verifyMode'
    req = urllib.request.Request(url, data=json.dumps({'fields': {'verifyMode': {'stringValue': mode}}}).encode(),
                                 method='PATCH', headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code


async def main():
    # 발급 방식은 세대별 개별 코드로 고정해 검증한다
    print('  verifyMode=개별 →', await rest_set_mode('개별'), flush=True)
    # 이전 실행이 실패해 남은 테스트 신청 정리(파일럿 단지에만)
    for did, v in rest_list_verifications():
        if v.get('name') in ('김하늘', '이몽룡'):
            print('  stale cleanup', did, v.get('name'), rest_delete(did), flush=True)

    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        b = await pw.chromium.launch(**launch_kwargs())
        ctxA = await b.new_context(viewport={'width': 1280, 'height': 900}, locale='ko-KR', timezone_id='Asia/Seoul')
        ctxB = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                                   locale='ko-KR', timezone_id='Asia/Seoul',
                                   user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
        await ctxA.grant_permissions(['clipboard-read', 'clipboard-write'])
        await ctxB.grant_permissions(['clipboard-read', 'clipboard-write'])
        A = await ctxA.new_page(); B = await ctxB.new_page()
        wire(A, 'A'); wire(B, 'B')

        # ════════════════════════════════════════════════════════════════
        print('\n=== 1. 온보딩: 🪪 입주자 코드 신청 진입 ===', flush=True)
        await B.goto(BASE, wait_until='load')
        await B.wait_for_selector('#obVerify', timeout=25000)
        ob = await B.inner_text('#view')
        check('온보딩: 「입주자 코드 신청」·「내 신청 결과」·「💬 카톡 문의」 버튼',
              ('입주자 코드 신청' in ob) and ('내 신청 결과' in ob) and ('카톡으로 코드 문의' in ob))
        check('온보딩: 기존 단지 코드 입력·체험 버튼 유지', await B.locator('#obCode').count() == 1 and await B.locator('#obPilot').count() == 1)
        await shot(B, '31-onboarding-verify-entry.png', full=True)

        await B.click('#obVerify')
        await B.wait_for_selector('#vfTypes', timeout=15000)
        form = await B.inner_text('#view')
        check('신청 화면: 제목·거주형태 자가/전세·월세 선택',
              ('입주자 코드 신청' in form) and ('자가' in form) and ('전세·월세' in form))
        check('신청 화면: 인증 방법 2종(서류 제출 / 카톡 확인)', ('서류 제출' in form) and ('카톡 확인' in form))
        check('신청 화면: 자가 개인정보 안내(주민등록번호 뒷자리 가리기·즉시 삭제)',
              '주민등록번호 뒷자리는 가리고' in form and '자동 삭제' in form)
        await B.click('#vfPickPilot')
        try:
            await B.wait_for_selector('#vfKnown .vf-known-ok', timeout=20000)
        except Exception:
            pass
        known = await B.inner_text('#vfKnown')
        check('단지 확인: JH3156 → 중흥3구역 제일풍경채', '중흥3구역' in known and '✅' in known, known[:60])

        # 전세·월세 안내 문구 전환 확인 후 자가로 복귀
        await B.click('[data-act="vf-type"][data-t="전세·월세"]')
        await B.wait_for_timeout(250)
        rent_note = await B.inner_text('#vfPrivacy')
        check('전세·월세 선택 시 보증금·주민번호 가리기 안내로 전환', '보증금' in rent_note, rent_note[:80])
        await B.click('[data-act="vf-type"][data-t="자가"]')
        await B.wait_for_timeout(250)

        await B.fill('#vfName', '김하늘')
        await B.fill('#vfDong', '108')
        await B.fill('#vfHo', '704')
        await B.fill('#vfPhone', '010-2345-6789')
        await B.fill('#vfKakao', 'haneul_kakao')
        await shot(B, '32-verify-form-owner.png', full=True)

        # 서류(모바일 신분증) 사진 첨부 — canvas 압축
        img_path = os.path.join(OUT, '인테리어공사_안내문_101동1203호.png')
        if not os.path.exists(img_path):
            img_path = os.path.join(ROOT, 'apt', 'icons', 'icon-512.png')
        await B.set_input_files('#vfFile', img_path)
        await B.wait_for_selector('.vf-preview img', timeout=20000)
        src = await B.get_attribute('.vf-preview img', 'src')
        check('서류 사진 첨부: canvas 압축(data:image/jpeg)', src.startswith('data:image/jpeg;base64,') and len(src) < 900000, len(src))
        await shot(B, '33-verify-photo-attached.png', full=True)

        await B.click('#vfSubmit')
        await B.wait_for_selector('#vfTicketNo', timeout=20000)
        ticket = (await B.inner_text('#vfTicketNo')).strip()
        check('신청 접수: 신청번호 발급', len(ticket) >= 8 and ticket.startswith(CODE), ticket)
        await shot(B, '34-verify-submitted.png')
        await B.click('#vfGoMine')
        await B.wait_for_selector('.vf-mine-card', timeout=15000)
        mine = await B.inner_text('#view')
        check('내 신청 결과: 신청번호·확인 중 표시', (ticket in mine) and ('확인 중' in mine))
        await shot(B, '35-resident-mypage-waiting.png', full=True)

        doc_id = await B.evaluate("() => { const v = window.__APTON.verifications.filter(x => x.ticket === arguments0); return v.length ? v[0].id : ''; }".replace('arguments0', json.dumps(ticket)))
        if not doc_id:
            got = await B.evaluate("() => window.__APTON.verifications.map(v => ({id:v.id, ticket:v.ticket, photo:(v.photo||'').length, type:v.type, name:v.name}))")
            check('신청 문서 식별', False, got)
            raise SystemExit(1)
        res['created']['owner'] = doc_id
        rec = rest_get('v', doc_id)
        check('Firestore 저장: 자가·카톡 ID·서류 사진·상태 대기',
              rec.get('type') == '자가' and bool(rec.get('kakaoId')) and len(str(rec.get('photo', ''))) > 500 and rec.get('status') == '대기',
              {k: (str(v)[:40] if k != 'photo' else 'photo:' + str(len(str(v)))) for k, v in rec.items()})

        # ════════════════════════════════════════════════════════════════
        print('\n=== 2. 관리자: 로그인 → 소장님 한눈에 보기 KPI ===', flush=True)
        await A.goto(BASE, wait_until='load')
        await A.wait_for_selector('#adminLink', timeout=25000)
        await A.click('#adminLink')
        await A.wait_for_selector('#agCode', timeout=10000)
        await A.fill('#agCode', CODE)
        await A.fill('#agPin', ADMIN_PIN)
        await A.click('#agSubmit')
        await A.wait_for_function("() => { const el = document.getElementById('kpiVerifyN'); return el && el.textContent.trim() !== '0'; }", timeout=40000)
        kpi = await A.inner_text('#kpiVerifyN')
        dash = await A.inner_text('#adminView')
        check('대시보드 KPI 「🪪 입주 승인 대기」 ≥ 1', kpi.strip().isdigit() and int(kpi.strip()) >= 1, kpi)
        check('액션 큐에 「🪪 입주 승인 대기」 + 승인 버튼', '입주 승인 대기' in dash and '승인·발급' in dash)
        await shot(A, '36-admin-dashboard-verify-kpi.png', full=True)

        await A.click('#kpiVerify')
        await A.wait_for_function("() => { const el = document.getElementById('admVfList'); return el && el.innerText.includes('김하늘'); }", timeout=25000)
        vf = await A.inner_text('#admVfList')
        check('입주 승인 탭: 신청자·동호수·자가 배지·카톡확인 배지',
              ('김하늘' in vf) and ('108동 704호' in vf) and ('자가' in vf) and ('카톡확인' in vf), vf[:120].replace('\n', ' '))
        av = await A.inner_text('#adminView')
        check('입주 승인 탭: 발급 방식(세대별 개별/공용) 전환 UI', ('세대별 개별 코드' in av) and ('공용 단지 코드' in av))
        await shot(A, '37-admin-verify-pending.png', full=True)

        await A.click(f'#vfPhoto-{doc_id}')
        await A.wait_for_selector('.vf-photo-wrap img', timeout=15000)
        modal_txt = await A.inner_text('.modal-body')
        check('서류 사진 확대 모달 + 승인/반려 버튼', ('김하늘' in modal_txt) and ('삭제' in modal_txt))
        await shot(A, '38-admin-id-photo-modal.png')

        await A.click('#vfPhotoApprove')
        await A.wait_for_selector('#vfIssuedCode', timeout=20000)
        issued = (await A.inner_text('#vfIssuedCode')).strip()
        check('승인·코드 발급: 세대별 6자리 새 코드(단지 코드와 다름)', len(issued) == 6 and issued.isalnum() and issued != CODE, issued)
        check('승인 직후 사진 삭제 안내', '삭제' in await A.inner_text('.modal-body'))
        await shot(A, '39-admin-approved-code.png')

        rec2 = rest_get('v', doc_id)
        check('Firestore: 상태=승인·발급코드 저장·서류 사진 삭제됨',
              rec2.get('status') == '승인' and rec2.get('issuedCode') == issued and not str(rec2.get('photo') or ''),
              {'status': rec2.get('status'), 'issuedCode': rec2.get('issuedCode'), 'photo': repr(rec2.get('photo'))})

        await A.click('#vfModalKakao')
        await A.wait_for_timeout(1200)
        clip = await A.evaluate("async () => { try { return await navigator.clipboard.readText(); } catch (e) { return ''; } }")
        check('「💬 카톡으로 코드 보내기」: 코드·바로 입장 링크 문구',
              (issued in clip) and ('바로 입장' in clip) and ('u=108-704' in clip), clip[:160].replace('\n', ' | '))
        await A.click('[data-act="modal-close"]')
        await A.wait_for_timeout(300)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 3. 입주민: 승인 실시간 반영 → 코드로 입장 ===', flush=True)
        await B.wait_for_function("() => document.body.innerText.includes('승인')", timeout=20000)
        await B.wait_for_selector(f'#vfEnter-{doc_id}', timeout=20000)
        mytxt = await B.inner_text('#view')
        check('입주민 화면 실시간: 승인·발급 코드 표시', ('승인' in mytxt) and (issued in mytxt), issued)
        await shot(B, '40-resident-code-issued.png', full=True)

        await B.click(f'#vfEnter-{doc_id}')
        await B.wait_for_selector('.hero', timeout=15000)
        home = await B.inner_text('#view')
        check('「이 코드로 바로 입장」 → 108동 704호 홈', ('108동 704호' in home) and (issued in home))
        check('홈: 🪪 인증 배지(발급 코드)', await B.locator('.ctx-verified').count() == 1)
        await shot(B, '41-resident-home-verified.png', full=True)

        # 카톡으로 받은 링크(?c=…&u=…) 원터치 입장
        C = await ctxB.new_page(); wire(C, 'C')
        await C.goto(BASE + f'?c={CODE}&u=108-704', wait_until='load')
        await C.wait_for_selector('.hero', timeout=30000)
        chtxt = await C.inner_text('#view')
        check('카톡 링크(?c=&u=)로 원터치 입장', '108동 704호' in chtxt, chtxt[:60].replace('\n', ' '))
        await shot(C, '42-kakao-link-entry.png')
        await C.close()

        # ════════════════════════════════════════════════════════════════
        print('\n=== 4. 전세·월세(세입자) 신청 → 반려 ===', flush=True)
        await B.click('.ctx-verified')
        await B.wait_for_selector('#vfNewApply', timeout=15000)
        await B.click('#vfNewApply')
        await B.wait_for_selector('#vfTypes', timeout=15000)
        await B.click('[data-act="vf-type"][data-t="전세·월세"]')
        await B.wait_for_timeout(200)
        await B.click('[data-act="vf-method"][data-m="카톡"]')
        await B.wait_for_timeout(200)
        rent_note = await B.inner_text('#vfPrivacy')
        check('전세·월세: 보증금 가리기 안내 + 카톡 확인 선택', '보증금' in rent_note, rent_note[:70])
        await B.fill('#vfName', '이몽룡')
        await B.fill('#vfDong', '205')
        await B.fill('#vfHo', '301')
        await B.fill('#vfPhone', '6789')
        await B.fill('#vfKakao', 'mongryong')

        await B.click('#vfSubmit')
        await B.wait_for_timeout(500)
        tv = await toast_text(B)
        check('전세·월세: 사진 없이 제출 차단(전월세 확인서 필수)', '전월세' in tv, tv)
        await B.set_input_files('#vfFile', img_path)
        await B.wait_for_selector('.vf-preview img', timeout=20000)
        await shot(B, '43-verify-rent-form.png', full=True)
        await B.click('#vfSubmit')
        await B.wait_for_selector('#vfTicketNo', timeout=20000)
        ticket2 = (await B.inner_text('#vfTicketNo')).strip()
        await B.click('#vfGoMine')
        await B.wait_for_timeout(800)
        doc2 = await B.evaluate("(t) => { const v = window.__APTON.verifications.filter(x => x.ticket === t); return v.length ? v[0].id : ''; }", ticket2)
        res['created']['rent'] = doc2
        check('전세·월세 신청 저장', bool(doc2), ticket2)

        await A.click('[data-act="adm-tab"][data-tab="verify"]')
        await A.wait_for_timeout(600)
        await A.click('[data-act="adm-vf-filter"][data-f="대기"]')
        try:
            await A.wait_for_function("() => { const el = document.getElementById('admVfList'); return el && el.innerText.includes('이몽룡'); }", timeout=25000)
        except Exception:
            pass
        vf2 = await A.inner_text('#admVfList')
        check('관리자: 전세·월세 신청 카드(📄 배지·카톡확인)', ('이몽룡' in vf2) and ('전세·월세' in vf2) and ('205동 301호' in vf2), vf2[:120].replace('\n', ' '))
        await shot(A, '44-admin-rent-pending.png', full=True)

        await A.click(f'#vfReject-{doc2}')
        await A.wait_for_selector('#vfReason', timeout=15000)
        await A.fill('#vfReason', '전월세 확인서의 동·호수가 신청 내용과 달라 확인이 필요합니다. 관리사무소로 방문해 주세요.')
        await shot(A, '45-admin-reject-reason.png')
        await A.click('#vfRejectYes')
        await A.wait_for_timeout(1500)
        rec3 = rest_get('v', doc2)
        check('반려: 사유 저장 + 서류 사진 삭제',
              rec3.get('status') == '반려' and '전월세 확인서' in str(rec3.get('reason')) and not str(rec3.get('photo') or ''),
              {'status': rec3.get('status'), 'photo': repr(rec3.get('photo'))})

        await B.wait_for_function("() => document.body.innerText.includes('반려')", timeout=20000)
        await B.wait_for_timeout(600)
        btxt = await B.inner_text('#view')
        check('입주민 화면: 반려 사유·사진 삭제 안내', ('반려 사유' in btxt) and ('전월세 확인서' in btxt) and ('삭제되었습니다' in btxt))
        await shot(B, '46-resident-rejected.png', full=True)

        # ════════════════════════════════════════════════════════════════
        print('\n=== 5. 설정: 발급 방식(개별/공용) · 레이아웃 ===', flush=True)
        await A.click('[data-act="adm-tab"][data-tab="verify"]')
        await A.wait_for_timeout(400)
        await A.click('#vfModeCommon')
        await A.wait_for_timeout(1200)
        meta = rest_get('meta')
        check('발급 방식 「공용」 저장(서버 반영)', meta.get('verifyMode') == '공용', meta.get('verifyMode'))
        await A.click('#vfModeEach')
        await A.wait_for_timeout(1200)
        meta2 = rest_get('meta')
        check('발급 방식 「개별」로 되돌림(서버 반영)', meta2.get('verifyMode') == '개별', meta2.get('verifyMode'))
        await shot(A, '47-admin-verify-modes.png', full=True)

        await B.click('#vfBack2')
        await B.wait_for_selector('.hero', timeout=15000)
        await B.click('.ctx-verified')
        await B.wait_for_selector('.vf-mine-card', timeout=15000)
        check('모바일 390px 가로 넘침 없음 — 내 신청 결과', await no_overflow(B))
        await B.click('#vfNewApply')
        await B.wait_for_selector('#vfTypes', timeout=15000)
        check('모바일 390px 가로 넘침 없음 — 신청 화면', await no_overflow(B))
        await shot(B, '48-resident-verify-form-mobile.png', full=True)
        check('데스크톱 1280px 가로 넘침 없음 — 입주 승인', await no_overflow(A))

        check('콘솔·페이지 오류 0건', len(res['errors']) == 0, res['errors'][:3])

        # ════════════════════════════════════════════════════════════════
        print('\n=== 6. 뒷정리 ===', flush=True)
        for k in ('owner', 'rent'):
            did = res['created'].get(k)
            if did:
                res['cleanup'].append((k, did, rest_delete(did)))
        print('  cleanup', res['cleanup'], flush=True)
        await b.close()


if __name__ == '__main__':
    asyncio.run(main())
    res['summary'] = {'ok': sum(1 for c in res['checks'] if c['ok']), 'total': len(res['checks']), 'errors': len(res['errors'])}
    out = os.path.join(OUT, 'verify-verification-result.json')
    with open(out, 'w') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print('\n결과:', res['summary']['ok'], '/', res['summary']['total'], '· 오류', res['summary']['errors'], flush=True)
    print('저장:', out, flush=True)
    sys.exit(0 if res['summary']['ok'] == res['summary']['total'] else 1)
