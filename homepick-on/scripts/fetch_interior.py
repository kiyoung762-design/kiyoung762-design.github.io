#!/usr/bin/env python3
"""홈픽ON — Unsplash 인테리어 소품 화보 수집 스크립트.

· Unsplash 공식 API에서 인테리어 소품(조명·러그·화병·벽꾸미기·테이블·수납) 사진을
  검색해 data/items.json 한 파일로 저장한다.
· 이미지는 저장소에 복사하지 않는다(핫링크). images.unsplash.com CDN URL에
  utm_source=homepick_on&utm_medium=referral 을 붙여 그대로 쓴다.
· plus(유료) · 스폰서 · 브랜드/로고 사진은 제외한다.
· API 키는 환경변수 UNSPLASH_ACCESS_KEY 에서만 읽는다. 값은 절대 출력·저장하지 않는다.

사용법:
  python3 homepick-on/scripts/fetch_interior.py
  python3 homepick-on/scripts/fetch_interior.py --dry-run   # API 호출 없이 쿼리 구성만 확인
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

API = "https://api.unsplash.com/search/photos"
UTM = "utm_source=homepick_on&utm_medium=referral"
PARTNER_ID = "AF1925764"
COUPANG_LINK = "https://link.coupang.com/re/AFFSRP?pageKey={q}&lptag=" + PARTNER_ID
DISCLOSURE = "이 앱은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(DATA, "items.json")
RAW = os.path.join(DATA, "_raw")
KST = timezone(timedelta(hours=9))

CATS = [
    {"id": "lamp", "name": "조명", "emoji": "💡", "sub": "테이블 램프 · 무드등 · 펜던트"},
    {"id": "rug", "name": "러그·패브릭", "emoji": "🧶", "sub": "러그 · 담요 · 쿠션 · 커튼"},
    {"id": "vase", "name": "화병·오브제", "emoji": "🏺", "sub": "세라믹 화병 · 오브제 · 캔들"},
    {"id": "wall", "name": "벽꾸미기", "emoji": "🖼️", "sub": "포스터 · 액자 · 거울 · 선반"},
    {"id": "table", "name": "테이블·수납", "emoji": "🪑", "sub": "사이드 테이블 · 선반 · 바스켓"},
]

MOODS = [
    {"id": "minimal", "name": "미니멀", "emoji": "🤍"},
    {"id": "wood", "name": "우드·웜", "emoji": "🪵"},
    {"id": "modern", "name": "모던", "emoji": "◼️"},
    {"id": "cozy", "name": "코지", "emoji": "🕯️"},
]

# (검색어, 카테고리, 쿠팡 검색어, 한글 소품명 후보 6개)
QUERIES = [
    # ── 조명 (lamp) ────────────────────────────────────────────────
    ("table lamp interior", "lamp", "테이블 램프",
     ["웜 글로우 테이블 램프", "린넨 갓 미니 테이블 램프", "브라스 스템 테이블 조명",
      "세라믹 베이스 테이블 램프", "스칸디 무드 테이블 램프", "앰버 글라스 테이블 램프"]),
    ("floor lamp living room", "lamp", "플로어 스탠드 조명",
     ["모던 아크 플로어 램프", "트라이포드 원목 스탠드 조명", "웜 패브릭 플로어 램프",
      "슬림 메탈 스탠딩 조명", "북유럽 플로어 스탠드", "빈티지 폴 램프"]),
    ("pendant light interior", "lamp", "펜던트 조명",
     ["페이퍼 펜던트 조명", "우드 돔 펜던트 램프", "글래스 글로브 펜던트",
      "주방 펜던트 행잉 조명", "라탄 펜던트 램프", "미니멀 펜던트 라이트"]),
    ("candle cozy decor", "lamp", "무드등",
     ["앰버 캔들 무드등", "소이 캔들 워머 조명", "캔들홀더 무드 램프",
      "유리 돔 캔들 램프", "코지 캔들 조명", "웜 화이트 무드등"]),

    # ── 러그·패브릭 (rug) ──────────────────────────────────────────
    ("cozy living room rug", "rug", "거실 러그",
     ["베이지 버클리 거실 러그", "보헤미안 태슬 러그", "아이보리 셔기 카펫",
      "우드 톤 패브릭 러그", "모던 라운드 러그", "코지 울 러그"]),
    ("throw blanket sofa", "rug", "소파 담요",
     ["울 니트 커버 담요", "린넨 소파 블랭킷", "헤링본 패브릭 담요",
      "무스탕 터치 소파 담요", "차분한 베이지 블랭킷", "핸드메이드 태슬 담요"]),
    ("cushion pillow interior", "rug", "소파 쿠션",
     ["린넨 소파 쿠션", "볼스터 코튼 쿠션", "우드 톤 패브릭 쿠션",
      "자카드 패턴 쿠션 커버", "코지 벨벳 쿠션", "미니멀 사각 쿠션"]),
    ("linen curtain window", "rug", "린넨 커튼",
     ["내추럴 린넨 커튼", "쉬폰 시어 커튼", "암막 린넨 커튼",
      "우드 톤 패브릭 커튼", "코지 린넨 창 커튼", "화이트 쉬어 커튼"]),

    # ── 화병·오브제 (vase) ─────────────────────────────────────────
    ("ceramic vase interior", "vase", "세라믹 화병",
     ["세라믹 무광 화병", "베이지 도자기 화병", "미니멀 세라믹 오브제",
      "핸드메이드 세라믹 화병", "스톤웨어 화병", "아이보리 세라믹 베이스"]),
    ("dried flowers vase", "vase", "드라이플라워",
     ["드라이플라워 도자기 화병", "유칼립투스 드라이 플라워", "포푸리 드라이 부케",
      "빈티지 앰버 화병", "자작나무 드라이 화병", "내추럴 드라이플라워 세트"]),
    ("sculpture decor shelf", "vase", "인테리어 오브제",
     ["미니멀 오브제 조각", "아르떼 세라믹 오브제", "우드 오브제 트레이",
      "메탈 라인 오브제", "스톤 오브제 세트", "빈티지 브라스 오브제"]),
    ("candle holder decor", "vase", "캔들 홀더",
     ["앰버 글라스 캔들 홀더", "브라스 캔들 홀더", "세라믹 캔들 홀더",
      "우드 캔들 홀더", "미니멀 캔들 홀더 세트", "스톤 캔들 홀더"]),

    # ── 벽꾸미기 (wall) ────────────────────────────────────────────
    ("minimalist wall art", "wall", "인테리어 포스터",
     ["미니멀 라인 아트 포스터", "베이지 톤 추상화 포스터", "스칸디 타이포 포스터",
      "모노크롬 아트 프린트", "우드 톤 풍경 포스터", "코지 보태니컬 포스터"]),
    ("picture frame wall interior", "wall", "원목 액자",
     ["오크 원목 액자", "미니멀 프레임 액자", "월넛 슬림 액자",
      "갤러리 월 프레임 세트", "우드 톤 포토 프레임", "아이보리 우드 액자"]),
    ("round mirror wall interior", "wall", "라운드 거울",
     ["라탄 라운드 미러", "골드 프레임 라운드 거울", "미니멀 벽걸이 거울",
      "아치형 벽 미러", "우드 프레임 라운드 미러", "슬림 벽면 거울"]),
    ("wall shelf decor", "wall", "벽걸이 선반",
     ["오크 원목 벽선반", "플로팅 월 선반", "미니멀 벽걸이 선반",
      "우드 톤 디스플레이 선반", "코지 월 데코 선반", "원목 벽면 수납 선반"]),

    # ── 테이블·수납 (table) ────────────────────────────────────────
    ("wood side table interior", "table", "원목 사이드 테이블",
     ["오크 원목 사이드 테이블", "월넛 라운드 협탁", "우드 톤 미니 사이드 테이블",
      "스툴 사이드 테이블", "미니멀 협탁 테이블", "빈티지 원목 보조 테이블"]),
    ("coffee table decor living room", "table", "거실 테이블",
     ["트레이 커피 테이블", "원목 라운드 거실 테이블", "글래스 커피 테이블",
      "코지 우드 티 테이블", "모던 슬림 거실 테이블", "내추럴 우드 커피 테이블"]),
    ("shelf storage interior", "table", "오픈 선반",
     ["오픈 선반 수납장", "우드 톤 수납 선반", "미니멀 책장 수납장",
      "아이언 프레임 수납장", "코지 우드 오픈 선반", "모던 코너 수납장"]),
    ("rattan basket interior", "table", "라탄 수납",
     ["라탄 수납 바스켓", "핸드메이드 라탄 바구니", "우드 톤 수납 트레이",
      "라탄 빈티지 바구니", "내추럴 라탄 수납함", "코지 패브릭 수납 바스켓"]),
]

# 카테고리별 스타일링 팁 (회전)
TIPS = {
    "lamp": [
        "전구는 2700K 웜화이트로 맞추면 저녁 공간이 한결 부드러워집니다.",
        "협탁 위 30cm 이하 미니 램프로 침실 코너에 은은한 포인트를 주세요.",
        "펜던트는 식탁 중앙보다 60~80cm 낮게 달면 음식이 더 따뜻해 보입니다.",
        "우드 가구 옆 브라스·앰버 소재 조명은 공간에 깊이를 더해 줍니다.",
        "스탠드 조명은 소파 등받이 높이보다 살짝 높게 두면 빛이 부드럽게 퍼집니다.",
        "캔들 조명은 거울 앞에 두면 빛이 두 배로 반사돼 분위기가 살아납니다.",
    ],
    "rug": [
        "러그는 소파 앞다리가 10cm 정도 걸치게 깔면 거실이 넓어 보입니다.",
        "무채색 벽에 베이지·아이보리 패브릭을 더하면 공간이 훨씬 따뜻해집니다.",
        "쿠션은 2~3개를 색조 차이로 겹쳐 놓으면 셋의 무게감이 자연스럽습니다.",
        "커튼은 창틀보다 15cm 넓게 설치하면 창이 더 커 보입니다.",
        "담요는 소파 팔걸이에 느슨하게 걸쳐 두면 코지한 느낌이 살아납니다.",
        "러그 아래 미끄럼 방지 패드를 깔면 밀림 없이 오래 사용할 수 있습니다.",
    ],
    "vase": [
        "화병은 꽃보다 먼저 빈 공간의 '선'을 정해 주는 오브제로 고르세요.",
        "비슷한 톤의 화병 2~3개를 높낮이 있게 묶으면 선반이 화보처럼 보입니다.",
        "드라이플라워는 유칼립투스·포푸리처럼 색이 바래지 않는 소재가 좋습니다.",
        "캔들 홀더는 트레이 위에 모아 두면 테이블이 단정해집니다.",
        "화병 입구가 좁은 제품은 가지 수가 적어도 풍성해 보입니다.",
        "오브제는 삼각 구도로 배치하면 시선이 자연스럽게 머뭅니다.",
    ],
    "wall": [
        "액자는 시선 높이(중심 145~150cm)에 맞추면 가장 편안해 보입니다.",
        "갤러리 월은 큰 작품 하나를 중심으로 작은 액자를 5~8cm 간격으로 배치하세요.",
        "거울은 창 반대쪽 벽에 걸면 낮에도 공간이 밝아집니다.",
        "벽선반 위에는 책·화분·오브제를 3개 이하로 두면 깔끔합니다.",
        "포스터는 여백이 넓은 프레임에 넣으면 집이 아니라 갤러리처럼 보입니다.",
        "원목 액자는 베이지 벽과 잘 어울려 따뜻한 분위기를 만듭니다.",
    ],
    "table": [
        "사이드 테이블은 소파 팔걸이 높이와 비슷한 제품이 균형에 좋습니다.",
        "선반은 '자주 쓰는 것·보여 주고 싶은 것·숨길 것'으로 3단 구분해 보세요.",
        "라탄 바스켓에 담요·잡지를 담으면 어수선함이 사라집니다.",
        "테이블 위 트레이 하나면 소품이 정리되고 사진이 예뻐집니다.",
        "원목 가구는 밝은 오크·월넛을 섞어도 톤만 맞추면 잘 어울립니다.",
        "오픈 선반은 물건을 70%만 채워 여백을 남겨 두는 것이 포인트입니다.",
    ],
}

# 무드 키워드 매핑 (alt_description + 검색어 기준)
MOOD_KW = {
    "minimal": r"minimal|white|scandi|nordic|clean|simple|monochrome|linen|plain|beige|light|ivory|cream|bright",
    "wood": r"wood|wooden|oak|walnut|timber|rattan|wicker|bamboo|natural|clay|terracotta|brass|amber|earth|brown|warm",
    "modern": r"modern|contemporary|glass|black|dark|marble|chrome|steel|metal|geometric|sleek|loft|arch|gold|gray|grey",
    "cozy": r"cozy|candle|candles|blanket|knit|soft|bed|pillow|cushion|throw|sunlight|rustic|comfort|warm|homely|reading|armchair",
}
CAT_FALLBACK = {"lamp": "cozy", "rug": "cozy", "vase": "minimal", "wall": "minimal", "table": "wood"}

BRAND_RE = re.compile(
    r"\b(?:logo|trademark|brand|nike|adidas|starbucks|coca[- ]?cola|pepsi|lego|disney|sony|sonos|marshall|dyson|iphone|macbook|samsung|tesla|bmw|gucci|chanel|zara|ikea)\b",
    re.I,
)

# 카테고리별 관련성 키워드 — 사진 설명(alt)이 해당 소품을 실제로 담고 있는지 확인
RELEVANCE_RE = {
    "lamp": r"\b(lamp|lamps|light|lights|chandelier|lantern|sconce|candle|candles|lighting)\b",
    "rug": r"\b(rug|carpet|blanket|throw|pillow|pillows|cushion|cushions|curtain|curtains|sofa|couch|textile|linen|bedding)\b",
    "vase": r"\b(vase|vases|ceramic|flower|flowers|branch|branches|object|objects|sculpture|bust|statue|candle|candles|figurine|pottery|decor)\b",
    "wall": r"\b(poster|posters|frame|frames|art|artwork|mirror|shelf|shelves|picture|pictures|painting|print|prints|wall)\b",
    "table": r"\b(table|tables|shelf|shelves|bookshelf|bookcase|cabinet|basket|baskets|rattan|wicker|drawer|nightstand|storage|sideboard)\b",
}
NEG_RE = re.compile(
    r"\b(laptop|computer|warehouse|library|keyboard|monitor|phone|smartphone|car|vehicle|food|pizza|burger|cake|cat|dog|man|woman|girl|boy|person|people|hand|hands|holding|selfie|camera|sneakers|shoe|shop|store|supermarket|grocery|market)\b",
    re.I,
)
# 수동 검수로 뺀 사진(매장 진열대·문구 오브제 등 — 큐레이션 톤과 맞지 않음)
EXCLUDE_IDS = {"ncKxCn5SI3A", "n83UOvQbbcI", "F6WAKVEF4hg", "UEsWPZCp_dE", "fEgC_i7JIMU"}


def is_relevant(alt: str, cat: str) -> bool:
    a = alt.lower()
    return bool(re.search(RELEVANCE_RE[cat], a)) and not NEG_RE.search(a)


def with_utm(url: str) -> str:
    sep = "&" if "?" in url else "?"
    if "utm_source=" in url:
        return url
    return f"{url}{sep}{UTM}"


def fetch(query: str, page: int = 1, per_page: int = 30):
    key = os.environ.get("UNSPLASH_ACCESS_KEY", "")
    if not key:
        raise RuntimeError("UNSPLASH_ACCESS_KEY is not set")
    params = urllib.parse.urlencode({"query": query, "per_page": per_page, "page": page})
    req = urllib.request.Request(
        f"{API}?{params}",
        headers={"Authorization": "Client-ID " + key, "Accept-Version": "v1", "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read()), r.headers.get("X-Ratelimit-Remaining")


def pick_moods(alt: str, query: str, cat: str):
    text = (alt + " " + query).lower()
    hits = [m for m in ("minimal", "wood", "modern", "cozy") if re.search(MOOD_KW[m], text)]
    if not hits:
        hits = [CAT_FALLBACK[cat]]
    # 최대 2개 (앞선 매칭 우선, fallback은 뒤에)
    seen = []
    for m in hits:
        if m not in seen:
            seen.append(m)
    return seen[:2]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--per-query", type=int, default=6)
    ap.add_argument("--target", type=int, default=120)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--from-cache", action="store_true")
    args = ap.parse_args()

    if args.dry_run:
        for q, cat, kq, titles in QUERIES:
            print(f"{cat:5} | {q:38} → {kq}")
        print("queries:", len(QUERIES), "target:", args.target)
        return

    os.makedirs(DATA, exist_ok=True)
    os.makedirs(RAW, exist_ok=True)

    items = []
    seen_ids = set()
    stats = {"calls": 0, "raw": 0, "filtered_brand": 0, "filtered_plus": 0, "filtered_irrelevant": 0, "dupe": 0, "remaining": None}
    tip_idx = {c["id"]: 0 for c in CATS}
    title_used = set()

    # 1) 각 쿼리의 원본 결과를 모아 관련성 필터를 통과한 후보 목록을 만든다
    candidates = []  # (q, cat, kq, titles, p, alt)
    for q, cat, kq, titles in QUERIES:
        cache_path = os.path.join(RAW, re.sub(r"[^a-z0-9]+", "_", q.lower()) + ".json")
        if args.from_cache and os.path.exists(cache_path):
            data = json.load(open(cache_path))
            remaining = "cache"
        else:
            try:
                data, remaining = fetch(q, 1, 30)
            except Exception as e:
                print(f"[WARN] query failed: {q} — {e}", file=sys.stderr)
                continue
            stats["calls"] += 1
            stats["remaining"] = remaining
            with open(cache_path, "w") as f:
                json.dump(data, f, ensure_ascii=False)
            time.sleep(0.4)
        good = []
        for p in data.get("results", []):
            stats["raw"] += 1
            if p.get("premium") or p.get("plus") or p.get("sponsorship"):
                stats["filtered_plus"] += 1
                continue
            alt = (p.get("alt_description") or p.get("description") or "").strip()
            text = " ".join([alt, p.get("slug") or ""])
            if BRAND_RE.search(text):
                stats["filtered_brand"] += 1
                continue
            if not alt or not is_relevant(alt, cat):
                stats["filtered_irrelevant"] += 1
                continue
            pid = p.get("id")
            if not pid or pid in seen_ids or pid in EXCLUDE_IDS:
                stats["dupe"] += 1
                continue
            seen_ids.add(pid)
            good.append((q, cat, kq, titles, p, alt))
        candidates.append(good)
        print(f"[{q:38}] candidates {len(good):2}", flush=True)

    # 2) 쿼리별로 균형 있게 뽑고, 모자라면 카테고리 수가 가장 적은 쪽에서 target까지 채운다
    queues = [list(g) for g in candidates]
    chosen = []
    round_i = 0
    while len(chosen) < args.target:
        added = False
        for qu in queues:
            if round_i < args.per_query and round_i < len(qu):
                chosen.append(qu[round_i])
                added = True
                if len(chosen) >= args.target:
                    break
        if not added:
            break
        round_i += 1
    # 남는 후보가 있는 쿼리(아직 안 뽑은것부터)에서 카테고리 균형을 맞춰 채움
    cursor = {id(qu): args.per_query for qu in queues}
    while len(chosen) < args.target:
        cat_count = {c["id"]: 0 for c in CATS}
        for (q, cat, kq, titles, p, alt) in chosen:
            cat_count[cat] += 1
        best = None
        for qu in queues:
            i = cursor[id(qu)]
            if i < len(qu):
                c = qu[i][1]
                if best is None or cat_count[c] < cat_count[best[0]]:
                    best = (c, qu, i)
        if best is None:
            break
        c, qu, i = best
        chosen.append(qu[i])
        cursor[id(qu)] = i + 1

    # 3) 최종 아이템 구성 (카테고리별 팁·제목 로테이션)
    MODS = ["코지", "내추럴", "클래식", "모던", "빈티지", "웜"]
    extra_n = 0
    for (q, cat, kq, titles, p, alt) in chosen:
        # 제목: 쿼리별 후보 중 아직 안 쓴 것 (다 쓰면 수식어를 붙여 새 이름)
        title = next((t for t in titles if t not in title_used), None)
        if title is None:
            title = f"{MODS[extra_n % len(MODS)]} {titles[0]}"
            extra_n += 1
        title_used.add(title)

        tips = TIPS[cat]
        tip = tips[tip_idx[cat] % len(tips)]
        tip_idx[cat] += 1

        moods = pick_moods(alt, q, cat)
        urls = p.get("urls") or {}
        regular = with_utm(urls.get("regular", ""))
        small = with_utm(urls.get("small", ""))
        user = p.get("user") or {}
        pid = p.get("id")
        photo_html = (p.get("links") or {}).get("html") or f"https://unsplash.com/photos/{pid}"
        author_html = (user.get("links") or {}).get("html") or ""

        items.append({
            "id": pid,
            "title": title,
            "cat": cat,
            "moods": moods,
            "tip": tip,
            "q": kq,
            "img": regular,
            "thumb": small,
            "w": p.get("width") or 0,
            "h": p.get("height") or 0,
            "color": p.get("color") or "#EFE7DB",
            "alt": alt or title,
            "author": user.get("name") or "Unsplash",
            "authorHandle": "@" + (user.get("username") or "unsplash"),
            "authorUrl": with_utm(author_html) if author_html else with_utm("https://unsplash.com/"),
            "photoUrl": with_utm(photo_html),
        })

    out = {
        "app": "홈픽ON",
        "generated": datetime.now(KST).isoformat(timespec="seconds"),
        "partner_id": PARTNER_ID,
        "coupang_link": COUPANG_LINK,
        "coupang_disclosure": DISCLOSURE,
        "source": "Unsplash",
        "utm": UTM,
        "cats": CATS,
        "moods": MOODS,
        "total": len(items),
        "items": items,
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)

    from collections import Counter
    print("\nitems:", len(items))
    print("cats:", dict(Counter(i["cat"] for i in items)))
    print("moods:", dict(Counter(m for i in items for m in i["moods"])))
    print("stats:", stats)
    print("saved:", OUT)


if __name__ == "__main__":
    main()
