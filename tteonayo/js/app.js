/* 떠나YO — app.js (다온소프트) */
(function () {
  'use strict';

  /* 📢 광고(AdMob) 자리 메모 — 웹에서는 광고를 노출하지 않습니다(enabled:false).
     구글 플레이 앱 래퍼(한국판 포함)에서만 하단 1줄 배너 슬롯으로 사용. */
  var AD_CONFIG = {
    enabled: false,
    publisherId: 'pub-7932532790006409',
    nativeOnly: true
  };

  var MAX_CMP = 4;
  var PAGE = 24;
  var LS_SAVED = 'tteonayo.saved.v1';
  var LS_RECENT = 'tteonayo.recent.v1';
  var LS_CHECK = 'tteonayo.checklist.v1';
  var LS_WCITY = 'tteonayo.wcity.v1';
  var LS_MAPMODE = 'tteonayo.mapmode.v1';
  var LS_WMGEO = 'tteonayo.wmgeo.v1';

  /* ☀️ 현지 날씨 도시 (Open-Meteo · 무료 · API 키 0) */
  var WEATHER_CITIES = [
    { key: '오사카', name: '오사카', country: '일본', flag: '🇯🇵', lat: 34.6937, lon: 135.5023, aliases: ['오사카'] },
    { key: '도쿄', name: '도쿄', country: '일본', flag: '🇯🇵', lat: 35.6762, lon: 139.6503, aliases: ['도쿄', '동경'] },
    { key: '후쿠오카', name: '후쿠오카', country: '일본', flag: '🇯🇵', lat: 33.5904, lon: 130.4017, aliases: ['후쿠오카'] },
    { key: '삿포로', name: '삿포로', country: '일본', flag: '🇯🇵', lat: 43.0618, lon: 141.3545, aliases: ['삿포로'] },
    { key: '오키나와', name: '오키나와', country: '일본', flag: '🇯🇵', lat: 26.2124, lon: 127.6809, aliases: ['오키나와'] },
    { key: '나고야', name: '나고야', country: '일본', flag: '🇯🇵', lat: 35.1815, lon: 136.9066, aliases: ['나고야'] },
    { key: '다낭', name: '다낭', country: '베트남', flag: '🇻🇳', lat: 16.0544, lon: 108.2022, aliases: ['다낭'] },
    { key: '하노이', name: '하노이', country: '베트남', flag: '🇻🇳', lat: 21.0278, lon: 105.8342, aliases: ['하노이'] },
    { key: '호치민', name: '호치민', country: '베트남', flag: '🇻🇳', lat: 10.8231, lon: 106.6297, aliases: ['호치민'] },
    { key: '나트랑', name: '나트랑', country: '베트남', flag: '🇻🇳', lat: 12.2388, lon: 109.1967, aliases: ['나트랑'] },
    { key: '푸꾸옥', name: '푸꾸옥', country: '베트남', flag: '🇻🇳', lat: 10.2899, lon: 103.9840, aliases: ['푸꾸옥'] },
    { key: '방콕', name: '방콕', country: '태국', flag: '🇹🇭', lat: 13.7563, lon: 100.5018, aliases: ['방콕', '파타야'] },
    { key: '치앙마이', name: '치앙마이', country: '태국', flag: '🇹🇭', lat: 18.7883, lon: 98.9853, aliases: ['치앙마이'] },
    { key: '푸껫', name: '푸껫', country: '태국', flag: '🇹🇭', lat: 7.8804, lon: 98.3923, aliases: ['푸껫', '푸켓'] },
    { key: '세부', name: '세부', country: '필리핀', flag: '🇵🇭', lat: 10.3157, lon: 123.8854, aliases: ['세부'] },
    { key: '보홀', name: '보홀', country: '필리핀', flag: '🇵🇭', lat: 9.6100, lon: 123.8540, aliases: ['보홀'] },
    { key: '보라카이', name: '보라카이', country: '필리핀', flag: '🇵🇭', lat: 11.9674, lon: 121.9248, aliases: ['보라카이'] },
    { key: '마닐라', name: '마닐라', country: '필리핀', flag: '🇵🇭', lat: 14.5995, lon: 120.9842, aliases: ['마닐라'] },
    { key: '발리', name: '발리', country: '인도네시아', flag: '🇮🇩', lat: -8.6705, lon: 115.2126, aliases: ['발리'] },
    { key: '싱가포르', name: '싱가포르', country: '싱가포르', flag: '🇸🇬', lat: 1.3521, lon: 103.8198, aliases: ['싱가포르'] },
    { key: '코타키나발루', name: '코타키나발루', country: '말레이시아', flag: '🇲🇾', lat: 5.9804, lon: 116.0735, aliases: ['코타키나발루'] },
    { key: '타이베이', name: '타이베이', country: '대만', flag: '🇹🇼', lat: 25.0330, lon: 121.5654, aliases: ['타이베이'] },
    { key: '홍콩', name: '홍콩', country: '홍콩', flag: '🇭🇰', lat: 22.3193, lon: 114.1694, aliases: ['홍콩'] },
    { key: '상하이', name: '상하이', country: '중국', flag: '🇨🇳', lat: 31.2304, lon: 121.4737, aliases: ['상하이'] },
    { key: '베이징', name: '베이징', country: '중국', flag: '🇨🇳', lat: 39.9042, lon: 116.4074, aliases: ['베이징'] },
    { key: '칭다오', name: '칭다오', country: '중국', flag: '🇨🇳', lat: 36.0671, lon: 120.3826, aliases: ['칭다오'] },
    { key: '장가계', name: '장가계', country: '중국', flag: '🇨🇳', lat: 29.1171, lon: 110.4792, aliases: ['장가계'] },
    { key: '파리', name: '파리', country: '프랑스', flag: '🇫🇷', lat: 48.8566, lon: 2.3522, aliases: ['파리'] },
    { key: '로마', name: '로마', country: '이탈리아', flag: '🇮🇹', lat: 41.9028, lon: 12.4964, aliases: ['로마'] },
    { key: '바르셀로나', name: '바르셀로나', country: '스페인', flag: '🇪🇸', lat: 41.3874, lon: 2.1686, aliases: ['바르셀로나'] },
    { key: '런던', name: '런던', country: '영국', flag: '🇬🇧', lat: 51.5074, lon: -0.1278, aliases: ['런던'] },
    { key: '프라하', name: '프라하', country: '체코', flag: '🇨🇿', lat: 50.0755, lon: 14.4378, aliases: ['프라하'] },
    { key: '취리히', name: '취리히', country: '스위스', flag: '🇨🇭', lat: 47.3769, lon: 8.5417, aliases: ['취리히', '스위스'] },
    { key: '이스탄불', name: '이스탄불', country: '튀르키예', flag: '🇹🇷', lat: 41.0082, lon: 28.9784, aliases: ['이스탄불', '튀르키예'] },
    { key: '괌', name: '괌', country: '미국', flag: '🇬🇺', lat: 13.4443, lon: 144.7937, aliases: ['괌'] },
    { key: '사이판', name: '사이판', country: '북마리아나', flag: '🇲🇵', lat: 15.1778, lon: 145.7509, aliases: ['사이판'] },
    { key: '호놀룰루', name: '호놀룰루', country: '미국', flag: '🇺🇸', lat: 21.3069, lon: -157.8583, aliases: ['호놀룰루', '하와이'] },
    { key: '뉴욕', name: '뉴욕', country: '미국', flag: '🇺🇸', lat: 40.7128, lon: -74.0060, aliases: ['뉴욕', '미동부'] },
    { key: '로스앤젤레스', name: '로스앤젤레스', country: '미국', flag: '🇺🇸', lat: 34.0522, lon: -118.2437, aliases: ['로스앤젤레스', '미서부'] },
    { key: '시드니', name: '시드니', country: '호주', flag: '🇦🇺', lat: -33.8688, lon: 151.2093, aliases: ['시드니', '호주'] },
    { key: '오클랜드', name: '오클랜드', country: '뉴질랜드', flag: '🇳🇿', lat: -36.8485, lon: 174.7633, aliases: ['오클랜드', '뉴질랜드'] },
    { key: '달랏', name: '달랏', country: '베트남', flag: '🇻🇳', lat: 11.9404, lon: 108.4583, aliases: ['달랏'] },
    { key: '마쓰야마', name: '마쓰야마', country: '일본', flag: '🇯🇵', lat: 33.8392, lon: 132.7657, aliases: ['마쓰야마'] },
    { key: '다카마쓰', name: '다카마쓰', country: '일본', flag: '🇯🇵', lat: 34.3428, lon: 134.0466, aliases: ['다카마쓰'] },
    { key: '가고시마', name: '가고시마', country: '일본', flag: '🇯🇵', lat: 31.5966, lon: 130.5571, aliases: ['가고시마'] },
    { key: '구마모토', name: '구마모토', country: '일본', flag: '🇯🇵', lat: 32.8031, lon: 130.7079, aliases: ['구마모토'] },
    { key: '나가사키', name: '나가사키', country: '일본', flag: '🇯🇵', lat: 32.7503, lon: 129.8777, aliases: ['나가사키'] },
    { key: '시즈오카', name: '시즈오카', country: '일본', flag: '🇯🇵', lat: 34.9756, lon: 138.3828, aliases: ['시즈오카'] },
    { key: '히로시마', name: '히로시마', country: '일본', flag: '🇯🇵', lat: 34.3853, lon: 132.4553, aliases: ['히로시마'] },
    { key: '하코다테', name: '하코다테', country: '일본', flag: '🇯🇵', lat: 41.7687, lon: 140.7288, aliases: ['하코다테'] },
    { key: '마카오', name: '마카오', country: '마카오', flag: '🇲🇴', lat: 22.1987, lon: 113.5439, aliases: ['마카오'] },
    { key: '가오슝', name: '가오슝', country: '대만', flag: '🇹🇼', lat: 22.6273, lon: 120.3014, aliases: ['가오슝'] },
    { key: '청두', name: '청두', country: '중국', flag: '🇨🇳', lat: 30.5728, lon: 104.0668, aliases: ['청두'] },
    { key: '멜버른', name: '멜버른', country: '호주', flag: '🇦🇺', lat: -37.8136, lon: 144.9631, aliases: ['멜버른'] },
    { key: '골드코스트', name: '골드코스트', country: '호주', flag: '🇦🇺', lat: -28.0167, lon: 153.4000, aliases: ['골드코스트'] },
    { key: '브리즈번', name: '브리즈번', country: '호주', flag: '🇦🇺', lat: -27.4698, lon: 153.0251, aliases: ['브리즈번'] },
    { key: '밴쿠버', name: '밴쿠버', country: '캐나다', flag: '🇨🇦', lat: 49.2827, lon: -123.1207, aliases: ['밴쿠버', '캐나다'] },
    { key: '울란바토르', name: '울란바토르', country: '몽골', flag: '🇲🇳', lat: 47.8864, lon: 106.9057, aliases: ['몽골', '울란바토르'] },
    { key: '델리', name: '델리', country: '인도', flag: '🇮🇳', lat: 28.6139, lon: 77.2090, aliases: ['인도', '델리'] },
    { key: '여수', name: '여수', country: '대한민국', flag: '🇰🇷', lat: 34.7604, lon: 127.6622, aliases: ['여수'] },
    { key: '강릉', name: '강릉', country: '대한민국', flag: '🇰🇷', lat: 37.7519, lon: 128.8761, aliases: ['강릉'] },
    { key: '경주', name: '경주', country: '대한민국', flag: '🇰🇷', lat: 35.8562, lon: 129.2247, aliases: ['경주'] },
    { key: '전주', name: '전주', country: '대한민국', flag: '🇰🇷', lat: 35.8242, lon: 127.1480, aliases: ['전주'] },
    { key: '속초', name: '속초', country: '대한민국', flag: '🇰🇷', lat: 38.2070, lon: 128.5918, aliases: ['속초'] },
    { key: '제주', name: '제주', country: '대한민국', flag: '🇰🇷', lat: 33.4996, lon: 126.5312, aliases: ['제주'] },
    { key: '부산', name: '부산', country: '대한민국', flag: '🇰🇷', lat: 35.1796, lon: 129.0756, aliases: ['부산'] }
  ];

  /* ☀️ 나라·권역 탭 (66개 도시를 권역별로 한눈에) */
  var WEATHER_REGIONS = [
    { key: 'all', label: '전체', emoji: '🌏', countries: null },
    { key: 'jp', label: '일본', emoji: '🗾', countries: ['일본'] },
    { key: 'sea', label: '동남아', emoji: '🌴', countries: ['베트남', '태국', '필리핀', '인도네시아', '싱가포르', '말레이시아'] },
    { key: 'cn', label: '중화권', emoji: '🏮', countries: ['중국', '대만', '홍콩', '마카오'] },
    { key: 'eu', label: '유럽', emoji: '🏰', countries: ['프랑스', '이탈리아', '스페인', '영국', '체코', '스위스', '튀르키예'] },
    { key: 'am', label: '미주·대양주', emoji: '🗽', countries: ['미국', '캐나다', '호주', '뉴질랜드', '북마리아나'] },
    { key: 'kr', label: '국내', emoji: '🏠', countries: ['대한민국'] },
    { key: 'etc', label: '기타', emoji: '🧭', countries: ['몽골', '인도'] }
  ];

  /* 🌍 세계 지도 보조 도시 사전 — WEATHER_CITIES(66개)에 없는 인기 여행 도시 (한·영 검색 · Nominatim fallback 전 우선 조회) */
  var WM_EXTRA_RAW = [
    ['교토','일본','🇯🇵',35.0116,135.7681,'Kyoto|교토시'],
    ['나라','일본','🇯🇵',34.6851,135.8048,'Nara'],
    ['고베','일본','🇯🇵',34.6901,135.1955,'Kobe'],
    ['요코하마','일본','🇯🇵',35.4437,139.6380,'Yokohama'],
    ['가나자와','일본','🇯🇵',36.5613,136.6562,'Kanazawa'],
    ['하코네','일본','🇯🇵',35.2324,139.1069,'Hakone'],
    ['후지산','일본','🇯🇵',35.3606,138.7274,'Mt. Fuji|Fuji'],
    ['센다이','일본','🇯🇵',38.2682,140.8694,'Sendai'],
    ['도야마','일본','🇯🇵',36.6953,137.2113,'Toyama'],
    ['마쓰모토','일본','🇯🇵',36.2380,137.9720,'Matsumoto'],
    ['서울','대한민국','🇰🇷',37.5665,126.9780,'Seoul'],
    ['인천','대한민국','🇰🇷',37.4563,126.7052,'Incheon'],
    ['대구','대한민국','🇰🇷',35.8714,128.6014,'Daegu'],
    ['대전','대한민국','🇰🇷',36.3504,127.3845,'Daejeon'],
    ['광주','대한민국','🇰🇷',35.1595,126.8526,'Gwangju'],
    ['수원','대한민국','🇰🇷',37.2636,127.0286,'Suwon'],
    ['춘천','대한민국','🇰🇷',37.8813,127.7300,'Chuncheon'],
    ['통영','대한민국','🇰🇷',34.8544,128.4333,'Tongyeong'],
    ['거제','대한민국','🇰🇷',34.8806,128.6210,'Geoje'],
    ['포항','대한민국','🇰🇷',36.0190,129.3435,'Pohang'],
    ['안동','대한민국','🇰🇷',36.5684,128.7294,'Andong'],
    ['울산','대한민국','🇰🇷',35.5384,129.3114,'Ulsan'],
    ['시안','중국','🇨🇳',34.3416,108.9398,'Xian'],
    ['항저우','중국','🇨🇳',30.2741,120.1551,'Hangzhou'],
    ['쑤저우','중국','🇨🇳',31.2989,120.5853,'Suzhou'],
    ['충칭','중국','🇨🇳',29.4316,106.9123,'Chongqing'],
    ['다롄','중국','🇨🇳',38.9140,121.6147,'Dalian'],
    ['하얼빈','중국','🇨🇳',45.8038,126.5349,'Harbin'],
    ['광저우','중국','🇨🇳',23.1291,113.2644,'Guangzhou'],
    ['구이린','중국','🇨🇳',25.2736,110.2900,'Guilin'],
    ['타이중','대만','🇹🇼',24.1477,120.6736,'Taichung'],
    ['타이난','대만','🇹🇼',22.9999,120.2270,'Tainan'],
    ['화롄','대만','🇹🇼',23.9911,121.6112,'Hualien'],
    ['호이안','베트남','🇻🇳',15.8801,108.3380,'Hoi An'],
    ['후에','베트남','🇻🇳',16.4637,107.5909,'Hue'],
    ['사파','베트남','🇻🇳',22.3364,103.8438,'Sapa'],
    ['하롱','베트남','🇻🇳',20.9101,107.1839,'하롱베이|Ha Long'],
    ['끄라비','태국','🇹🇭',8.0863,98.9063,'Krabi'],
    ['사무이','태국','🇹🇭',9.5120,100.0136,'Koh Samui|Samui'],
    ['자카르타','인도네시아','🇮🇩',-6.2088,106.8456,'Jakarta'],
    ['쿠알라룸푸르','말레이시아','🇲🇾',3.1390,101.6869,'Kuala Lumpur|KL'],
    ['페낭','말레이시아','🇲🇾',5.4141,100.3288,'Penang'],
    ['양곤','미얀마','🇲🇲',16.8661,96.1951,'Yangon'],
    ['루앙프라방','라오스','🇱🇦',19.8856,102.1347,'Luang Prabang'],
    ['프놈펜','캄보디아','🇰🇭',11.5564,104.9282,'Phnom Penh'],
    ['다바오','필리핀','🇵🇭',7.1907,125.4553,'Davao'],
    ['두바이','아랍에미리트','🇦🇪',25.2048,55.2708,'Dubai'],
    ['아부다비','아랍에미리트','🇦🇪',24.4539,54.3773,'Abu Dhabi'],
    ['도하','카타르','🇶🇦',25.2854,51.5310,'Doha'],
    ['카이로','이집트','🇪🇬',30.0444,31.2357,'Cairo'],
    ['마라케시','모로코','🇲🇦',31.6295,-7.9811,'Marrakech'],
    ['케이프타운','남아프리카공화국','🇿🇦',-33.9249,18.4241,'Cape Town'],
    ['나이로비','케냐','🇰🇪',-1.2921,36.8219,'Nairobi'],
    ['카파도키아','튀르키예','🇹🇷',38.6431,34.8289,'Cappadocia'],
    ['암스테르담','네덜란드','🇳🇱',52.3676,4.9041,'Amsterdam'],
    ['브뤼셀','벨기에','🇧🇪',50.8503,4.3517,'Brussels'],
    ['베를린','독일','🇩🇪',52.5200,13.4050,'Berlin'],
    ['뮌헨','독일','🇩🇪',48.1351,11.5820,'Munich'],
    ['프랑크푸르트','독일','🇩🇪',50.1109,8.6821,'Frankfurt'],
    ['밀라노','이탈리아','🇮🇹',45.4642,9.1900,'Milan'],
    ['베네치아','이탈리아','🇮🇹',45.4408,12.3155,'Venice|베니스'],
    ['피렌체','이탈리아','🇮🇹',43.7696,11.2558,'Florence'],
    ['나폴리','이탈리아','🇮🇹',40.8518,14.2681,'Naples'],
    ['마드리드','스페인','🇪🇸',40.4168,-3.7038,'Madrid'],
    ['포르투','포르투갈','🇵🇹',41.1579,-8.6291,'Porto'],
    ['리스본','포르투갈','🇵🇹',38.7223,-9.1393,'Lisbon'],
    ['아테네','그리스','🇬🇷',37.9838,23.7275,'Athens'],
    ['산토리니','그리스','🇬🇷',36.3932,25.4615,'Santorini'],
    ['비엔나','오스트리아','🇦🇹',48.2082,16.3738,'Vienna'],
    ['잘츠부르크','오스트리아','🇦🇹',47.8095,13.0550,'Salzburg'],
    ['부다페스트','헝가리','🇭🇺',47.4979,19.0402,'Budapest'],
    ['바르샤바','폴란드','🇵🇱',52.2297,21.0122,'Warsaw'],
    ['크라쿠프','폴란드','🇵🇱',50.0647,19.9450,'Krakow'],
    ['코펜하겐','덴마크','🇩🇰',55.6761,12.5683,'Copenhagen'],
    ['스톡홀름','스웨덴','🇸🇪',59.3293,18.0686,'Stockholm'],
    ['오슬로','노르웨이','🇳🇴',59.9139,10.7522,'Oslo'],
    ['헬싱키','핀란드','🇫🇮',60.1699,24.9384,'Helsinki'],
    ['레이캬비크','아이슬란드','🇮🇸',64.1466,-21.9426,'Reykjavik'],
    ['모스크바','러시아','🇷🇺',55.7558,37.6173,'Moscow'],
    ['에든버러','영국','🇬🇧',55.9533,-3.1883,'Edinburgh'],
    ['더블린','아일랜드','🇮🇪',53.3498,-6.2603,'Dublin'],
    ['맨체스터','영국','🇬🇧',53.4808,-2.2426,'Manchester'],
    ['니스','프랑스','🇫🇷',43.7102,7.2620,'Nice'],
    ['리옹','프랑스','🇫🇷',45.7640,4.8357,'Lyon'],
    ['세비야','스페인','🇪🇸',37.3891,-5.9845,'Seville'],
    ['두브로브니크','크로아티아','🇭🇷',42.6507,18.0944,'Dubrovnik'],
    ['샌프란시스코','미국','🇺🇸',37.7749,-122.4194,'San Francisco'],
    ['라스베가스','미국','🇺🇸',36.1699,-115.1398,'Las Vegas'],
    ['시애틀','미국','🇺🇸',47.6062,-122.3321,'Seattle'],
    ['시카고','미국','🇺🇸',41.8781,-87.6298,'Chicago'],
    ['워싱턴','미국','🇺🇸',38.9072,-77.0369,'Washington'],
    ['보스턴','미국','🇺🇸',42.3601,-71.0589,'Boston'],
    ['마이애미','미국','🇺🇸',25.7617,-80.1918,'Miami'],
    ['올랜도','미국','🇺🇸',28.5383,-81.3792,'Orlando'],
    ['샌디에이고','미국','🇺🇸',32.7157,-117.1611,'San Diego'],
    ['댈러스','미국','🇺🇸',32.7767,-96.7970,'Dallas'],
    ['휴스턴','미국','🇺🇸',29.7604,-95.3698,'Houston'],
    ['덴버','미국','🇺🇸',39.7392,-104.9903,'Denver'],
    ['토론토','캐나다','🇨🇦',43.6532,-79.3832,'Toronto'],
    ['몬트리올','캐나다','🇨🇦',45.5017,-73.5673,'Montreal'],
    ['캘거리','캐나다','🇨🇦',51.0447,-114.0719,'Calgary'],
    ['멕시코시티','멕시코','🇲🇽',19.4326,-99.1332,'Mexico City'],
    ['칸쿤','멕시코','🇲🇽',21.1619,-86.8515,'Cancun'],
    ['리우데자네이루','브라질','🇧🇷',-22.9068,-43.1729,'Rio de Janeiro|Rio'],
    ['상파울루','브라질','🇧🇷',-23.5505,-46.6333,'Sao Paulo'],
    ['부에노스아이레스','아르헨티나','🇦🇷',-34.6037,-58.3816,'Buenos Aires'],
    ['리마','페루','🇵🇪',-12.0464,-77.0428,'Lima'],
    ['쿠스코','페루','🇵🇪',-13.5320,-71.9675,'Cusco'],
    ['산티아고','칠레','🇨🇱',-33.4489,-70.6693,'Santiago'],
    ['보고타','콜롬비아','🇨🇴',4.7110,-74.0721,'Bogota'],
    ['케언스','호주','🇦🇺',-16.9186,145.7781,'Cairns'],
    ['퍼스','호주','🇦🇺',-31.9505,115.8605,'Perth'],
    ['애들레이드','호주','🇦🇺',-34.9285,138.6007,'Adelaide'],
    ['호바트','호주','🇦🇺',-42.8821,147.3272,'Hobart'],
    ['크라이스트처치','뉴질랜드','🇳🇿',-43.5321,172.6362,'Christchurch'],
    ['퀸스타운','뉴질랜드','🇳🇿',-45.0312,168.6626,'Queenstown'],
    ['로토루아','뉴질랜드','🇳🇿',-38.1368,176.2497,'Rotorua'],
    ['난디','피지','🇫🇯',-17.7765,177.4356,'Nadi'],
    ['알마티','카자흐스탄','🇰🇿',43.2220,76.8512,'Almaty'],
    ['타슈켄트','우즈베키스탄','🇺🇿',41.2995,69.2401,'Tashkent'],
    ['아디스아바바','에티오피아','🇪🇹',8.9806,38.7578,'Addis Ababa'],
    ['목포','대한민국','🇰🇷',34.8118,126.3922,'Mokpo'],
    ['제천','대한민국','🇰🇷',37.1326,128.1910,'Jecheon'],
    ['태백','대한민국','🇰🇷',37.1640,128.9856,'Taebaek'],
    ['영주','대한민국','🇰🇷',36.8057,128.6244,'Yeongju'],
    ['영월','대한민국','🇰🇷',37.1837,128.4614,'Yeongwol'],
    ['철원','대한민국','🇰🇷',38.1469,127.3134,'Cheorwon'],
    ['양양','대한민국','🇰🇷',38.0754,128.6190,'Yangyang'],
    ['마나도','인도네시아','🇮🇩',1.4748,124.8421,'Manado'],
    ['사가','일본','🇯🇵',33.2494,130.2988,'Saga'],
    ['아오모리','일본','🇯🇵',40.8246,140.7406,'Aomori'],
    ['오이타','일본','🇯🇵',33.2382,131.6126,'Oita'],
    ['도쿠시마','일본','🇯🇵',34.0703,134.5548,'Tokushima'],
    ['벳푸','일본','🇯🇵',33.2846,131.4911,'Beppu'],
    ['요나고','일본','🇯🇵',35.4280,133.3510,'Yonago'],
    ['샤먼','중국','🇨🇳',24.4798,118.0894,'Xiamen'],
    ['쿤밍','중국','🇨🇳',24.8801,102.8329,'Kunming'],
    ['난징','중국','🇨🇳',32.0603,118.7969,'Nanjing'],
    ['리장','중국','🇨🇳',26.8721,100.2299,'Lijiang'],
    ['연길','중국','🇨🇳',42.8913,129.5089,'Yanji'],
    ['웨이하이','중국','🇨🇳',37.5131,122.1204,'Weihai'],
    ['싼야','중국','🇨🇳',18.2528,109.5119,'Sanya|하이난'],
    ['비엔티안','라오스','🇱🇦',17.9757,102.6331,'Vientiane'],
    ['시엠립','캄보디아','🇰🇭',13.3671,103.8448,'Siem Reap|씨엠립'],
    ['대마도','일본','🇯🇵',34.4161,129.3361,'Tsushima'],
    ['라스베가스','미국','🇺🇸',36.1699,-115.1398,'Las Vegas|라스베이거스']
  ];
  var WM_EXTRA = WM_EXTRA_RAW.map(function (r) {
    return { name: r[0], country: r[1], flag: r[2], lat: r[3], lng: r[4], aliases: [r[0]].concat((r[5] || '').split('|')) };
  });
  var WM_CITIES = WEATHER_CITIES.map(function (c) {
    return { name: c.name, country: c.country, flag: c.flag, lat: c.lat, lng: c.lon, aliases: c.aliases || [] };
  }).concat(WM_EXTRA);
  /* 영문 도시명 → 한글 도시명 (내장 66개 도시) */
  var WM_EN = {
    'osaka':'오사카','tokyo':'도쿄','fukuoka':'후쿠오카','sapporo':'삿포로','okinawa':'오키나와','nagoya':'나고야',
    'da nang':'다낭','danang':'다낭','hanoi':'하노이','ho chi minh':'호치민','saigon':'호치민','nha trang':'나트랑','phu quoc':'푸꾸옥',
    'bangkok':'방콕','chiang mai':'치앙마이','phuket':'푸껫','cebu':'세부','bohol':'보홀','boracay':'보라카이','manila':'마닐라',
    'bali':'발리','singapore':'싱가포르','kota kinabalu':'코타키나발루','taipei':'타이베이','hong kong':'홍콩','shanghai':'상하이',
    'beijing':'베이징','qingdao':'칭다오','zhangjiajie':'장가계','paris':'파리','rome':'로마','barcelona':'바르셀로나',
    'london':'런던','prague':'프라하','zurich':'취리히','istanbul':'이스탄불','guam':'괌','saipan':'사이판',
    'honolulu':'호놀룰루','hawaii':'호놀룰루','new york':'뉴욕','los angeles':'로스앤젤레스','sydney':'시드니','auckland':'오클랜드',
    'da lat':'달랏','dalat':'달랏','matsuyama':'마쓰야마','takamatsu':'다카마쓰','kagoshima':'가고시마','kumamoto':'구마모토',
    'nagasaki':'나가사키','shizuoka':'시즈오카','hiroshima':'히로시마','hakodate':'하코다테','macau':'마카오','kaohsiung':'가오슝',
    'chengdu':'청두','melbourne':'멜버른','gold coast':'골드코스트','brisbane':'브리즈번','vancouver':'밴쿠버','ulaanbaatar':'울란바토르',
    'delhi':'델리','new delhi':'델리','seoul':'서울','busan':'부산','jeju':'제주','jeju island':'제주','incheon':'인천'
  };
  /* 표기 이형(마츠야마↔마쓰야마 등) */
  var WM_ALIAS_FIX = { '마쓰야마': ['마츠야마'], '퀸스타운': ['퀸즈타운'], '구이린': ['계림'] };
  /* 국가·권역 이름 — 상품 카드의 🗺️ 지도 버튼·검색에서 국가/권역 단위로 보여줄 때 */
  var WM_REGIONS = [
    ['일본', 36.5, 138.2, 5, '국가'], ['중국', 35.9, 104.2, 4, '국가'], ['대만', 23.7, 121.0, 7, '국가'],
    ['스페인', 40.2, -3.6, 5, '국가'], ['이탈리아', 42.6, 12.6, 5, '국가'], ['프랑스', 46.6, 2.4, 5, '국가'],
    ['캐나다', 56.1, -106.3, 4, '국가'], ['이집트', 26.8, 30.8, 5, '국가'], ['인도', 22.0, 78.9, 5, '국가'],
    ['호주', -25.7, 134.5, 4, '국가'], ['피지', -17.7, 178.0, 6, '국가'], ['아이슬란드', 64.9, -18.6, 5, '국가'],
    ['오스트리아', 47.5, 14.5, 6, '국가'], ['스위스', 46.8, 8.2, 7, '국가'], ['독일', 51.1, 10.4, 5, '국가'], ['영국', 54.0, -2.5, 5, '국가'],
    ['서유럽', 47.5, 4.0, 4, '권역'], ['동유럽', 48.5, 23.0, 5, '권역'], ['북유럽', 62.0, 15.0, 4, '권역'],
    ['지중해·유럽', 40.5, 15.0, 5, '권역'], ['미주·카리브', 22.0, -78.0, 4, '권역'], ['미주', 32.0, -95.0, 4, '권역'],
    ['미서부', 37.0, -118.0, 5, '권역'], ['미동부', 39.5, -77.0, 5, '권역'], ['중남미', -15.0, -60.0, 3, '권역'],
    ['중화권', 28.0, 115.0, 4, '권역'], ['동남아', 12.0, 105.0, 4, '권역'], ['한국·일본', 35.0, 132.0, 4, '권역'],
    ['호주·뉴질랜드', -33.0, 150.0, 4, '권역'], ['남태평양', -18.0, 178.0, 4, '권역'], ['강원', 37.7, 128.5, 7, '지역']
  ].map(function (r) { return { name: r[0], lat: r[1], lng: r[2], zoom: r[3], area: r[4], flag: '📍', aliases: [r[0]], region: true }; });
  Object.keys(WM_ALIAS_FIX).forEach(function (n) {
    for (var i = 0; i < WM_CITIES.length; i++) if (WM_CITIES[i].name === n) WM_CITIES[i].aliases = WM_CITIES[i].aliases.concat(WM_ALIAS_FIX[n]);
  });

  var TYPE_META = {
    all: { label: '전체', emoji: '✨' },
    package: { label: '여행상품', emoji: '🧳' },
    flight: { label: '항공권', emoji: '✈️' },
    hotel: { label: '숙박권', emoji: '🏨' },
    cruise: { label: '크루즈', emoji: '🚢' },
    rental: { label: '렌트카', emoji: '🚗' },
    tour: { label: '체험·투어', emoji: '🎫' }
  };
  /* 카테고리 탭 6개 — 기본 활성은 「여행상품」(체험·투어는 별도 탭) */
  var TYPE_TABS = ['package', 'flight', 'hotel', 'cruise', 'rental', 'tour'];
  var OLD_TYPE_LABEL = { '패키지·땡처리': '여행상품', '항공특가': '항공권', '숙소': '숙박권', '투어·티켓': '체험·투어', '크루즈': '크루즈' };
  var REGIONS = [
    { key: 'all', label: '전체', emoji: '' },
    { key: 'japan', label: '일본', emoji: '🗼' },
    { key: 'seasia', label: '동남아', emoji: '🌴' },
    { key: 'europe', label: '유럽', emoji: '🏰' },
    { key: 'america', label: '미주·대양주', emoji: '🗽' },
    { key: 'china', label: '중화권', emoji: '🏮' },
    { key: 'domestic', label: '국내', emoji: '🏡' }
  ];
  var BUDGETS = [
    { v: 0, label: '예산 전체' },
    { v: 100000, label: '10만원 이하' },
    { v: 300000, label: '30만원 이하' },
    { v: 500000, label: '50만원 이하' },
    { v: 1000000, label: '100만원 이하' }
  ];
  var FLAGS = {
    '일본': '🇯🇵', '베트남': '🇻🇳', '태국': '🇹🇭', '필리핀': '🇵🇭', '인도네시아': '🇮🇩', '싱가포르': '🇸🇬',
    '말레이시아': '🇲🇾', '라오스': '🇱🇦', '대만': '🇹🇼', '홍콩': '🇭🇰', '마카오': '🇲🇴', '중국': '🇨🇳',
    '프랑스': '🇫🇷', '이탈리아': '🇮🇹', '스페인': '🇪🇸', '체코': '🇨🇿', '영국': '🇬🇧', '독일': '🇩🇪',
    '포르투갈': '🇵🇹', '스위스': '🇨🇭', '그리스': '🇬🇷', '헝가리': '🇭🇺', '네덜란드': '🇳🇱', '튀르키예': '🇹🇷',
    '오스트리아': '🇦🇹', '아이슬란드': '🇮🇸', '미국': '🇺🇸', '북마리아나': '🇲🇵', '호주': '🇦🇺', '오스트레일리아': '🇦🇺',
    '뉴질랜드': '🇳🇿', '피지': '🇫🇯', '대한민국': '🇰🇷', '캄보디아': '🇰🇭', '미얀마': '🇲🇲', '덴마크': '🇩🇰',
    '핀란드': '🇫🇮', '폴란드': '🇵🇱'
  };
  var REGION_EMOJI = { japan: '🗼', seasia: '🏝️', china: '🏮', europe: '🏰', america: '🗽', domestic: '🚆', cruise: '🚢' };
  var HUB_REGION_LABEL = { all: '전체 · 공식 허브', japan: '일본', seasia: '동남아', china: '중화권', europe: '유럽', america: '미주·대양주', domestic: '국내', cruise: '크루즈' };

  var S = {
    deals: [], byId: {}, groups: {}, hubs: [], cp: null, meta: null, rental: null, checklist: null,
    type: 'package', region: 'all', budget: 0, sort: 'rec', q: '',
    view: 'list', shown: PAGE,
    saved: [], recent: [], filtered: [],
    checked: [], weatherCity: null, wcache: {}, wseq: 0, wRegion: 'all', wErr: false,
    currencies: null, emergency: null, maps: null,
    fx: null, fxCode: 'JPY', fxSide: 'fx', fxVal: '1000', fxLoading: false, fxErr: false,
    emKey: 'japan', mapCity: null, mapPin: 0, mapMode: 'art'
  };

  // ───────── 유틸 ─────────
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function num(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function won(n) { return num(n) + '원'; }
  function man(n) {
    if (n >= 100000000) return (n / 100000000).toFixed(1).replace(/\.0$/, '') + '억원';
    if (n >= 10000) return Math.round(n / 10000) + '만원';
    return num(n) + '원';
  }
  function loadLS(key, def) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? def : v; } catch (e) { return def; }
  }
  function saveLS(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  function flag(d) {
    if (d.type === 'cruise') return '🚢';
    return REGION_EMOJI[d.region] || '🌍';
  }
  function regionEmoji(d) {
    if (d.type === 'cruise') return '🚢';
    return REGION_EMOJI[d.region] || '🌍';
  }
  function whenLabel(iso) {
    // '2026-12-28T09:30:37+09:00' → '12.28 09:30 수집'
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || '');
    if (!m) return '';
    return m[2] + '.' + m[3] + ' ' + m[4] + ':' + m[5] + ' 수집';
  }
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 1900);
  }
  /* 검색 완료 토스트 — 엔터·찾기 버튼으로 명시적으로 검색했을 때만 잠깐 띄운다 */
  var searchToastTimer = null;
  var searchTmr = null;
  function showSearchToast(q, n, alt) {
    var t = $('#searchToast');
    if (!t) return;
    t.textContent = alt ? alt
      : (n > 0
        ? '✅ 「' + q + '」 검색되었습니다 (' + n.toLocaleString('ko-KR') + '건)'
        : '「' + q + '」 검색 결과가 없습니다');
    t.classList.remove('on');
    void t.offsetWidth;
    t.classList.add('on');
    clearTimeout(searchToastTimer);
    searchToastTimer = setTimeout(function () { t.classList.remove('on'); }, 2500);
  }

  // ───────── 데이터 로드 ─────────
  function loadData() {
    return Promise.all([
      fetch('data/deals.json').then(function (r) { return r.json(); }),
      fetch('data/hubs.json').then(function (r) { return r.json(); }),
      fetch('data/coupang.json').then(function (r) { return r.json(); }),
      fetch('data/rental.json').then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch('data/checklist.json').then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch('data/currencies.json').then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch('data/emergency.json').then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch('data/maps.json').then(function (r) { return r.json(); }).catch(function () { return null; })
    ]).then(function (res) {
      var d = res[0];
      S.deals = d.deals || []; S.meta = d.meta || {};
      S.hubs = (res[1] && res[1].hubs) || [];
      S.cp = res[2] || null;
      S.rental = res[3] || null;
      S.checklist = res[4] || null;
      S.currencies = res[5] || null;
      S.emergency = res[6] || null;
      S.maps = res[7] || null;
      S.deals.forEach(function (x) { S.byId[x.id] = x; });
      // 그룹 만들기 (type + dest)
      S.groups = {};
      S.deals.forEach(function (x) {
        var k = x.type + '::' + x.dest;
        (S.groups[k] = S.groups[k] || []).push(x);
      });
      Object.keys(S.groups).forEach(function (k) {
        S.groups[k].sort(function (a, b) { return a.price - b.price; });
      });
      S.saved = loadLS(LS_SAVED, []).filter(function (id) { return S.byId[id]; }).slice(0, MAX_CMP);
      S.recent = loadLS(LS_RECENT, []).filter(function (id) { return S.byId[id]; }).slice(0, 8);
    });
  }

  // ───────── 필터 칩 ─────────
  function renderChips() {
    var t = $('#typeChips');
    t.innerHTML = TYPE_TABS.map(function (k) {
      var m = TYPE_META[k];
      return '<button type="button" class="chip' + (S.type === k ? ' is-on' : '') + '" data-type="' + k + '" aria-pressed="' + (S.type === k ? 'true' : 'false') + '">' +
        (m.emoji ? '<span aria-hidden="true">' + m.emoji + '</span>' : '') + m.label + '</button>';
    }).join('');
    var r = $('#regionChips');
    r.innerHTML = REGIONS.map(function (g) {
      return '<button type="button" class="chip' + (S.region === g.key ? ' is-on' : '') + '" data-region="' + g.key + '">' +
        (g.emoji ? '<span aria-hidden="true">' + g.emoji + '</span>' : '') + g.label + '</button>';
    }).join('');
    var b = $('#budgetChips');
    b.innerHTML = BUDGETS.map(function (g) {
      return '<button type="button" class="chip budget' + (S.budget === g.v ? ' is-on' : '') + '" data-budget="' + g.v + '">' + g.label + '</button>';
    }).join('');
  }

  // ───────── 보드 (최저가 비교 상단 요약) ─────────
  function groupList() {
    var out = [];
    Object.keys(S.groups).forEach(function (k) {
      var arr = S.groups[k];
      if (arr.length < 2) return;
      var lo = arr[0].price, hi = arr[arr.length - 1].price;
      if (hi <= lo) return;
      out.push({ key: k, type: arr[0].type, dest: arr[0].dest, region: arr[0].region, arr: arr, lo: lo, hi: hi, saving: hi - lo, ratio: (hi - lo) / hi });
    });
    return out;
  }
  var TYPE_ORDER = { package: 0, hotel: 1, flight: 2, tour: 3, cruise: 4 };

  function renderBoard() {
    var tm = TYPE_META[S.type] || TYPE_META.package;
    var titleEl = $('#boardTitle');
    if (titleEl) titleEl.innerHTML = '<span class="h2-ico">' + tm.emoji + '</span> ' + tm.label + ' 최저가 비교';
    var gl = groupList().filter(function (g) { return S.type === 'all' || g.type === S.type; });
    gl.sort(function (a, b) { return (b.saving - a.saving) || (a.lo - b.lo); });
    var pick = gl.slice(0, 8);
    var box = $('#boardScroll');
    box.innerHTML = pick.map(function (g) {
      var first = g.arr[0];
      return '<button type="button" class="bcard" data-group="' + esc(g.key) + '">' +
        '<span class="bt">' + esc(TYPE_META[g.type].emoji + ' ' + TYPE_META[g.type].label) + '</span>' +
        '<span class="bd"><span class="fl" aria-hidden="true">' + flag(first) + '</span>' + esc(g.dest) + '</span>' +
        '<span class="bp"><span class="trophy" aria-hidden="true">🏆</span>' + won(g.lo) + '~</span>' +
        '<span class="bm">' + g.arr.length + '곳 비교</span>' +
        '<span class="bs">최대 ' + man(g.saving) + ' 절약</span>' +
        '</button>';
    }).join('') || '<p class="board-empty">' + esc(tm.label) + ' 최저가 비교 그룹을 아직 준비 중이에요.</p>';
    $('#cmpGroupCount').textContent = gl.length + '개 그룹';
  }

  // ───────── 렌트카 (국제운전면허증 발급 방법 + 공식 예약 허브) ─────────
  function renderRental() {
    var box = $('#rentalView'); if (!box) return;
    var r = S.rental;
    if (!r) { box.innerHTML = '<p class="board-empty">렌트카 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>'; return; }
    var d = r.idp || {};
    var hubs = r.hubs || [];
    var docs = (d.docs || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var where = (d.where || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var notes = (d.notes || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    box.innerHTML =
      '<div class="sec-head"><h2><span class="h2-ico">🚗</span> 렌트카</h2><span class="count">' + esc((r.meta && r.meta.verifiedLabel) || '') + '</span></div>' +
      '<p class="sec-sub">여행지에서 자동차가 필요할 때 — 국제운전면허증 발급 방법과 공식 렌트카 예약처를 한 곳에 모았습니다. <span class="muted">※ 요금은 각 공식 사이트에서 확인</span></p>' +
      '<article class="idp-card">' +
        '<div class="idp-top"><span class="idp-ico" aria-hidden="true">🪪</span><div><h3 class="idp-title">' + esc(d.title || '국제운전면허증 발급 방법') + '</h3><p class="idp-src">' + esc(d.source || '') + ' 기준</p></div></div>' +
        '<div class="idp-facts">' +
          '<div class="idp-fact"><span>수수료</span><b>' + esc(d.fee || '') + '</b></div>' +
          '<div class="idp-fact"><span>유효기간</span><b>' + esc(d.validity || '') + '</b></div>' +
          '<div class="idp-fact wide"><span>사진</span><b>' + esc(d.photo || '') + '</b></div>' +
        '</div>' +
        '<div class="idp-block"><h4>📋 준비물</h4><ul class="idp-list">' + docs + '</ul></div>' +
        '<div class="idp-block"><h4>📍 발급처</h4><ul class="idp-list">' + where + '</ul></div>' +
        '<div class="idp-block warn"><h4>⚠️ 꼭 확인하세요</h4><ul class="idp-list">' + notes + '</ul></div>' +
        '<div class="idp-actions">' +
          '<a class="btn primary" href="' + esc(d.sourceUrl) + '" target="_blank" rel="noopener nofollow">공식 안내 보기 (safedriving.or.kr) ↗</a>' +
          '<a class="btn gold" href="' + esc(d.formUrl) + '" target="_blank" rel="noopener">📝 ' + esc(d.formTitle || '서식왕에서 신청서 찾기') + ' ↗</a>' +
        '</div>' +
        '<p class="idp-formnote">' + esc(d.formNote || '') + '</p>' +
      '</article>' +
      '<div class="sec-head rental-head"><h2><span class="h2-ico">🔎</span> 렌트카 공식 예약처</h2><span class="count">' + hubs.length + '곳</span></div>' +
      '<div class="rental-hubs">' + hubs.map(function (h) {
        return '<a class="rental-hub" href="' + esc(h.url) + '" target="_blank" rel="noopener nofollow">' +
          '<span class="rh-top"><b class="rh-name">' + esc(h.name) + '</b><span class="rh-tag">' + esc(h.tag || '') + '</span></span>' +
          '<span class="rh-desc">' + esc(h.desc || '') + '</span>' +
          '<span class="rh-go">공식 페이지 확인 ↗</span>' +
        '</a>';
      }).join('') + '</div>' +
      '<p class="rental-note">' + esc((r.meta && r.meta.notice) || '') + '</p>';
  }

  // ───────── 쿠팡 준비물 ─────────
  function renderCoupang() {
    if (!S.cp) return;
    $('#cpScroll').innerHTML = (S.cp.items || []).map(function (it) {
      return '<div class="cp-item">' +
        '<span class="cp-ico" aria-hidden="true">' + esc(it.emoji || '🧳') + '</span>' +
        '<span class="cp-name">' + esc(it.name) + '</span>' +
        '<span class="cp-desc">' + esc(it.desc || '') + '</span>' +
        '<a class="cp-go" href="' + esc(it.link) + '" target="_blank" rel="sponsored nofollow noopener" data-coupang="' + esc(S.cp.meta && S.cp.meta.partnerId || 'AF1925764') + '">쿠팡에서 보기 ↗</a>' +
        '</div>';
    }).join('');
  }

  // ───────── 🧳 여행 준비물 체크리스트 (localStorage 저장) ─────────
  function checklistItems() {
    var out = [];
    if (S.checklist && S.checklist.categories) {
      S.checklist.categories.forEach(function (c) { (c.items || []).forEach(function (it) { out.push(it); }); });
    }
    return out;
  }
  function initChecklist() {
    var ids = checklistItems().map(function (it) { return it.id; });
    S.checked = loadLS(LS_CHECK, []).filter(function (id) { return ids.indexOf(id) >= 0; });
    renderChecklist();
    syncCheckUI();
  }
  function renderChecklist() {
    var box = $('#checkGroups'); if (!box) return;
    var cp = S.checklist; if (!cp) { box.innerHTML = '<p class="board-empty">준비물 목록을 불러오지 못했어요.</p>'; return; }
    var sub = $('#checkSub'); if (sub && cp.meta && cp.meta.sub) sub.textContent = cp.meta.sub;
    box.innerHTML = (cp.categories || []).map(function (c) {
      return '<section class="chk-group" aria-label="' + esc(c.name) + '">' +
        '<h4 class="chk-cat"><span aria-hidden="true">' + esc(c.emoji || '') + '</span> ' + esc(c.name) +
          ' <span class="chk-cat-n" data-cat="' + esc(c.id) + '"></span></h4>' +
        '<ul class="chk-list">' + (c.items || []).map(function (it) {
          var on = S.checked.indexOf(it.id) >= 0;
          return '<li class="chk-item' + (on ? ' is-on' : '') + '" data-check-item="' + esc(it.id) + '">' +
            '<button type="button" class="chk-tap" role="checkbox" aria-checked="' + (on ? 'true' : 'false') + '" data-check="' + esc(it.id) + '">' +
              '<span class="chk-box" aria-hidden="true">' + (on ? '✓' : '') + '</span>' +
              '<span class="chk-txt"><b>' + esc(it.name) + '</b><small>' + esc(it.desc || '') + '</small></span>' +
            '</button>' +
            (it.link ? '<a class="chk-cp" href="' + esc(it.link) + '" target="_blank" rel="sponsored nofollow noopener" data-coupang="' + esc((cp.meta && cp.meta.partnerId) || 'AF1925764') + '">쿠팡 ↗</a>' : '') +
          '</li>';
        }).join('') + '</ul></section>';
    }).join('');
    syncCheckUI();
  }
  function syncCheckUI() {
    var all = checklistItems();
    var total = all.length;
    var done = all.filter(function (it) { return S.checked.indexOf(it.id) >= 0; }).length;
    var pct = total ? Math.round(done / total * 100) : 0;
    var mini = $('#checkMini'); if (mini) mini.textContent = done + ' / ' + total;
    var cc = $('#checkCount');
    if (cc) cc.textContent = done + ' / ' + total + (total > 0 && done === total ? ' 다 챙겼어요! 🎉' : ' 챙겼어요!');
    var bar = $('#checkBar'); if (bar) bar.style.width = pct + '%';
    var wrap = $('#checkBarWrap'); if (wrap) wrap.setAttribute('aria-valuenow', String(pct));
    $all('.chk-item').forEach(function (li) {
      var id = li.getAttribute('data-check-item');
      var on = S.checked.indexOf(id) >= 0;
      li.classList.toggle('is-on', on);
      var tap = $('.chk-tap', li); if (tap) tap.setAttribute('aria-checked', on ? 'true' : 'false');
      var bx = $('.chk-box', li); if (bx) bx.textContent = on ? '✓' : '';
    });
    if (S.checklist && S.checklist.categories) S.checklist.categories.forEach(function (c) {
      var el = $('[data-cat="' + c.id + '"]'); if (!el) return;
      var its = c.items || [];
      var n = its.filter(function (it) { return S.checked.indexOf(it.id) >= 0; }).length;
      el.textContent = n + '/' + its.length;
    });
  }
  function toggleCheck(id) {
    var i = S.checked.indexOf(id);
    if (i >= 0) S.checked.splice(i, 1); else S.checked.push(id);
    saveLS(LS_CHECK, S.checked);
    syncCheckUI();
  }

  // ───────── ☀️ 실시간 현지 날씨 (Open-Meteo · API 키 0 · 실패 시 가짜 기온 없이 안내) ─────────
  function wmoInfo(code) {
    code = Number(code);
    if (code === 0) return { e: '☀️', t: '맑음' };
    if (code === 1) return { e: '🌤️', t: '대체로 맑음' };
    if (code === 2) return { e: '⛅', t: '구름 조금' };
    if (code === 3) return { e: '☁️', t: '흐림' };
    if (code === 45 || code === 48) return { e: '🌫️', t: '안개' };
    if (code >= 51 && code <= 57) return { e: '🌦️', t: '이슬비' };
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { e: '🌧️', t: '비' };
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { e: '🌨️', t: '눈' };
    if (code >= 95) return { e: '⛈️', t: '뇌우' };
    return { e: '🌡️', t: '날씨' };
  }
  function outfitAdvice(t, pop) {
    var s;
    if (t >= 28) s = '반팔·반바지에 얇은 겉옷 하나면 충분해요';
    else if (t >= 23) s = '반팔·린넨 등 얇고 시원한 옷이 편해요';
    else if (t >= 18) s = '얇은 긴팔이나 가디건을 챙기세요';
    else if (t >= 12) s = '재킷·가디건 등 겉옷이 꼭 필요해요';
    else if (t >= 5) s = '코트나 두꺼운 재킷이 필요해요';
    else s = '패딩·목도리·장갑까지 단단히 챙기세요';
    if (pop >= 50) s += ' · 우산을 꼭 챙기세요';
    return s;
  }
  function findWeatherCity(dest) {
    var d = String(dest || '').trim();
    if (!d) return null;
    var i, c;
    for (i = 0; i < WEATHER_CITIES.length; i++) {
      c = WEATHER_CITIES[i];
      if (c.name === d) return c;
      if (c.aliases && c.aliases.indexOf(d) >= 0) return c;
      if (d.indexOf(c.name) >= 0) return c;
    }
    for (i = 0; i < WEATHER_CITIES.length; i++) {
      c = WEATHER_CITIES[i];
      if (c.aliases) for (var j = 0; j < c.aliases.length; j++) { if (d.indexOf(c.aliases[j]) >= 0) return c; }
    }
    return null;
  }
  function weatherRegionOf(city) {
    for (var i = 1; i < WEATHER_REGIONS.length; i++) {
      if (WEATHER_REGIONS[i].countries.indexOf(city.country) >= 0) return WEATHER_REGIONS[i].key;
    }
    return 'all';
  }
  function weatherRegionByKey(key) {
    for (var i = 0; i < WEATHER_REGIONS.length; i++) if (WEATHER_REGIONS[i].key === key) return WEATHER_REGIONS[i];
    return WEATHER_REGIONS[0];
  }
  function weatherCitiesIn(key) {
    if (key === 'all') return WEATHER_CITIES;
    var r = weatherRegionByKey(key);
    return WEATHER_CITIES.filter(function (c) { return r.countries.indexOf(c.country) >= 0; });
  }
  function renderWeatherRegions() {
    var box = $('#wRegions'); if (!box) return;
    box.innerHTML = WEATHER_REGIONS.map(function (r) {
      var on = S.wRegion === r.key;
      return '<button type="button" class="wreg' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-wreg="' + r.key + '">' +
        r.emoji + ' ' + esc(r.label) + ' <small>' + weatherCitiesIn(r.key).length + '</small></button>';
    }).join('');
  }
  function renderWeatherCities() {
    var box = $('#wCities'); if (!box) return;
    box.innerHTML = weatherCitiesIn(S.wRegion).map(function (c) {
      var on = S.weatherCity === c.key;
      return '<button type="button" class="wcity' + (on ? ' is-on' : '') + '" data-wcity="' + esc(c.key) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(c.name) + '</button>';
    }).join('');
  }
  function weatherCityByKey(key) {
    for (var i = 0; i < WEATHER_CITIES.length; i++) if (WEATHER_CITIES[i].key === key) return WEATHER_CITIES[i];
    return null;
  }
  function outfitKey(t, pop) {
    var k = t >= 23 ? '반팔' : t >= 18 ? '가디건' : t >= 12 ? '재킷' : t >= 5 ? '코트' : '패딩';
    if (pop >= 50) k += '·우산';
    return k;
  }
  var W_MORE_DEFAULT = '나라별 날씨 보기 <span aria-hidden="true">▾</span>';
  function setWeatherBar(ico, mainHtml, fit, moreHtml) {
    var sum = $('#wSum'), more = $('#wMore');
    if (sum) sum.innerHTML = '<span class="w-sum-ico" aria-hidden="true">' + ico + '</span><span class="w-sum-main">' + mainHtml + '</span>' +
      (fit ? '<span class="w-sum-fit">' + esc(fit) + '</span>' : '');
    if (more) more.innerHTML = moreHtml || W_MORE_DEFAULT;
  }
  function initWeather() {
    if (!$('#wBar') || !$('#wCard')) return;
    var saved = loadLS(LS_WCITY, null);
    var key = (saved && weatherCityByKey(saved)) ? saved : WEATHER_CITIES[0].key;
    S.wRegion = weatherRegionOf(weatherCityByKey(key) || WEATHER_CITIES[0]);
    selectWeatherCity(key);
  }
  function selectWeatherCity(key) {
    var city = weatherCityByKey(key) || WEATHER_CITIES[0];
    S.weatherCity = city.key;
    S.wErr = false;
    saveLS(LS_WCITY, city.key);
    renderWeatherRegions();
    renderWeatherCities();
    var wrap = $('#wCard'); if (!wrap) return;
    var cached = S.wcache[city.key];
    if (cached && (Date.now() - cached.t) < 10 * 60 * 1000) { renderWeatherCard(city, cached.d); return; }
    setWeatherBar('⏳', esc(city.name) + ' 날씨 불러오는 중…');
    wrap.innerHTML = '<div class="w-loading">' + esc(city.name) + ' 현지 날씨를 불러오는 중…</div>';
    var seq = ++S.wseq;
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + city.lat + '&longitude=' + city.lon +
      '&current=temperature_2m,apparent_temperature,weather_code,precipitation_probability,relative_humidity_2m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=auto&forecast_days=4';
    fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        if (seq !== S.wseq) return;
        if (!d || !d.current || d.current.temperature_2m == null) throw new Error('no data');
        S.wcache[city.key] = { t: Date.now(), d: d };
        renderWeatherCard(city, d);
      })
      .catch(function () {
        if (seq !== S.wseq) return;
        S.wErr = true;
        setWeatherBar('🌥️', '날씨를 불러오지 못했어요', '', '다시 시도 <span aria-hidden="true">↻</span>');
        wrap.innerHTML = '<div class="w-error"><p class="w-err-ico" aria-hidden="true">🌥️</p>' +
          '<p><b>' + esc(city.name) + '</b> 현지 날씨를 불러오지 못했어요.</p>' +
          '<button type="button" class="btn soft mini" id="wRetry">다시 불러오기</button></div>';
        var rb = $('#wRetry');
        if (rb) rb.addEventListener('click', function () { delete S.wcache[city.key]; selectWeatherCity(city.key); });
      });
  }
  function renderWeatherCard(city, d) {
    var wrap = $('#wCard'); if (!wrap) return;
    var cur = d.current || {}, dy = d.daily || {};
    var w = wmoInfo(cur.weather_code);
    var t = Number(cur.temperature_2m);
    var feels = cur.apparent_temperature != null ? Number(cur.apparent_temperature) : null;
    var pop = null;
    if (cur.precipitation_probability != null) pop = Math.round(Number(cur.precipitation_probability));
    else if (dy.precipitation_probability_max && dy.precipitation_probability_max[0] != null) pop = Math.round(Number(dy.precipitation_probability_max[0]));
    var advice = outfitAdvice(t, pop == null ? 0 : pop);
    setWeatherBar(w.e, '<b>' + esc(city.name) + '</b> <em>' + t.toFixed(1) + '°C</em> · ' + esc(w.t) + (pop != null ? ' · ' + pop + '%' : ''), outfitKey(t, pop == null ? 0 : pop));
    var times = dy.time || [];
    var dows = ['일', '월', '화', '수', '목', '금', '토'];
    var days = '';
    for (var i = 0; i < Math.min(4, times.length); i++) {
      var dt = new Date(times[i] + 'T00:00:00');
      var label = i === 0 ? '오늘' : (i === 1 ? '내일' : dows[dt.getDay()] + '요일');
      var ww = wmoInfo(dy.weather_code ? dy.weather_code[i] : 0);
      var hi = Math.round(Number(dy.temperature_2m_max[i]));
      var lo = Math.round(Number(dy.temperature_2m_min[i]));
      var dp = (dy.precipitation_probability_max && dy.precipitation_probability_max[i] != null) ? Math.round(Number(dy.precipitation_probability_max[i])) : null;
      days += '<div class="w-day' + (i === 0 ? ' is-today' : '') + '">' +
        '<span class="wd-lbl">' + label + ' <small>' + times[i].slice(5).replace('-', '.') + '</small></span>' +
        '<span class="wd-ico" aria-hidden="true">' + ww.e + '</span>' +
        '<span class="wd-temp"><b>' + hi + '°</b> / ' + lo + '°</span>' +
        '<span class="wd-pop">💧 ' + (dp == null ? '–' : dp + '%') + '</span></div>';
    }
    wrap.innerHTML =
      '<div class="w-current">' +
        '<div class="w-main">' +
          '<span class="w-ico" aria-hidden="true">' + w.e + '</span>' +
          '<div class="w-info">' +
            '<div class="w-cityline">' + esc(city.name) + ' <span class="w-country">' + esc(city.country) + ' · 지금</span></div>' +
            '<div class="w-temp">' + t.toFixed(1) + '<span>°C</span></div>' +
            '<div class="w-cond">' + esc(w.t) + (feels != null ? ' · 체감 ' + feels.toFixed(1) + '°C' : '') + (pop != null ? ' · 강수확률 ' + pop + '%' : '') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="w-outfit">🧥 <b>옷차림</b> ' + esc(advice) + '</div>' +
      '</div>' +
      '<div class="w-days">' + days + '</div>' +
      '<p class="w-note">Open-Meteo 실시간 · ' + (cur.time ? esc(String(cur.time).replace('T', ' ')) : '') + ' 기준</p>';
  }
  function openWeatherModal() {
    var city = weatherCityByKey(S.weatherCity) || WEATHER_CITIES[0];
    S.wRegion = weatherRegionOf(city);
    renderWeatherRegions();
    renderWeatherCities();
    openModal('#weatherModal');
  }
  function openWeatherForDest(dest) {
    var city = findWeatherCity(dest);
    $all('.modal').forEach(function (m) { if (!m.hidden) closeModal('#' + m.id); });
    if (city) {
      S.wRegion = weatherRegionOf(city);
      selectWeatherCity(city.key);
      openModal('#weatherModal');
    } else {
      if (!S.weatherCity) selectWeatherCity(WEATHER_CITIES[0].key);
      S.wRegion = 'all';
      renderWeatherRegions();
      renderWeatherCities();
      openModal('#weatherModal');
      toast('「' + (dest || '') + '」은(는) 날씨 목록에 없어요 · 가까운 도시를 골라보세요');
    }
  }

  // ───────── 필터 적용 ─────────
  function matchQuery(d, q) {
    if (!q) return true;
    var hay = (d.title + ' ' + d.dest + ' ' + d.country + ' ' + d.source + ' ' + d.type + ' ' +
      (TYPE_META[d.type] ? TYPE_META[d.type].label : '') + ' ' + (d.meta || '') + ' ' + (d.priceNote || '')).toLowerCase();
    var parts = q.split(/\s+/);
    for (var i = 0; i < parts.length; i++) { if (parts[i] && hay.indexOf(parts[i]) < 0) return false; }
    return true;
  }
  /* 현재 탭에서 0건일 때 — 다른 카테고리에 몇 건 있는지 (검색어 기준 · 지역/예산 필터 반영) */
  function otherTypeCounts() {
    var q = S.q.trim().toLowerCase();
    if (!q) return [];
    var cnt = {};
    S.deals.forEach(function (d) {
      if (d.type === S.type) return;
      if (S.region !== 'all' && d.region !== S.region) return;
      if (S.budget && d.price > S.budget) return;
      if (!matchQuery(d, q)) return;
      cnt[d.type] = (cnt[d.type] || 0) + 1;
    });
    return TYPE_TABS.filter(function (k) { return cnt[k]; }).map(function (k) { return { type: k, n: cnt[k] }; });
  }

  function applyFilters() {
    var q = S.q.trim().toLowerCase();
    var list = S.deals.filter(function (d) {
      if (S.type !== 'all' && d.type !== S.type) return false;
      if (S.region !== 'all' && d.region !== S.region) return false;
      if (S.budget && d.price > S.budget) return false;
      return matchQuery(d, q);
    });
    if (S.sort === 'price') list.sort(function (a, b) { return a.price - b.price || b.score - a.score; });
    else if (S.sort === 'new') list.sort(function (a, b) { return b.order - a.order; });
    else list.sort(function (a, b) { return (b.score - a.score) || (a.order - b.order); });
    S.filtered = list;
    S.shown = PAGE;
    renderList();
  }

  function typeTag(d) { return TYPE_META[d.type] ? TYPE_META[d.type].label : d.type; }

  function cardHTML(d) {
    var isSaved = S.saved.indexOf(d.id) >= 0;
    var img = d.img
      ? '<img src="' + esc(d.img) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">'
      : '';
    var low = d.isLow ? '<span class="tlow"><span aria-hidden="true">🏆</span> 최저가</span>' : '';
    var cmpBtn = (d.groupSize >= 2)
      ? '<button type="button" class="btn soft" data-act="group" data-group="' + esc(d.groupKey) + '">비교 ' + d.groupSize + '</button>'
      : '';
    return '<article class="card" data-id="' + esc(d.id) + '" tabindex="0">' +
      '<div class="thumb">' +
        '<div class="fallback" aria-hidden="true"><span>' + regionEmoji(d) + '</span></div>' + img +
        '<div class="grad"></div>' +
        '<span class="tdest">' + flag(d) + ' ' + esc(d.dest) + '</span>' +
        '<button type="button" class="heart' + (isSaved ? ' is-on' : '') + '" data-act="save" aria-label="' + (isSaved ? '비교함에서 빼기' : '비교함에 담기') + '" aria-pressed="' + (isSaved ? 'true' : 'false') + '">' + (isSaved ? '♥' : '♡') + '</button>' +
        low +
        '<span class="ttype">' + esc(TYPE_META[d.type] ? TYPE_META[d.type].emoji + ' ' + typeTag(d) : typeTag(d)) + '</span>' +
      '</div>' +
      '<div class="cbody">' +
        '<div class="src-row"><span class="src">' + esc(d.source) + '</span>' + (d.country && d.type !== 'cruise' ? '<span class="typetag">' + esc(d.country) + '</span>' : '') +
          '<button type="button" class="wchip" data-act="weather" data-dest="' + esc(d.dest) + '" aria-label="' + esc(d.dest) + ' 현지 날씨 보기">☀️ 날씨</button>' +
          '<button type="button" class="wchip mchip" data-act="map" data-dest="' + esc(d.dest) + '" aria-label="' + esc(d.dest) + ' 세계 지도로 보기">🗺️ 지도</button></div>' +
        '<h3 class="ctitle">' + esc(d.title) + '</h3>' +
        '<div class="prow"><span class="price">' + num(d.price) + '<span class="won">원</span></span><span class="pnote">' + esc(d.priceNote || '') + '</span></div>' +
        '<p class="cmeta">' + esc(d.meta || '') + '</p>' +
        '<div class="cact">' + cmpBtn +
          '<a class="btn primary official" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">공식 페이지 바로가기 ↗</a>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderList() {
    var grid = $('#grid');
    var list = S.filtered;
    var slice = list.slice(0, S.shown);
    grid.innerHTML = slice.map(cardHTML).join('');
    $('#empty').hidden = list.length > 0;
    if (!list.length) {
      var tm0 = TYPE_META[S.type] || TYPE_META.package;
      var em = $('#emptyMsg');
      if (em) em.textContent = S.q.trim()
        ? '「' + S.q.trim() + '」 ' + tm0.label + ' 검색 결과가 없어요.'
        : '조건에 맞는 특가가 없어요.';
      var ot = otherTypeCounts();
      var eo = $('#emptyOthers');
      if (eo) eo.innerHTML = ot.length
        ? '<p class="eo-lead">다른 카테고리에서 찾았어요 — 눌러서 이동</p>' + ot.map(function (o) {
            var m = TYPE_META[o.type];
            return '<button type="button" class="eo-btn" data-jump-type="' + o.type + '">' + m.emoji + ' ' + m.label + ' <b>' + num(o.n) + '건</b> →</button>';
          }).join('')
        : '';
    } else {
      var eo2 = $('#emptyOthers'); if (eo2) eo2.innerHTML = '';
    }
    var label = (S.type === 'all' ? '전체' : TYPE_META[S.type].label);
    if (S.region !== 'all') {
      var rg = REGIONS.filter(function (x) { return x.key === S.region; })[0];
      label += ' · ' + (rg ? rg.label : '');
    }
    if (S.budget) label += ' · ' + man(S.budget) + ' 이하';
    if (S.q.trim()) label += ' · "' + S.q.trim() + '"';
    $('#listTitle').textContent = label + ' 특가';
    var cm = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec((S.meta && S.meta.collectedLabel) || '');
    var cs = cm ? cm[2] + '.' + cm[3] + ' ' + cm[4] + ':' + cm[5] : '';
    $('#resultCount').textContent = num(list.length) + '건' + (cs ? ' · ' + cs + ' 수집 기준' : '');
    $('#moreBtn').hidden = list.length <= S.shown;
    renderRecent();
  }

  // ───────── 최근 본 딜 ─────────
  function renderRecent() {
    var wrap = $('#recentWrap');
    var arr = S.recent.map(function (id) { return S.byId[id]; }).filter(Boolean);
    if (!arr.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    $('#recentScroll').innerHTML = arr.map(function (d) {
      var img = d.img ? '<img src="' + esc(d.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '<span class="rnoph" aria-hidden="true">' + regionEmoji(d) + '</span>';
      return '<button type="button" class="rchip" data-recent="' + esc(d.id) + '">' + img +
        '<span class="rt">' + esc(d.title) + '</span><span class="rp">' + man(d.price) + '</span></button>';
    }).join('');
  }
  function pushRecent(id) {
    S.recent = [id].concat(S.recent.filter(function (x) { return x !== id; })).slice(0, 8);
    saveLS(LS_RECENT, S.recent);
    renderRecent();
  }

  // ───────── 찜(비교함) ─────────
  function syncSavedUI() {
    $('#cmpCount').textContent = String(S.saved.length);
    $('#floatCount').textContent = String(S.saved.length);
    $('#floatCmp').hidden = S.saved.length === 0;
    // 카드 하트 상태
    $all('.card').forEach(function (c) {
      var id = c.getAttribute('data-id');
      var on = S.saved.indexOf(id) >= 0;
      var h = $('.heart', c);
      if (!h) return;
      h.classList.toggle('is-on', on);
      h.textContent = on ? '♥' : '♡';
      h.setAttribute('aria-pressed', on ? 'true' : 'false');
      h.setAttribute('aria-label', on ? '비교함에서 빼기' : '비교함에 담기');
    });
  }
  function toggleSave(id) {
    if (!S.byId[id]) return;
    var i = S.saved.indexOf(id);
    if (i >= 0) { S.saved.splice(i, 1); toast('비교함에서 뺐어요'); }
    else {
      if (S.saved.length >= MAX_CMP) { toast('비교함은 최대 ' + MAX_CMP + '개까지 담을 수 있어요'); return; }
      S.saved.push(id);
      toast(S.saved.length === 1 ? '비교함에 담았어요 · 1개 더 담으면 나란히 비교!' : '비교함에 담았어요 (' + S.saved.length + '/' + MAX_CMP + ')');
    }
    saveLS(LS_SAVED, S.saved);
    syncSavedUI();
    if (!$('#cmpModal').hidden) renderCmpModal();
    if (!$('#dealModal').hidden) renderDealModal(id);
  }

  // ───────── 비교함 모달 ─────────
  var modalZ = 80;
  function openModal(id) {
    var m = $(id); if (!m) return;
    modalZ += 1; m.style.zIndex = String(modalZ);
    m.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeModal(id) {
    var m = $(id); if (!m) return;
    m.hidden = true;
    if ($all('.modal').every(function (x) { return x.hidden; })) document.body.style.overflow = '';
  }
  function cmpColHTML(d) {
    var img = d.img ? '<img src="' + esc(d.img) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '<span aria-hidden="true">' + regionEmoji(d) + '</span>';
    return '<div class="cmp-col" data-id="' + esc(d.id) + '">' +
      '<div class="cc-img">' + img + '</div>' +
      '<div class="cc-src">' + esc(d.source) + ' · ' + esc(typeTag(d)) + '</div>' +
      '<div class="cc-title">' + esc(d.title) + '</div>' +
      '<div class="cc-price">' + won(d.price) + '</div>' +
      '<div class="cc-note">' + esc(d.priceNote || '') + '</div>' +
      '<div class="cc-meta">' + esc(d.meta || '') + '</div>' +
      '<div class="cc-time">' + esc(whenLabel(d.verifiedAt)) + '</div>' +
      '<div class="cc-act">' +
        '<a class="btn primary mini" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">공식 페이지 ↗</a>' +
        '<button type="button" class="btn mini line" data-un-save="' + esc(d.id) + '">빼기</button>' +
      '</div>' +
    '</div>';
  }
  function renderCmpModal() {
    var arr = S.saved.map(function (id) { return S.byId[id]; }).filter(Boolean);
    $('#cmpTitleCount').textContent = '(' + arr.length + '/' + MAX_CMP + ')';
    var cols = $('#cmpCols');
    var foot = $('#cmpFoot');
    if (!arr.length) {
      cols.innerHTML = '<div class="empty" style="padding:22px 8px"><p class="empty-ico">⚖️</p><p>아직 담은 딜이 없어요.<br>카드의 ♡ 를 누르면 최대 4개까지 비교함에 담깁니다.</p></div>';
      foot.textContent = '';
      return;
    }
    cols.innerHTML = arr.map(cmpColHTML).join('');
    // 절약액 계산 (실측 가격끼리만)
    var ps = arr.map(function (d) { return d.price; });
    var lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
    var txt = '담은 ' + arr.length + '개 중 최저 ' + won(lo);
    if (arr.length >= 2 && hi > lo) txt += ' · 최고가 대비 최대 ' + won(hi - lo) + ' 절약';
    if (arr.length < 2) txt += ' · 1개 더 담으면 나란히 비교돼요';
    if (arr.length >= 2) txt += ' · ※ 수집 시각 기준 변동 가능';
    foot.textContent = txt;
  }

  // ───────── 그룹 비교 모달 ─────────
  function grpRowHTML(d, isLow, big, lowPrice) {
    var saved = S.saved.indexOf(d.id) >= 0;
    var diff = (lowPrice && d.price > lowPrice) ? '최저가 +' + won(d.price - lowPrice) : (isLow ? '최저가' : '');
    return '<div class="grow' + (big ? ' big' : '') + (isLow ? ' low' : '') + '">' +
      '<span class="gr-src">' + esc(d.source) + '</span>' +
      '<div class="gr-main"><div class="gr-title">' + esc(d.title) + (isLow ? '<span class="badge-low">🏆 최저가</span>' : '') + '</div>' +
      '<div class="gr-meta">' + esc((d.priceNote ? d.priceNote + ' · ' : '') + (d.meta || '')) + '</div></div>' +
      '<div class="gr-price">' + won(d.price) + '<small>' + esc(diff) + '</small></div>' +
      '<div class="gr-actions">' +
        '<a class="btn primary mini" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">공식 ↗</a>' +
        '<button type="button" class="btn mini line" data-save="' + esc(d.id) + '">' + (saved ? '♥ 담김' : '♡ 비교함') + '</button>' +
      '</div>' +
    '</div>';
  }
  function openGroup(key) {
    var arr = S.groups[key];
    if (!arr) return;
    var first = arr[0], last = arr[arr.length - 1];
    var t = TYPE_META[first.type];
    $('#grpModalTitle').textContent = '🏆 ' + first.dest + ' ' + t.label + ' 최저가 비교';
    var sub = arr.length + '곳의 실측 가격 · 최저 ' + won(first.price);
    if (last.price > first.price) sub += ' · 최고가 대비 최대 ' + won(last.price - first.price) + ' 절약';
    sub += ' · ※ 수집 시각 기준 변동 가능';
    $('#grpModalSub').textContent = sub;
    $('#grpRows').innerHTML = arr.map(function (d, i) { return grpRowHTML(d, i === 0, true, first.price); }).join('');
    openModal('#grpModal');
  }

  // ───────── 딜 상세 모달 ─────────
  function renderDealModal(id) {
    var d = S.byId[id]; if (!d) return;
    var saved = S.saved.indexOf(id) >= 0;
    var img = d.img ? '<img src="' + esc(d.img) + '" alt="' + esc(d.title) + '" referrerpolicy="no-referrer" onerror="this.remove()">' : '<span aria-hidden="true">' + regionEmoji(d) + '</span>';
    $('#dealModalTitle').textContent = typeTag(d) + ' · ' + d.dest;
    var groupBtn = d.groupSize >= 2 ? '<button type="button" class="btn soft" data-act="group" data-group="' + esc(d.groupKey) + '">같은 여행지 ' + d.groupSize + '곳 비교</button>' : '';
    $('#dealBody').innerHTML =
      '<div class="detail-img">' + img + '</div>' +
      '<div class="detail-body">' +
        '<div class="detail-src"><span class="src">' + esc(d.source) + '</span>' + flag(d) + ' ' + esc(d.country || '') + '</div>' +
        '<h3 class="detail-title">' + esc(d.title) + '</h3>' +
        '<div class="detail-price">' + won(d.price) + '</div>' +
        '<div class="detail-note">' + esc(d.priceNote || '') + ' · ※ 변동 가능</div>' +
        '<p class="detail-meta">' + esc(d.meta || '') + '</p>' +
        '<div class="detail-time">' + esc(whenLabel(d.verifiedAt)) + ' · ' + esc(d.sourceKind || '') + '</div>' +
        '<div class="detail-acts">' +
          '<button type="button" class="btn soft" data-save="' + esc(d.id) + '">' + (saved ? '♥ 비교함에서 빼기' : '♡ 비교함에 담기') + '</button>' +
          groupBtn +
        '</div>' +
        '<button type="button" class="btn ghost wfull" data-act="weather" data-dest="' + esc(d.dest) + '">☀️ ' + esc(d.dest) + ' 현지 날씨 보기</button>' +
        '<a class="btn primary" style="height:48px;margin-top:8px" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">공식 페이지 바로가기 ↗</a>' +
        '<p class="sheet-foot">예약·결제는 각 공식 여행사에서 진행됩니다. 떠나YO는 여행사가 아니며 여행사 커미션을 받지 않습니다.</p>' +
      '</div>';
    openModal('#dealModal');
  }
  function openDeal(id) {
    if (!S.byId[id]) return;
    pushRecent(id);
    renderDealModal(id);
  }

  // ───────── 최저가 비교 전체 보기 ─────────
  function renderCompareView() {
    var gl = groupList().filter(function (g) { return S.type === 'all' || g.type === S.type; });
    gl.sort(function (a, b) {
      var ta = TYPE_ORDER[a.type] == null ? 9 : TYPE_ORDER[a.type];
      var tb = TYPE_ORDER[b.type] == null ? 9 : TYPE_ORDER[b.type];
      var t = ta - tb;
      return t !== 0 ? t : (b.saving - a.saving);
    });
    $('#cgList').innerHTML = gl.map(function (g, idx) {
      var rows = g.arr.map(function (d, i) { return grpRowHTML(d, i === 0, false, g.lo); }).join('');
      return '<details class="cg"' + (idx === 0 ? ' open' : '') + '>' +
        '<summary>' +
          '<div class="cg-t"><div class="cg-name"><span aria-hidden="true">' + flag(g.arr[0]) + '</span>' + esc(g.dest) + ' <span class="cg-type">' + esc(TYPE_META[g.type].label) + ' · ' + g.arr.length + '곳</span></div>' +
          '<div class="cg-save">최대 ' + man(g.saving) + ' 절약</div></div>' +
          '<div class="cg-low">🏆 ' + man(g.lo) + '~</div>' +
          '<span class="chev" aria-hidden="true">▶</span>' +
        '</summary>' +
        '<div class="cg-rows">' + rows + '</div>' +
      '</details>';
    }).join('') || '<p class="board-empty">' + esc((TYPE_META[S.type] || TYPE_META.package).label) + ' 최저가 비교 그룹을 아직 준비 중이에요.</p>';
    var tm = TYPE_META[S.type] || TYPE_META.package;
    var ct = $('#cmpTitle');
    if (ct) ct.innerHTML = '🏆 ' + tm.label + ' 최저가 비교 <span id="cmpGroupCount" class="count"></span>';
    var gc = $('#cmpGroupCount'); if (gc) gc.textContent = gl.length + '개 그룹';
    renderHubs();
  }

  function renderHubs() {
    $('#hubCount').textContent = String(S.hubs.length);
    var order = ['all', 'japan', 'seasia', 'china', 'europe', 'america', 'domestic', 'cruise'];
    var by = {};
    S.hubs.forEach(function (h) { (by[h.region] = by[h.region] || []).push(h); });
    var html = '';
    order.forEach(function (r) {
      if (!by[r]) return;
      html += '<div class="hub-region">' + esc(HUB_REGION_LABEL[r] || r) + ' <span class="muted">(' + by[r].length + ')</span></div>' +
        '<div class="hub-grid">' + by[r].map(function (h) {
          return '<a class="hub" href="' + esc(h.url) + '" target="_blank" rel="noopener nofollow">' +
            '<span class="hn">' + esc(h.name) + '<span class="hp">' + esc(h.price || '공식 페이지 확인') + '</span></span>' +
            '<span class="hnote">' + esc(h.note || '') + '</span></a>';
        }).join('') + '</div>';
    });
    $('#hubGroups').innerHTML = html;
  }

  // ───────── 보기 전환 ─────────
  function isRentalType() { return S.type === 'rental'; }
  function syncTypeView() {
    var rental = isRentalType();
    var isList = S.view === 'list';
    var board = $('#board'); if (board) board.hidden = rental;
    var rc = $('#regionChips'), bc = $('#budgetChips');
    if (rc) rc.hidden = rental || !isList;
    if (bc) bc.hidden = rental || !isList;
    var tb = $('#toolbar'); if (tb) tb.hidden = rental;
    $('#listView').hidden = rental || !isList;
    $('#rentalView').hidden = !(rental && isList);
    $('#compareView').hidden = rental || isList;
  }
  function setView(v) {
    S.view = v;
    var isList = v === 'list';
    $all('.seg-btn').forEach(function (b) {
      var on = b.getAttribute('data-view') === v;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (isRentalType()) {
      renderRental();
    } else if (!isList) {
      renderCompareView();
    }
    syncTypeView();
  }
  function selectType(k) {
    S.type = k;
    if (k === 'rental') { S.view = 'list'; S.region = 'all'; S.budget = 0; }
    renderChips();
    if (isRentalType()) {
      renderRental(); renderList(); renderCompareView();
    } else {
      renderBoard(); applyFilters();
      if (S.view !== 'list') renderCompareView();
    }
    syncTypeView();
  }

  /* 엔터·찾기 버튼으로 명시적으로 검색했을 때 — 결과 갱신 → 완료 토스트 → 모바일 키보드 닫고 결과 상단으로 */
  function runSearchNow() {
    var input = $('#q');
    var q = input.value.trim();
    clearTimeout(searchTmr);
    S.q = q;
    if (isRentalType() && q) { S.type = 'package'; S.region = 'all'; S.budget = 0; renderChips(); if (S.view === 'list') renderBoard(); }
    if (S.view !== 'list') setView('list');
    applyFilters();
    syncTypeView();
    if (!q) { input.focus(); return; }
    var n = S.filtered.length;
    if (n > 0) {
      showSearchToast(q, n);
    } else {
      var ot = otherTypeCounts();
      var otherTotal = ot.reduce(function (a, b) { return a + b.n; }, 0);
      if (otherTotal > 0) showSearchToast(q, 0, '✅ 「' + q + '」 ' + (TYPE_META[S.type] ? TYPE_META[S.type].label : '') + ' 0건 · 다른 카테고리 ' + otherTotal + '건');
      else showSearchToast(q, 0);
    }
    input.blur();
    setTimeout(function () {
      var head = $('#listTitle');
      if (!head) return;
      var bar = $('#topbar');
      var off = (bar ? bar.offsetHeight : 56) + 10;
      var anchor = head.parentNode;
      window.scrollTo({ top: Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - off), behavior: 'smooth' });
    }, 80);
  }

  // ───────── ✈️ 여행 필수 도구 — 툴바(환율·긴급번호·그림지도) ─────────
  var fxSeq = 0;

  function ccBadge(cc) {
    return '<span class="cc-badge" aria-hidden="true">' + esc(String(cc || '').toUpperCase()) + '</span>';
  }

  // 💱 실시간 환율 계산기
  function fxCur(code) {
    var list = (S.currencies && S.currencies.currencies) || [];
    for (var i = 0; i < list.length; i++) if (list[i].code === code) return list[i];
    return list[0] || null;
  }
  function fxParse(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; }
  function fxHasVal(v) { return String(v == null ? '' : v).replace(/[^\d.]/g, '') !== ''; }
  function fxFmt(n, dec) {
    if (!isFinite(n)) return '';
    return Number(n).toLocaleString('ko-KR', { maximumFractionDigits: dec == null ? 2 : dec, minimumFractionDigits: 0 });
  }
  function fxKst(ms) {
    var d = new Date(ms + 9 * 3600 * 1000);
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return d.getUTCFullYear() + '.' + p(d.getUTCMonth() + 1) + '.' + p(d.getUTCDate()) + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes());
  }
  function fxKrwPerUnit(code) {
    if (!S.fx || !S.fx.rates) return null;
    var r = Number(S.fx.rates[code]);
    if (!r || !isFinite(r)) return null;
    return 1 / r;
  }
  function fxErrorHtml(title, sub) {
    return '<div class="fx-error"><p class="fx-err-ico" aria-hidden="true">📡</p>' +
      '<p><b>' + esc(title || '지금 환율을 불러오지 못했어요') + '</b></p>' +
      '<p class="fx-err-sub">' + esc(sub || '인터넷 연결을 확인하고 다시 시도해 주세요.') + '</p>' +
      '<button type="button" class="btn soft mini" data-fx-retry>다시 시도 ↻</button></div>';
  }
  function fxRateHtml(cur, kpu) {
    if (kpu == null) return '이 통화의 환율은 지금 불러올 수 없어요 · 다른 통화를 골라보세요';
    var rd = kpu >= 100 ? 0 : kpu >= 1 ? 2 : kpu >= 0.1 ? 3 : 4;
    var def = cur.default || 1000;
    return '<span>1 ' + esc(cur.code) + ' = <b>' + fxFmt(kpu, rd) + '원</b></span>' +
      '<span class="fx-rate-eg">' + num(def) + ' ' + esc(cur.unit) + ' = ' + fxFmt(Math.round(def * kpu), 0) + '원</span>';
  }
  function renderFxChips() {
    var box = $('#fxCur'); if (!box) return;
    var list = (S.currencies && S.currencies.currencies) || [];
    box.innerHTML = list.map(function (c) {
      var on = c.code === S.fxCode;
      return '<button type="button" class="fxcur' + (on ? ' is-on' : '') + '" data-fx="' + esc(c.code) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        ccBadge(c.cc || c.code.slice(0, 2)) + '<b>' + esc(c.code) + '</b> ' + esc(c.short || '') + '</button>';
    }).join('');
  }
  function fxState(cur) {
    var kpu = fxKrwPerUnit(cur.code);
    var dec = cur.decimals != null ? cur.decimals : 2;
    var val = fxParse(S.fxVal);
    var st = { kpu: kpu, dec: dec, amtStr: '', krwStr: '' };
    if (S.fxSide === 'krw') {
      st.amtStr = (kpu != null && fxHasVal(S.fxVal)) ? fxFmt(val / kpu, Math.max(2, dec)) : '';
      st.krwStr = fxHasVal(S.fxVal) ? fxFmt(Math.round(val), 0) : '';
    } else {
      st.amtStr = fxHasVal(S.fxVal) ? fxFmt(val, dec) : '';
      st.krwStr = (kpu != null && fxHasVal(S.fxVal)) ? fxFmt(Math.round(val * kpu), 0) : '';
    }
    return st;
  }
  function renderFxCard() {
    var box = $('#fxCard'); if (!box) return;
    var nt = $('#fxNote');
    var cur = fxCur(S.fxCode);
    if (!S.currencies || !cur) {
      box.innerHTML = fxErrorHtml('환율 정보를 불러오지 못했어요', '잠시 후 다시 시도해 주세요.');
      if (nt) nt.textContent = '';
      return;
    }
    if (S.fxLoading) {
      box.innerHTML = '<div class="fx-loading">⏳ 실시간 환율을 불러오는 중…</div>';
      if (nt) nt.textContent = '';
      return;
    }
    if (S.fxErr || !S.fx || !S.fx.rates) {
      box.innerHTML = fxErrorHtml('지금 환율을 불러오지 못했어요', '가짜 환율은 보여드리지 않아요 · 인터넷 연결을 확인하고 다시 시도해 주세요.');
      if (nt) nt.textContent = '';
      return;
    }
    var meta = S.currencies.meta || {};
    var st = fxState(cur);
    var quick = (cur.code === 'VND' || cur.code === 'IDR') ? [10000, 50000, 100000, 500000, 1000000] : (meta.quick || [100, 500, 1000, 5000, 10000]);
    box.innerHTML =
      '<div class="fx-field">' +
        '<div class="fx-ccy">' + ccBadge(cur.cc || cur.code.slice(0, 2)) + '<b>' + esc(cur.code) + '</b><span class="fx-cname">' + esc(cur.name) + '</span>' + (cur.symbol ? '<span class="fx-sym">' + esc(cur.symbol) + '</span>' : '') + '</div>' +
        '<div class="fx-inputrow"><input id="fxAmt" class="fx-in" type="text" inputmode="decimal" autocomplete="off" aria-label="' + esc(cur.name) + ' 금액" value="' + esc(st.amtStr) + '" placeholder="0"><span class="fx-unit">' + esc(cur.unit) + '</span></div>' +
      '</div>' +
      '<div class="fx-eq" aria-hidden="true"><span>⇅</span></div>' +
      '<div class="fx-field fx-krw">' +
        '<div class="fx-ccy">' + ccBadge('KR') + '<b>KRW</b><span class="fx-cname">대한민국 원</span><span class="fx-sym">₩</span></div>' +
        '<div class="fx-inputrow"><input id="fxKrw" class="fx-in" type="text" inputmode="numeric" autocomplete="off" aria-label="대한민국 원 금액" value="' + esc(st.krwStr) + '" placeholder="0"><span class="fx-unit">원</span></div>' +
      '</div>' +
      '<div class="fx-quick" role="group" aria-label="빠른 금액">' + quick.map(function (q) {
        return '<button type="button" class="fxq" data-fxq="' + q + '">' + num(q) + '</button>';
      }).join('') + '</div>' +
      '<p class="fx-rate" id="fxRate">' + fxRateHtml(cur, st.kpu) + '</p>';
    if (nt) nt.textContent = '기준 시각 ' + S.fx.updatedLabel + (S.fx.zone ? ' (한국시간)' : '') + ' · ' + S.fx.source + ' · ' + (meta.notice || '');
  }
  function fetchFx(force) {
    if (S.fxLoading) return;
    var meta = (S.currencies && S.currencies.meta) || {};
    if (!force && !S.fxErr && S.fx && S.fx.rates && (Date.now() - S.fx.t) < (meta.cacheMinutes || 15) * 60000) return;
    S.fxLoading = true; S.fxErr = false;
    renderFxCard();
    var seq = ++fxSeq;
    var primary = meta.primaryApi || 'https://open.er-api.com/v6/latest/KRW';
    var fallback = meta.fallbackApi || 'https://api.frankfurter.dev/v1/latest?from=KRW';
    fetch(primary).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.rates || d.result === 'error') throw new Error('bad data');
        return {
          rates: d.rates,
          updatedLabel: d.time_last_update_unix ? fxKst(d.time_last_update_unix * 1000) : '최신 고시',
          source: 'exchangerate-api.com (open.er-api.com)',
          zone: true,
          t: Date.now()
        };
      })
      .catch(function () {
        return fetch(fallback).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
          .then(function (d) {
            if (!d || !d.rates) throw new Error('bad data');
            return {
              rates: d.rates,
              updatedLabel: (d.date ? String(d.date).replace(/-/g, '.') : '최신') + ' ECB 고시',
              source: 'frankfurter.dev (ECB)',
              zone: false,
              t: Date.now()
            };
          });
      })
      .then(function (out) {
        if (seq !== fxSeq) return;
        S.fx = out; S.fxLoading = false; S.fxErr = false;
        renderFxCard();
      })
      .catch(function () {
        if (seq !== fxSeq) return;
        S.fxLoading = false; S.fxErr = true;
        renderFxCard();
      });
  }
  function selectFxCurrency(code) {
    var cur = fxCur(code); if (!cur) return;
    S.fxCode = cur.code; S.fxSide = 'fx'; S.fxVal = String(cur.default || 1000);
    renderFxChips();
    renderFxCard();
    if (!S.fx || !S.fx.rates) fetchFx(false);
  }
  function onFxInput(e) {
    var t = e.target;
    if (!t || (t.id !== 'fxAmt' && t.id !== 'fxKrw')) return;
    var cur = fxCur(S.fxCode); if (!cur) return;
    var kpu = fxKrwPerUnit(cur.code);
    var raw = t.value;
    if (t.id === 'fxAmt') {
      S.fxSide = 'fx'; S.fxVal = raw;
      var krwEl = $('#fxKrw');
      if (krwEl) krwEl.value = (kpu != null && fxHasVal(raw)) ? fxFmt(Math.round(fxParse(raw) * kpu), 0) : '';
    } else {
      var digits = raw.replace(/[^\d]/g, '');
      S.fxSide = 'krw'; S.fxVal = digits;
      var amtEl = $('#fxAmt');
      if (amtEl) amtEl.value = (kpu != null && digits) ? fxFmt(Number(digits) / kpu, Math.max(2, cur.decimals != null ? cur.decimals : 2)) : '';
    }
  }
  function openFxModal() {
    if (S.currencies && S.currencies.meta) {
      var sub = $('#fxSub'); if (sub) sub.textContent = S.currencies.meta.sub || sub.textContent;
      if (!fxCur(S.fxCode)) S.fxCode = S.currencies.currencies[0].code;
    }
    renderFxChips();
    renderFxCard();
    openModal('#fxModal');
    fetchFx(false);
  }

  // 🆘 해외 긴급번호 · 영사콜센터
  function emTel(num) { return 'tel:' + String(num || '').replace(/[^\d+]/g, ''); }
  function emCountry(key) {
    var list = (S.emergency && S.emergency.countries) || [];
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
    return list[0] || null;
  }
  function emLinesHtml(emb) {
    return ((emb && emb.lines) || []).map(function (l) {
      var lbl = esc(l.label) + (l.note ? ' · ' + esc(l.note) : '');
      return '<a class="em-line' + (l.hot ? ' is-hot' : '') + '" href="' + emTel(l.num) + '">' +
        '<span class="el-lbl">' + lbl + '</span><span class="el-num">' + esc(l.num) + '</span>' +
        '<span class="el-go">' + (l.hot ? '24시간' : '전화') + '</span></a>';
    }).join('');
  }
  function renderEmergency() {
    var d = S.emergency, tabs = $('#emTabs'), body = $('#emBody'), hot = $('#emHot'), note = $('#emNote');
    if (!tabs || !body) return;
    if (!d || !d.countries || !d.countries.length) {
      tabs.innerHTML = '';
      if (hot) hot.hidden = true;
      body.innerHTML = '<div class="fx-error"><p class="fx-err-ico" aria-hidden="true">🆘</p><p><b>긴급번호 정보를 불러오지 못했어요.</b></p><p class="fx-err-sub">인터넷 연결을 확인해 주세요.</p></div>';
      if (note) note.textContent = '';
      return;
    }
    if (hot) {
      hot.hidden = false;
      hot.href = emTel(d.hotline.num);
      hot.innerHTML = '<div class="em-hot-top">' + ccBadge(d.hotline.cc || 'KR') + '<span>' + esc(d.hotline.name) + ' · ' + esc(d.hotline.hours) + '</span><span class="em-hot-live">24H</span></div>' +
        '<div class="em-hot-num"><span>' + esc(d.hotline.num) + '</span><small>바로 전화 <span aria-hidden="true">›</span></small></div>' +
        '<p class="em-hot-desc">' + esc(d.hotline.desc) + ' · ' + esc(d.hotline.domestic) + '</p>';
    }
    tabs.innerHTML = d.countries.map(function (c) {
      var on = c.key === S.emKey;
      return '<button type="button" class="emtab' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-em="' + esc(c.key) + '">' + ccBadge(c.cc) + ' ' + esc(c.name) + '</button>';
    }).join('');
    var c = emCountry(S.emKey) || d.countries[0];
    S.emKey = c.key;
    var nums = (c.numbers || []).map(function (n) {
      return '<a class="em-num' + ((c.numbers.length === 1) ? ' solo' : '') + '" href="' + emTel(n.num) + '">' +
        '<span class="en-top"><span class="en-ico" aria-hidden="true">' + (n.icon || '☎️') + '</span><span class="en-lbl">' + esc(n.label) + '</span><span class="en-go">전화</span></span>' +
        '<strong class="en-num">' + esc(n.num) + '</strong>' +
        (n.note ? '<span class="en-note">' + esc(n.note) + '</span>' : '') +
      '</a>';
    }).join('');
    var offices = (c.offices || []).map(function (o) {
      return '<div class="em-office"><div class="em-office-name">' + esc(o.name) + '</div>' + emLinesHtml(o) + '</div>';
    }).join('');
    body.innerHTML =
      '<div class="em-head">' + ccBadge(c.cc) + esc(c.name) + '<small>현지 긴급번호 ' + (c.numbers || []).length + '개</small></div>' +
      '<div class="em-nums">' + nums + '</div>' +
      '<div class="em-emb"><div class="em-emb-t">' + ccBadge('KR') + ' 재외공관</div><div class="em-emb-name">' + esc(c.embassy.name) + '</div>' + emLinesHtml(c.embassy) + '</div>' +
      offices +
      (c.note ? '<p class="em-cnote">' + esc(c.note) + '</p>' : '');
    if (note) note.textContent = '번호 출처: ' + d.meta.verifiedLabel + '. ' + d.meta.notice;
  }
  function openEmModal() {
    renderEmergency();
    openModal('#emModal');
  }

  // 🗺️ 여행지 일러스트 그림지도
  function mapCity(key) {
    var list = (S.maps && S.maps.cities) || [];
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
    return list[0] || null;
  }
  function renderMapPins() {
    var box = $('#mapPins'); if (!box) return;
    var city = mapCity(S.mapCity); if (!city) return;
    if (S.mapPin == null || S.mapPin < 0 || S.mapPin >= city.pins.length) S.mapPin = 0;
    box.innerHTML = city.pins.map(function (p, i) {
      var cls = 'mpin' + (i === S.mapPin ? ' is-on' : '');
      if (p.y < 20) cls += ' tag-b';
      if (p.x > 70) cls += ' tag-r';
      else if (p.x < 30) cls += ' tag-l';
      return '<button type="button" class="' + cls + '" style="left:' + p.x + '%;top:' + p.y + '%" data-mpin="' + i + '" aria-label="' + esc(p.name) + ' 핀" aria-pressed="' + (i === S.mapPin ? 'true' : 'false') + '">' +
        '<span class="mpin-dot">' + (i + 1) + '</span><span class="mpin-tag">' + esc(p.name) + '</span></button>';
    }).join('');
  }
  function renderMapCard(city) {
    var box = $('#mapCard'); if (!box) return;
    var p = city.pins[S.mapPin] || city.pins[0]; if (!p) return;
    var base = (S.maps && S.maps.meta && S.maps.meta.dirBase) || 'https://www.google.com/maps/dir/?api=1&destination=';
    var url = base + p.lat + ',' + p.lng;
    box.innerHTML =
      '<div class="mc-head"><span class="mc-emo" aria-hidden="true">' + (p.emoji || '📍') + '</span>' +
        '<div class="mc-t"><div class="mc-name"><span class="mc-num">' + (S.mapPin + 1) + '</span>' + esc(p.name) + '</div>' +
        '<div class="mc-city">' + ccBadge(city.cc) + ' ' + esc(city.name) + ' · ' + esc(city.country) + '</div></div></div>' +
      '<p class="mc-desc">' + esc(p.desc) + '</p>' +
      '<a class="btn primary mc-go" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">구글 지도로 길찾기 ↗</a>';
  }
  function renderMapModal() {
    var d = S.maps, tabs = $('#mapTabs');
    if (!tabs) return;
    if (!d || !d.cities || !d.cities.length) {
      tabs.innerHTML = '';
      var art0 = $('#mapArt'); if (art0) art0.innerHTML = '';
      var pins0 = $('#mapPins'); if (pins0) pins0.innerHTML = '';
      var card0 = $('#mapCard'); if (card0) card0.innerHTML = '<div class="fx-error"><p class="fx-err-ico" aria-hidden="true">🗺️</p><p><b>그림지도 정보를 불러오지 못했어요.</b></p></div>';
      return;
    }
    var city = mapCity(S.mapCity) || d.cities[0];
    S.mapCity = city.key;
    tabs.innerHTML = d.cities.map(function (c) {
      var on = c.key === S.mapCity;
      return '<button type="button" class="maptab' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-mapcity="' + esc(c.key) + '">' + ccBadge(c.cc) + ' ' + esc(c.name) + '</button>';
    }).join('');
    /* 모달이 닫혀 있을 때는 수채화 WebP를 미리 넣지 않는다(첫 로딩 절약) — 모달을 열 때 renderMapModal()이 다시 그린다 */
    var mmEl = $('#mapModal');
    var art = $('#mapArt');
    if (art && (!mmEl || !mmEl.hidden)) art.innerHTML = (window.TTEONAYO_MAP_ART && window.TTEONAYO_MAP_ART[city.key]) || '';
    if (S.mapMode !== 'world') { var mn0 = $('#mapNote'); if (mn0 && d.meta) mn0.textContent = d.meta.notice || ''; }
    renderMapPins();
    renderMapCard(city);
  }
  function openMapModal(opts) {
    opts = (opts && typeof opts === 'object' && (opts.mode || opts.place || opts.query)) ? opts : {};
    openModal('#mapModal');
    renderMapModal();
    wmPreloadArt();
    var mode = opts.mode || S.mapMode || 'art';
    if (mode === 'world') {
      var wopts = (opts.place || opts.query) ? opts : { place: WM.place || wmArtCityPlace(S.mapCity) };
      setMapMode('world', wopts);
    } else {
      setMapMode('art');
    }
  }

  // ───────── 🌍 세계 지도 — Leaflet + OpenStreetMap·CARTO 무료 타일 · Nominatim 검색 (API 키 0) ─────────
  var MAP_SUB_ART = '도시를 고르고 핀을 누르면 명소 한 줄 설명과 구글 지도 길찾기가 열려요.';
  var MAP_SUB_WORLD = '어느 도시든 검색해 실제 지도에서 확인하고, 구글 지도 길찾기와 특가까지 이어드려요.';
  var MAP_NOTE_WORLD = '지도 타일 © Esri (Source: Esri, HERE, Garmin, © OpenStreetMap contributors) · 검색 © OpenStreetMap Nominatim — 무료 공개 API, API 키 0. 「구글 지도로 길찾기」는 구글 지도로 연결됩니다.';
  var WM_TILES = {
    esri: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      opts: {
        maxZoom: 19,
        attribution: 'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a> — Source: Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
      }
    },
    osm: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      opts: {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
      }
    }
  };
  var WM = {
    loading: null, map: null, base: null, baseKind: 'esri', errN: 0,
    marker: null, dotLayer: null, dotCounts: null, countCache: {}, destCache: {},
    place: null, results: [], seq: 0, lastQuery: '', geo: null
  };
  var WM_ART_PRELOADED = false;

  function wmPreloadArt() {
    if (WM_ART_PRELOADED) return;
    WM_ART_PRELOADED = true;
    try {
      ((S.maps && S.maps.cities) || []).forEach(function (c) { var im = new Image(); im.src = 'assets/maps/' + c.key + '.webp'; });
    } catch (e) {}
  }
  function wmCityByName(name) {
    for (var i = 0; i < WM_CITIES.length; i++) if (WM_CITIES[i].name === name) return WM_CITIES[i];
    return null;
  }
  /* 도시명·별칭·영문명으로 내장 사전에서 도시 찾기 (deals.json dest 매칭에도 사용) */
  function wmFindCity(text) {
    var t = String(text || '').trim();
    if (!t) return null;
    var tl = t.toLowerCase();
    var i, j, c, c2;
    for (i = 0; i < WM_CITIES.length; i++) {
      c = WM_CITIES[i];
      if (c.name === t) return c;
      if (c.aliases && c.aliases.indexOf(t) >= 0) return c;
    }
    if (WM_EN[tl]) { c2 = wmCityByName(WM_EN[tl]); if (c2) return c2; }
    for (i = 0; i < WM_CITIES.length; i++) {
      c = WM_CITIES[i];
      var list = c.aliases || [];
      for (j = 0; j < list.length; j++) {
        var a = String(list[j] || '').toLowerCase();
        if (a.length >= 3 && (a === tl || tl.indexOf(a) >= 0)) return c;
      }
    }
    // 3글자 이상 — 도시명이 검색어 안에 들어 있거나(예: '오사카 특가') 검색어가 도시명 일부인 경우
    if (t.length >= 3) {
      for (i = 0; i < WM_CITIES.length; i++) {
        c = WM_CITIES[i];
        if (c.name.indexOf(t) >= 0) return c;
        var al = c.aliases || [];
        for (j = 0; j < al.length; j++) {
          var s = String(al[j] || '').toLowerCase();
          if (s.length >= 3 && s.indexOf(tl) >= 0) return c;
        }
      }
    }
    // 국가·권역 이름 (예: '서유럽', '스페인', '미주·카리브')
    for (i = 0; i < WM_REGIONS.length; i++) if (WM_REGIONS[i].name === t) return WM_REGIONS[i];
    if (t.length >= 3) {
      for (i = 0; i < WM_REGIONS.length; i++) if (t.indexOf(WM_REGIONS[i].name) >= 0) return WM_REGIONS[i];
    }
    return null;
  }
  function wmFindCityMemo(dest) {
    var k = String(dest || '');
    if (WM.destCache[k] === undefined) WM.destCache[k] = wmFindCity(k);
    return WM.destCache[k];
  }
  /* 검색어 → 내장 사전에서 여러 도시 후보 (정확 → 부분 일치) */
  function wmLocalMatches(q) {
    var t = String(q || '').trim(), tl = t.toLowerCase();
    var out = [], seen = {};
    function push(c) { if (c && !seen[c.name]) { seen[c.name] = 1; out.push(c); } }
    if (WM_EN[tl]) push(wmCityByName(WM_EN[tl]));
    for (var i = 0; i < WM_CITIES.length; i++) {
      var c = WM_CITIES[i];
      if (c.name === t) push(c);
      var list = c.aliases || [];
      for (var j = 0; j < list.length; j++) {
        var a = String(list[j] || '');
        if (a === t || a.toLowerCase() === tl) { push(c); break; }
      }
    }
    if (out.length) return out.slice(0, 6);
    // 국가·권역 이름 정확 일치
    for (var g = 0; g < WM_REGIONS.length; g++) if (WM_REGIONS[g].name === t || WM_REGIONS[g].name.toLowerCase() === tl) push(WM_REGIONS[g]);
    if (out.length) return out.slice(0, 6);
    if (t.length >= 2) {
      for (var m = 0; m < WM_CITIES.length; m++) {
        var c2 = WM_CITIES[m];
        if (c2.name.indexOf(t) >= 0) { push(c2); continue; }
        var al = c2.aliases || [];
        for (var n = 0; n < al.length; n++) {
          var s = String(al[n] || '');
          if (s.length >= 3 && (s.indexOf(t) >= 0 || s.toLowerCase().indexOf(tl) >= 0)) { push(c2); break; }
        }
      }
    }
    if (!out.length && t.length >= 2) {
      for (var q2 = 0; q2 < WM_REGIONS.length; q2++) if (WM_REGIONS[q2].name.indexOf(t) >= 0) push(WM_REGIONS[q2]);
    }
    return out.slice(0, 6);
  }
  function wmCityToPlace(c) {
    if (!c) return null;
    return { name: c.name, flag: c.flag || '📍', area: c.country || c.area || '', lat: c.lat, lng: c.lng, zoom: c.zoom || 11, city: !c.region };
  }
  /* 그림지도 도시(8곳)의 핀 평균 좌표 = 도시 중심 */
  function wmArtCityPlace(key) {
    var list = (S.maps && S.maps.cities) || [];
    var c = null;
    for (var i = 0; i < list.length; i++) if (list[i].key === key) { c = list[i]; break; }
    if (!c) c = list[0];
    if (!c) return null;
    var la = 0, ln = 0, n = c.pins.length || 1;
    c.pins.forEach(function (p) { la += p.lat; ln += p.lng; });
    return { name: c.name, flag: c.flag || '📍', area: c.country + ' · 그림지도 명소 ' + c.pins.length + '곳', lat: la / n, lng: ln / n, zoom: 12, city: false };
  }
  /* 도시 이름과 맞는 특가 건수 (dest 또는 제목에 도시명 포함) */
  function wmCountDeals(name) {
    if (WM.countCache[name] != null) return WM.countCache[name];
    var n = 0, nm = String(name || '').toLowerCase();
    (S.deals || []).forEach(function (d) {
      var c = wmFindCityMemo(d.dest);
      if (c) { if (c.name === name) { n++; return; } }
      if (String(d.dest || '') === name || String(d.title || '').toLowerCase().indexOf(nm) >= 0) n++;
    });
    WM.countCache[name] = n;
    return n;
  }
  function wmBuildDealsIndex() {
    if (WM.dotCounts) return;
    var dests = {};
    (S.deals || []).forEach(function (d) { if (d.dest) dests[d.dest] = (dests[d.dest] || 0) + 1; });
    var counts = {};
    Object.keys(dests).forEach(function (k) {
      var c = wmFindCityMemo(k);
      if (c) counts[c.name] = (counts[c.name] || 0) + dests[k];
    });
    WM.dotCounts = counts;
  }
  function wmCoordText(lat, lng) {
    return Math.abs(lat).toFixed(2) + '°' + (lat >= 0 ? 'N' : 'S') + ' · ' + Math.abs(lng).toFixed(2) + '°' + (lng >= 0 ? 'E' : 'W');
  }
  function wmPlaceCard(place) {
    if (!place) return '';
    var n = wmCountDeals(place.name);
    var dir = ((S.maps && S.maps.meta && S.maps.meta.dirBase) || 'https://www.google.com/maps/dir/?api=1&destination=') + place.lat.toFixed(5) + ',' + place.lng.toFixed(5);
    return '<div class="mc-head"><span class="mc-emo" aria-hidden="true">📍</span>' +
        '<div class="mc-t"><div class="mc-name">' + esc(place.name) + '</div>' +
        '<div class="mc-city">' + (place.cc ? ccBadge(place.cc) + ' ' : '') + esc(place.area || '세계 지도') + '</div></div></div>' +
      '<p class="mc-desc">' + esc(wmCoordText(place.lat, place.lng)) + ' · 지도를 움직이거나 확대·축소해 주변을 둘러보세요.' + (place.osm ? ' <span class="wm-osm">OpenStreetMap 검색</span>' : '') + '</p>' +
      '<div class="wm-acts">' +
        '<a class="btn primary mc-go" href="' + esc(dir) + '" target="_blank" rel="noopener noreferrer">구글 지도로 길찾기 ↗</a>' +
        (n > 0 ? '<button type="button" class="btn soft" data-wm-deals="' + esc(place.name) + '">이곳 특가 ' + num(n) + '건 보기 →</button>' : '') +
      '</div>';
  }
  function wmMsg(text) {
    var m = $('#wmMsg'); if (!m) return;
    if (text) { m.hidden = false; m.textContent = text; } else { m.hidden = true; m.textContent = ''; }
  }
  function wmLoadLeaflet() {
    if (window.L) return Promise.resolve();
    if (WM.loading) return WM.loading;
    WM.loading = new Promise(function (resolve, reject) {
      if (!document.getElementById('wmLeafletCss')) {
        var css = document.createElement('link');
        css.id = 'wmLeafletCss'; css.rel = 'stylesheet'; css.href = 'vendor/leaflet/leaflet.css';
        document.head.appendChild(css);
      }
      var s = document.createElement('script');
      s.id = 'wmLeafletJs'; s.src = 'vendor/leaflet/leaflet.js'; s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { WM.loading = null; reject(new Error('leaflet-load')); };
      document.head.appendChild(s);
    });
    return WM.loading;
  }
  function wmPinIcon() {
    return L.divIcon({ className: 'wm-pin-wrap', html: '<span class="wm-pin"></span>', iconSize: [30, 34], iconAnchor: [15, 32] });
  }
  function wmAddBase(kind) {
    var map = WM.map, t = WM_TILES[kind];
    var layer = L.tileLayer(t.url, t.opts);
    WM.errN = 0;
    layer.on('tileerror', function () {
      WM.errN += 1;
      if (WM.errN === 5 && WM.baseKind === 'esri') wmAddBase('osm');
    });
    layer.addTo(map);
    if (WM.base) map.removeLayer(WM.base);
    WM.base = layer; WM.baseKind = kind;
  }
  function wmEnsureMap() {
    if (WM.map || !window.L) return WM.map;
    var el = $('#wmMap'); if (!el) return null;
    var map = L.map(el, { minZoom: 2, maxZoom: 19, zoomControl: true, attributionControl: true, worldCopyJump: true });
    if (map.attributionControl && map.attributionControl.setPrefix) map.attributionControl.setPrefix(false);
    map.setView([23, 118], 3);
    WM.map = map;
    wmAddBase('esri');
    wmAddDots();
    return map;
  }
  function wmAddDots() {
    if (!WM.map || !window.L || WM.dotLayer) return;
    wmBuildDealsIndex();
    var layer = L.layerGroup();
    WM_CITIES.forEach(function (c) {
      var n = WM.dotCounts[c.name]; if (!n) return;
      var cm = L.circleMarker([c.lat, c.lng], { radius: 5, color: '#ffffff', weight: 2, fillColor: '#ff5a3c', fillOpacity: 0.95, bubblingMouseEvents: false });
      cm.bindTooltip(c.name + ' · 특가 ' + num(n) + '건', { direction: 'top', offset: [0, -4], opacity: 0.95, className: 'wm-tip' });
      cm.on('click', function (e) { if (e && e.originalEvent) L.DomEvent.stopPropagation(e); wmSelect(wmCityToPlace(c)); });
      cm.addTo(layer);
    });
    layer.addTo(WM.map);
    WM.dotLayer = layer;
  }
  function wmSelect(place, opts) {
    if (!place) return;
    opts = opts || {};
    WM.place = place;
    wmMsg(null);
    if (WM.map && window.L) {
      var ll = [place.lat, place.lng];
      if (!WM.marker) {
        WM.marker = L.marker(ll, { icon: wmPinIcon(), zIndexOffset: 1000, keyboard: false, alt: place.name }).addTo(WM.map);
      } else {
        WM.marker.setLatLng(ll);
      }
      var z = place.zoom || 11;
      if (opts.jump) WM.map.setView(ll, z, { animate: false });
      else WM.map.flyTo(ll, z, { duration: 0.7 });
    }
    var card = $('#wmCard'); if (card) card.innerHTML = wmPlaceCard(place);
    wmRenderResults();
    var box = $('#wmChips');
    if (box) $all('.wm-chip', box).forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-wmcity') === place.name); });
  }
  function wmRenderResults() {
    var box = $('#wmResults'); if (!box) return;
    if (!WM.results || WM.results.length <= 1) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = WM.results.map(function (p, i) {
      var on = WM.place && WM.place.name === p.name && Math.abs((WM.place.lat || 0) - p.lat) < 0.0001;
      return '<button type="button" class="wm-res' + (on ? ' is-on' : '') + '" data-wmres="' + i + '">' + esc(p.name) + '<small>' + esc(p.area || '') + '</small></button>';
    }).join('');
  }
  function wmRenderChips() {
    var box = $('#wmChips'); if (!box) return;
    wmBuildDealsIndex();
    var arr = WM_CITIES.filter(function (c) { return WM.dotCounts[c.name]; });
    arr.sort(function (a, b) { return WM.dotCounts[b.name] - WM.dotCounts[a.name]; });
    arr = arr.slice(0, 14);
    box.innerHTML = arr.map(function (c) {
      return '<button type="button" class="wm-chip" data-wmcity="' + esc(c.name) + '">' + esc(c.name) + ' <b>' + num(WM.dotCounts[c.name]) + '</b></button>';
    }).join('');
  }
  function wmGeoToPlace(x) {
    var lat = parseFloat(x.lat), lng = parseFloat(x.lon);
    var bb = x.boundingbox || [];
    var span = 0;
    if (bb.length === 4) span = Math.max(Math.abs(parseFloat(bb[1]) - parseFloat(bb[0])), Math.abs(parseFloat(bb[3]) - parseFloat(bb[2])));
    var zoom = span > 30 ? 3 : span > 10 ? 5 : span > 4 ? 6 : span > 1.5 ? 8 : span > 0.5 ? 10 : span > 0.15 ? 12 : 14;
    var name = x.name || String(x.display_name || '').split(',')[0];
    var addr = x.address || {};
    var parts = [];
    var cityA = addr.city || addr.town || addr.village || addr.municipality || '';
    var stA = addr.province || addr.state || addr.county || '';
    if (cityA && cityA !== name) parts.push(cityA);
    if (stA && stA !== name && stA !== cityA) parts.push(stA);
    if (addr.country && addr.country !== name) parts.push(addr.country);
    var area = parts.join(' · ');
    if (!area) area = String(x.display_name || '').split(',').slice(1, 4).join(',').trim();
    var cc = String(addr.country_code || x.country_code || '').toLowerCase();
    return { name: name, flag: '📍', cc: cc.length === 2 ? cc.toUpperCase() : '', area: area, lat: lat, lng: lng, zoom: zoom, osm: true };
  }
  function wmGeocode(q) {
    var url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=ko&addressdetails=1&q=' + encodeURIComponent(q);
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var tm = setTimeout(function () { if (ctl) try { ctl.abort(); } catch (e) {} }, 9000);
    return fetch(url, { headers: { 'Accept': 'application/json' }, signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(tm); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (arr) {
        if (!Array.isArray(arr)) return [];
        var list = arr.filter(function (x) { return x && x.lat && x.lon; });
        // 도시·주·국가처럼 큰 행정 단위 우선 (place_rank 낮은 순 → 중요도 순)
        list.sort(function (a, b) { return ((a.place_rank || 99) - (b.place_rank || 99)) || ((b.importance || 0) - (a.importance || 0)); });
        return list.slice(0, 5).map(wmGeoToPlace);
      });
  }
  function wmApplyGeo(list, seq) {
    if (seq !== WM.seq) return;
    if (!list || !list.length) {
      WM.results = [];
      wmRenderResults();
      wmMsg('「' + WM.lastQuery + '」 검색 결과가 없어요. 다른 도시·지역 이름으로 검색해 보세요.');
      return;
    }
    WM.results = list;
    wmSelect(list[0]);
  }
  function wmSearch(raw) {
    var q = String(raw || '').trim();
    if (!q) { toast('도시 이름을 입력해 주세요'); var inp = $('#wmQuery'); if (inp) inp.focus(); return; }
    WM.lastQuery = q;
    var seq = ++WM.seq;
    wmMsg(null);
    // 1) 내장 도시 사전 우선 (한국어·영어·별칭)
    var local = wmLocalMatches(q);
    if (local.length) {
      WM.results = local.map(wmCityToPlace);
      wmSelect(WM.results[0]);
      return;
    }
    // 2) Nominatim (무료 · 키 0) — 같은 검색어는 캐시
    if (!WM.geo) WM.geo = loadLS(LS_WMGEO, {}) || {};
    var ck = q.toLowerCase();
    if (WM.geo[ck] && WM.geo[ck].length) { WM.results = WM.geo[ck]; wmSelect(WM.results[0]); return; }
    wmMsg('「' + q + '」 찾는 중…');
    wmGeocode(q).then(function (list) {
      if (seq !== WM.seq) return;
      if (list.length) {
        WM.geo[ck] = list;
        var ks = Object.keys(WM.geo);
        if (ks.length > 40) delete WM.geo[ks[0]];
        saveLS(LS_WMGEO, WM.geo);
      }
      wmApplyGeo(list, seq);
    }).catch(function () {
      if (seq !== WM.seq) return;
      wmMsg('검색에 실패했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.');
    });
  }
  function wmOpen(opts) {
    opts = opts || {};
    wmRenderChips();
    wmLoadLeaflet().then(function () {
      var mmEl = $('#mapModal');
      if (!mmEl || mmEl.hidden || S.mapMode !== 'world') return;
      var map = wmEnsureMap();
      if (!map) { wmMsg('지도를 초기화하지 못했어요. 잠시 후 다시 시도해 주세요.'); return; }
      wmAddDots();
      map.invalidateSize();
      setTimeout(function () { if (WM.map) WM.map.invalidateSize(); }, 120);
      if (opts.place) wmSelect(opts.place, { jump: true });
      else if (opts.query) { var qi = $('#wmQuery'); if (qi) qi.value = opts.query; wmSearch(opts.query); }
      else if (WM.place) wmSelect(WM.place, { jump: true });
      else wmSelect(wmCityToPlace(wmFindCity('오사카')), { jump: true });
    }).catch(function () {
      wmMsg('지도를 불러오지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.');
    });
  }
  function setMapMode(mode, opts) {
    opts = opts || {};
    var m = mode === 'world' ? 'world' : 'art';
    S.mapMode = m;
    saveLS(LS_MAPMODE, m);
    var aBtn = $('#mapModeArt'), wBtn = $('#mapModeWorld');
    if (aBtn) { aBtn.classList.toggle('is-on', m === 'art'); aBtn.setAttribute('aria-selected', m === 'art' ? 'true' : 'false'); }
    if (wBtn) { wBtn.classList.toggle('is-on', m === 'world'); wBtn.setAttribute('aria-selected', m === 'world' ? 'true' : 'false'); }
    var ap = $('#mapArtPane'), wp = $('#mapWorldPane');
    if (ap) ap.hidden = m !== 'art';
    if (wp) wp.hidden = m !== 'world';
    var sub = $('#mapSub');
    if (sub) sub.textContent = m === 'world' ? MAP_SUB_WORLD : ((S.maps && S.maps.meta && S.maps.meta.sub) || MAP_SUB_ART);
    var mn = $('#mapNote');
    if (mn) mn.textContent = m === 'world' ? MAP_NOTE_WORLD : ((S.maps && S.maps.meta && S.maps.meta.notice) || '');
    if (m === 'world') wmOpen(opts);
  }
  /* 상품 카드의 🗺️ 지도 버튼 — 여행지 dest로 세계 지도 열기 (내장 사전 우선, 없으면 Nominatim 검색) */
  function openWorldForDest(dest) {
    var c = wmFindCity(dest);
    $all('.modal').forEach(function (x) { if (!x.hidden) closeModal('#' + x.id); });
    if (c) openMapModal({ mode: 'world', place: wmCityToPlace(c) });
    else openMapModal({ mode: 'world', query: dest });
  }
  /* 세계 지도 카드의 「이 도시 특가 N건 보기」 — 검색어로 목록 이동 */
  function wmShowDeals(name) {
    closeModal('#mapModal');
    S.region = 'all'; S.budget = 0; S.q = name;
    var qi = $('#q'); if (qi) qi.value = name;
    function cnt(t) {
      var n = 0;
      (S.deals || []).forEach(function (d) { if (d.type === t && matchQuery(d, name.toLowerCase())) n++; });
      return n;
    }
    if (S.type === 'rental' || cnt(S.type) === 0) {
      var bestT = null, bestN = 0;
      TYPE_TABS.forEach(function (t) { var n = cnt(t); if (n > bestN) { bestN = n; bestT = t; } });
      if (bestT) S.type = bestT;
    }
    renderChips();
    if (S.view !== 'list') setView('list');
    applyFilters();
    syncTypeView();
    var tb = $('#toolbar'); if (tb && tb.scrollIntoView) tb.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('「' + name + '」 특가 ' + num(S.filtered.length) + '건');
  }
  function initTools() {
    S.mapMode = loadLS(LS_MAPMODE, 'art') === 'world' ? 'world' : 'art';
    if (S.currencies && S.currencies.currencies && S.currencies.currencies.length) {
      var cur = fxCur(S.fxCode) || S.currencies.currencies[0];
      S.fxCode = cur.code; S.fxSide = 'fx'; S.fxVal = String(cur.default || 1000);
      var sub = $('#fxSub'); if (sub && S.currencies.meta) sub.textContent = S.currencies.meta.sub || sub.textContent;
    }
    if (S.emergency && S.emergency.countries && S.emergency.countries.length) {
      if (!emCountry(S.emKey)) S.emKey = S.emergency.countries[0].key;
      renderEmergency();
    }
    if (S.maps && S.maps.cities && S.maps.cities.length) {
      if (!mapCity(S.mapCity)) S.mapCity = S.maps.cities[0].key;
      var ms = $('#mapSub'); if (ms && S.maps.meta) ms.textContent = S.maps.meta.sub || ms.textContent;
      var mn = $('#mapNote'); if (mn && S.maps.meta) mn.textContent = S.maps.meta.notice || '';
      renderMapModal();
    }
  }

  // ───────── 이벤트 ─────────
  function bind() {
    // 카테고리 탭 (기본: 여행상품 · 체험·투어는 별도 탭)
    $('#typeChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-type]'); if (!b) return;
      selectType(b.getAttribute('data-type'));
    });
    $('#regionChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-region]'); if (!b) return;
      S.region = b.getAttribute('data-region'); renderChips(); applyFilters();
    });
    $('#budgetChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-budget]'); if (!b) return;
      S.budget = Number(b.getAttribute('data-budget')); renderChips(); applyFilters();
    });
    $('#resetFilters').addEventListener('click', function () {
      S.type = 'package'; S.region = 'all'; S.budget = 0; S.q = ''; $('#q').value = '';
      selectType('package');
    });
    // 검색 (디바운스 — 실시간 타이핑에는 토스트 없이 목록만 갱신)
    $('#q').addEventListener('input', function (e) {
      clearTimeout(searchTmr);
      var v = e.target.value;
      searchTmr = setTimeout(function () {
        S.q = v;
        if (isRentalType() && v.trim()) { S.type = 'package'; S.region = 'all'; S.budget = 0; renderChips(); renderBoard(); syncTypeView(); }
        if (S.view !== 'list') setView('list');
        applyFilters();
      }, 160);
    });
    // 검색 완료 알림 (엔터·찾기 버튼으로 명시적으로 검색했을 때만)
    $('#q').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); runSearchNow(); }
    });
    $('#qGo').addEventListener('click', runSearchNow);
    // 빈 결과 → 다른 카테고리에서 찾은 건수 버튼으로 이동
    var eo = $('#emptyOthers');
    if (eo) eo.addEventListener('click', function (e) {
      var b = e.target.closest('[data-jump-type]'); if (!b) return;
      selectType(b.getAttribute('data-jump-type'));
    });
    // 정렬
    $('#sort').addEventListener('change', function (e) { S.sort = e.target.value; applyFilters(); });
    // 보기 전환
    $all('.seg-btn').forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); }); });
    $('#openCompare').addEventListener('click', function () { setView('compare'); $('#toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    // 보드 카드
    $('#boardScroll').addEventListener('click', function (e) {
      var b = e.target.closest('[data-group]'); if (!b) return;
      openGroup(b.getAttribute('data-group'));
    });
    // 그리드 (이벤트 위임)
    $('#grid').addEventListener('click', function (e) {
      var wb = e.target.closest('[data-act="weather"]');
      if (wb) { e.preventDefault(); e.stopPropagation(); openWeatherForDest(wb.getAttribute('data-dest')); return; }
      var mb = e.target.closest('[data-act="map"]');
      if (mb) { e.preventDefault(); e.stopPropagation(); openWorldForDest(mb.getAttribute('data-dest')); return; }
      var heart = e.target.closest('[data-act="save"]');
      if (heart) { e.stopPropagation(); toggleSave(heart.closest('.card').getAttribute('data-id')); return; }
      var grp = e.target.closest('[data-act="group"]');
      if (grp) { e.stopPropagation(); openGroup(grp.getAttribute('data-group')); return; }
      var off = e.target.closest('[data-act="official"]');
      if (off) { e.stopPropagation(); var id0 = off.getAttribute('data-id'); pushRecent(id0); return; }
      var card = e.target.closest('.card');
      if (card) openDeal(card.getAttribute('data-id'));
    });
    $('#grid').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('.card');
      if (card && e.target === card) { e.preventDefault(); openDeal(card.getAttribute('data-id')); }
    });
    // 최근 본 딜
    $('#recentScroll').addEventListener('click', function (e) {
      var b = e.target.closest('[data-recent]'); if (!b) return;
      openDeal(b.getAttribute('data-recent'));
    });
    $('#recentClear').addEventListener('click', function () { S.recent = []; saveLS(LS_RECENT, S.recent); renderRecent(); });
    // 더 보기 + 무한 스크롤
    $('#moreBtn').addEventListener('click', function () {
      S.shown += PAGE; renderList();
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (ents) {
        if (ents[0].isIntersecting && S.view === 'list' && S.filtered.length > S.shown) {
          S.shown += PAGE; renderList();
        }
      }, { rootMargin: '800px 0px' });
      io.observe($('#sentinel'));
    }
    // 모달 닫기 · 모달 내 버튼 (그리드 밖)
    document.addEventListener('click', function (e) {
      var c = e.target.closest('[data-close]');
      if (c) { closeModal('#' + c.getAttribute('data-close')); return; }
      var grp0 = e.target.closest('[data-act="group"]');
      if (grp0) { openGroup(grp0.getAttribute('data-group')); return; }
      var un = e.target.closest('[data-un-save]');
      if (un) { toggleSave(un.getAttribute('data-un-save')); return; }
      var sv = e.target.closest('[data-save]');
      if (sv) {
        var sid = sv.getAttribute('data-save');
        toggleSave(sid);
        var on = S.saved.indexOf(sid) >= 0;
        if (sv.closest('#grpRows')) sv.textContent = on ? '♥ 담김' : '♡ 비교함';
        else if (sv.closest('#dealBody')) sv.textContent = on ? '♥ 비교함에서 빼기' : '♡ 비교함에 담기';
        return;
      }
      var off = e.target.closest('[data-act="official"]');
      if (off) { var id1 = off.getAttribute('data-id'); if (id1) pushRecent(id1); return; }
      var wbtn = e.target.closest('[data-act="weather"]');
      if (wbtn) { e.preventDefault(); openWeatherForDest(wbtn.getAttribute('data-dest')); return; }
    });
    // ☀️ 현지 날씨 — 1줄 바(탭 → 나라별 모달) · 권역 탭 · 도시 선택
    var wbar = $('#wBar');
    if (wbar) wbar.addEventListener('click', function () {
      if (S.wErr) { delete S.wcache[S.weatherCity]; selectWeatherCity(S.weatherCity || WEATHER_CITIES[0].key); return; }
      openWeatherModal();
    });
    var wreg = $('#wRegions');
    if (wreg) wreg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wreg]'); if (!b) return;
      S.wRegion = b.getAttribute('data-wreg');
      renderWeatherRegions();
      renderWeatherCities();
      var cl = $('#wCities'); if (cl) cl.scrollTop = 0;
    });
    var wc = $('#wCities');
    if (wc) wc.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wcity]'); if (!b) return;
      selectWeatherCity(b.getAttribute('data-wcity'));
    });
    // 🧳 준비물 체크리스트
    var co = $('#checkOpen');
    if (co) co.addEventListener('click', function () { renderChecklist(); openModal('#checkModal'); });
    var cg = $('#checkGroups');
    if (cg) cg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-check]'); if (!b) return;
      toggleCheck(b.getAttribute('data-check'));
    });
    var cr = $('#checkReset');
    if (cr) cr.addEventListener('click', function () {
      S.checked = []; saveLS(LS_CHECK, S.checked); syncCheckUI(); toast('준비물 체크를 초기화했어요');
    });
    // ✈️ 여행 필수 도구 — 툴바 3종 + 모달 (환율·긴급번호·그림지도)
    var fxOpen = $('#fxOpen'); if (fxOpen) fxOpen.addEventListener('click', openFxModal);
    var emOpen = $('#emOpen'); if (emOpen) emOpen.addEventListener('click', openEmModal);
    var mapOpen = $('#mapOpen'); if (mapOpen) mapOpen.addEventListener('click', openMapModal);
    var fxCurBox = $('#fxCur');
    if (fxCurBox) fxCurBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fx]'); if (!b) return;
      selectFxCurrency(b.getAttribute('data-fx'));
    });
    var fxCard = $('#fxCard');
    if (fxCard) {
      fxCard.addEventListener('input', onFxInput);
      fxCard.addEventListener('click', function (e) {
        var rt = e.target.closest('[data-fx-retry]');
        if (rt) { fetchFx(true); return; }
        var q = e.target.closest('[data-fxq]');
        if (q) { S.fxSide = 'fx'; S.fxVal = q.getAttribute('data-fxq'); renderFxCard(); }
      });
    }
    var emTabs = $('#emTabs');
    if (emTabs) emTabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-em]'); if (!b) return;
      S.emKey = b.getAttribute('data-em');
      renderEmergency();
    });
    var mapTabs = $('#mapTabs');
    if (mapTabs) mapTabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mapcity]'); if (!b) return;
      S.mapCity = b.getAttribute('data-mapcity'); S.mapPin = 0;
      renderMapModal();
    });
    var mapPins = $('#mapPins');
    if (mapPins) mapPins.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mpin]'); if (!b) return;
      S.mapPin = Number(b.getAttribute('data-mpin')) || 0;
      renderMapPins();
      var c = mapCity(S.mapCity); if (c) renderMapCard(c);
    });
    // 🗺️ 그림지도 ↔ 🌍 세계 지도 전환 · 검색 · 도시 칩 · 결과 · 카드
    var mapModeBox = $('#mapMode');
    if (mapModeBox) mapModeBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mapmode]'); if (!b) return;
      var m = b.getAttribute('data-mapmode');
      if (m === S.mapMode) return;
      if (m === 'world') setMapMode('world', { place: wmArtCityPlace(S.mapCity) });
      else setMapMode('art');
    });
    var mapReal = $('#mapRealBtn');
    if (mapReal) mapReal.addEventListener('click', function () { setMapMode('world', { place: wmArtCityPlace(S.mapCity) }); });
    var wmForm = $('#wmForm');
    if (wmForm) wmForm.addEventListener('submit', function (e) { e.preventDefault(); wmSearch($('#wmQuery').value); });
    var wmChips = $('#wmChips');
    if (wmChips) wmChips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wmcity]'); if (!b) return;
      var c = wmCityByName(b.getAttribute('data-wmcity')); if (!c) return;
      WM.results = [];
      wmSelect(wmCityToPlace(c));
    });
    var wmResults = $('#wmResults');
    if (wmResults) wmResults.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wmres]'); if (!b) return;
      var p = WM.results[Number(b.getAttribute('data-wmres'))]; if (p) wmSelect(p);
    });
    var wmCard = $('#wmCard');
    if (wmCard) wmCard.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wm-deals]'); if (!b) return;
      wmShowDeals(b.getAttribute('data-wm-deals'));
    });
    $('#cmpOpen').addEventListener('click', function () { renderCmpModal(); openModal('#cmpModal'); });
    $('#floatCmp').addEventListener('click', function () { renderCmpModal(); openModal('#cmpModal'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') $all('.modal').forEach(function (m) { if (!m.hidden) closeModal('#' + m.id); });
    });
  }

  // ───────── 시작 ─────────
  function init() {
    bind();
    loadData().then(function () {
      // 카운트
      if ($('#heroCount')) $('#heroCount').textContent = num(S.deals.length);
      if ($('#heroHubs')) $('#heroHubs').textContent = num(S.hubs.length);
      if ($('#fbCount')) $('#fbCount').textContent = num(S.deals.length);
      var ft = $('#footMeta');
      if (ft && S.meta) ft.textContent = '수집 ' + (S.meta.collectedLabel || '') + ' 기준 · 실측 확인 특가 ' + num(S.deals.length) + '건 · 공식 특가 허브 ' + num(S.hubs.length) + '곳 · 유형별: ' + Object.keys(S.meta.summary.byType).map(function (k) { return (OLD_TYPE_LABEL[k] || k) + ' ' + S.meta.summary.byType[k]; }).join(' / ') + ' · ※ 수집 시각 기준 변동 가능';
      renderChips(); renderBoard(); renderCoupang(); renderRental(); renderCompareView(); applyFilters(); syncSavedUI(); syncTypeView();
      initChecklist(); initWeather(); initTools();
      if (S.saved.length) { renderCmpModal(); }
      // PWA
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      }
    }).catch(function (err) {
      console.error('데이터 로드 실패', err);
      var g = $('#grid');
      if (g) g.innerHTML = '<p style="padding:24px;text-align:center">데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
