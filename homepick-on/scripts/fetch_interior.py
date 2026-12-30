#!/usr/bin/env python3
"""홈픽ON — Unsplash 인테리어 소품 화보 수집 스크립트 (v2 · 8개 카테고리 336장).

· Unsplash 공식 API에서 인테리어 소품(조명·러그·화병·벽꾸미기·테이블·식물·식기·향초) 사진을
  검색해 data/items.json 한 파일로 저장한다.
· 이미지는 저장소에 복사하지 않는다(핫링크). images.unsplash.com CDN URL에
  utm_source=homepick_on&utm_medium=referral 을 붙여 그대로 쓴다.
· plus(유료) · 스폰서 · 브랜드/로고 사진은 제외한다.
· API 키는 환경변수 UNSPLASH_ACCESS_KEY 에서만 읽는다. 값은 절대 출력·저장하지 않는다.
· X-Ratelimit-Remaining 이 --min-remaining 이하가 되면 API 호출을 스스로 멈춘다.

사용법:
  UNSPLASH_ACCESS_KEY="$UNSPLASH_ACCESS_KEY" python3 homepick-on/scripts/fetch_interior.py
  python3 homepick-on/scripts/fetch_interior.py --from-cache     # 저장된 data/_raw 캐시만으로 재구성 (API 0회)
  python3 homepick-on/scripts/fetch_interior.py --dry-run        # API 호출 없이 쿼리 구성만 확인

동작:
  · items.json 이 이미 있으면 그 항목(기존 120장)을 그대로 유지하고, 카테고리별 TARGETS 부족분만
    캐시/새 검색 결과에서 채워 뒤에 덧붙인다. (기존 id·제목·팁 변경 없음)
  · 캐시 파일: data/_raw/{query_slug}.json (1페이지), data/_raw/{query_slug}__p{n}.json (n페이지)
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
from collections import OrderedDict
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
    {"id": "plant", "name": "식물·화분", "emoji": "🌿", "sub": "몬스테라 · 선인장 · 세라믹 화분"},
    {"id": "tableware", "name": "식기·주방소품", "emoji": "☕", "sub": "머그컵 · 그릇 · 원목 도마 · 트레이"},
    {"id": "scent", "name": "향초·디퓨저", "emoji": "🕯️", "sub": "소이 캔들 · 리드 디퓨저 · 인센스"},
]

# 카테고리별 최종 목표 장수 — 합계 336장 (5종 48 + 신규 3종 32)
TARGETS = {"lamp": 48, "rug": 48, "vase": 48, "wall": 48, "table": 48,
           "plant": 32, "tableware": 32, "scent": 32}

MOODS = [
    {"id": "minimal", "name": "미니멀", "emoji": "🤍"},
    {"id": "wood", "name": "우드·웜", "emoji": "🪵"},
    {"id": "modern", "name": "모던", "emoji": "◼️"},
    {"id": "cozy", "name": "코지", "emoji": "🕯️"},
]

# (검색어, 카테고리, 쿠팡 검색어, 한글 소품명 후보 12개, 캐시할 페이지 수(기본 1))
QUERIES = [
    # ── 조명 (lamp) ────────────────────────────────────────────────
    ("table lamp interior", "lamp", "테이블 램프",
     ["웜 글로우 테이블 램프", "린넨 갓 미니 테이블 램프", "브라스 스템 테이블 조명",
      "세라믹 베이스 테이블 램프", "스칸디 무드 테이블 램프", "앰버 글라스 테이블 램프",
      "우드 베이스 테이블 램프", "무광 세라믹 미니 램프", "라탄 갓 테이블 램프",
      "모던 슬림 테이블 조명", "빈티지 글라스 테이블 램프", "코지 패브릭 테이블 램프"]),
    ("floor lamp living room", "lamp", "플로어 스탠드 조명",
     ["모던 아크 플로어 램프", "트라이포드 원목 스탠드 조명", "웜 패브릭 플로어 램프",
      "슬림 메탈 스탠딩 조명", "북유럽 플로어 스탠드", "빈티지 폴 램프",
      "무드 패브릭 스탠드 조명", "오크 트라이포드 플로어 램프", "세라믹 베이스 플로어 램프",
      "모던 골드 스탠딩 조명", "코지 리딩 스탠드 램프", "북유럽 우드 플로어 라이트"]),
    ("pendant light interior", "lamp", "펜던트 조명",
     ["페이퍼 펜던트 조명", "우드 돔 펜던트 램프", "글래스 글로브 펜던트",
      "주방 펜던트 행잉 조명", "라탄 펜던트 램프", "미니멀 펜던트 라이트",
      "티크 우드 펜던트 조명", "스모크 글라스 펜던트", "세라믹 돔 펜던트 램프",
      "모던 블랙 펜던트 조명", "코지 페이퍼 랜턴 조명", "빈티지 브라스 펜던트"]),
    ("candle cozy decor", "lamp", "무드등",
     ["앰버 캔들 무드등", "소이 캔들 워머 조명", "캔들홀더 무드 램프",
      "유리 돔 캔들 램프", "코지 캔들 조명", "웜 화이트 무드등",
      "미니멀 테이블 무드등", "우드 베이스 무드등", "세라믹 무드등",
      "빈티지 랜턴 무드등", "무선 미니 무드등", "웜 글로우 스탠드 램프"]),

    # ── 러그·패브릭 (rug) ──────────────────────────────────────────
    ("cozy living room rug", "rug", "거실 러그",
     ["베이지 버클리 거실 러그", "보헤미안 태슬 러그", "아이보리 셔기 카펫",
      "우드 톤 패브릭 러그", "모던 라운드 러그", "코지 울 러그",
      "내추럴 황마 러그", "미니멀 베이지 카펫", "빈티지 페르시안 러그",
      "스칸디 기하 패턴 러그", "플러시 샤기 러그", "우드 톤 라탄 러그"]),
    ("throw blanket sofa", "rug", "소파 담요",
     ["울 니트 커버 담요", "린넨 소파 블랭킷", "헤링본 패브릭 담요",
      "무스탕 터치 소파 담요", "차분한 베이지 블랭킷", "핸드메이드 태슬 담요",
      "코지 체크 담요", "내추럴 린넨 담요", "워플 소파 블랭킷",
      "빈티지 울 담요", "아이보리 니트 담요", "모던 그레이 담요"]),
    ("cushion pillow interior", "rug", "소파 쿠션",
     ["린넨 소파 쿠션", "볼스터 코튼 쿠션", "우드 톤 패브릭 쿠션",
      "자카드 패턴 쿠션 커버", "코지 벨벳 쿠션", "미니멀 사각 쿠션",
      "베이지 린넨 쿠션 커버", "테슬 장식 쿠션", "빈티지 태슬 쿠션",
      "모던 스트라이프 쿠션", "코지 보클 쿠션", "내추럴 패브릭 쿠션"]),
    ("linen curtain window", "rug", "린넨 커튼",
     ["내추럴 린넨 커튼", "쉬폰 시어 커튼", "암막 린넨 커튼",
      "우드 톤 패브릭 커튼", "코지 린넨 창 커튼", "화이트 쉬어 커튼",
      "베이지 린넨 커튼", "아이보리 암막 커튼", "모던 그레이 쉬어 커튼",
      "빈티지 플라워 커튼", "우드 톤 린넨 커튼", "내추럴 쉬어 창 커튼"]),

    # ── 화병·오브제 (vase) ─────────────────────────────────────────
    ("ceramic vase interior", "vase", "세라믹 화병",
     ["세라믹 무광 화병", "베이지 도자기 화병", "미니멀 세라믹 오브제",
      "핸드메이드 세라믹 화병", "스톤웨어 화병", "아이보리 세라믹 베이스",
      "모던 화이트 화병", "빈티지 글레이즈 화병", "우드 톤 세라믹 화병",
      "미니 세라믹 화병", "코지 도자기 화병", "라탄 커버 화병"]),
    ("dried flowers vase", "vase", "드라이플라워",
     ["드라이플라워 도자기 화병", "유칼립투스 드라이 플라워", "포푸리 드라이 부케",
      "빈티지 앰버 화병", "자작나무 드라이 화병", "내추럴 드라이플라워 세트",
      "코지 드라이플라워 부케", "미니멀 드라이 가지 화병", "라탄 드라이플라워",
      "베이지 드라이플라워", "핑크 드라이플라워 세트", "오트 드라이플라워 화병"]),
    ("sculpture decor shelf", "vase", "인테리어 오브제",
     ["미니멀 오브제 조각", "아르떼 세라믹 오브제", "우드 오브제 트레이",
      "메탈 라인 오브제", "스톤 오브제 세트", "빈티지 브라스 오브제",
      "모던 오브제 조각", "세라믹 버블 오브제", "우드 스피어 오브제",
      "코지 스톤 오브제", "아이보리 세라믹 오브제", "빈티지 우드 오브제"]),
    ("candle holder decor", "vase", "캔들 홀더",
     ["앰버 글라스 캔들 홀더", "브라스 캔들 홀더", "세라믹 캔들 홀더",
      "우드 캔들 홀더", "미니멀 캔들 홀더 세트", "스톤 캔들 홀더",
      "모던 블랙 캔들 홀더", "빈티지 촛대 홀더", "아이보리 캔들 홀더",
      "코지 우드 캔들 홀더", "글라스 버블 캔들 홀더", "라탄 캔들 홀더"]),

    # ── 벽꾸미기 (wall) ────────────────────────────────────────────
    ("minimalist wall art", "wall", "인테리어 포스터",
     ["미니멀 라인 아트 포스터", "베이지 톤 추상화 포스터", "스칸디 타이포 포스터",
      "모노크롬 아트 프린트", "우드 톤 풍경 포스터", "코지 보태니컬 포스터",
      "빈티지 오브제 아트 포스터", "모던 기하 아트 프린트", "내추럴 풍경 포스터",
      "아이보리 텍스처 아트", "클래식 유화 포스터", "미니멀 블랙 라인 포스터"]),
    ("picture frame wall interior", "wall", "원목 액자",
     ["오크 원목 액자", "미니멀 프레임 액자", "월넛 슬림 액자",
      "갤러리 월 프레임 세트", "우드 톤 포토 프레임", "아이보리 우드 액자",
      "빈티지 브라스 액자", "모던 블랙 액자", "2단 갤러리 프레임",
      "내추럴 원목 액자", "코지 우드 사진 액자", "미니멀 화이트 액자"]),
    ("round mirror wall interior", "wall", "라운드 거울",
     ["라탄 라운드 미러", "골드 프레임 라운드 거울", "미니멀 벽걸이 거울",
      "아치형 벽 미러", "우드 프레임 라운드 미러", "슬림 벽면 거울",
      "모던 블랙 라운드 거울", "빈티지 브라스 벽 거울", "아이보리 프레임 거울",
      "대형 라운드 전신 거울", "코지 원목 아치 거울", "플로팅 벽면 거울"]),
    ("wall shelf decor", "wall", "벽걸이 선반",
     ["오크 원목 벽선반", "플로팅 월 선반", "미니멀 벽걸이 선반",
      "우드 톤 디스플레이 선반", "코지 월 데코 선반", "원목 벽면 수납 선반",
      "모던 화이트 벽선반", "빈티지 우드 벽선반", "내추럴 월 선반 세트",
      "아치형 벽 선반", "라탄 벽걸이 선반", "미니멀 벽면 진열 선반"]),

    # ── 테이블·수납 (table) ────────────────────────────────────────
    ("wood side table interior", "table", "원목 사이드 테이블",
     ["오크 원목 사이드 테이블", "월넛 라운드 협탁", "우드 톤 미니 사이드 테이블",
      "스툴 사이드 테이블", "미니멀 협탁 테이블", "빈티지 원목 보조 테이블",
      "모던 원형 협탁", "내추럴 우드 사이드 테이블", "코지 원목 협탁",
      "슬림 우드 보조 테이블", "아이보리 사이드 테이블", "빈티지 스툴 협탁"], 2),
    ("coffee table decor living room", "table", "거실 테이블",
     ["트레이 커피 테이블", "원목 라운드 거실 테이블", "글래스 커피 테이블",
      "코지 우드 티 테이블", "모던 슬림 거실 테이블", "내추럴 우드 커피 테이블",
      "빈티지 원목 커피 테이블", "아이보리 라운드 테이블", "모던 대리석 거실 테이블",
      "우드 톤 티 테이블", "코지 내추럴 거실 테이블", "스칸디 원목 커피 테이블"]),
    ("shelf storage interior", "table", "오픈 선반",
     ["오픈 선반 수납장", "우드 톤 수납 선반", "미니멀 책장 수납장",
      "아이언 프레임 수납장", "코지 우드 오픈 선반", "모던 코너 수납장",
      "빈티지 우드 책장", "내추럴 오픈 수납장", "아이보리 선반 수납장",
      "라탄 수납 선반", "모던 블랙 오픈 선반", "코지 원목 북선반"]),
    ("rattan basket interior", "table", "라탄 수납",
     ["라탄 수납 바스켓", "핸드메이드 라탄 바구니", "우드 톤 수납 트레이",
      "라탄 빈티지 바구니", "내추럴 라탄 수납함", "코지 패브릭 수납 바스켓",
      "모던 라탄 바스켓", "빈티지 라탄 수납함", "라탄 세탁 바구니",
      "코지 원형 라탄 바구니", "내추럴 우드 트레이", "아이보리 패브릭 바스켓"], 2),

    # ── 식물·화분 (plant) ──────────────────────────────────────────
    ("potted plant interior", "plant", "인테리어 화분",
     ["세라믹 화분 몬스테라", "우드 스탠드 화분", "미니멀 인테리어 화분",
      "아이보리 세라믹 화분", "원목 받침 화분", "모던 화이트 플랜터",
      "내추럴 토분 화분", "라탄 화분 커버", "빈티지 테라코타 화분",
      "스톤 플랜터", "코지 세라믹 화분", "거실 대형 플랜터"]),
    ("monstera plant pot", "plant", "몬스테라 화분",
     ["몬스테라 세라믹 화분", "스칸디 몬스테라 플랜터", "화이트 몬스테라 화분",
      "스톤 화분 몬스테라", "원목 거치대 몬스테라", "베이지 플랜터 몬스테라",
      "모던 대형 몬스테라 화분", "빈티지 몬스테라 토분", "세라믹 스탠드 몬스테라",
      "무광 몬스테라 플랜터", "코지 몬스테라 화분", "미니 몬스테라 화분"]),
    ("indoor plants living room", "plant", "실내 인테리어 식물",
     ["거실 인테리어 화분 세트", "대형 야자수 화분", "피들리프 식물 화분",
      "실내 공기정화 화분", "우드 플랜터 화분", "모던 거실 화분",
      "아이보리 플랜터 식물", "코지 거실 화분", "북유럽 인테리어 식물",
      "스탠드 화분 거실", "내추럴 그린 화분", "화이트 세라믹 화분"]),
    ("succulent cactus pot", "plant", "미니 다육 화분",
     ["미니 다육 세라믹 화분", "선인장 미니 화분", "테라코타 다육 화분",
      "작은 세라믹 다육이 화분", "모던 미니 플랜터", "책상 미니 화분",
      "화이트 미니 다육 화분", "빈티지 미니 화분", "스톤 미니 화분",
      "우드 미니 화분", "코지 다육 화분 세트", "미니멀 선인장 화분"]),
    ("hanging plant indoor", "plant", "행잉 플랜트",
     ["행잉 플랜트 화분", "마크라메 행잉 화분", "라탄 행잉 플랜트",
      "천장걸이 화분", "우드 행잉 화분", "모던 행잉 플랜트",
      "코지 행잉 화분", "아이보리 행잉 플랜트", "세라믹 행잉 화분",
      "내추럴 행잉 플랜트", "빈티지 행잉 화분", "미니멀 행잉 플랜트"]),

    # ── 식기·주방소품 (tableware) ───────────────────────────────────
    ("ceramic coffee mug", "tableware", "세라믹 머그컵",
     ["세라믹 무광 머그컵", "베이지 머그컵", "미니멀 세라믹 컵",
      "핸드메이드 도자기 컵", "스톤웨어 머그컵", "아이보리 머그컵",
      "우드 톤 머그컵", "모던 화이트 컵", "빈티지 스페클 머그컵",
      "코지 도자기 머그컵", "핑크 세라믹 컵", "머그컵 2개 세트"]),
    ("ceramic bowl plate tableware", "tableware", "도자기 그릇 세트",
     ["도자기 그릇 세트", "세라믹 밥그릇", "무광 도자기 접시",
      "스톤웨어 그릇", "핸드메이드 도자기 접시", "아이보리 식기 세트",
      "빈티지 도자기 접시", "모던 세라믹 볼", "내추럴 도자기 그릇",
      "코지 손그릇 세트", "베이지 파스타 접시", "우드 톤 식기"]),
    ("wooden cutting board kitchen", "tableware", "원목 도마",
     ["오크 원목 도마", "월넛 도마", "핸드메이드 우드 도마",
      "빈티지 원목 도마", "대형 원목 도마", "내추럴 원목 도마",
      "코지 우드 도마", "모던 슬림 도마", "원목 도마 세트",
      "우드 치즈 보드", "아이보리 우드 도마", "스푼 레스트 우드"]),
    ("wooden spoon kitchen utensils", "tableware", "원목 주방용품",
     ["원목 실리콘 주걱", "우드 스푼 세트", "원목 뒤집개",
      "내추럴 우드 주방용품", "빈티지 우드 스푼", "코지 원목 주방도구",
      "모던 실리콘 주방용품", "우드 수저 세트", "아이보리 주방 도구",
      "원목 국자", "우드 트레이 스푼", "핸드메이드 우드 스푼"]),
    ("table setting tableware minimalist", "tableware", "인테리어 식기 트레이",
     ["우드 트레이 식기", "세라믹 트레이", "미니멀 테이블 세팅",
      "아침 식기 세트", "유리 컵 세트", "세라믹 소스볼",
      "코지 티 세트", "모던 유리 워터컵", "내추럴 우드 트레이",
      "빈티지 티팟", "세라믹 티포트", "아이보리 티컵 세트"]),

    # ── 향초·디퓨저 (scent) ────────────────────────────────────────
    ("scented candle jar", "scent", "소이 캔들",
     ["소이 캔들", "무향 소이 캔들", "라벤더 소이 캔들",
      "아이보리 소이 캔들", "유리병 소이 캔들", "미니 소이 캔들",
      "코지 소이 캔들", "빈티지 소이 캔들", "모던 소이 캔들",
      "세라믹 소이 캔들", "선물용 소이 캔들", "우드심지 소이 캔들"], 2),
    ("reed diffuser home", "scent", "리드 디퓨저",
     ["리드 디퓨저 세트", "미니멀 리드 디퓨저", "아이보리 리드 디퓨저",
      "유리 리드 디퓨저", "우드 리드 디퓨저", "코지 리드 디퓨저",
      "모던 리드 디퓨저", "빈티지 리드 디퓨저", "내추럴 리드 디퓨저",
      "선물용 리드 디퓨저", "세라믹 리드 디퓨저", "룸 리드 디퓨저"], 2),
    ("candle minimalist decor", "scent", "인테리어 캔들",
     ["인테리어 캔들 홀더", "미니멀 캔들 세트", "코지 캔들",
      "촛대 캔들 세트", "아이보리 캔들", "모던 캔들",
      "빈티지 타이퍼 캔들", "핸드메이드 캔들", "플로럴 캔들",
      "캔들 워머", "우드 캔들", "대형 기둥 캔들"], 2),
    ("incense holder sticks", "scent", "인센스 홀더",
     ["우드 인센스 홀더", "세라믹 인센스 홀더", "브라스 인센스 홀더",
      "미니멀 인센스 홀더", "인센스 스틱 세트", "코지 인센스 홀더",
      "빈티지 인센스 홀더", "모던 인센스 홀더", "내추럴 인센스 홀더",
      "스톤 인센스 홀더", "인센스 버너", "아이보리 인센스 홀더"]),
    ("room spray perfume bottle", "scent", "룸 스프레이",
     ["룸 스프레이", "퍼퓸 디퓨저", "글라스 룸 스프레이",
      "미니멀 룸 스프레이", "빈티지 퍼퓸 보틀", "아이보리 룸 스프레이",
      "코지 룸 스프레이", "모던 룸 스프레이", "내추럴 룸 스프레이",
      "우드 톤 룸 스프레이", "선물용 룸 스프레이", "퍼퓸 미스트"]),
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
        "침대 머리맡 램프는 매트리스보다 20~30cm 높게 두면 책 읽기 편안합니다.",
        "라탄·패브릭 갓은 빛을 부드럽게 걸러 주어 거실 분위기를 따뜻하게 만듭니다.",
        "한 공간 조명은 색온도를 2700~3000K로 통일하면 사진처럼 자연스럽게 보입니다.",
        "무드등은 벽면에서 10cm만 띄워도 은은한 간접 조명 효과가 생깁니다.",
        "식탁 펜던트는 홀수 개(1~3개)를 일정 간격으로 달면 균형이 좋습니다.",
        "스탠드 조명은 어두운 코너에 두면 방이 더 넓어 보입니다.",
    ],
    "rug": [
        "러그는 소파 앞다리가 10cm 정도 걸치게 깔면 거실이 넓어 보입니다.",
        "무채색 벽에 베이지·아이보리 패브릭을 더하면 공간이 훨씬 따뜻해집니다.",
        "쿠션은 2~3개를 색조 차이로 겹쳐 놓으면 셋의 무게감이 자연스럽습니다.",
        "커튼은 창틀보다 15cm 넓게 설치하면 창이 더 커 보입니다.",
        "담요는 소파 팔걸이에 느슨하게 걸쳐 두면 코지한 느낌이 살아납니다.",
        "러그 아래 미끄럼 방지 패드를 깔면 밀림 없이 오래 사용할 수 있습니다.",
        "러그는 벽·가구와 15cm 정도 톤 차이를 두면 공간이 또렷해집니다.",
        "쿠션은 45×45cm 기본형에 30×50cm 포인트형을 섞으면 리듬감이 생깁니다.",
        "담요는 130×170cm 무릎 담요가 소파·침대 어디에나 잘 어울립니다.",
        "커튼 주름은 창 너비의 1.5~2배 분량이 자연스럽습니다.",
        "린넨 소재는 세탁 후 자연스러운 구김이 오히려 고급스러운 질감을 줍니다.",
        "여름엔 시어 커튼, 겨울엔 암막 커튼으로 갈아 끼우면 계절감이 살아납니다.",
    ],
    "vase": [
        "화병은 꽃보다 먼저 빈 공간의 '선'을 정해 주는 오브제로 고르세요.",
        "비슷한 톤의 화병 2~3개를 높낮이 있게 묶으면 선반이 화보처럼 보입니다.",
        "드라이플라워는 유칼립투스·포푸리처럼 색이 바래지 않는 소재가 좋습니다.",
        "캔들 홀더는 트레이 위에 모아 두면 테이블이 단정해집니다.",
        "화병 입구가 좁은 제품은 가지 수가 적어도 풍성해 보입니다.",
        "오브제는 삼각 구도로 배치하면 시선이 자연스럽게 머뭅니다.",
        "화병은 선반 깊이의 절반 이하로 두면 답답하지 않습니다.",
        "가지가 긴 꽃은 화병 높이의 1.5~2배 길이가 황금 비율입니다.",
        "오브제는 홀수 개로 묶고 크기를 다르게 하면 자연스럽습니다.",
        "무광 세라믹은 다른 소재와 부딪히지 않아 어디에나 잘 어울립니다.",
        "트레이 위에 작은 오브제를 모으면 시선이 한곳에 모입니다.",
        "계절마다 가지·열매를 바꿔 꽂으면 화병 하나로 분위기가 달라집니다.",
    ],
    "wall": [
        "액자는 시선 높이(중심 145~150cm)에 맞추면 가장 편안해 보입니다.",
        "갤러리 월은 큰 작품 하나를 중심으로 작은 액자를 5~8cm 간격으로 배치하세요.",
        "거울은 창 반대쪽 벽에 걸면 낮에도 공간이 밝아집니다.",
        "벽선반 위에는 책·화분·오브제를 3개 이하로 두면 깔끔합니다.",
        "포스터는 여백이 넓은 프레임에 넣으면 집이 아니라 갤러리처럼 보입니다.",
        "원목 액자는 베이지 벽과 잘 어울려 따뜻한 분위기를 만듭니다.",
        "액자 색상은 벽보다 한 톤 진하거나 밝게 골라야 경계가 깔끔합니다.",
        "거울 앞에 식물이나 화병을 두면 공간이 두 배로 풍성해 보입니다.",
        "갤러리 월은 전체 폭을 가구 폭의 70% 정도로 맞추면 안정적입니다.",
        "벽선반 아래에 작은 후크를 달면 소품 거치가 편해집니다.",
        "포스터는 창문 직사광선을 피해 걸면 색이 덜 바랩니다.",
        "프레임 안 여백(마운트)이 넓을수록 작품이 고급스러워 보입니다.",
    ],
    "table": [
        "사이드 테이블은 소파 팔걸이 높이와 비슷한 제품이 균형에 좋습니다.",
        "선반은 '자주 쓰는 것·보여 주고 싶은 것·숨길 것'으로 3단 구분해 보세요.",
        "라탄 바스켓에 담요·잡지를 담으면 어수선함이 사라집니다.",
        "테이블 위 트레이 하나면 소품이 정리되고 사진이 예뻐집니다.",
        "원목 가구는 밝은 오크·월넛을 섞어도 톤만 맞추면 잘 어울립니다.",
        "오픈 선반은 물건을 70%만 채워 여백을 남겨 두는 것이 포인트입니다.",
        "협탁 위에는 램프·책·작은 화분 세 가지만 두면 충분합니다.",
        "수납장 위에는 높이가 다른 소품을 3개 이하로 배치하세요.",
        "바구니는 옷장·선반 어디든 같은 소재로 통일하면 깔끔합니다.",
        "서랍장 위 트레이에 열쇠·시계를 모아 두면 아침이 편해집니다.",
        "좁은 공간엔 폭 40cm 이하 슬림 협탁이 통로를 넓게 남깁니다.",
        "원목 가구는 가구 관리 오일을 3개월에 한 번 발라 주면 오래갑니다.",
    ],
    "plant": [
        "화분은 잎 크기의 1/3~1/2 높이가 균형에 좋습니다.",
        "몬스테라는 밝은 간접광에서 잎에 결이 살아납니다.",
        "물주기는 흙 표면이 마른 뒤 흠뻑 주는 것이 기본입니다.",
        "화분 받침은 원목·스톤 소재로 골라야 바닥이 덜 더러워집니다.",
        "선인장·다육이는 창가의 밝은 직사광에서 가장 잘 자랍니다.",
        "행잉 플랜트는 창가보다 30cm 안쪽에 걸어야 잎이 타지 않습니다.",
        "화분 2~3개는 높낮이를 다르게 두면 코너가 정원처럼 보입니다.",
        "플랜터는 세라믹·토분·라탄을 섞으면 질감이 풍성해집니다.",
    ],
    "tableware": [
        "머그컵은 손잡이 하나가 들어갈 여유로 선반 간격을 두세요.",
        "그릇은 같은 톤 2~3종을 섞어야 식탁이 차분해집니다.",
        "원목 도마는 세운 채로 말려야 뒤틀리지 않습니다.",
        "트레이 하나면 식탁 위 소금·후추·냅킨이 한 번에 정리됩니다.",
        "티 세트는 테이블 한쪽 코너에 모아 두면 카페처럼 보입니다.",
        "유리잔은 세라믹 접시와 섞어야 차가운 느낌이 덜해집니다.",
        "우드 스푼은 오일을 한 달에 한 번 발라 주면 오래 쓸 수 있습니다.",
        "식기는 오픈 선반에 색조별로 쌓으면 그 자체로 인테리어가 됩니다.",
    ],
    "scent": [
        "소이 캔들은 심지가 5mm 정도 남을 때까지 태우면 향이 고르게 퍼집니다.",
        "캔들 첫 점화는 2시간 이상 태워 표면 전체가 녹게 해 주세요.",
        "리드 디퓨저는 막대를 2~3개만 꽂아야 향이 오래갑니다.",
        "디퓨저는 현관·욕실처럼 바람이 드는 곳에 두면 향이 잘 퍼집니다.",
        "캔들은 창가 직사광선을 피해 서늘한 곳에 보관하세요.",
        "인센스는 받침 접시와 함께 두면 재가 흩어지지 않습니다.",
        "룸 스프레이는 커튼·패브릭보다 공중에 약하게 뿌려 주세요.",
        "향 제품은 같은 계열로 2~3개만 두어야 향이 섞이지 않습니다.",
    ],
}

# 기존 120장 구성에만 쓰고, v2 확장 후보에서는 빼는 쿼리(촛불 사진이 조명으로 섞이지 않게)
NO_EXPAND_QUERIES = {"candle cozy decor"}

# 무드 키워드 매핑 (alt_description + 검색어 기준)
MOOD_KW = {
    "minimal": r"minimal|white|scandi|nordic|clean|simple|monochrome|linen|plain|beige|light|ivory|cream|bright",
    "wood": r"wood|wooden|oak|walnut|timber|rattan|wicker|bamboo|natural|clay|terracotta|brass|amber|earth|brown|warm",
    "modern": r"modern|contemporary|glass|black|dark|marble|chrome|steel|metal|geometric|sleek|loft|arch|gold|gray|grey",
    "cozy": r"cozy|candle|candles|blanket|knit|soft|bed|pillow|cushion|throw|sunlight|rustic|comfort|warm|homely|reading|armchair",
}
CAT_FALLBACK = {"lamp": "cozy", "rug": "cozy", "vase": "minimal", "wall": "minimal", "table": "wood",
                "plant": "wood", "tableware": "minimal", "scent": "cozy"}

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
    "plant": r"\b(plant|plants|planter|planters|potted|monstera|succulents|succulent|cactus|cacti|fern|ferns|palm|foliage|houseplant|houseplants|leaf|leaves|pot|pots|sprout)\b",
    "tableware": r"\b(mug|mugs|cup|cups|teacup|teacups|plate|plates|bowl|bowls|dish|dishes|tableware|dinnerware|porcelain|stoneware|teapot|kettle|utensil|utensils|cutlery|spoon|spoons|fork|knife|glassware|tumbler|tumblers|carafe|pitcher|jug|tray|saucer|saucers|coffee|breakfast|cheese board|cutting board)\b",
    "scent": r"\b(candle|candles|diffuser|diffusers|reed|reeds|incense|perfume|fragrance|scented|scent|soy|wax|aroma|aromatherapy|essential|bottle|bottles|jar|jars)\b",
}
NEG_RE = re.compile(
    r"\b(laptop|computer|warehouse|library|keyboard|monitor|phone|smartphone|car|vehicle|food|pizza|burger|cake|cat|dog|man|woman|girl|boy|person|people|hand|hands|holding|selfie|camera|sneakers|shoe|shop|store|supermarket|grocery|market|restaurant|cafe|bakery|wedding|banquet|buffet|factory|greenhouse|plantation|farm|menu|receipt)\b",
    re.I,
)
# 수동 검수로 뺀 사진(매장 진열대·문구 오브제 등 — 큐레이션 톤과 맞지 않음)
EXCLUDE_IDS = {
    # v1 검수 제외
    "ncKxCn5SI3A", "n83UOvQbbcI", "F6WAKVEF4hg", "UEsWPZCp_dE", "fEgC_i7JIMU",
    # v2 검수 제외 — 주제 불일치·오프톤
    "HgXMSInWpOM", "1cMQFzjaXi0", "wlNj4RecgHI", "K_qZdxtsyrs", "KYEAFswmLNo", "SaAsDuPY6fY", "ugwMaa4m-fc",  # lamp: 촛불·형광등·호박
    "yQCQoccUfvY",  # rug: 기타
    "gBRJpx6DgoA", "4TUUHsv-7oM", "igYiJh9P1tE",  # vase: 장난감 선반·DIOR 박스·인형 얼굴 화병
    "VnYuKzrN82E", "x8gJLTo48dg", "ozlib_Ccj7c", "lRrTYSFoOao", "LhI9yMnhoe4", "ri33oMsJPgI", "v9oepzwj8zk",  # wall: 문구 아트·문틀·은색 빈 액자·욕실 세면대·초음파 사진
    "FtoTc6zKx2c", "ezUHp6PhCt0", "Hd7qbtHIolE", "EVFDVr3oYis", "UeyG1BPhY-w",  # table: 당구대·흐린 컷·주방 캐비닛·커피 봉지 선반·지폐
    "xw_L0obU2Vg",  # tableware: 창가 꽃병
    "KGm-60vlNS8", "9N4Pw9_o2ko", "8CATucGwAAc", "aHCBPCQ2TeM", "gyqEbOgT154", "XjbgOPlGreA", "ry1Eu6UUF6A",  # scent: 꽃병·화장품 통·브랜드 라벨·박스·유리병 식물·스탠드 램프
    "wniz7mD-VOw", "EUEqDvQGZLc", "qG92s-DsWc0", "vL8ecm6TF2M", "j5qeLi-4Ies", "wg5C2VYsPi8", "8qQSWNKwx0U",  # scent: 빨간 라벨·세트·패키지·Aesop 브랜드병·호박 캔들
}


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
    seen = []
    for m in hits:
        if m not in seen:
            seen.append(m)
    return seen[:2]


def slugify(q: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", q.lower())


def cache_path(q: str, page: int) -> str:
    s = slugify(q)
    return os.path.join(RAW, s + (".json" if page == 1 else f"__p{page}.json"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--from-cache", action="store_true", help="API 호출 없이 캐시만으로 재구성")
    ap.add_argument("--refresh", action="store_true", help="캐시가 있어도 다시 받는다")
    ap.add_argument("--max-calls", type=int, default=24, help="이번 실행에서 API 최대 호출 수")
    ap.add_argument("--min-remaining", type=int, default=5, help="X-Ratelimit-Remaining 이 이 값 이하면 중단")
    args = ap.parse_args()

    if args.dry_run:
        for q, cat, kq, titles, *rest in QUERIES:
            pages = rest[0] if rest else 1
            print(f"{cat:9} | {q:36} | pages={pages} → {kq}")
        print("queries:", len(QUERIES), "targets:", TARGETS, "total target:", sum(TARGETS.values()))
        return

    os.makedirs(DATA, exist_ok=True)
    os.makedirs(RAW, exist_ok=True)

    # 0) 기존 항목 유지 (있으면)
    base_items = []
    if os.path.exists(OUT):
        prev = json.load(open(OUT, encoding="utf-8"))
        base_items = prev.get("items", [])
    base_ids = {it["id"] for it in base_items}
    used_titles = {it["title"] for it in base_items}
    print(f"base items: {len(base_items)}")

    # 1) 캐시/API 수집 — 부족한 페이지·없는 캐시만
    stats = {"calls": 0, "fetched": [], "cache_hits": 0, "missing": [], "remaining": None, "stop": None}
    remaining = None
    for q, cat, kq, titles, *rest in QUERIES:
        pages = rest[0] if rest else 1
        for page in range(1, pages + 1):
            cp = cache_path(q, page)
            if os.path.exists(cp) and not args.refresh:
                stats["cache_hits"] += 1
                continue
            if args.from_cache:
                stats["missing"].append(f"{slugify(q)}#p{page}")
                continue
            if stats["calls"] >= args.max_calls:
                stats["stop"] = stats["stop"] or "max_calls"
                stats["missing"].append(f"{slugify(q)}#p{page}")
                continue
            if remaining is not None and int(remaining) <= args.min_remaining:
                stats["stop"] = stats["stop"] or f"min_remaining({remaining}<={args.min_remaining})"
                stats["missing"].append(f"{slugify(q)}#p{page}")
                continue
            try:
                data, rem = fetch(q, page, 30)
            except Exception as e:
                print(f"[WARN] fetch failed: {q} p{page} — {e}", file=sys.stderr)
                stats["missing"].append(f"{slugify(q)}#p{page}")
                continue
            stats["calls"] += 1
            if rem is not None:
                remaining = int(rem)
                stats["remaining"] = remaining
            with open(cp, "w") as f:
                json.dump(data, f, ensure_ascii=False)
            stats["fetched"].append(f"{slugify(q)}#p{page} (remaining={remaining})")
            time.sleep(0.45)

    # 2) 후보 만들기 — 쿼리 순서대로, 전역 중복 제거
    seen_ids = set(base_ids)
    cands_by_cat = {c["id"]: [] for c in CATS}
    per_query_stats = []
    for q, cat, kq, titles, *rest in QUERIES:
        pages = rest[0] if rest else 1
        good, raw_n, skipped = 0, 0, {"plus": 0, "brand": 0, "irr": 0, "dupe": 0}
        for page in range(1, pages + 1):
            cp = cache_path(q, page)
            if not os.path.exists(cp):
                continue
            data = json.load(open(cp))
            for p in data.get("results", []):
                raw_n += 1
                if p.get("premium") or p.get("plus") or p.get("sponsorship"):
                    skipped["plus"] += 1
                    continue
                alt = (p.get("alt_description") or p.get("description") or "").strip()
                text = " ".join([alt, p.get("slug") or ""])
                if BRAND_RE.search(text):
                    skipped["brand"] += 1
                    continue
                if not alt or not is_relevant(alt, cat):
                    skipped["irr"] += 1
                    continue
                pid = p.get("id")
                if not pid or pid in seen_ids or pid in EXCLUDE_IDS:
                    skipped["dupe"] += 1
                    continue
                if q in NO_EXPAND_QUERIES:
                    skipped["dupe"] += 1
                    continue
                seen_ids.add(pid)
                good += 1
                cands_by_cat[cat].append((q, kq, titles, p, alt))
        per_query_stats.append((cat, q, raw_n, good, skipped))
        print(f"[{q:36}] raw {raw_n:2} → new candidates {good:2}  {skipped}")

    # 3) 카테고리별 목표까지 라운드로빈으로 채움
    MODS = ["코지", "내추럴", "클래식", "모던", "빈티지", "웜", "미니", "슬림", "포근", "소형", "라운드", "페이퍼"]
    extra_n = 0
    new_items = []
    for c in CATS:
        cid = c["id"]
        have = sum(1 for it in base_items if it["cat"] == cid)
        need = max(0, TARGETS[cid] - have)
        groups = OrderedDict()
        for cand in cands_by_cat[cid]:
            groups.setdefault(cand[0], []).append(cand)
        ptr = {q: 0 for q in groups}
        picked = []
        while len(picked) < need:
            added = False
            for q, lst in groups.items():
                if len(picked) >= need:
                    break
                if ptr[q] < len(lst):
                    picked.append(lst[ptr[q]])
                    ptr[q] += 1
                    added = True
            if not added:
                break
        if len(picked) < need:
            print(f"[WARN] {cid}: need {need}, candidates {len(picked)} (short {need - len(picked)})")

        tip_i = have
        for (q, kq, titles, p, alt) in picked:
            title = next((t for t in titles if t not in used_titles), None)
            if title is None:
                base_t = titles[0]
                for mod in MODS:
                    cand_t = f"{mod} {base_t}"
                    if cand_t not in used_titles:
                        title = cand_t
                        break
                if title is None:
                    extra_n += 1
                    title = f"{base_t} {extra_n}"
            used_titles.add(title)

            tips = TIPS[cid]
            tip = tips[tip_i % len(tips)]
            tip_i += 1

            moods = pick_moods(alt, q, cid)
            urls = p.get("urls") or {}
            regular = with_utm(urls.get("regular", ""))
            small = with_utm(urls.get("small", ""))
            user = p.get("user") or {}
            pid = p.get("id")
            photo_html = (p.get("links") or {}).get("html") or f"https://unsplash.com/photos/{pid}"
            author_html = (user.get("links") or {}).get("html") or ""

            new_items.append({
                "id": pid,
                "title": title,
                "cat": cid,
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

    items = base_items + new_items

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
    print("\nbase:", len(base_items), "new:", len(new_items), "total:", len(items))
    print("cats:", dict(Counter(i["cat"] for i in items)))
    print("moods:", dict(Counter(m for i in items for m in i["moods"])))
    print("stats:", {k: v for k, v in stats.items() if k != "fetched"})
    for f_ in stats["fetched"]:
        print("  fetched:", f_)
    print("saved:", OUT)


if __name__ == "__main__":
    main()
