/* 전국유소년농구대회 v16 — 광고·추천 설정 (COURTON_AD_CONFIG)
   =====================================================================
   ■ 지금 (웹 · 자사 앱 추천 제거)
     admob.enabled = false  →  추천 슬롯 자체를 그리지 않는다(빈 박스·가짜 광고 금지).
     house.apps = []  →  2027-01-02 지시("내꺼 지우고 에즈몹으로")로
     농구쌤·다온TV·오늘도 심장 ON·다온소프트 자사 앱 추천 카드를 전부 제거했다.
     ads.json(중앙 스위치)을 읽어도 house.apps 가 비어 있으므로 자사 앱 카드는 다시 나오지 않는다.

   ■ 구글 플레이 승인 후 (AdMob 전환)
     1) 아래 admob.enabled 를 true 로 바꿉니다.
     2) admob.nativeUnitId (네이티브) / admob.bannerUnitId (배너) 에
        AdMob(웹은 AdSense)에서 발급받은 실제 단위 ID를 꽂습니다.
     3) 그러면 각 슬롯이 실제 광고 유닛(<ins class="adsbygoogle">)으로 바뀝니다.
        단위 ID가 비어 있으면 슬롯을 아예 그리지 않습니다(빈 자리 0).
   ===================================================================== */
window.COURTON_AD_CONFIG = {
  version: '20270102v16',
  admob: {
    enabled: false,                           // ← Play 승인 후 true
    publisherId: 'pub-7932532790006409',
    client: 'ca-pub-7932532790006409',        // 웹 <ins data-ad-client>용 (ca-pub-<publisherId 숫자>)
    nativeUnitId: '',                         // ← AdMob 네이티브 단위 ID
    bannerUnitId: '',                         // ← AdMob 배너 단위 ID
    nativeOnly: true,                         // true 면 네이티브 슬롯만 사용
    layoutKey: '-fb+5w+4e-db+86'              // AdSense 인피드(네이티브) 레이아웃 키
  },
  house: {
    srcUrl: 'https://kiyoung762-design.github.io/ads.json',
    timeoutMs: 2500,
    apps: []
  }
};
