# 다온TV (daon-tv)

기존 영상모음 앱 18종(사건파일 · 춤쌤 · 영화파일 · 홈런파일 · 먹방파일 · 꿀잼파일 · 여행파일 · 낚시파일 · 썰파일 · 농구쌤 · 야구쌤 · 불륜썰 · 명탐정파일 · 단편만화파일 · 사이다썰 · 어른의 상담실 · 탐정추적파일 · 웹툰파일)을 **하나로 묶은 다크 시네마틱 OTT 영상 앱**입니다.

- 라이브: https://kiyoung762-design.github.io/daon-tv/
- 배포 위치: `kiyoung762-design.github.io` 저장소의 `daon-tv/` 하위 폴더 (허브 Pages 루트 = 같은 URL)
- 전용 저장소: `kiyoung762-design/daon-tv` (이 작업 폴더 `/workspace/daon-tv` 가 그대로 저장소 루트 — 저장소가 생성되면 `git remote add origin … && git push -u origin main`)

기존 18개 저장소·데이터·자동 수집 스케줄은 **읽기만** 합니다(수정·삭제 없음). 각 앱이 매일 자동 수집을 마치면 `scripts/build_catalog.py` 한 번으로 이 앱에 자동 반영됩니다.

---

## 수록 현황 (2026-12-30 갱신)

- **18개 채널 · 원본 2,306편 → 중복 4편 제거 → 최종 2,302편**
- 전 채널 라이브 `data/videos.json` HTTP 200 확인 후 빌드 (실패 0건)

| 채널 | 저장소 슬러그 | 대분류 | 통합 수록 | 원본 | 중복 제거 |
|---|---|---:|---:|---:|---:|
| 🚨 사건파일 | `danceshorts` | 스토리/썰 | 285 | 285 | 0 |
| 💃 춤쌤 | `chumssem` | 라이프/재미 | 163 | 163 | 0 |
| 🎬 영화파일 | `movie-file` | 스토리/썰 | 186 | 186 | 0 |
| ⚾ 홈런파일 | `homerun-file` | 스포츠 | 159 | 159 | 0 |
| 🍳 먹방파일 | `mukbang-file` | 라이프/재미 | 160 | 160 | 0 |
| 😂 꿀잼파일 | `fun-file` | 라이프/재미 | 138 | 138 | 0 |
| 🌍 여행파일 | `travel-file` | 라이프/재미 | 148 | 148 | 0 |
| 🎣 낚시파일 | `fishing-file` | 스포츠 | 149 | 149 | 0 |
| 🗣️ 썰파일 | `love-file` | 스토리/썰 | 149 | 149 | 0 |
| 🏀 농구쌤 | `basketball-ssem` | 스포츠 | 95 | 95 | 0 |
| 🧢 야구쌤 | `baseball-ssem` | 스포츠 | 96 | 96 | 0 |
| 🔥 불륜썰 | `bullyun-file` | 스토리/썰 | 74 | 76 | 2 |
| 🕵️ 명탐정파일 | `detective-file` | 미스터리/추리 | 74 | 76 | 2 |
| 📚 단편만화파일 | `short-toon` | 만화/웹툰 | 76 | 76 | 0 |
| 🥤 사이다썰 | `cider-file` | 스토리/썰 | 76 | 76 | 0 |
| 💬 어른의 상담실 | `adult-counsel` | 스토리/썰 | 76 | 76 | 0 |
| 🔎 탐정추적파일 | `tracking-detective` | 미스터리/추리 | 98 | 98 | 0 |
| 📖 웹툰파일 | `webtoon-file` | 만화/웹툰 | 100 | 100 | 0 |
| **합계** | **18개** | | **2,302** | **2,306** | **4** |

중복 제거 규칙: 같은 유튜브 영상 ID가 여러 채널에 들어 있을 때 위 표 순서(= 채널 정의 순서)에서 **먼저 나온 채널을 유지**합니다.
제거된 중복 4편과 근거는 `data/channels.json` 의 `duplicates` 에 그대로 기록됩니다.

대분류(칩) 집계: 스포츠 499 · 스토리/썰 846 · 미스터리/추리 172 · 라이프/재미 609 · 만화/웹툰 176.

---

## 화면과 기능

- **다크 시네마틱 OTT (390×844 모바일 최적화)**: `#0d0e13`~`#161923` 차콜 + 골드 `#f0c46c` + 상아색 본문 `#f5f2ea`.
- **상단 헤더**: `다온TV` 브랜드(이름은 `index.html` 의 `APP_NAME` 상수 하나로 변경) + 실시간 통합 검색(제목 · 유튜브 채널 · 태그 · 채널명 즉시 검색).
- **홈 큐레이션**
  - 대표 히어로 배너 5편(카테고리별 인기작, 날짜 시드 랜덤 · 8초 자동 회전 · `▶ 바로 보기`)
  - `이어보기`(localStorage · 재생 위치 `start` 로 이어 재생 · 진행률 바 · 기록 지우기)
  - `❤️ 내가 찜한 영상`(localStorage)
  - `🕘 최근 본 영상`
  - 대분류 칩 `전체 · 스포츠 · 스토리/썰 · 미스터리/추리 · 라이프/재미 · 만화/웹툰`
  - `📺 인기 채널` 가로 스크롤 레일(18개 채널 · 편수 뱃지 · 순위)
  - `📱 다온소프트 대표 앱` 롤링 하우스 배너 — 중앙 `ads.json`의 `house_ads`(자사 앱 7종: 서식왕·세모판·운명·루미·모찌 캣 머지·별빛 용병단·스팟ON)를 그대로 연동. 가로 스와이프 + 4.5초 자동 회전 + 점 표시 + `바로 가기`
  - `🌟 오늘의 추천`(날짜 시드 — 매일 바뀜)
  - `전체 영상` 2열 그리드(24편씩 무한 스크롤 + 더 보기, 총 2,302편) — **영상 12편마다 자사 앱 홍보 카드 배너**(`PR` · `다온소프트` 배지, 골드 다크 톤, 편수에는 미포함)
- **채널별 전체 보기**: 채널 카드를 누르면 채널 헤더(편수 뱃지)와 그 채널 전체 그리드.
- **시청 플레이어 모달**
  - YouTube 공식 IFrame 임베드(`enablejsapi=1`, `autoplay=1`, `playsinline=1`, `rel=0`) — IFrame API 로 재생 상태를 읽어 **끝나면 다음 추천 자동 재생**
  - 찜 토글 · 공유(`navigator.share` → 클립보드 복사 폴백) · `⏮ 이전` / `⏭ 다음` · `📺 유튜브에서 열기` 폴백
  - 재생 전에는 썸네일 포스터, 6초 안에 재생이 시작되지 않거나 임베드 오류면 유튜브로 안내하는 폴백 오버레이
  - 재생 중 하단에 **자사 앱 추천 배너 1장**(플레이어를 열 때마다 다음 앱으로 로테이션 · `ads.json` `house_ads`)이 **관련 쿠팡 칩 1개** 바로 위에 — `https://link.coupang.com/re/AFFSRP?pageKey={q}&lptag=AF1925764` (채널별 검색어), 쿠팡 파트너스 고지 문구 포함
  - 딥링크 `?v={영상ID}` · 브라우저/안드로이드 뒤로가기로 모달 닫기
- **자사 앱 하우스 배너**: `https://kiyoung762-design.github.io/ads.json`의 `house_ads`를 런타임에 읽어(실패·오프라인 시 `index.html`의 `HOUSE_ADS_FALLBACK` 7종 내장 폴백) 홈 롤링·그리드 중간·플레이어 하단 3곳에 배치. `enabled:false` 앱은 자동 제외, `apps[id].playLive` 가 true 면 링크가 플레이 스토어 주소로 바뀐다.
- **첫 진입 10초 실사 영상 표지**: 720×1280 · H.264 Main L3.1 · 30fps · yuv420p · 무음 · 10.0초 · faststart (3.21MB). `sessionStorage['daontv_cover_v1']` 1회 재생, `?cover=1` 재시청, `prefers-reduced-motion: reduce`면 포스터 정지, 다크 네이비·골드 비네트 + `다온TV` 타이틀 + 「18개 채널 · 2,300+편 · 한곳에」 + 골드 CTA 「영상 보러 가기 ›」로 닫는다.
- **PWA**: `manifest.json` · `sw.js`(`daontv-v3`, network-first, `/assets/video/` 캐시 바이패스) · `privacy.html` · 아이콘 6종
- **광고·브랜드 원칙**: 쿠팡 공식 딥링크(`AFFSRP` + `AF1925764`)만 사용, `www.coupang.com/np/search` 0건, 제작 도구 표기 0건.

---

## 구조

```
daon-tv/
├── index.html              # 앱 본체 (CSS·JS 인라인, 카탈로그는 data/catalog.json 로드)
├── manifest.json           # PWA 매니페스트
├── sw.js                   # 서비스 워커 daontv-v3 (network-first)
├── privacy.html            # 개인정보처리방침
├── assets/video/           # daontv_cover_loop.mp4 (720×1280 · 30fps · 10초 무음 실사 표지 영상) · daontv_cover_poster.webp
├── icon-192/512.png, icon-maskable-*.png, apple-touch-icon.png, favicon-*
├── data/
│   ├── catalog.json        # 통합 인덱스 (채널 메타 + 2,302편, 756KB)
│   └── channels.json       # 채널별 상세 메타 (수집 상태·중복 내역·태그 분포·쿠팡 검색어)
└── scripts/
    ├── build_catalog.py    # 18개 라이브 videos.json → catalog.json/channels.json 빌더
    └── make_icons.py       # 앱 아이콘 생성 (Pillow)
```

### 데이터 스키마

`data/catalog.json`

```jsonc
{
  "app": "다온TV", "generated": "2026-12-30T16:30:00+09:00",
  "total": 2302, "source_total": 2306, "duplicates_removed": 4,
  "partner_id": "AF1925764",
  "coupang_link": "https://link.coupang.com/re/AFFSRP?pageKey={q}&lptag=AF1925764",
  "cats":    [{ "id": "sports", "name": "스포츠", "emoji": "🏆", "sub": "홈런·농구·야구·낚시", "count": 499 }],
  "channels":[{ "id": "case", "slug": "danceshorts", "name": "사건파일", "emoji": "🚨",
                "cat": "story", "accent": "#ff6b6b", "tagline": "…", "count": 285,
                "coupang": { "q": "호신용품", "label": "호신용품·블랙박스" } }],
  "videos":  [{ "i": "dbX4JLPSI6o", "t": "제목", "y": "유튜브 채널명", "c": "case",
                "g": "해외 사건", "l": 2984, "d": "설명", "v": 123456 }]
}
```

- 썸네일: `https://kiyoung762-design.github.io/{채널 slug}/thumbs/{영상ID}.webp` → 실패 시 `https://i.ytimg.com/vi/{영상ID}/hqdefault.jpg`
- `v`(조회수)는 원본에 `views` 가 있는 영상에만 포함됩니다.

---

## 자동 갱신 (매일)

18개 앱의 자동 수집이 끝난 뒤:

```bash
python3 scripts/build_catalog.py          # 라이브 우선, 실패한 채널은 로컬 사본으로 폴백
python3 scripts/build_catalog.py --live   # 라이브만
python3 scripts/build_catalog.py --local  # 오프라인 (../{slug}/data/videos.json 사용)
git add data && git commit -m "🔄 다온TV 카탈로그 갱신" && git push
```

- 라이브 소스: `https://kiyoung762-design.github.io/{slug}/data/videos.json` (18개 전부 HTTP 200 확인)
- 중복 ID 제거·필수 필드 정규화·무결성 assert(중복 0 · 채널 18개) 후 저장
- 빌드 결과 요약이 채널별로 출력됩니다.

---

## 배포

- GitHub Pages: 허브 저장소 `kiyoung762-design/kiyoung762-design.github.io` 의 `main` 루트 → `https://kiyoung762-design.github.io/daon-tv/` (`.nojekyll` 포함).
- 이 작업 폴더 `/workspace/daon-tv` 는 독립 git 저장소(커밋 `64bddf2`)로 준비돼 있어, 전용 저장소 `kiyoung762-design/daon-tv` 가 생기면 그대로 push 하면 같은 URL 로 서비스됩니다.
- 앱 이름 변경: `index.html` 상단 `const APP_NAME = '다온TV';` 한 줄(브랜드·타이틀·푸터·공유 제목에 반영). `manifest.json` 의 `name`/`short_name` 도 함께 바꾸면 됩니다.

## 검증 요약 (2026-12-30, Playwright 390×844)

- 채널 18개 · 통합 2,302편(원본 2,306, 중복 4 제거, 중복 0)
- 대분류 필터(스포츠 499편 등) · 통합 검색(375편 등) · 빈 결과 상태 · 인기 검색어
- 채널별 전체 보기 그리드 · 찜/해제(localStorage) · 이어보기/최근 본 영상 · 기록 지우기
- 플레이어 모달: YouTube IFrame 마운트(`enablejsapi=1`), 이전/다음, 찜, 공유, 유튜브에서 열기, 쿠팡 `AFFSRP`+`AF1925764`, 딥링크 `?v=`, 뒤로가기 닫기
- 콘솔/페이지 에러 0 · 가로 오버플로 0
- 스크린샷: `downloads/daontv_home_390.png`, `downloads/daontv_player_390.png`
