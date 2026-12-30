/* =====================================================================
   다온스페이스 v3.1 — 공간 인덱스 (균일 그리드 + 대형 객체 별도 목록)
   - 모든 엔티티의 월드 AABB(바운딩 박스) 캐시 (WeakMap)
   - 뷰포트 컬링 · OSNAP · 히트테스트 · 박스 선택을 "주변 후보만" 조회
   - 추가/수정/삭제 시 markDirty() → 다음 조회/렌더 때 지연 재빌드
   - 외부 의존성 0 (ebbox는 호출부에서 주입)
   ===================================================================== */

export class SpatialIndex {
  constructor() {
    this.cells = new Map();      // 셀 키 → 엔티티 인덱스 배열
    this.large = [];             // 셀을 너무 많이 덮는 대형 객체 인덱스
    this.cell = 1000;            // 셀 한 변(mm)
    this.bbCache = new WeakMap(); // 엔티티 → AABB
    this.n = 0;
    this.dirty = true;
    this.stamp = 0;
    this.seen = new Int32Array(0);
    this.bbox = null;            // 전체 내용 AABB
    this.stats = { builds: 0, queries: 0, lastBuildMs: 0, maxCand: 0 };
    this._bbFn = null;
    this._cellsScanned = 0;
  }

  /* 엔티티 AABB 계산 함수 주입 (블록 포함) */
  setBBoxFn(fn) { this._bbFn = fn; }

  markDirty() {
    this.dirty = true;
  }

  /* 캐시된 엔티티 AABB (없으면 계산해 캐시) */
  bb(e) {
    let b = this.bbCache.get(e);
    if (b === undefined) {
      try { b = (this._bbFn || defaultBB)(e) || null; } catch (err) { b = null; }
      this.bbCache.set(e, b);
    }
    return b;
  }

  /* 엔티티 변경 시 캐시만 무효화 */
  touch(e) {
    this.bbCache.delete(e);
    this.dirty = true;
  }

  /* 동기 빌드 (작은 도면 · 즉시 필요 시) */
  build(entities) {
    const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const n = entities.length;
    this.n = n;
    this.cells = new Map();
    this.large = [];
    this.bbCache = new WeakMap();
    this.seen = new Int32Array(n);
    this.stamp = 0;
    this.bbox = null;
    this.dirty = false;
    if (!n) { this.cell = 1000; this.stats.builds++; this.stats.lastBuildMs = 0; return this; }

    // 1) 전체 경계 + 엔티티별 AABB 캐시
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const bbs = new Array(n);
    for (let i = 0; i < n; i++) {
      const e = entities[i];
      if (e.type === 'xline') { bbs[i] = null; continue; } // 무한 보조선은 전체 경계에서 제외 (large 목록으로 항상 검사)
      const b = this.bb(e);
      bbs[i] = b;
      if (!b) continue;
      if (b.x0 < x0) x0 = b.x0; if (b.y0 < y0) y0 = b.y0;
      if (b.x1 > x1) x1 = b.x1; if (b.y1 > y1) y1 = b.y1;
    }
    if (!Number.isFinite(x0)) { x0 = 0; y0 = 0; x1 = 1000; y1 = 1000; }
    this.bbox = { x0, y0, x1, y1 };

    // 2) 셀 크기 — 평균 엔티티 수가 셀당 ~4개가 되도록
    const span = Math.max(x1 - x0, y1 - y0, 1);
    const side = Math.max(1, Math.round(Math.sqrt(n / 4)));
    const cell = Math.max(span / 512, span / side); // 너무 잘게 쪼개지 않도록 하한
    this.cell = cell;
    const inv = 1 / cell;

    // 3) 삽입
    for (let i = 0; i < n; i++) {
      if (entities[i].type === 'xline') { this.large.push(i); continue; }
      const b = bbs[i];
      if (!b) continue;
      const cx0 = Math.floor((b.x0 - x0) * inv), cx1 = Math.floor((b.x1 - x0) * inv);
      const cy0 = Math.floor((b.y0 - y0) * inv), cy1 = Math.floor((b.y1 - y0) * inv);
      if ((cx1 - cx0 + 1) * (cy1 - cy0 + 1) > 64) { this.large.push(i); continue; }
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          const k = (cx + 32768) * 65536 + (cy + 32768);
          let arr = this.cells.get(k);
          if (!arr) { arr = []; this.cells.set(k, arr); }
          arr.push(i);
        }
      }
    }
    this.stats.builds++;
    this.stats.lastBuildMs = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 100) / 100;
    return this;
  }

  ensure(entities) {
    if (this.dirty || this.n !== entities.length) this.build(entities);
    return this;
  }

  /* 비동기 청크 빌드 — 대용량 도면 로딩 중 UI 응답성 유지 + 진행률 콜백 */
  async buildAsync(entities, onProgress) {
    const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const n = entities.length;
    this.n = n;
    this.cells = new Map();
    this.large = [];
    this.bbCache = new WeakMap();
    this.seen = new Int32Array(n);
    this.stamp = 0;
    this.bbox = null;
    this.dirty = false;
    if (!n) { this.cell = 1000; return this; }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const bbs = new Array(n);
    const CHUNK = 4000;
    for (let s = 0; s < n; s += CHUNK) {
      const end = Math.min(n, s + CHUNK);
      for (let i = s; i < end; i++) {
        const e = entities[i];
        if (e.type === 'xline') { bbs[i] = null; continue; }
        const b = this.bb(e);
        bbs[i] = b;
        if (!b) continue;
        if (b.x0 < x0) x0 = b.x0; if (b.y0 < y0) y0 = b.y0;
        if (b.x1 > x1) x1 = b.x1; if (b.y1 > y1) y1 = b.y1;
      }
      if (onProgress) onProgress(end, n, end / n * 0.5);
      await yieldUI();
    }
    if (!Number.isFinite(x0)) { x0 = 0; y0 = 0; x1 = 1000; y1 = 1000; }
    this.bbox = { x0, y0, x1, y1 };
    const span = Math.max(x1 - x0, y1 - y0, 1);
    const side = Math.max(1, Math.round(Math.sqrt(n / 4)));
    const cell = Math.max(span / 512, span / side);
    this.cell = cell;
    const inv = 1 / cell;
    for (let s = 0; s < n; s += CHUNK) {
      const end = Math.min(n, s + CHUNK);
      for (let i = s; i < end; i++) {
        if (entities[i].type === 'xline') { this.large.push(i); continue; }
        const b = bbs[i];
        if (!b) continue;
        const cx0 = Math.floor((b.x0 - x0) * inv), cx1 = Math.floor((b.x1 - x0) * inv);
        const cy0 = Math.floor((b.y0 - y0) * inv), cy1 = Math.floor((b.y1 - y0) * inv);
        if ((cx1 - cx0 + 1) * (cy1 - cy0 + 1) > 64) { this.large.push(i); continue; }
        for (let cy = cy0; cy <= cy1; cy++) {
          for (let cx = cx0; cx <= cx1; cx++) {
            const k = (cx + 32768) * 65536 + (cy + 32768);
            let arr = this.cells.get(k);
            if (!arr) { arr = []; this.cells.set(k, arr); }
            arr.push(i);
          }
        }
      }
      if (onProgress) onProgress(end, n, 0.5 + end / n * 0.5);
      await yieldUI();
    }
    this.stats.builds++;
    this.stats.lastBuildMs = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 100) / 100;
    return this;
  }

  /* 사각형 범위(x0,y0~x1,y1)와 AABB가 겹치는 엔티티 인덱스 반환 (중복 제거) */
  query(x0, y0, x1, y1) {
    this.stats.queries++;
    const out = [];
    const n = this.n;
    if (!n || !this.bbox) return out;
    if (!this.seen || this.seen.length !== n) this.seen = new Int32Array(n);
    const stamp = ++this.stamp;
    const seen = this.seen;
    const cell = this.cell, inv = 1 / cell;
    const ox = this.bbox.x0, oy = this.bbox.y0;
    let cx0 = Math.floor((x0 - ox) * inv), cx1 = Math.floor((x1 - ox) * inv);
    let cy0 = Math.floor((y0 - oy) * inv), cy1 = Math.floor((y1 - oy) * inv);
    // 인덱스 범위 밖은 잘라내기 (음수/거대 좌표로 인한 과도 스캔 방지)
    // 실제 셀은 [contentMin .. contentMax] 범위 안에만 존재하므로 스캔 범위를 경계로 한정
    const maxCx = Math.floor((this.bbox.x1 - ox) * inv) + 1, maxCy = Math.floor((this.bbox.y1 - oy) * inv) + 1;
    if (cx1 < 0 || cy1 < 0 || cx0 > maxCx || cy0 > maxCy) {
      for (const i of this.large) out.push(i);
      return out;
    }
    cx0 = Math.max(cx0, 0); cy0 = Math.max(cy0, 0); cx1 = Math.min(cx1, maxCx); cy1 = Math.min(cy1, maxCy);
    const cells = this.cells;
    if ((cx1 - cx0 + 1) * (cy1 - cy0 + 1) > 4096) {
      // 아주 넓은 영역(전체 보기 등): 셀 대신 전체 순회가 더 빠름
      for (let i = 0; i < n; i++) out.push(i);
      return out;
    }
    for (let cy = cy0; cy <= cy1; cy++) {
      const rowBase = (cy + 32768);
      for (let cx = cx0; cx <= cx1; cx++) {
        const arr = cells.get((cx + 32768) * 65536 + rowBase);
        if (!arr) continue;
        for (let k = 0; k < arr.length; k++) {
          const i = arr[k];
          if (seen[i] !== stamp) { seen[i] = stamp; out.push(i); }
        }
      }
    }
    for (let k = 0; k < this.large.length; k++) {
      const i = this.large[k];
      if (seen[i] !== stamp) { seen[i] = stamp; out.push(i); }
    }
    if (out.length > this.stats.maxCand) this.stats.maxCand = out.length;
    return out;
  }
}

function defaultBB(e) {
  if (!e) return null;
  if (e.type === 'line') return { x0: Math.min(e.x1, e.x2), y0: Math.min(e.y1, e.y2), x1: Math.max(e.x1, e.x2), y1: Math.max(e.y1, e.y2) };
  if (e.type === 'point') return { x0: e.x, y0: e.y, x1: e.x, y1: e.y };
  if (e.type === 'xline') return { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 };
  return null;
}

export function yieldUI() {
  return new Promise((r) => setTimeout(r, 0));
}
