# 다온CAD — 제3자 오픈소스 고지

다온CAD의 2D CAD 엔진, 프로 편집 도구(오프셋·트림·연장·미러·교차점 스냅), 블록 라이브러리·물량 집계,
도곽·축척 PDF 출력, 3D 보기, UI는 모두 자체 제작 코드입니다.
아래 오픈소스 구성 요소만 원문 그대로 포함했습니다.

## @mlightcad/libredwg-web (v0.10.0)

- 위치: `vendor/libredwg/dist/libredwg-web.js`, `vendor/libredwg/wasm/libredwg-web.js`, `vendor/libredwg/wasm/libredwg-web.wasm`
- 포함: LibreDWG (GNU LibreDWG)
- 저작자: MLight Lee
- 저장소: https://github.com/mlightcad/libredwg-web
- 라이선스: **GNU General Public License v3.0 (GPL-3.0)**
- 라이선스 전문: `vendor/libredwg/LICENSE`

## pdf.js — pdfjs-dist (v4.10.38)

- 위치: `vendor/pdfjs/pdf.min.mjs`, `vendor/pdfjs/pdf.worker.min.mjs`
- 저작자: Mozilla Foundation
- 저장소: https://github.com/mozilla/pdf.js
- 라이선스: **Apache License 2.0**
- 라이선스 전문: `vendor/pdfjs/LICENSE`

이 구성 요소들은 사용자의 브라우저 안(로컬 WASM·로컬 Worker)에서만 실행되며,
도면·이미지·PDF 데이터를 외부로 전송하지 않습니다.
