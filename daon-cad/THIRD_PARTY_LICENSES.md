# 다온스페이스 — 제3자 오픈소스 고지

다온스페이스의 2D 도면 엔진, 프로 편집 도구(오프셋·트림·연장·미러·교차점 스냅), 블록 라이브러리·물량 집계,
자동 배관·덕트 루팅·견적서(.xlsx)·도면 비교·해칭·배열·공유 링크, 도곽·축척 PDF 출력, 3D 보기, UI는
모두 자체 제작 코드입니다. 아래 오픈소스 구성 요소만 원문 그대로 포함했습니다.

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

## qrcode-generator (QR Code Generator for JavaScript)

- 위치: `vendor/qrcode/qrcode.js` (원문 그대로, 수정 없음 · 파일 머리에 저작권·MIT 고지 포함)
- 저작자: Kazuhiko Arase (Copyright (c) 2009 Kazuhiko Arase)
- URL: http://www.d-project.com/
- 라이선스: **MIT License** (http://www.opensource.org/licenses/mit-license.php)
- 용도: 현장 공유 링크 QR 코드를 기기 안에서 생성 (외부 QR API 전송 없음)
- 참고: 'QR Code'는 DENSO WAVE INCORPORATED의 등록 상표입니다.

이 구성 요소들은 사용자의 브라우저 안(로컬 WASM·로컬 Worker·로컬 스크립트)에서만 실행되며,
도면·이미지·PDF·공유 링크 데이터를 외부로 전송하지 않습니다.
