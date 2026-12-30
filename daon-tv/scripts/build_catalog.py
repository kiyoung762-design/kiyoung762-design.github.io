#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
다온TV 통합 카탈로그 빌더
--------------------------------
18개 영상모음 앱(사건파일·춤쌤·영화파일 … 웹툰파일)의 라이브 videos.json 을 읽어
중복을 제거한 단일 인덱스(data/catalog.json)와 채널 메타(data/channels.json)를 만든다.

사용법:
    python3 scripts/build_catalog.py            # 라이브 데이터 우선, 실패 시 로컬 사본 폴백
    python3 scripts/build_catalog.py --local    # 로컬 워크스페이스 사본만 사용(오프라인)
    python3 scripts/build_catalog.py --live     # 라이브만 사용(폴백 없음)

18개 앱이 새벽마다 자동 수집을 마치면 이 스크립트 한 번만 돌리면 된다.
기존 18개 저장소는 읽기만 하며 절대 수정하지 않는다.
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone, timedelta

KST = timezone(timedelta(hours=9))
PAGES_BASE = "https://kiyoung762-design.github.io"
PARTNER_ID = "AF1925764"
COUPANG_LINK = "https://link.coupang.com/re/AFFSRP?pageKey={q}&lptag=" + PARTNER_ID
COUPANG_DISCLOSURE = "이 배너는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."

# 순서 = 통합 카탈로그의 채널 순서이자 중복 영상이 겹칠 때 우선권을 갖는 순서.
CHANNELS = [
    dict(id="case", slug="danceshorts", name="사건파일", emoji="🚨", cat="story", accent="#ff6b6b",
         tagline="실화 범죄·미스터리", desc="광고 없이 보는 실화 범죄·미스터리 영상",
         coupang=dict(q="호신용품", label="호신용품·블랙박스")),
    dict(id="dance", slug="chumssem", name="춤쌤", emoji="💃", cat="life", accent="#ff8ad1",
         tagline="K-POP 안무·댄스 강의", desc="K-POP 안무부터 힙합·셔플·라인댄스까지, 춤 강의 영상",
         coupang=dict(q="블루투스 스피커", label="블루투스 스피커·요가매트·운동복")),
    dict(id="movie", slug="movie-file", name="영화파일", emoji="🎬", cat="story", accent="#f0c46c",
         tagline="영화 리뷰·결말 요약", desc="영화 리뷰부터 결말 해설·명작 요약까지, 영화 이야기 영상",
         coupang=dict(q="빔프로젝터", label="빔프로젝터·팝콘·담요")),
    dict(id="homerun", slug="homerun-file", name="홈런파일", emoji="⚾", cat="sports", accent="#5fd38d",
         tagline="KBO 하이라이트", desc="KBO·구단 공식 야구 하이라이트",
         coupang=dict(q="야구 응원용품", label="야구 응원용품·스포츠 텀블러")),
    dict(id="mukbang", slug="mukbang-file", name="먹방파일", emoji="🍳", cat="life", accent="#ffb057",
         tagline="먹방·요리", desc="먹방·요리 영상",
         coupang=dict(q="밀키트", label="인기 밀키트·간식 세트")),
    dict(id="fun", slug="fun-file", name="꿀잼파일", emoji="😂", cat="life", accent="#ffd55a",
         tagline="예능·웃긴 영상", desc="예능·웃긴 영상",
         coupang=dict(q="간식", label="간식·안주·쿠션")),
    dict(id="travel", slug="travel-file", name="여행파일", emoji="🌍", cat="life", accent="#4fd1c5",
         tagline="국내·해외 여행·풍경", desc="국내·해외 여행과 풍경 영상",
         coupang=dict(q="여행용 캐리어", label="여행용 캐리어·보조배터리·압축팩")),
    dict(id="fishing", slug="fishing-file", name="낚시파일", emoji="🎣", cat="sports", accent="#5aa2ff",
         tagline="낚시·캠핑·아웃도어", desc="낚시·캠핑·아웃도어 영상",
         coupang=dict(q="낚시 장비", label="낚시 장비·쿨러백·낚시의자")),
    dict(id="love", slug="love-file", name="썰파일", emoji="🗣️", cat="story", accent="#c792ea",
         tagline="사연·썰 스토리텔링", desc="사연·썰 스토리텔링 영상",
         coupang=dict(q="이어폰", label="이어폰·무드등·커피")),
    dict(id="basketball", slug="basketball-ssem", name="농구쌤", emoji="🏀", cat="sports", accent="#ff8a4c",
         tagline="농구 기술·스킬 트레이닝", desc="드리블·슛폼·레이업·덩크까지 농구 기술 영상",
         coupang=dict(q="농구공", label="농구공·농구화·농구복")),
    dict(id="baseball", slug="baseball-ssem", name="야구쌤", emoji="🧢", cat="sports", accent="#6ea8ff",
         tagline="야구 기술·레슨", desc="타격·투구·수비·주루까지 야구 기술 영상",
         coupang=dict(q="야구 글러브", label="야구배트·글러브·야구공")),
    dict(id="bullyun", slug="bullyun-file", name="불륜썰", emoji="🔥", cat="story", accent="#ff6f91",
         tagline="불륜·배신·이혼 사연", desc="불륜·배신·이혼 사연과 변호사 상담, 드라마 요약",
         coupang=dict(q="심리학 도서", label="심리·연애 도서·힐링 차")),
    dict(id="detective", slug="detective-file", name="명탐정파일", emoji="🕵️", cat="mystery", accent="#8ab4ff",
         tagline="미제사건·추리·미스터리", desc="미제사건 추적부터 추리·반전 영화, 프로파일링, 세계 미스터리",
         coupang=dict(q="추리소설", label="추리소설·추리 보드게임·무드등")),
    dict(id="toon", slug="short-toon", name="단편만화파일", emoji="📚", cat="toon", accent="#ffa8c8",
         tagline="단편 애니·만화", desc="짧은 애니메이션과 단편 만화",
         coupang=dict(q="만화책", label="만화책·드로잉북·태블릿 거치대")),
    dict(id="cider", slug="cider-file", name="사이다썰", emoji="🥤", cat="story", accent="#6ee7b7",
         tagline="통쾌한 사이다 사연", desc="직장 갑질 참교육부터 진상 역관광, 시댁·가족 사이다, 인생 역전·복수",
         coupang=dict(q="탄산수", label="탄산수·스트레스볼·힐링 간식")),
    dict(id="adult", slug="adult-counsel", name="어른의 상담실", emoji="💬", cat="story", accent="#d98cff",
         tagline="성건강·부부·연애 심리", desc="전문의 성건강부터 중년 활력·호르몬, 부부 소통·권태기, 연애 심리",
         coupang=dict(q="부부 심리 도서", label="활력 영양제·부부 심리 도서·아로마")),
    dict(id="tracking", slug="tracking-detective", name="탐정추적파일", emoji="🔎", cat="mystery", accent="#9fb4ff",
         tagline="탐정·불륜 추적·증거", desc="탐정 현장 썰·불륜·외도 추적·변호사 증거 가이드·사기·잠적 추적",
         coupang=dict(q="호신용품", label="호신용품·블랙박스·도서")),
    dict(id="webtoon", slug="webtoon-file", name="웹툰파일", emoji="📖", cat="toon", accent="#f5c76a",
         tagline="웹툰 리뷰·몰아보기", desc="전편 몰아보기·결말포함 총정리·명작 리뷰·원작 애니",
         coupang=dict(q="웹툰 단행본", label="웹툰 단행본·태블릿 거치대·스타일러스")),
]

CATS = [
    dict(id="all", name="전체", emoji="✦", sub="18개 채널 모든 영상"),
    dict(id="sports", name="스포츠", emoji="🏆", sub="홈런·농구·야구·낚시"),
    dict(id="story", name="스토리/썰", emoji="🔥", sub="사건·영화·썰·불륜·사이다·상담"),
    dict(id="mystery", name="미스터리/추리", emoji="🕵️", sub="명탐정·탐정추적"),
    dict(id="life", name="라이프/재미", emoji="🍿", sub="먹방·여행·꿀잼·춤쌤"),
    dict(id="toon", name="만화/웹툰", emoji="📚", sub="단편만화·웹툰"),
]

UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36"
VIEWS_RE = re.compile(r"([\d,]+)")


def parse_views(v):
    """'조회수 722,384회' → 722384, 없으면 0"""
    if not v:
        return 0
    m = VIEWS_RE.search(str(v).replace(" ", ""))
    if not m:
        return 0
    try:
        return int(m.group(1).replace(",", ""))
    except ValueError:
        return 0


def fetch_json(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        status = getattr(r, "status", 200)
        raw = r.read()
    return status, json.loads(raw.decode("utf-8")), len(raw)


def clean_text(s, limit=None):
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    if limit and len(s) > limit:
        s = s[:limit].rstrip()
    return s


def main():
    ap = argparse.ArgumentParser(description="다온TV 통합 카탈로그 빌더")
    ap.add_argument("--live", action="store_true", help="라이브 데이터만 사용")
    ap.add_argument("--local", action="store_true", help="로컬 사본만 사용")
    ap.add_argument("--out-dir", default=None, help="출력 폴더 (기본: 저장소/data)")
    ap.add_argument("--workspace", default=None, help="로컬 앱 폴더들의 부모 (기본: 저장소 상위 폴더)")
    args = ap.parse_args()

    repo_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_dir = args.out_dir or os.path.join(repo_dir, "data")
    ws_dir = args.workspace or os.path.dirname(repo_dir)
    os.makedirs(out_dir, exist_ok=True)

    seen = {}
    videos = []
    channels_meta = []
    duplicates = []
    fetch_issues = []

    for c in CHANNELS:
        url = f"{PAGES_BASE}/{c['slug']}/data/videos.json"
        local_path = os.path.join(ws_dir, c["slug"], "data", "videos.json")
        used = None
        status = None
        raw_bytes = 0
        fetched = 0

        if not args.local:
            try:
                status, data, raw_bytes = fetch_json(url)
                if not isinstance(data, list):
                    raise ValueError("videos.json 이 배열이 아님")
                used = "live"
                fetched = 1
            except Exception as e:  # noqa: BLE001
                fetch_issues.append(dict(slug=c["slug"], url=url, error=str(e)))
                if args.live:
                    raise

        if used is None:
            if not os.path.exists(local_path):
                raise SystemExit(f"[{c['slug']}] 데이터를 얻지 못했습니다: {url}")
            with open(local_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            used = "local"
            status = 0
            raw_bytes = os.path.getsize(local_path)

        kept = 0
        ch_dups = 0
        tag_count = {}
        with_views = 0
        for v in data:
            vid = str(v.get("id") or "").strip()
            title = clean_text(v.get("title"))
            if not vid or not title:
                continue
            if vid in seen:
                ch_dups += 1
                duplicates.append(dict(id=vid, kept=seen[vid], dropped=c["slug"], title=title[:80]))
                continue
            seen[vid] = c["slug"]
            tag = clean_text(v.get("tag"))
            tag_count[tag] = tag_count.get(tag, 0) + 1
            rec = dict(
                i=vid,
                t=title,
                y=clean_text(v.get("channel")),
                c=c["id"],
                g=tag,
                l=int(v.get("len") or 0),
                d=clean_text(v.get("desc")),
            )
            views = parse_views(v.get("views"))
            if views:
                rec["v"] = views
                with_views += 1
            videos.append(rec)
            kept += 1

        channels_meta.append(dict(
            id=c["id"], slug=c["slug"], name=c["name"], emoji=c["emoji"], cat=c["cat"],
            accent=c["accent"], tagline=c["tagline"], desc=c["desc"],
            page=f"{PAGES_BASE}/{c['slug']}/",
            data_url=url,
            count=kept,
            source_count=len(data),
            duplicates_removed=ch_dups,
            with_views=with_views,
            tags=[dict(name=k, count=n) for k, n in sorted(tag_count.items(), key=lambda x: -x[1]) if k],
            coupang=dict(label=c["coupang"]["label"], q=c["coupang"]["q"],
                         url=COUPANG_LINK.format(q=urllib.parse.quote(c["coupang"]["q"]))),
            fetch=dict(mode=used, http=status, bytes=raw_bytes),
        ))
        print(f"  {c['emoji']} {c['name']:<8} {kept:>4}편  (원본 {len(data):>4} / 중복 {ch_dups} / {used}{'' if not status else ' HTTP ' + str(status)})")

    counts_by_cat = {}
    for c in CHANNELS:
        counts_by_cat[c["cat"]] = counts_by_cat.get(c["cat"], 0) + next(m["count"] for m in channels_meta if m["id"] == c["id"])

    now = datetime.now(KST)
    generated = now.isoformat(timespec="seconds")
    catalog = dict(
        app="다온TV",
        generated=generated,
        total=len(videos),
        source_total=sum(m["source_count"] for m in channels_meta),
        duplicates_removed=len(duplicates),
        partner_id=PARTNER_ID,
        coupang_link=COUPANG_LINK,
        coupang_disclosure=COUPANG_DISCLOSURE,
        cats=[dict(id=x["id"], name=x["name"], emoji=x["emoji"], sub=x["sub"], count=counts_by_cat.get(x["id"], len(videos))) for x in CATS],
        channels=[dict(id=m["id"], slug=m["slug"], name=m["name"], emoji=m["emoji"], cat=m["cat"],
                       accent=m["accent"], tagline=m["tagline"], count=m["count"],
                       coupang=dict(q=m["coupang"]["q"], label=m["coupang"]["label"])) for m in channels_meta],
        videos=videos,
    )
    channels_doc = dict(
        app="다온TV",
        generated=generated,
        total_channels=len(channels_meta),
        total_videos=len(videos),
        source_total=catalog["source_total"],
        duplicates_removed=len(duplicates),
        duplicates=duplicates,
        fetch_issues=fetch_issues,
        channels=channels_meta,
    )

    cat_path = os.path.join(out_dir, "catalog.json")
    ch_path = os.path.join(out_dir, "channels.json")
    with open(cat_path, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, separators=(",", ":"))
    with open(ch_path, "w", encoding="utf-8") as f:
        json.dump(channels_doc, f, ensure_ascii=False, indent=1)

    # 무결성 자체 점검
    ids = [x["i"] for x in videos]
    assert len(ids) == len(set(ids)), "중복 영상 ID가 남아 있습니다"
    assert len(channels_meta) == 18, "채널은 정확히 18개여야 합니다"
    print(f"\n✅ 통합 카탈로그: 채널 {len(channels_meta)}개 · 원본 {catalog['source_total']}편 → 중복 {len(duplicates)}편 제거 → 최종 {len(videos)}편")
    print(f"   {cat_path} ({os.path.getsize(cat_path):,} bytes)")
    print(f"   {ch_path} ({os.path.getsize(ch_path):,} bytes)")


if __name__ == "__main__":
    import urllib.parse  # noqa: E402  (quote 사용)
    main()
