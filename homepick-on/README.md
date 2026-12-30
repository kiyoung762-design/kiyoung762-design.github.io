# 🛋️ 홈픽ON (HOME PICK ON) — 인테리어 소품 큐레이션

> 공간을 바꾸는 작은 소품 — 사진으로 고르고, **쿠팡**에서 바로 찾으세요.
>
> 라이브: https://kiyoung762-design.github.io/homepick-on/

기영님이 확정한 신작 수익화 앱. 화이트·웜 아이보리 매거진 갤러리 톤의 2열(모바일)/5열(데스크톱)
메이슨리 그리드에 인테리어 소품 화보 **336장**(v2 · 기존 120장 + 확장 216장)을 모으고, 사진을 탭하면
고화질 상세 모달에서 소품 이름·공간 무드·스타일링 팁·출처를 보여준다. 핵심 버튼
**「🛒 쿠팡에서 구매처 보기」**는 쿠팡 파트너스 공식 딥링크(`AFFSRP`)로 연결된다.

> **v2 (2026-12-31)** — 「홈피 소품 더채워줘」 지시로 120장 → **336장** 확장.
> 기존 5개 카테고리 각 24장 → **각 48장**(+24씩), 신규 카테고리 3종 **🌿 식물·화분 · ☕ 식기·주방소품 · 🕯️ 향초·디퓨저** 각 32장 신설.
> `sw.js` 캐시 `homepickon-shell-v1 → v2`.

## 수록 데이터

| 항목 | 값 |
|---|---|
| 사진 수 | **336장** (Unsplash · 고화질 CDN 핫링크 · 저장소에 이미지 복사 0) |
| 카테고리 | 전체 · 💡 조명(48) · 🧶 러그·패브릭(48) · 🏺 화병·오브제(48) · 🖼️ 벽꾸미기(48) · 🪑 테이블·수납(48) · 🌿 식물·화분(32) · ☕ 식기·주방소품(32) · 🕯️ 향초·디퓨저(32) |
| 공간 무드 | 미니멀(176) · 우드·웜(138) · 모던(86) · 코지(70) — 한 소품에 1~2개 태그 |
| 출처 표기 | 상세 모달에 작가명(@핸들) · Unsplash 원본 링크 · `utm_source=homepick_on&utm_medium=referral` |
| 제외 | Unsplash+ / 스폰서 / 브랜드·로고 / 매장 진열대 등 큐레이션 톤과 안 맞는 사진 |
| 가격 | **숫자 가격 미표시** — 버튼에 `실시간 가격·후기 확인 ›`만 정직하게 안내 |

데이터 파일: `data/items.json` (약 411KB · 336항목). 각 항목:

```json
{
  "id": "…", "title": "웜 글로우 테이블 램프", "cat": "lamp", "moods": ["cozy"],
  "tip": "전구는 2700K 웜화이트로 맞추면 저녁 공간이 한결 부드러워집니다.",
  "q": "테이블 램프",
  "img": "https://images.unsplash.com/…&w=1080&utm_source=homepick_on&utm_medium=referral",
  "thumb": "https://images.unsplash.com/…&w=400&utm_source=homepick_on&utm_medium=referral",
  "w": 4381, "h": 6571, "color": "#…",
  "alt": "a lamp and books on a table",
  "author": "…", "authorHandle": "@…", "authorUrl": "https://unsplash.com/@…?utm_source=…",
  "photoUrl": "https://unsplash.com/photos/…?utm_source=…"
}
```

### 쿠팡 파트너스 딥링크 (필수 형식)

```
https://link.coupang.com/re/AFFSRP?pageKey={URL 인코딩된 한글 검색어}&lptag=AF1925764
```

- `www.coupang.com/np/search` 같은 일반 검색 URL은 **사용하지 않는다**.
- 공정위 필수 문구: `이 앱은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.`
  → 상세 모달 구매 박스 + 푸터 + 개인정보처리방침에 배치.
- 구매 링크는 `target="_blank" rel="noopener sponsored"`.

## 기능

- **메이슨리 갤러리** — 모바일 2열 / 태블릿 3열 / 데스크톱 4~5열, 이미지 비율 그대로 흐르는 핀터레스트형.
- **오늘의 소품(EDITOR'S PICK)** — 히어로 카드에서 오늘의 소품 1점 소개 + 🎲 다른 소품 보기.
- **상세 모달** — 큰 사진(원본 1080w) · 소품 이름 · 무드 태그 · 스타일링 팁 1줄 · 검색어 · 출처.
  이전/다음(‹ › · ←/→ 키 · 모바일 스와이프) · Escape/배경 클릭 닫기.
- **찜** — 카드 ♡ / 모달 ♥ 토글, `localStorage`(`homepick.favorites.v1`)에만 저장, 「내 찜」 필터.
- **검색** — 제목·영문 설명·쿠팡 검색어·카테고리·무드·작가명, 공백으로 여러 토큰 AND 검색.
- **필터** — 카테고리 8종 + 공간 무드 4종 교차 필터, 카운트 실시간 반영.
- **다온소프트 하우스 배너** — `../ads.json`의 `house_ads`를 읽어 노출(없으면 내장 폴백 8종), 빈 박스 0.
- **다크/라이트 테마** — 우측 상단 ☾/☀ 토글, `localStorage`(`homepick.theme.v1`).
- **PWA** — `manifest.json` + `sw.js`(껍데기만 프리캐시, HTML/JS/CSS/JSON 네트워크 우선, 외부 CDN 미개입).

## 파일 구성

```
homepick-on/
├─ index.html · privacy.html · manifest.json · sw.js · og-cover.jpg · .nojekyll
├─ css/app.css
├─ js/app.js
├─ data/items.json        (배포용 데이터)
├─ icons/                 (192/512 · maskable · favicon · apple-touch)
├─ scripts/fetch_interior.py   (Unsplash 수집 스크립트 v2 · 키는 env UNSPLASH_ACCESS_KEY · 기존 항목 유지 + 부족분만 추가)
└─ tools/
   ├─ make_assets.py      (아이콘·og-cover 생성)
   └─ verify.py           (Playwright 전 기능 검증)
```

## 데이터 다시 모으기

```bash
# v2는 items.json 의 기존 항목을 그대로 두고 카테고리별 목표(기존 5종 48 · 신규 3종 32 = 336)까지 부족분만 채운다.
UNSPLASH_ACCESS_KEY="$UNSPLASH_ACCESS_KEY" python3 homepick-on/scripts/fetch_interior.py --max-calls 20 --min-remaining 5
python3 homepick-on/scripts/fetch_interior.py --from-cache  # 저장된 data/_raw 캐시로 재구성 (API 호출 0)
python3 homepick-on/scripts/fetch_interior.py --dry-run     # 쿼리 구성만 확인
```

- 쿼리 35개(기존 20 + 신규 3종 15) · 캐시 페이지 40개(2페이지 쿼리 5개: 원목 사이드 테이블·라탄 수납·소이 캔들·리드 디퓨저·인테리어 캔들).
  v2 확장에는 API **20회** 호출(신규 15쿼리 1페이지 + 기존 2쿼리 2페이지 + 향초 3쿼리 2페이지) — `X-Ratelimit-Remaining` 49 → 30.
- `--min-remaining`(기본 5) 이하가 되면 API 호출을 스스로 멈추고, 남은 호출은 캐시로만 채운다.
- 수동 검수 제외: v1 5장 + v2 38장(촛불·형광등·호박·기타·당구대·지폐·초음파 사진·Aesop 브랜드병·호박 캔들 등 — `EXCLUDE_IDS`).
- 키는 환경변수 `UNSPLASH_ACCESS_KEY`에서만 읽고 파일에 저장하지 않는다.
- 원본 응답은 `data/_raw/`에 캐시되며 **배포 폴더에는 넣지 않는다**.

## 검증 (Playwright)

```bash
LD_LIBRARY_PATH=$PWD/.sysroot/root/usr/lib/x86_64-linux-gnu python3 homepick-on/tools/verify.py          # 로컬
LD_LIBRARY_PATH=$PWD/.sysroot/root/usr/lib/x86_64-linux-gnu python3 homepick-on/tools/verify.py --live   # 라이브
```

로컬 **63/63 PASS** · 라이브(https://kiyoung762-design.github.io/homepick-on/) **64/64 PASS** (v2):

- 데이터: 336장 · 8개 카테고리(기존 5종 × 48 · 신규 3종 × 32) · 무드 4종 모두 50장 이상 · utm 포함 · 중복 ID 0 · API 키 유출 0
- 이미지: 썸네일 336 + 원본 336 = 672 URL 전수 HTTP 200 (Unsplash CDN)
- 모바일 390×844: 카테고리 칩 전체 + 8종(신규 3종 포함) · 그리드 이미지 336장 전수 로드(깨진 이미지 0) ·
  기존 카테고리/무드 필터 · 신규 3종 필터(각 32장) · 신규 향초 소품 모달 AFFSRP 링크 정확 일치 · 검색·빈 상태 ·
  찜(localStorage) · 상세 모달 · 공정위 문구 · 가격 숫자 0 · 가로 넘침 0 · 콘솔/페이지 에러 0 · SW 등록
- 데스크톱 1280×800: 5열 그리드 · 2단 모달 · 구매 버튼 뷰포트 안 · 다크/라이트 토글 · 에러 0

최종 스크린샷(v2): `downloads/homepickon_v2_home_390.png`, `downloads/homepickon_modal_390.png`,
`downloads/homepickon_desktop_1280.png`.

## 사진·저작권

모든 사진은 **Unsplash**에 게시된 작품이며 저작권은 각 원작자에게 있습니다. 앱은 사진을 복제·저장하지 않고
원본 CDN(`images.unsplash.com`)을 `utm_source=homepick_on`과 함께 핫링크하며, 상세 화면에 작가명과 원본
링크를 표시합니다.

© 2026 DAON SOFT · 홈픽ON (HOME PICK ON)
