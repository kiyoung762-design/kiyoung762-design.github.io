# 다온CAD — 제3자 오픈소스 고지

다온CAD의 2D CAD 엔진, DXF 입출력, 3D 보기, UI는 모두 자체 제작 코드입니다.
DWG → DXF 로컬 변환에 아래 오픈소스 구성 요소를 사용합니다.

## @mlightcad/libredwg-web (v0.10.0)

- 위치: `vendor/libredwg/dist/libredwg-web.js`, `vendor/libredwg/wasm/libredwg-web.js`, `vendor/libredwg/wasm/libredwg-web.wasm`
- 포함: LibreDWG (GNU LibreDWG)
- 저작자: MLight Lee
- 저장소: https://github.com/mlightcad/libredwg-web
- 라이선스: **GNU General Public License v3.0 (GPL-3.0)**
- 라이선스 전문: `vendor/libredwg/LICENSE`

이 구성 요소는 사용자의 브라우저 안(로컬 WASM)에서만 실행되며, 도면 데이터를 외부로 전송하지 않습니다.
