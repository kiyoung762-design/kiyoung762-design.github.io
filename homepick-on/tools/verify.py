#!/usr/bin/env python3
"""홈픽ON — 로컬/라이브 전 기능 검증 (Playwright · 390×844 모바일 · 1280×800 데스크톱)

사용법:
  python3 homepick-on/tools/verify.py                 # 로컬 서버 검증
  python3 homepick-on/tools/verify.py --live          # 라이브(https://kiyoung762-design.github.io/homepick-on/) 검증 + 최종 스크린샷
"""
import concurrent.futures as cf
import functools
import json
import os
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
WS = os.path.abspath(os.path.join(ROOT, ".."))
# 스크린샷 폴더: 워크스페이스 downloads (hub-repo/homepick-on 에서 실행해도 같은 곳)
_shot_cands = [os.path.join(WS, "downloads"), os.path.join(WS, "..", "downloads"), os.path.join(WS, "..", "..", "downloads")]
SHOTS = next((p for p in _shot_cands if os.path.isdir(p)), os.path.join(WS, "downloads"))
os.makedirs(SHOTS, exist_ok=True)
_ads_cands = [os.path.join(WS, "hub-repo", "ads.json"), os.path.join(WS, "ads.json"), os.path.join(WS, "..", "ads.json")]
ADS_PATH = next((p for p in _ads_cands if os.path.exists(p)), _ads_cands[0])
PARTNER = "AF1925764"
UTM = "utm_source=homepick_on&utm_medium=referral"
LIVE_URL = "https://kiyoung762-design.github.io/homepick-on/"
LIVE = "--live" in sys.argv

DB = json.load(open(os.path.join(ROOT, "data", "items.json"), encoding="utf-8"))
ITEMS = DB["items"]
CATS = {c["id"]: c["name"] for c in DB["cats"]}
MOODS = {m["id"]: m["name"] for m in DB["moods"]}
BY_ID = {it["id"]: it for it in ITEMS}

CHECKS = []
T0 = time.time()


def check(name, ok, detail=""):
    CHECKS.append({"name": name, "ok": bool(ok), "detail": str(detail)[:500]})
    print("[%6.1fs] %s %s%s" % (time.time() - T0, "PASS" if ok else "FAIL", name, ("  — " + str(detail)[:300]) if detail else ""), flush=True)


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        # 로컬에서도 배포 경로처럼 ../ads.json → ads.json 이 되도록 매핑
        if self.path.split("?")[0] == "/ads.json" and os.path.exists(ADS_PATH):
            body = open(ADS_PATH, "rb").read()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        return super().do_GET()


def serve():
    handler = functools.partial(Handler, directory=ROOT)
    ThreadingHTTPServer.allow_reuse_address = True
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def http_status(url, headers=None, method="GET"):
    last = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=headers or {"User-Agent": "Mozilla/5.0 homepick-verify"}, method=method)
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.status
        except urllib.error.HTTPError as e:
            return e.code
        except Exception as e:
            last = e
            time.sleep(0.8 * (attempt + 1))
    return 0


# ───────────── 정적 데이터 검사 ─────────────
TOTAL = len(ITEMS)
TARGETS = {"lamp": 48, "rug": 48, "vase": 48, "wall": 48, "table": 48,
           "plant": 32, "tableware": 32, "scent": 32}


def data_checks():
    check("데이터: 수록 사진 336장", len(ITEMS) == 336, len(ITEMS))
    cat_counts = {}
    for it in ITEMS:
        cat_counts[it["cat"]] = cat_counts.get(it["cat"], 0) + 1
    check("데이터: 8개 카테고리 균형 (기존 5종 각 48장 · 신규 3종 각 32장)",
          all(cat_counts.get(c) == n for c, n in TARGETS.items()) and len(cat_counts) == 8, cat_counts)
    check("데이터: 모든 사진 제목·팁·쿠팡 검색어·작가·출처 존재",
          all(it.get("title") and it.get("tip") and it.get("q") and it.get("author") and it.get("photoUrl") for it in ITEMS))
    check("데이터: 모든 이미지 URL에 utm_source=homepick_on 포함 (핫링크)",
          all(("utm_source=homepick_on" in it["img"]) and ("utm_source=homepick_on" in it["thumb"]) for it in ITEMS))
    check("데이터: 사진 페이지·작가 링크에 utm 포함",
          all("utm_source=homepick_on" in it["photoUrl"] and "utm_source=homepick_on" in it["authorUrl"] for it in ITEMS))
    check("데이터: Unsplash CDN(images.unsplash.com) 핫링크만 사용 · 로컬 복사 0건",
          all(it["img"].startswith("https://images.unsplash.com/") and it["thumb"].startswith("https://images.unsplash.com/") for it in ITEMS)
          and not os.path.isdir(os.path.join(ROOT, "assets")))
    check("데이터: 카테고리 8종·무드 4종 정의 (신규: 식물·화분 / 식기·주방소품 / 향초·디퓨저)",
          len(DB["cats"]) == 8 and len(DB["moods"]) == 4 and all(k in CATS for k in ("plant", "tableware", "scent")),
          (list(CATS.values()), list(MOODS.values())))
    check("데이터: 공정위 문구 정확히 포함", DB["coupang_disclosure"] == "이 앱은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.")
    ids = [it["id"] for it in ITEMS]
    check("데이터: 중복 사진 ID 0건", len(ids) == len(set(ids)))
    check("데이터: 무드 분포 (미니멀·우드·모던·코지 모두 50장 이상)",
          all(sum(1 for it in ITEMS if m in it["moods"]) >= 50 for m in MOODS),
          {m: sum(1 for it in ITEMS if m in it["moods"]) for m in MOODS})


def key_leak_check():
    key = os.environ.get("UNSPLASH_ACCESS_KEY", "").strip()
    hits = []
    deployed = []
    for base, _, files in os.walk(ROOT):
        if "_raw" in base or "__pycache__" in base:
            continue
        for fn in files:
            p = os.path.join(base, fn)
            rel = os.path.relpath(p, ROOT)
            deployed_file = fn.lower().endswith((".html", ".js", ".css", ".json", ".md", ".txt", ".svg")) and not rel.startswith("scripts" + os.sep) and not rel.startswith("tools" + os.sep)
            try:
                s = open(p, encoding="utf-8", errors="ignore").read()
            except Exception:
                continue
            if key and key in s:
                hits.append(rel)
            if deployed_file and ("Client-ID" in s or "Authorization: Client" in s):
                hits.append("Client-ID " + rel)
            if deployed_file:
                deployed.append(rel)
    check("보안: 배포 파일·전체 저장소에 Unsplash API 키 문자열 0건 · 배포 파일에 Client-ID 0건", not hits, hits)
    runtime_refs = []
    for rel in ("index.html", "sw.js", "js/app.js", "manifest.json"):
        s = open(os.path.join(ROOT, rel), encoding="utf-8").read()
        if "_raw" in s or "scripts/" in s or "tools/" in s:
            runtime_refs.append(rel)
    check("보안: 런타임 파일이 data/_raw·scripts·tools 를 참조하지 않음", not runtime_refs, runtime_refs)


def image_urls_check():
    urls = []
    for it in ITEMS:
        urls.append(it["thumb"])
        urls.append(it["img"])

    def probe(u):
        return u, http_status(u, headers={"User-Agent": "Mozilla/5.0 homepick-verify"})

    bad = []
    with cf.ThreadPoolExecutor(max_workers=10) as ex:
        for u, st in ex.map(probe, urls):
            if st != 200:
                bad.append((u[:80], st))
    check("이미지: 썸네일 %d + 원본 %d = %d개 URL 전수 HTTP 200" % (TOTAL, TOTAL, TOTAL * 2), not bad, bad[:5])


# ───────────── Playwright ─────────────
def attach(page, bag):
    page.on("console", lambda m: bag["console"].append(m.type + ": " + m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: bag["pageerror"].append(str(e)))
    page.on("requestfailed", lambda r: bag["reqfail"].append(r.url[:120]))


def warm_lazy(page):
    h = page.evaluate("() => document.documentElement.scrollHeight")
    y = 0
    while y < h:
        y += 700
        page.evaluate("(y) => window.scrollTo(0, y)", y)
        page.wait_for_timeout(60)
    page.wait_for_timeout(500)
    page.evaluate("() => window.scrollTo(0, 0)")
    page.wait_for_timeout(200)


def wait_grid_images(page, timeout=120000):
    page.wait_for_function(
        "() => { const im = Array.from(document.querySelectorAll('#grid img')); return im.length > 0 && im.every(i => i.complete); }",
        timeout=timeout,
    )


def run_mobile(browser, base, prefix):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    bag = {"console": [], "pageerror": [], "reqfail": []}
    p = ctx.new_page()
    attach(p, bag)
    p.goto(base, wait_until="networkidle", timeout=60000)
    p.wait_for_function("() => document.querySelectorAll('#grid .card').length === %d" % TOTAL, timeout=30000)
    p.wait_for_timeout(600)

    # 히어로·하우스 배너
    hero = p.evaluate("""() => ({
        title: document.querySelector('#heroTitle').textContent,
        img: document.querySelector('#heroImg').src,
        nw: document.querySelector('#heroImg').naturalWidth,
        buy: document.querySelector('#heroBuy').href,
        q: document.querySelector('#heroBuy').getAttribute('data-q')
    })""")
    check("모바일: 히어로 '오늘의 소품' 표시 · 제목·이미지 로드", bool(hero["title"]) and hero["nw"] > 0 and hero["img"].startswith("https://images.unsplash.com/"), hero["title"])
    check("모바일: 히어로 쿠팡 링크 AFFSRP + lptag=AF1925764 + 인코딩 검색어",
          hero["buy"] == "https://link.coupang.com/re/AFFSRP?pageKey=" + urllib.parse.quote(hero["q"]) + "&lptag=" + PARTNER, hero["buy"][:140])
    hb = p.evaluate("() => ({hidden: document.querySelector('#houseBand').hidden, n: document.querySelectorAll('#houseTrack .hb-card').length})")
    check("모바일: 다온소프트 하우스 배너 노출 · 빈 박스 0 (ads.json 연동 카드)", (not hb["hidden"]) and hb["n"] >= 4, hb)

    # 카테고리 칩 9종(전체 + 8종) · 카운트
    chips = p.evaluate("() => Array.from(document.querySelectorAll('#catChips .chip')).map(c => ({cat: c.getAttribute('data-cat'), text: c.textContent}))")
    check("모바일: 카테고리 칩 전체 + 8종(신규 3종 포함) · 카운트 일치",
          len(chips) == 9 and chips[0]["text"].find(str(TOTAL)) >= 0 and all(any(ch["cat"] == k and str(v) in ch["text"] for ch in chips) for k, v in TARGETS.items()),
          [(c["cat"], c["text"]) for c in chips])

    # 그리드 이미지 전수 로드
    warm_lazy(p)
    wait_grid_images(p)
    imgs = p.evaluate("""() => Array.from(document.querySelectorAll('#grid img')).map(i => ({
        id: i.closest('.card').getAttribute('data-id'), ok: i.complete && i.naturalWidth > 0, nw: i.naturalWidth, src: i.src
    }))""")
    bad_imgs = [x for x in imgs if not x["ok"]]
    check("모바일: 그리드 이미지 %d장 전수 로드 (naturalWidth > 0 · 깨진 이미지 0건)" % TOTAL, len(imgs) == TOTAL and not bad_imgs, bad_imgs[:5])
    check("모바일: 그리드 썸네일 모두 utm 포함 Unsplash CDN",
          all("utm_source=homepick_on" in x["src"] and "images.unsplash.com" in x["src"] for x in imgs))

    # 카테고리 필터
    p.click('[data-cat="lamp"]')
    p.wait_for_timeout(350)
    cats_now = p.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).map(c => c.getAttribute('data-id'))")
    check("모바일: 카테고리 필터 '조명' → 48장 전부 lamp",
          len(cats_now) == 48 and all(BY_ID[i]["cat"] == "lamp" for i in cats_now), len(cats_now))
    check("모바일: 목록 헤더 '조명 · 48개'", p.inner_text("#listTitle") == "조명" and p.inner_text("#listCount") == "48개",
          (p.inner_text("#listTitle"), p.inner_text("#listCount")))

    # 무드 필터
    p.click('[data-mood="wood"]')
    p.wait_for_timeout(350)
    ids_now = p.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).map(c => c.getAttribute('data-id'))")
    check("모바일: 무드 필터 '우드·웜' 교차 적용",
          0 < len(ids_now) < 48 and all(BY_ID[i]["cat"] == "lamp" and "wood" in BY_ID[i]["moods"] for i in ids_now), len(ids_now))

    # 전체로 복귀
    p.click('[data-cat="all"]')
    p.click('[data-mood="all"]')
    p.wait_for_timeout(350)
    n_all = p.evaluate("() => document.querySelectorAll('#grid .card').length")
    check("모바일: 필터 초기화 → 전체 %d장" % TOTAL, n_all == TOTAL, n_all)

    # 신규 카테고리 3종 필터
    for ncat, nname, ncount in (("plant", "식물·화분", 32), ("tableware", "식기·주방소품", 32), ("scent", "향초·디퓨저", 32)):
        p.click('[data-cat="%s"]' % ncat)
        p.wait_for_timeout(350)
        nids = p.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).map(c => c.getAttribute('data-id'))")
        ok = len(nids) == ncount and all(BY_ID[i]["cat"] == ncat for i in nids)
        hdr = (p.inner_text("#listTitle"), p.inner_text("#listCount"))
        check("모바일: 신규 카테고리 '%s' 필터 → %d장 전부 %s · 헤더 '%s · %d개'" % (nname, ncount, ncat, nname, ncount),
              ok and hdr == (nname, "%d개" % ncount), (len(nids), hdr))
        p.click('[data-cat="all"]')
        p.wait_for_timeout(250)

    # 신규 카테고리(향초) 상세 모달 → AFFSRP 링크 정확성
    p.click('[data-cat="scent"]')
    p.wait_for_timeout(350)
    scent_id = p.evaluate("() => document.querySelector('#grid .card').getAttribute('data-id')")
    p.click('.card[data-id="%s"] .card-media' % scent_id)
    p.wait_for_selector("#modal:not([hidden])")
    p.wait_for_timeout(400)
    smd = p.evaluate("() => ({buy: document.querySelector('#mBuy').href, q: document.querySelector('#mQuery').textContent, cat: document.querySelector('#mCat').textContent, title: document.querySelector('#mTitle').textContent})")
    exp_s = BY_ID[scent_id]
    check("모바일: 신규 '향초·디퓨저' 소품 모달 → AFFSRP 링크 정확 일치 · 카테고리 표시",
          smd["q"] == exp_s["q"] and smd["buy"] == "https://link.coupang.com/re/AFFSRP?pageKey=" + urllib.parse.quote(exp_s["q"]) + "&lptag=" + PARTNER and "향초·디퓨저" in smd["cat"],
          smd)
    p.keyboard.press("Escape")
    p.wait_for_timeout(250)
    p.click('[data-cat="all"]')
    p.wait_for_timeout(350)

    # 검색
    p.fill("#q", "램프")
    p.wait_for_timeout(400)
    s_ids = p.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).map(c => c.getAttribute('data-id'))")
    check("모바일: 키워드 검색 '램프' → 결과 있고 모두 제목/검색어에 램프 포함",
          len(s_ids) > 0 and all(("램프" in BY_ID[i]["title"]) or ("램프" in BY_ID[i]["q"]) or ("램프" in BY_ID[i]["alt"].lower()) or ("램프" in BY_ID[i]["tip"]) for i in s_ids),
          len(s_ids))
    check("모바일: 검색 결과 카운터 일치", p.inner_text("#listCount") == "%d개" % len(s_ids))
    p.fill("#q", "zzzz없는소품")
    p.wait_for_timeout(400)
    check("모바일: 검색 결과 0 → 빈 상태 안내 노출", p.is_visible("#empty") and p.evaluate("() => document.querySelectorAll('#grid .card').length") == 0)
    p.click("#qClear")
    p.wait_for_timeout(400)
    check("모바일: 검색어 지우기 → %d장 복귀" % TOTAL, p.evaluate("() => document.querySelectorAll('#grid .card').length") == TOTAL)

    # 찜
    first_id = p.evaluate("() => document.querySelector('#grid .card').getAttribute('data-id')")
    p.click('.card[data-id="%s"] .card-fav' % first_id)
    p.wait_for_timeout(250)
    fav_state = p.evaluate("""() => ({
        count: document.querySelector('#favCount').textContent,
        ls: JSON.parse(localStorage.getItem('homepick.favorites.v1') || '[]'),
        on: document.querySelector('.card[data-id="%s"] .card-fav').classList.contains('on'),
        pressed: document.querySelector('.card[data-id="%s"] .card-fav').getAttribute('aria-pressed')
    })""" % (first_id, first_id))
    check("모바일: 찜 클릭 → 카운트 1 · localStorage 저장 · aria-pressed",
          fav_state["count"] == "1" and fav_state["ls"] == [first_id] and fav_state["on"] and fav_state["pressed"] == "true", fav_state)
    p.click("#favBtn")
    p.wait_for_timeout(350)
    fav_ids = p.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).map(c => c.getAttribute('data-id'))")
    check("모바일: '내 찜' 필터 → 찜한 1장만 표시", fav_ids == [first_id], fav_ids)
    p.click("#favBtn")
    p.wait_for_timeout(350)
    check("모바일: '내 찜' 해제 → 전체 %d장" % TOTAL, p.evaluate("() => document.querySelectorAll('#grid .card').length") == TOTAL)

    # 상세 모달 — 그리드에서 첫 조명/아무거나 하나 클릭
    click_id = p.evaluate("() => document.querySelector('#grid .card').getAttribute('data-id')")
    p.click('.card[data-id="%s"] .card-media' % click_id)
    p.wait_for_selector("#modal:not([hidden])")
    p.wait_for_function("() => { const i = document.querySelector('#mImg'); return i.complete && i.naturalWidth > 0; }", timeout=20000)
    p.wait_for_timeout(400)
    exp = BY_ID[click_id]
    md = p.evaluate("""() => ({
        title: document.querySelector('#mTitle').textContent,
        tip: document.querySelector('#mTip').textContent,
        cat: document.querySelector('#mCat').textContent,
        query: document.querySelector('#mQuery').textContent,
        buy: document.querySelector('#mBuy').href,
        img: document.querySelector('#mImg').src,
        author: document.querySelector('#mAuthor').href,
        photo: document.querySelector('#mPhoto').href,
        disclosure: document.querySelector('.m-disclosure').textContent,
        dots: document.querySelector('#mDots').textContent,
        bodyText: document.body.innerText
    })""")
    exp_buy = "https://link.coupang.com/re/AFFSRP?pageKey=" + urllib.parse.quote(exp["q"]) + "&lptag=" + PARTNER
    check("모바일: 상세 모달 오픈 · 큰 사진 로드 · 제목/팁/카테고리 일치",
          md["title"] == exp["title"] and md["tip"] == exp["tip"] and CATS[exp["cat"]] in md["cat"] and md["img"] == exp["img"],
          (md["title"], md["cat"], exp["cat"], md["img"][:60], exp["img"][:60], md["tip"] == exp["tip"]))
    check("모바일: 쿠팡 버튼 링크 = AFFSRP?pageKey=<인코딩 검색어>&lptag=AF1925764 (정확 일치)",
          md["buy"] == exp_buy, md["buy"])
    check("모바일: 'www.coupang.com/np/search' 사용 0건",
          "www.coupang.com/np/search" not in md["bodyText"] and "coupang.com/np" not in md["buy"])
    check("모바일: 공정위 문구 모달에 정확히 표시",
          md["disclosure"].strip() == "이 앱은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.")
    check("모바일: '실시간 가격·후기 확인 ›' 정직 안내 · 가격 숫자 추측 없음",
          "실시간 가격·후기 확인" in md["bodyText"] and not __import__("re").search(r"\d[\d,]*\s*원", md["bodyText"]), md["dots"])
    check("모바일: 출처 표기 — 작가 링크·Unsplash 원본 링크 모두 utm 포함",
          "utm_source=homepick_on" in md["author"] and "utm_source=homepick_on" in md["photo"])

    # 모달 찜 토글
    before_fav = p.evaluate("() => JSON.parse(localStorage.getItem('homepick.favorites.v1') || '[]')")
    p.click("#mFav")
    p.wait_for_timeout(200)
    after_fav = p.evaluate("() => JSON.parse(localStorage.getItem('homepick.favorites.v1') || '[]')")
    check("모바일: 모달에서 찜 토글 → localStorage 반영", (click_id in after_fav) != (click_id in before_fav), (before_fav, after_fav))
    p.click("#mFav")
    p.wait_for_timeout(150)

    # 다음/이전
    t0 = p.inner_text("#mTitle")
    p.click("#modalNext")
    p.wait_for_timeout(250)
    t1 = p.inner_text("#mTitle")
    check("모바일: 모달 다음 소품 넘기기 동작", t0 != t1, (t0, t1))
    p.click("#modalPrev")
    p.wait_for_timeout(250)
    check("모바일: 모달 이전 소품 되돌아오기", p.inner_text("#mTitle") == t0)

    # 모달 스크린샷 (모달 상단)
    p.wait_for_timeout(500)
    p.screenshot(path=os.path.join(SHOTS, prefix + "modal_390.png"))
    shot_modal = os.path.join(SHOTS, prefix + "modal_390.png")

    # 닫기
    p.keyboard.press("Escape")
    p.wait_for_timeout(300)
    check("모바일: Escape 로 모달 닫힘 · body 스크롤 잠금 해제",
          p.evaluate("() => document.querySelector('#modal').hidden && !document.body.classList.contains('modal-open')"))

    # 홈 스크린샷 — 상호작용으로 흔들린 상태를 지우고 새로고침해 첫 화면 그대로 캡처
    p.evaluate("() => { try { localStorage.removeItem('homepick.favorites.v1'); } catch(e){} }")
    p.reload(wait_until="networkidle", timeout=60000)
    p.wait_for_function("() => document.querySelectorAll('#grid .card').length === %d" % TOTAL, timeout=30000)
    p.wait_for_function("() => { const i = document.querySelector('#heroImg'); return i.complete && i.naturalWidth > 0; }", timeout=20000)
    p.wait_for_function("() => { const i = document.querySelector('#grid img'); return i && i.complete && i.naturalWidth > 0; }", timeout=20000)
    p.evaluate("() => window.scrollTo(0, 0)")
    p.wait_for_timeout(900)
    p.screenshot(path=os.path.join(SHOTS, prefix + "home_390.png"))
    shot_home = os.path.join(SHOTS, prefix + "home_390.png")
    check("모바일: 첫 화면 상단에 마스트헤드(HOMEPICK ON) 노출", p.evaluate("() => window.scrollY") == 0 and p.is_visible('.masthead .brand'))

    # 레이아웃 점검
    lay = p.evaluate("""() => ({
        sw: document.documentElement.scrollWidth, iw: window.innerWidth,
        cols: getComputedStyle(document.querySelector('#grid')).columnCount,
        cards: document.querySelectorAll('#grid .card').length,
        footDisclosure: document.querySelector('.site-foot .disclosure').textContent
    })""")
    check("모바일: 가로 넘침 0 · 2열 메이슨리 · 푸터 공정위 문구",
          lay["sw"] <= lay["iw"] + 1 and lay["cols"] == "2" and lay["footDisclosure"].strip() == "이 앱은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.", lay)
    check("모바일: 콘솔 에러 0 · 페이지 에러 0", not bag["console"] and not bag["pageerror"], (bag["console"][:3], bag["pageerror"][:3]))

    # SW 등록 확인
    sw_ok = p.evaluate("""async () => { try { const r = await navigator.serviceWorker.getRegistration('./'); return !!r; } catch(e) { return false; } }""")
    check("모바일: 서비스 워커 등록됨", sw_ok)
    ctx.close()
    return shot_home, shot_modal


def run_desktop(browser, base, prefix):
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
    bag = {"console": [], "pageerror": [], "reqfail": []}
    p = ctx.new_page()
    attach(p, bag)
    p.goto(base, wait_until="networkidle", timeout=60000)
    p.wait_for_function("() => document.querySelectorAll('#grid .card').length === %d" % TOTAL, timeout=30000)
    p.wait_for_function("() => { const i = document.querySelector('#heroImg'); return i.complete && i.naturalWidth > 0; }", timeout=20000)
    p.wait_for_timeout(600)
    warm_lazy(p)
    wait_grid_images(p)
    imgs = p.evaluate("""() => Array.from(document.querySelectorAll('#grid img')).map(i => i.complete && i.naturalWidth > 0)""")
    check("데스크톱: 그리드 이미지 %d장 전수 로드 (깨진 이미지 0건)" % TOTAL, len(imgs) == TOTAL and all(imgs), len([x for x in imgs if not x]))
    lay = p.evaluate("""() => {
        const g = getComputedStyle(document.querySelector('#grid'));
        const hc = document.querySelector('.hero-card').getBoundingClientRect();
        const cards = Array.from(document.querySelectorAll('#grid .card')).slice(0, 8).map(c => { const r = c.getBoundingClientRect(); return {x: Math.round(r.x), w: Math.round(r.width)}; });
        return { sw: document.documentElement.scrollWidth, iw: window.innerWidth, cols: g.columnCount, heroW: Math.round(hc.width), cards };
    }""")
    check("데스크톱: 5열 메이슨리 그리드 · 가로 넘침 0", lay["cols"] == "5" and lay["sw"] <= lay["iw"] + 1 and lay["heroW"] > 900, lay)

    p.evaluate("() => window.scrollTo(0, 0)")
    p.wait_for_timeout(700)
    p.screenshot(path=os.path.join(SHOTS, prefix + "desktop_1280.png"))
    shot_desktop = os.path.join(SHOTS, prefix + "desktop_1280.png")

    # 데스크톱 모달
    first_id = p.evaluate("() => document.querySelector('#grid .card').getAttribute('data-id')")
    p.click('.card[data-id="%s"] .card-media' % first_id)
    p.wait_for_selector("#modal:not([hidden])")
    p.wait_for_function("() => { const i = document.querySelector('#mImg'); return i.complete && i.naturalWidth > 0; }", timeout=20000)
    p.wait_for_timeout(500)
    box = p.evaluate("""() => {
        const s = document.querySelector('.modal-sheet').getBoundingClientRect();
        const m = document.querySelector('.modal-media').getBoundingClientRect();
        const info = document.querySelector('.modal-info').getBoundingClientRect();
        const buy = document.querySelector('#mBuy').getBoundingClientRect();
        return { sw: Math.round(s.width), sh: Math.round(s.height), mw: Math.round(m.width), iw: Math.round(info.width), buyVisible: buy.top >= 0 && buy.bottom <= window.innerHeight, buyHref: document.querySelector('#mBuy').href };
    }""")
    check("데스크톱: 상세 모달 2단 레이아웃(사진+정보) · 구매 버튼 뷰포트 안",
          box["mw"] > box["iw"] and box["sh"] > 400 and box["buyVisible"] and box["buyHref"].startswith("https://link.coupang.com/re/AFFSRP?pageKey="), box)
    p.keyboard.press("Escape")
    p.wait_for_timeout(200)

    # 다크 테마 토글
    p.click("#themeBtn")
    p.wait_for_timeout(350)
    th = p.evaluate("() => ({t: document.documentElement.getAttribute('data-theme'), bg: getComputedStyle(document.body).backgroundColor})")
    p.click("#themeBtn")
    p.wait_for_timeout(200)
    th2 = p.evaluate("() => document.documentElement.getAttribute('data-theme')")
    check("데스크톱: 다크/라이트 테마 전환 동작", th["t"] == "dark" and th2 == "light", th)

    check("데스크톱: 콘솔 에러 0 · 페이지 에러 0", not bag["console"] and not bag["pageerror"], (bag["console"][:3], bag["pageerror"][:3]))
    ctx.close()
    return shot_desktop


def main():
    data_checks()
    key_leak_check()

    if LIVE:
        base = LIVE_URL
        check("라이브: 배포 URL HTTP 200", http_status(base) == 200, base)
    else:
        httpd, port = serve()
        base = "http://127.0.0.1:%d/" % port

    # 이미지 전수 HTTP 200 (Unsplash CDN)
    image_urls_check()

    # 라이브 정적 파일 상태
    for path in ["index.html", "css/app.css?v=1", "js/app.js?v=1", "data/items.json", "manifest.json", "sw.js", "privacy.html", "og-cover.jpg", "icons/icon-192.png", "icons/icon-512.png"]:
        st = http_status(base + path)
        check("HTTP 200: %s" % path, st == 200, st)

    prefix = "homepickon_" if LIVE else "homepickon_local_"
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        shot_home, shot_modal = run_mobile(browser, base, prefix)
        shot_desktop = run_desktop(browser, base, prefix)
        browser.close()

    print("\n=== 스크린샷 ===")
    for s in (shot_home, shot_modal, shot_desktop):
        print(s, os.path.getsize(s), "bytes")

    passed = sum(1 for c in CHECKS if c["ok"])
    failed = [c for c in CHECKS if not c["ok"]]
    print("\n=== 결과: %d/%d PASS (FAIL %d) ===" % (passed, len(CHECKS), len(failed)))
    for c in failed:
        print("FAIL:", c["name"], "—", c["detail"])
    report = {"mode": "live" if LIVE else "local", "base": base, "time": time.strftime("%Y-%m-%d %H:%M:%S"), "passed": passed, "total": len(CHECKS), "checks": CHECKS, "shots": [shot_home, shot_modal, shot_desktop]}
    out = os.path.join(os.path.dirname(SHOTS), ".tmp", "homepick_verify_%s.json" % ("live" if LIVE else "local"))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump(report, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("report:", out)
    sys.exit(0 if not failed else 1)


if __name__ == "__main__":
    main()
