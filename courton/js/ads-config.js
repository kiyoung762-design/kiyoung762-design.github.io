/* 전국유소년농구대회 v12 — 광고·추천 설정 (COURTON_AD_CONFIG)
   =====================================================================
   ■ 지금 (웹 · 구글 플레이 승인 전)
     admob.enabled = false  →  광고 박스·빈 박스 없음(가짜 광고 금지).
     대신 house.apps 의 자사 앱(농구쌤 · 다온TV · 오늘도 심장 ON · 다온소프트)이
     앱과 같은 카드 톤의 '추천' 네이티브 슬롯으로 대회 피드·경기 영상·전력분석 사이에 들어갑니다.

   ■ 구글 플레이 승인 후 (AdMob 전환)
     1) 아래 admob.enabled 를 true 로 바꿉니다.
     2) admob.nativeUnitId (네이티브) / admob.bannerUnitId (배너) 에
        AdMob(웹은 AdSense)에서 발급받은 실제 단위 ID를 꽂습니다.
     3) 그러면 각 추천 슬롯이 바로 실제 광고 유닛(<ins class="adsbygoogle">)으로 바뀝니다.
        단위 ID가 비어 있으면 빈 박스를 그리지 않고 house 추천이 그대로 유지됩니다.

   ■ 중앙 스위치 연동
     house.srcUrl 의 https://kiyoung762-design.github.io/ads.json 을 읽어
     house_ads(이름·문구·아이콘·색)와 apps[id].playLive(플레이 스토어 링크)를 맞춥니다.
     ads.json 을 못 읽으면(오프라인) 아래 house.apps 기본값으로 같은 슬롯을 그립니다.
   ===================================================================== */
window.COURTON_AD_CONFIG = {
  version: '20261231v12',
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
    apps: [
      { id: 'basketball-ssem', name: '농구쌤', icon: '🎬', accent: '#fb923c', badge: '추천',
        tagline: '드리블·슈팅·전술 무료 레슨 영상 모음', cta: '보기',
        url: 'https://kiyoung762-design.github.io/basketball-ssem/' },
      { id: 'daon-tv', name: '다온TV', icon: '📺', accent: '#facc15', badge: '추천',
        tagline: '영상 채널 18곳 2,300편을 한곳에서', cta: '보기',
        url: 'https://kiyoung762-design.github.io/daon-tv/' },
      { id: 'simjangon', name: '오늘도 심장 ON', icon: '🏃', accent: '#22c55e', badge: '추천',
        tagline: 'GPS 러닝 기록과 주간 랭킹', cta: '보기', appKey: 'simjangon',
        url: 'https://kiyoung762-design.github.io/running-log/' },
      { id: 'daonsoft', name: '다온소프트', icon: '🏢', accent: '#5b8cff', badge: '추천',
        tagline: '거창하진 않습니다. 하지만 필요한 건 다 있습니다.', cta: '보기',
        url: 'https://kiyoung762-design.github.io/daonsoft/' }
    ]
  }
};
