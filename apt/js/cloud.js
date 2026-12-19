/* ═══════════════════════════════════════════════════════════════
   단지ON — 단지 실시간 연동(Firestore) 연결 계층
   -----------------------------------------------------------------
   · Firebase 프로젝트 giyeong-apps 의 Firestore 를 쓴다(다른 기영님 앱과 같은 프로젝트).
   · 경로: apt_complexes/{단지코드}
             ├─ notices/{id}       공지·일정
             ├─ complaints/{id}    민원·하자 · 도면 핀 지적 · 주민신고
             ├─ visitors/{id}      방문차량
             ├─ polls/{id}         입주민 투표
             ├─ votes/{pollId}__{unitKey}   투표 (1세대 1표)
             ├─ checks/{id}        시설·안전 정기점검
             ├─ plans/{id}         도면·조감도(업로드)
             ├─ renovations/{id}   인테리어·세대 공사 신고
             ├─ verifications/{id} 입주자 코드 신청(모바일 신분증·전월세 서류 + 카톡 인증)
             └─ trades/{id}        아파트 실거래가(매매·전세·월세 — 국토부 실거래 신고 내역)
   · 접근은 익명 로그인(auth != null) + 단지 코드(6자리, [A-Z0-9]{6}) 로 제한한다.
     (보안 규칙: Firestore → apt_complexes 블록)
   · 이 파일은 앱 화면을 모른다. 읽기·쓰기·실시간 수신만 담당한다.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var VER = '10.12.2';
  var BASE = 'https://www.gstatic.com/firebasejs/' + VER + '/';
  /* 웹 앱 공개 키 — 실제 접근 통제는 Firestore 보안 규칙이 한다 */
  var CFG = {
    apiKey: 'AIzaSyCOt6SBU_DNb_3qNi0wrFjXN8BrtZAFRdg',
    authDomain: 'giyeong-apps.firebaseapp.com',
    projectId: 'giyeong-apps',
    storageBucket: 'giyeong-apps.firebasestorage.app',
    messagingSenderId: '519286222465',
    appId: '1:519286222465:web:b43695aaeace100498a780'
  };
  /* 단지 코드에 쓰는 글자 — 헷갈리는 0·O·1·I 를 뺀 32글자 */
  var CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var ROOT = 'apt_complexes';
  var COLS = ['notices', 'complaints', 'visitors', 'polls', 'votes', 'checks', 'plans', 'renovations', 'verifications', 'trades'];

  var apiP = null;

  function randomCode(len) {
    var n = len || 6, out = '';
    var buf = new Uint8Array(n);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(buf);
    else for (var i = 0; i < n; i++) buf[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < n; j++) out += CODE_CHARS.charAt(buf[j] % CODE_CHARS.length);
    return out;
  }

  function normCode(code) {
    return String(code == null ? '' : code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }

  function newId(prefix) {
    return (prefix || 'd') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function ensure() {
    if (apiP) return apiP;
    apiP = Promise.all([
      import(BASE + 'firebase-app.js'),
      import(BASE + 'firebase-auth.js'),
      import(BASE + 'firebase-firestore.js')
    ]).then(function (mods) {
      var A = mods[0], AU = mods[1], FS = mods[2];
      var app = (A.getApps && A.getApps().length) ? A.getApp() : A.initializeApp(CFG);
      var auth = AU.getAuth(app);
      var signIn = auth.currentUser ? Promise.resolve(auth.currentUser) : AU.signInAnonymously(auth);
      return signIn.catch(function () {
        /* 이미 다른 방식으로 로그인되어 있으면 그 계정을 그대로 쓴다 */
        if (auth.currentUser) return auth.currentUser;
        throw new Error('auth');
      }).then(function (cred) {
        if (!cred && !auth.currentUser) throw new Error('auth');
        var db = FS.getFirestore(app);
        return { app: app, auth: auth, db: db, FS: FS };
      });
    }).catch(function (e) {
      apiP = null;
      throw e;
    });
    return apiP;
  }

  function metaRef(api, code) { return api.FS.doc(api.db, ROOT, code); }
  function colRef(api, code, col) { return api.FS.collection(api.db, ROOT, code, col); }

  function getMeta(code) {
    return ensure().then(function (api) {
      return api.FS.getDoc(metaRef(api, code));
    }).then(function (snap) {
      return snap.exists() ? { exists: true, data: snap.data() } : { exists: false };
    });
  }

  function createComplex(code, meta) {
    return ensure().then(function (api) {
      return api.FS.setDoc(metaRef(api, code), meta);
    });
  }

  function updateMeta(code, fields) {
    return ensure().then(function (api) {
      return api.FS.updateDoc(metaRef(api, code), fields);
    });
  }

  function setDocByPath(code, col, id, data, merge) {
    return ensure().then(function (api) {
      var opts = merge ? { merge: true } : undefined;
      return api.FS.setDoc(api.FS.doc(api.db, ROOT, code, col, id), data, opts);
    });
  }

  function deleteDocByPath(code, col, id) {
    return ensure().then(function (api) {
      return api.FS.deleteDoc(api.FS.doc(api.db, ROOT, code, col, id));
    });
  }

  /* 여러 문서 한 번에 쓰기(시드·샘플) — 400개씩 배치 */
  function setMany(code, items) {
    if (!items || !items.length) return Promise.resolve();
    return ensure().then(function (api) {
      var F = api.FS, chain = Promise.resolve();
      for (var i = 0; i < items.length; i += 400) {
        (function (chunk) {
          chain = chain.then(function () {
            var b = F.writeBatch(api.db);
            chunk.forEach(function (it) {
              b.set(F.doc(api.db, ROOT, code, it.col, it.id), it.data);
            });
            return b.commit();
          });
        })(items.slice(i, i + 400));
      }
      return chain;
    });
  }

  /* 실시간 수신 — meta 문서 + 하위 컬렉션 전체 */
  function listen(code, cb) {
    return ensure().then(function (api) {
      var F = api.FS, unsubs = [];
      var err = function (e) { if (cb.onError) cb.onError(e); };
      unsubs.push(F.onSnapshot(metaRef(api, code), function (snap) {
        if (cb.onMeta) cb.onMeta(snap.exists() ? snap.data() : null, !!(snap.metadata && snap.metadata.fromCache));
      }, err));
      COLS.forEach(function (col) {
        unsubs.push(F.onSnapshot(colRef(api, code, col), function (snap) {
          if (!cb.onCol) return;
          cb.onCol(col, snap.docs.map(function (d) { var o = d.data() || {}; o.id = d.id; return o; }));
        }, err));
      });
      if (cb.onStatus) cb.onStatus(true);
      return function () {
        unsubs.forEach(function (u) { try { u(); } catch (e) { } });
        if (cb.onStatus) cb.onStatus(false);
      };
    });
  }

  window.AptCloud = {
    CFG: CFG,
    ROOT: ROOT,
    COLS: COLS,
    randomCode: randomCode,
    normCode: normCode,
    newId: newId,
    ensure: ensure,
    getMeta: getMeta,
    createComplex: createComplex,
    updateMeta: updateMeta,
    setDoc: setDocByPath,
    deleteDoc: deleteDocByPath,
    setMany: setMany,
    listen: listen
  };
})();
