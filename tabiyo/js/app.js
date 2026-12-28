/* たびYO — app.js (ダオンソフト) */
(function () {
  'use strict';

  /* 📢 広告(AdMob)枠メモ — Webでは広告を表示しません(enabled:false)。
     アプリラッパーでのみ下部1行バナースロットとして使用。 */
  var AD_CONFIG = {
    enabled: false,
    publisherId: 'pub-7932532790006409',
    nativeOnly: true
  };

  var MAX_CMP = 4;
  var PAGE = 24;
  var LS_SAVED = 'tabiyo.saved.v1';
  var LS_RECENT = 'tabiyo.recent.v1';
  var LS_CHECK = 'tabiyo.checklist.v1';
  var LS_WCITY = 'tabiyo.wcity.v1';

  /* ☀️ 現地の天気 都市 (Open-Meteo · 無料 · APIキー不要) 66都市 */
  var WEATHER_CITIES = [
    { key: 'sapporo', name: '札幌', country: '日本', flag: '🇯🇵', lat: 43.0618, lon: 141.3545, aliases: ['札幌', '北海道', '新千歳'] },
    { key: 'hakodate', name: '函館', country: '日本', flag: '🇯🇵', lat: 41.7687, lon: 140.7288, aliases: ['函館'] },
    { key: 'sendai', name: '仙台', country: '日本', flag: '🇯🇵', lat: 38.2682, lon: 140.8694, aliases: ['仙台', '宮城'] },
    { key: 'tokyo', name: '東京', country: '日本', flag: '🇯🇵', lat: 35.6762, lon: 139.6503, aliases: ['東京', '成田', '羽田', '新宿', '渋谷', '浅草', '舞浜'] },
    { key: 'nagano', name: '長野', country: '日本', flag: '🇯🇵', lat: 36.6486, lon: 138.1948, aliases: ['長野', '軽井沢', '松本'] },
    { key: 'kanazawa', name: '金沢', country: '日本', flag: '🇯🇵', lat: 36.5613, lon: 136.6562, aliases: ['金沢', '石川', '能登'] },
    { key: 'nagoya', name: '名古屋', country: '日本', flag: '🇯🇵', lat: 35.1815, lon: 136.9066, aliases: ['名古屋', '中部'] },
    { key: 'kyoto', name: '京都', country: '日本', flag: '🇯🇵', lat: 35.0116, lon: 135.7681, aliases: ['京都'] },
    { key: 'osaka', name: '大阪', country: '日本', flag: '🇯🇵', lat: 34.6937, lon: 135.5023, aliases: ['大阪', '関西', '神戸', 'ユニバーサル'] },
    { key: 'kobe', name: '神戸', country: '日本', flag: '🇯🇵', lat: 34.6901, lon: 135.1955, aliases: ['神戸'] },
    { key: 'nara', name: '奈良', country: '日本', flag: '🇯🇵', lat: 34.6851, lon: 135.8048, aliases: ['奈良'] },
    { key: 'hiroshima', name: '広島', country: '日本', flag: '🇯🇵', lat: 34.3853, lon: 132.4553, aliases: ['広島'] },
    { key: 'matsuyama', name: '松山', country: '日本', flag: '🇯🇵', lat: 33.8392, lon: 132.7657, aliases: ['松山', '道後'] },
    { key: 'takamatsu', name: '高松', country: '日本', flag: '🇯🇵', lat: 34.3428, lon: 134.0466, aliases: ['高松', '香川'] },
    { key: 'fukuoka', name: '福岡', country: '日本', flag: '🇯🇵', lat: 33.5904, lon: 130.4017, aliases: ['福岡', '博多'] },
    { key: 'nagasaki', name: '長崎', country: '日本', flag: '🇯🇵', lat: 32.7503, lon: 129.8777, aliases: ['長崎'] },
    { key: 'kumamoto', name: '熊本', country: '日本', flag: '🇯🇵', lat: 32.8031, lon: 130.7079, aliases: ['熊本', '阿蘇'] },
    { key: 'kagoshima', name: '鹿児島', country: '日本', flag: '🇯🇵', lat: 31.5966, lon: 130.5571, aliases: ['鹿児島'] },
    { key: 'okinawa', name: '沖縄', country: '日本', flag: '🇯🇵', lat: 26.2124, lon: 127.6809, aliases: ['沖縄', '那覇', '石垣', '宮古島'] },
    { key: 'shizuoka', name: '静岡', country: '日本', flag: '🇯🇵', lat: 34.9756, lon: 138.3828, aliases: ['静岡', '熱海', '伊豆', '浜松', '富士'] },
    { key: 'seoul', name: 'ソウル', country: '韓国', flag: '🇰🇷', lat: 37.5665, lon: 126.9780, aliases: ['ソウル', '仁川', '明洞'] },
    { key: 'danang', name: 'ダナン', country: 'ベトナム', flag: '🇻🇳', lat: 16.0544, lon: 108.2022, aliases: ['ダナン', 'ホイアン'] },
    { key: 'hanoi', name: 'ハノイ', country: 'ベトナム', flag: '🇻🇳', lat: 21.0278, lon: 105.8342, aliases: ['ハノイ'] },
    { key: 'hochiminh', name: 'ホーチミン', country: 'ベトナム', flag: '🇻🇳', lat: 10.8231, lon: 106.6297, aliases: ['ホーチミン', 'サイゴン'] },
    { key: 'nhatrang', name: 'ニャチャン', country: 'ベトナム', flag: '🇻🇳', lat: 12.2388, lon: 109.1967, aliases: ['ニャチャン'] },
    { key: 'phuquoc', name: 'フーコック', country: 'ベトナム', flag: '🇻🇳', lat: 10.2899, lon: 103.9840, aliases: ['フーコック'] },
    { key: 'dalat', name: 'ダラット', country: 'ベトナム', flag: '🇻🇳', lat: 11.9404, lon: 108.4583, aliases: ['ダラット'] },
    { key: 'bangkok', name: 'バンコク', country: 'タイ', flag: '🇹🇭', lat: 13.7563, lon: 100.5018, aliases: ['バンコク', 'パタヤ', 'スワンナプーム'] },
    { key: 'chiangmai', name: 'チェンマイ', country: 'タイ', flag: '🇹🇭', lat: 18.7883, lon: 98.9853, aliases: ['チェンマイ'] },
    { key: 'phuket', name: 'プーケット', country: 'タイ', flag: '🇹🇭', lat: 7.8804, lon: 98.3923, aliases: ['プーケット'] },
    { key: 'cebu', name: 'セブ', country: 'フィリピン', flag: '🇵🇭', lat: 10.3157, lon: 123.8854, aliases: ['セブ'] },
    { key: 'bohol', name: 'ボホール', country: 'フィリピン', flag: '🇵🇭', lat: 9.6100, lon: 123.8540, aliases: ['ボホール'] },
    { key: 'boracay', name: 'ボラカイ', country: 'フィリピン', flag: '🇵🇭', lat: 11.9674, lon: 121.9248, aliases: ['ボラカイ'] },
    { key: 'manila', name: 'マニラ', country: 'フィリピン', flag: '🇵🇭', lat: 14.5995, lon: 120.9842, aliases: ['マニラ'] },
    { key: 'bali', name: 'バリ島', country: 'インドネシア', flag: '🇮🇩', lat: -8.6705, lon: 115.2126, aliases: ['バリ', 'バリ島', 'デンパサール'] },
    { key: 'singapore', name: 'シンガポール', country: 'シンガポール', flag: '🇸🇬', lat: 1.3521, lon: 103.8198, aliases: ['シンガポール'] },
    { key: 'kotakinabalu', name: 'コタキナバル', country: 'マレーシア', flag: '🇲🇾', lat: 5.9804, lon: 116.0735, aliases: ['コタキナバル'] },
    { key: 'taipei', name: '台北', country: '台湾', flag: '🇹🇼', lat: 25.0330, lon: 121.5654, aliases: ['台北', '台湾', '桃園'] },
    { key: 'kaohsiung', name: '高雄', country: '台湾', flag: '🇹🇼', lat: 22.6273, lon: 120.3014, aliases: ['高雄'] },
    { key: 'hongkong', name: '香港', country: '香港', flag: '🇭🇰', lat: 22.3193, lon: 114.1694, aliases: ['香港'] },
    { key: 'macau', name: 'マカオ', country: 'マカオ', flag: '🇲🇴', lat: 22.1987, lon: 113.5439, aliases: ['マカオ'] },
    { key: 'shanghai', name: '上海', country: '中国', flag: '🇨🇳', lat: 31.2304, lon: 121.4737, aliases: ['上海'] },
    { key: 'beijing', name: '北京', country: '中国', flag: '🇨🇳', lat: 39.9042, lon: 116.4074, aliases: ['北京'] },
    { key: 'qingdao', name: '青島', country: '中国', flag: '🇨🇳', lat: 36.0671, lon: 120.3826, aliases: ['青島'] },
    { key: 'zhangjiajie', name: '張家界', country: '中国', flag: '🇨🇳', lat: 29.1171, lon: 110.4792, aliases: ['張家界'] },
    { key: 'chengdu', name: '成都', country: '中国', flag: '🇨🇳', lat: 30.5728, lon: 104.0668, aliases: ['成都'] },
    { key: 'harbin', name: 'ハルビン', country: '中国', flag: '🇨🇳', lat: 45.8038, lon: 126.5350, aliases: ['ハルビン'] },
    { key: 'paris', name: 'パリ', country: 'フランス', flag: '🇫🇷', lat: 48.8566, lon: 2.3522, aliases: ['パリ'] },
    { key: 'rome', name: 'ローマ', country: 'イタリア', flag: '🇮🇹', lat: 41.9028, lon: 12.4964, aliases: ['ローマ'] },
    { key: 'milan', name: 'ミラノ', country: 'イタリア', flag: '🇮🇹', lat: 45.4642, lon: 9.1900, aliases: ['ミラノ'] },
    { key: 'barcelona', name: 'バルセロナ', country: 'スペイン', flag: '🇪🇸', lat: 41.3874, lon: 2.1686, aliases: ['バルセロナ'] },
    { key: 'london', name: 'ロンドン', country: 'イギリス', flag: '🇬🇧', lat: 51.5074, lon: -0.1278, aliases: ['ロンドン'] },
    { key: 'prague', name: 'プラハ', country: 'チェコ', flag: '🇨🇿', lat: 50.0755, lon: 14.4378, aliases: ['プラハ'] },
    { key: 'zurich', name: 'チューリッヒ', country: 'スイス', flag: '🇨🇭', lat: 47.3769, lon: 8.5417, aliases: ['チューリッヒ', 'スイス'] },
    { key: 'vienna', name: 'ウィーン', country: 'オーストリア', flag: '🇦🇹', lat: 48.2082, lon: 16.3738, aliases: ['ウィーン'] },
    { key: 'istanbul', name: 'イスタンブール', country: 'トルコ', flag: '🇹🇷', lat: 41.0082, lon: 28.9784, aliases: ['イスタンブール', 'トルコ'] },
    { key: 'amsterdam', name: 'アムステルダム', country: 'オランダ', flag: '🇳🇱', lat: 52.3676, lon: 4.9041, aliases: ['アムステルダム'] },
    { key: 'lisbon', name: 'リスボン', country: 'ポルトガル', flag: '🇵🇹', lat: 38.7223, lon: -9.1393, aliases: ['リスボン'] },
    { key: 'athens', name: 'アテネ', country: 'ギリシャ', flag: '🇬🇷', lat: 37.9838, lon: 23.7275, aliases: ['アテネ'] },
    { key: 'budapest', name: 'ブダペスト', country: 'ハンガリー', flag: '🇭🇺', lat: 47.4979, lon: 19.0402, aliases: ['ブダペスト'] },
    { key: 'guam', name: 'グアム', country: 'アメリカ', flag: '🇬🇺', lat: 13.4443, lon: 144.7937, aliases: ['グアム'] },
    { key: 'honolulu', name: 'ホノルル', country: 'アメリカ', flag: '🇺🇸', lat: 21.3069, lon: -157.8583, aliases: ['ホノルル', 'ハワイ', 'マウイ'] },
    { key: 'newyork', name: 'ニューヨーク', country: 'アメリカ', flag: '🇺🇸', lat: 40.7128, lon: -74.0060, aliases: ['ニューヨーク'] },
    { key: 'losangeles', name: 'ロサンゼルス', country: 'アメリカ', flag: '🇺🇸', lat: 34.0522, lon: -118.2437, aliases: ['ロサンゼルス', 'ラスベガス'] },
    { key: 'sydney', name: 'シドニー', country: 'オーストラリア', flag: '🇦🇺', lat: -33.8688, lon: 151.2093, aliases: ['シドニー', 'オーストラリア'] },
    { key: 'auckland', name: 'オークランド', country: 'ニュージーランド', flag: '🇳🇿', lat: -36.8485, lon: 174.7633, aliases: ['オークランド', 'ニュージーランド'] }
  ];

  /* ☀️ 国・地域タブ (66都市を地域別にひと目で) */
  var WEATHER_REGIONS = [
    { key: 'all', label: 'すべて', emoji: '🌏', countries: null },
    { key: 'jp', label: '日本', emoji: '🗾', countries: ['日本'] },
    { key: 'kr', label: '韓国', emoji: '🇰🇷', countries: ['韓国'] },
    { key: 'sea', label: '東南アジア', emoji: '🌴', countries: ['ベトナム', 'タイ', 'フィリピン', 'インドネシア', 'シンガポール', 'マレーシア'] },
    { key: 'cn', label: '東アジア', emoji: '🏮', countries: ['中国', '台湾', '香港', 'マカオ'] },
    { key: 'eu', label: 'ヨーロッパ', emoji: '🏰', countries: ['フランス', 'イタリア', 'スペイン', 'イギリス', 'チェコ', 'スイス', 'オーストリア', 'トルコ', 'オランダ', 'ポルトガル', 'ギリシャ', 'ハンガリー'] },
    { key: 'am', label: 'アメリカ・オセアニア', emoji: '🗽', countries: ['アメリカ', 'オーストラリア', 'ニュージーランド'] }
  ];

  var TYPE_META = {
    all: { label: 'すべて', emoji: '✨' },
    package: { label: 'ツアー', emoji: '🧳' },
    flight: { label: '航空券', emoji: '✈️' },
    hotel: { label: 'ホテル', emoji: '🏨' },
    cruise: { label: 'クルーズ', emoji: '🚢' },
    rental: { label: 'レンタカー', emoji: '🚗' },
    tour: { label: '体験', emoji: '🎫' }
  };
  /* カテゴリタブ 6個 — 既定は「ツアー」 */
  var TYPE_TABS = ['package', 'flight', 'hotel', 'cruise', 'rental', 'tour'];
  var OLD_TYPE_LABEL = { 'パッケージ·特売': 'ツアー', '航空特価': '航空券', '宿泊': 'ホテル', '体験·チケット': '体験', 'クルーズ': 'クルーズ' };
  var REGIONS = [
    { key: 'all', label: 'すべて', emoji: '' },
    { key: 'domestic', label: '日本国内', emoji: '🗾' },
    { key: 'asia', label: 'アジア', emoji: '🌏' },
    { key: 'europe', label: 'ヨーロッパ', emoji: '🏰' },
    { key: 'hawaii', label: 'ハワイ・グアム', emoji: '🌺' },
    { key: 'america', label: 'アメリカ・中南米', emoji: '🗽' },
    { key: 'oceania', label: 'オセアニア', emoji: '🏝️' },
    { key: 'mideast', label: '中東・アフリカ', emoji: '🐪' }
  ];
  var BUDGETS = [
    { v: 0, label: '予算すべて' },
    { v: 30000, label: '3万円以下' },
    { v: 50000, label: '5万円以下' },
    { v: 100000, label: '10万円以下' },
    { v: 200000, label: '20万円以下' }
  ];
  var FLAGS = {
    '日本': '🇯🇵', '韓国': '🇰🇷', '台湾': '🇹🇼', '香港': '🇭🇰', 'マカオ': '🇲🇴', '中国': '🇨🇳', 'ベトナム': '🇻🇳', 'タイ': '🇹🇭',
    'フィリピン': '🇵🇭', 'インドネシア': '🇮🇩', 'シンガポール': '🇸🇬', 'マレーシア': '🇲🇾', 'カンボジア': '🇰🇭', 'インド': '🇮🇳',
    'スリランカ': '🇱🇰', 'モンゴル': '🇲🇳', 'フランス': '🇫🇷', 'イタリア': '🇮🇹', 'スペイン': '🇪🇸', 'イギリス': '🇬🇧',
    'ドイツ': '🇩🇪', 'オーストリア': '🇦🇹', 'チェコ': '🇨🇿', 'スイス': '🇨🇭', 'ギリシャ': '🇬🇷', 'クロアチア': '🇭🇷', 'オランダ': '🇳🇱',
    'ベルギー': '🇧🇪', 'ポルトガル': '🇵🇹', 'ハンガリー': '🇭🇺', 'ポーランド': '🇵🇱', 'スウェーデン': '🇸🇪', 'デンマーク': '🇩🇰',
    'ノルウェー': '🇳🇴', 'フィンランド': '🇫🇮', 'アイスランド': '🇮🇸', 'トルコ': '🇹🇷', 'ロシア': '🇷🇺', 'アメリカ': '🇺🇸',
    'ハワイ': '🌺', 'グアム': '🇬🇺', '北マリアナ諸島': '🇲🇵', 'パラオ': '🇵🇼', 'カナダ': '🇨🇦', 'メキシコ': '🇲🇽', 'オーストラリア': '🇦🇺',
    'ニュージーランド': '🇳🇿', 'フィジー': '🇫🇯', 'タヒチ': '🇵🇫', 'モルディブ': '🇲🇻', 'アラブ首長国連邦': '🇦🇪', 'エジプト': '🇪🇬',
    'ケニア': '🇰🇪', 'モロッコ': '🇲🇦', 'ヨルダン': '🇯🇴', '南アフリカ': '🇿🇦'
  };
  var REGION_EMOJI = { domestic: '🗾', asia: '🌏', europe: '🏰', hawaii: '🌺', america: '🗽', oceania: '🏝️', mideast: '🐪', cruise: '🚢' };
  var HUB_REGION_LABEL = { all: '総合 · 公式予約', domestic: '日本国内', asia: 'アジア', europe: 'ヨーロッパ', hawaii: 'ハワイ・グアム', america: 'アメリカ・中南米', oceania: 'オセアニア', mideast: '中東・アフリカ', cruise: 'クルーズ' };

  var S = {
    deals: [], byId: {}, groups: {}, hubs: [], meta: null, rental: null, checklist: null,
    type: 'package', region: 'all', budget: 0, sort: 'rec', q: '',
    view: 'list', shown: PAGE,
    saved: [], recent: [], filtered: [],
    checked: [], weatherCity: null, wcache: {}, wseq: 0, wRegion: 'all', wErr: false,
    currencies: null, emergency: null, maps: null,
    fx: null, fxCode: 'USD', fxSide: 'fx', fxVal: '100', fxLoading: false, fxErr: false,
    emKey: 'korea', mapCity: null, mapPin: 0
  };

  // ───────── ユーティリティ ─────────
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function num(n) { return Number(n || 0).toLocaleString('ja-JP'); }
  function yen(n) { return num(n) + '円'; }
  function man(n) {
    if (n >= 100000000) return (n / 100000000).toFixed(1).replace(/\.0$/, '') + '億円';
    if (n >= 10000) return Math.round(n / 10000) + '万円';
    return num(n) + '円';
  }
  function loadLS(key, def) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? def : v; } catch (e) { return def; }
  }
  function saveLS(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  function flag(d) {
    if (d.type === 'cruise') return '🚢';
    if (d.region === 'domestic') return '🗾';
    if (FLAGS[d.country]) return FLAGS[d.country];
    return REGION_EMOJI[d.region] || '🌍';
  }
  function regionEmoji(d) {
    if (d.type === 'cruise') return '🚢';
    return REGION_EMOJI[d.region] || '🌍';
  }
  function whenLabel(iso) {
    // '2026-12-28T09:30:37+09:00' → '12.28 09:30 取得'
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || '');
    if (!m) return '';
    return m[2] + '.' + m[3] + ' ' + m[4] + ':' + m[5] + ' 取得';
  }
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 1900);
  }
  /* 検索完了トースト — エンター・検索ボタンで明示的に検索したときだけ少し表示する */
  var searchToastTimer = null;
  var searchTmr = null;
  function showSearchToast(q, n, alt) {
    var t = $('#searchToast');
    if (!t) return;
    t.textContent = alt ? alt
      : (n > 0
        ? '✅ 「' + q + '」の検索結果：' + n.toLocaleString('ja-JP') + '件'
        : '「' + q + '」の検索結果はありません');
    t.classList.remove('on');
    void t.offsetWidth;
    t.classList.add('on');
    clearTimeout(searchToastTimer);
    searchToastTimer = setTimeout(function () { t.classList.remove('on'); }, 2500);
  }

  // ───────── データ読み込み ─────────
  function loadData() {
    return Promise.all([
      fetch('data/deals.json').then(function (r) { return r.json(); }),
      fetch('data/hubs.json').then(function (r) { return r.json(); }),
      fetch('data/rental.json').then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch('data/checklist.json').then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch('data/currencies.json').then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch('data/emergency.json').then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch('data/maps.json').then(function (r) { return r.json(); }).catch(function () { return null; })
    ]).then(function (res) {
      var d = res[0];
      S.deals = d.deals || []; S.meta = d.meta || {};
      S.hubs = (res[1] && res[1].hubs) || [];
      S.rental = res[2] || null;
      S.checklist = res[3] || null;
      S.currencies = res[4] || null;
      S.emergency = res[5] || null;
      S.maps = res[6] || null;
      S.deals.forEach(function (x) { S.byId[x.id] = x; });
      // グループ作成 (type + dest)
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

  // ───────── フィルターチップ ─────────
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

  // ───────── ボード（最安値比較 上部サマリー） ─────────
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
    if (titleEl) titleEl.innerHTML = '<span class="h2-ico">' + tm.emoji + '</span> ' + tm.label + ' 最安値比較';
    var gl = groupList().filter(function (g) { return S.type === 'all' || g.type === S.type; });
    gl.sort(function (a, b) { return (b.saving - a.saving) || (a.lo - b.lo); });
    var pick = gl.slice(0, 8);
    var box = $('#boardScroll');
    box.innerHTML = pick.map(function (g) {
      var first = g.arr[0];
      return '<button type="button" class="bcard" data-group="' + esc(g.key) + '">' +
        '<span class="bt">' + esc(TYPE_META[g.type].emoji + ' ' + TYPE_META[g.type].label) + '</span>' +
        '<span class="bd"><span class="fl" aria-hidden="true">' + flag(first) + '</span>' + esc(g.dest) + '</span>' +
        '<span class="bp"><span class="trophy" aria-hidden="true">🏆</span>' + yen(g.lo) + '〜</span>' +
        '<span class="bm">' + g.arr.length + '件比較</span>' +
        '<span class="bs">最大 ' + man(g.saving) + ' お得</span>' +
        '</button>';
    }).join('') || '<p class="board-empty">' + esc(tm.label) + ' の最安値比較グループはまだ準備中です。</p>';
    $('#cmpGroupCount').textContent = gl.length + 'グループ';
  }

  // ───────── レンタカー（国外運転免許証の取得方法 + 公式予約ハブ） ─────────
  function renderRental() {
    var box = $('#rentalView'); if (!box) return;
    var r = S.rental;
    if (!r) { box.innerHTML = '<p class="board-empty">レンタカー情報を読み込めませんでした。しばらくしてからお試しください。</p>'; return; }
    var d = r.idp || {};
    var hubs = r.hubs || [];
    var docs = (d.docs || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var where = (d.where || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var notes = (d.notes || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    box.innerHTML =
      '<div class="sec-head"><h2><span class="h2-ico">🚗</span> レンタカー</h2><span class="count">' + esc((r.meta && r.meta.verifiedLabel) || '') + '</span></div>' +
      '<p class="sec-sub">旅先で車が必要なとき — 国外運転免許証の取得方法と公式レンタカー予約サイトをここにまとめました。 <span class="muted">※料金は各公式サイトで確認</span></p>' +
      '<article class="idp-card">' +
        '<div class="idp-top"><span class="idp-ico" aria-hidden="true">🪪</span><div><h3 class="idp-title">' + esc(d.title || '国外運転免許証の取得方法') + '</h3><p class="idp-src">' + esc(d.source || '') + ' 基準</p></div></div>' +
        '<div class="idp-facts">' +
          '<div class="idp-fact"><span>手数料</span><b>' + esc(d.fee || '') + '</b></div>' +
          '<div class="idp-fact"><span>有効期間</span><b>' + esc(d.validity || '') + '</b></div>' +
          '<div class="idp-fact wide"><span>写真</span><b>' + esc(d.photo || '') + '</b></div>' +
        '</div>' +
        '<div class="idp-block"><h4>📋 必要書類</h4><ul class="idp-list">' + docs + '</ul></div>' +
        '<div class="idp-block"><h4>📍 申請場所</h4><ul class="idp-list">' + where + '</ul></div>' +
        '<div class="idp-block warn"><h4>⚠️ しっかり確認を</h4><ul class="idp-list">' + notes + '</ul></div>' +
        '<div class="idp-actions">' +
          '<a class="btn primary" href="' + esc(d.sourceUrl) + '" target="_blank" rel="noopener nofollow">公式案内を見る（警視庁） ↗</a>' +
          '<a class="btn gold" href="' + esc(d.formUrl) + '" target="_blank" rel="noopener">📝 ' + esc(d.formTitle || '警視庁ページを開く') + ' ↗</a>' +
        '</div>' +
        '<p class="idp-formnote">' + esc(d.formNote || '') + '</p>' +
      '</article>' +
      '<div class="sec-head rental-head"><h2><span class="h2-ico">🔎</span> レンタカー公式予約サイト</h2><span class="count">' + hubs.length + 'か所</span></div>' +
      '<div class="rental-hubs">' + hubs.map(function (h) {
        return '<a class="rental-hub" href="' + esc(h.url) + '" target="_blank" rel="noopener nofollow">' +
          '<span class="rh-top"><b class="rh-name">' + esc(h.name) + '</b><span class="rh-tag">' + esc(h.tag || '') + '</span></span>' +
          '<span class="rh-desc">' + esc(h.desc || '') + '</span>' +
          '<span class="rh-go">公式ページで確認 ↗</span>' +
        '</a>';
      }).join('') + '</div>' +
      '<p class="rental-note">' + esc((r.meta && r.meta.notice) || '') + '</p>';
  }

  // ───────── 🧳 旅行持ち物チェックリスト (localStorage 保存) ─────────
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
    var cp = S.checklist; if (!cp) { box.innerHTML = '<p class="board-empty">持ち物リストを読み込めませんでした。</p>'; return; }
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
    if (cc) cc.textContent = done + ' / ' + total + (total > 0 && done === total ? ' ぜんぶ準備OK！ 🎉' : ' 準備OK！');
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

  // ───────── ☀️ リアルタイム現地天気 (Open-Meteo · APIキー不要 · 失敗時は偽の気温を出さず案内) ─────────
  function wmoInfo(code) {
    code = Number(code);
    if (code === 0) return { e: '☀️', t: '晴れ' };
    if (code === 1) return { e: '🌤️', t: 'おおむね晴れ' };
    if (code === 2) return { e: '⛅', t: 'くもりがち' };
    if (code === 3) return { e: '☁️', t: 'くもり' };
    if (code === 45 || code === 48) return { e: '🌫️', t: '霧' };
    if (code >= 51 && code <= 57) return { e: '🌦️', t: '小雨' };
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { e: '🌧️', t: '雨' };
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { e: '🌨️', t: '雪' };
    if (code >= 95) return { e: '⛈️', t: '雷雨' };
    return { e: '🌡️', t: '天気' };
  }
  function outfitAdvice(t, pop) {
    var s;
    if (t >= 28) s = '半袖・短パンに薄い羽織りで十分です';
    else if (t >= 23) s = '半袖やリネンなど涼しい服装が快適です';
    else if (t >= 18) s = '薄い長袖やカーディガンを持っていきましょう';
    else if (t >= 12) s = 'ジャケット・カーディガンなど羽織りが必須です';
    else if (t >= 5) s = 'コートや厚手のジャケットが必要です';
    else s = 'ダウン・マフラー・手袋までしっかり準備を';
    if (pop >= 50) s += ' · 傘をお忘れなく';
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
    for (i = 0; i < WEATHER_CITIES.length; i++) {
      c = WEATHER_CITIES[i];
      if (c.aliases) for (var k = 0; k < c.aliases.length; k++) { if (String(d).indexOf(c.aliases[k]) >= 0) return c; }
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
    var k = t >= 23 ? '半袖' : t >= 18 ? 'カーディガン' : t >= 12 ? 'ジャケット' : t >= 5 ? 'コート' : 'ダウン';
    if (pop >= 50) k += '·傘';
    return k;
  }
  var W_MORE_DEFAULT = '世界の天気を見る <span aria-hidden="true">▾</span>';
  function setWeatherBar(ico, mainHtml, fit, moreHtml) {
    var sum = $('#wSum'), more = $('#wMore');
    if (sum) sum.innerHTML = '<span class="w-sum-ico" aria-hidden="true">' + ico + '</span><span class="w-sum-main">' + mainHtml + '</span>' +
      (fit ? '<span class="w-sum-fit">' + esc(fit) + '</span>' : '');
    if (more) more.innerHTML = moreHtml || W_MORE_DEFAULT;
  }
  function initWeather() {
    if (!$('#wBar') || !$('#wCard')) return;
    var saved = loadLS(LS_WCITY, null);
    var key = (saved && weatherCityByKey(saved)) ? saved : 'tokyo';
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
    setWeatherBar('⏳', esc(city.name) + ' の天気を読み込み中…');
    wrap.innerHTML = '<div class="w-loading">' + esc(city.name) + ' の現地天気を読み込み中…</div>';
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
        setWeatherBar('🌥️', '天気を読み込めませんでした', '', '再試行 <span aria-hidden="true">↻</span>');
        wrap.innerHTML = '<div class="w-error"><p class="w-err-ico" aria-hidden="true">🌥️</p>' +
          '<p><b>' + esc(city.name) + '</b> の現地天気を読み込めませんでした。</p>' +
          '<button type="button" class="btn soft mini" id="wRetry">再読み込み</button></div>';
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
    setWeatherBar(w.e, '<b>' + esc(city.name) + '</b> <em>' + t.toFixed(1) + '°C</em> · ' + esc(w.t) + ((pop != null && pop >= 10) ? ' · ' + pop + '%' : ''), outfitKey(t, pop == null ? 0 : pop));
    var times = dy.time || [];
    var dows = ['日', '月', '火', '水', '木', '金', '土'];
    var days = '';
    for (var i = 0; i < Math.min(4, times.length); i++) {
      var dt = new Date(times[i] + 'T00:00:00');
      var label = i === 0 ? '今日' : (i === 1 ? '明日' : dows[dt.getDay()] + '曜');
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
            '<div class="w-cityline">' + esc(city.name) + ' <span class="w-country">' + esc(city.country) + ' · 現在</span></div>' +
            '<div class="w-temp">' + t.toFixed(1) + '<span>°C</span></div>' +
            '<div class="w-cond">' + esc(w.t) + (feels != null ? ' · 体感 ' + feels.toFixed(1) + '°C' : '') + (pop != null ? ' · 降水確率 ' + pop + '%' : '') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="w-outfit">🧥 <b>服装の目安</b> ' + esc(advice) + '</div>' +
      '</div>' +
      '<div class="w-days">' + days + '</div>' +
      '<p class="w-note">Open-Meteo リアルタイム · ' + (cur.time ? esc(String(cur.time).replace('T', ' ')) : '') + ' 時点</p>';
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
      toast('「' + (dest || '') + '」は天気リストにありません · 近い都市を選んでみてください');
    }
  }

  // ───────── フィルター適用 ─────────
  function matchQuery(d, q) {
    if (!q) return true;
    var hay = (d.title + ' ' + d.dest + ' ' + d.country + ' ' + d.source + ' ' + d.type + ' ' +
      (TYPE_META[d.type] ? TYPE_META[d.type].label : '') + ' ' + (d.meta || '') + ' ' + (d.priceNote || '')).toLowerCase();
    var parts = q.split(/\s+/);
    for (var i = 0; i < parts.length; i++) { if (parts[i] && hay.indexOf(parts[i]) < 0) return false; }
    return true;
  }
  /* 現在のタブで0件のとき — 他のカテゴリに何件あるか (検索語基準 · 地域/予算フィルター反映) */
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
    return TYPE_TABS.filter(function (k) { return k !== 'rental' && cnt[k]; }).map(function (k) { return { type: k, n: cnt[k] }; });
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
    var low = d.isLow ? '<span class="tlow"><span aria-hidden="true">🏆</span> 最安値</span>' : '';
    var cmpBtn = (d.groupSize >= 2)
      ? '<button type="button" class="btn soft" data-act="group" data-group="' + esc(d.groupKey) + '">比較 ' + d.groupSize + '</button>'
      : '';
    return '<article class="card" data-id="' + esc(d.id) + '" tabindex="0">' +
      '<div class="thumb">' +
        '<div class="fallback" aria-hidden="true"><span>' + regionEmoji(d) + '</span></div>' + img +
        '<div class="grad"></div>' +
        '<span class="tdest">' + flag(d) + ' ' + esc(d.dest) + '</span>' +
        '<button type="button" class="heart' + (isSaved ? ' is-on' : '') + '" data-act="save" aria-label="' + (isSaved ? '比較リストから外す' : '比較リストに追加') + '" aria-pressed="' + (isSaved ? 'true' : 'false') + '">' + (isSaved ? '♥' : '♡') + '</button>' +
        low +
        '<span class="ttype">' + esc(TYPE_META[d.type] ? TYPE_META[d.type].emoji + ' ' + typeTag(d) : typeTag(d)) + '</span>' +
      '</div>' +
      '<div class="cbody">' +
        '<div class="src-row"><span class="src">' + esc(d.source) + '</span>' + (d.country && d.type !== 'cruise' ? '<span class="typetag">' + esc(d.country) + '</span>' : '') +
          '<button type="button" class="wchip" data-act="weather" data-dest="' + esc(d.dest) + '" aria-label="' + esc(d.dest) + ' の現地天気を見る">☀️ 天気</button></div>' +
        '<h3 class="ctitle">' + esc(d.title) + '</h3>' +
        '<div class="prow"><span class="price">' + num(d.price) + '<span class="won">円</span></span><span class="pnote">' + esc(d.priceNote || '') + '</span></div>' +
        '<p class="cmeta">' + esc(d.meta || '') + '</p>' +
        '<div class="cact">' + cmpBtn +
          '<a class="btn primary official" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">公式ページへ ↗</a>' +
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
        ? '「' + S.q.trim() + '」 ' + tm0.label + ' の検索結果はありません。'
        : '条件に合う特価が見つかりません。';
      var ot = otherTypeCounts();
      var eo = $('#emptyOthers');
      if (eo) eo.innerHTML = ot.length
        ? '<p class="eo-lead">他のカテゴリで見つかりました — タップで移動</p>' + ot.map(function (o) {
            var m = TYPE_META[o.type];
            return '<button type="button" class="eo-btn" data-jump-type="' + o.type + '">' + m.emoji + ' ' + m.label + ' <b>' + num(o.n) + '件</b> →</button>';
          }).join('')
        : '';
    } else {
      var eo2 = $('#emptyOthers'); if (eo2) eo2.innerHTML = '';
    }
    var label = (S.type === 'all' ? 'すべて' : TYPE_META[S.type].label);
    if (S.region !== 'all') {
      var rg = REGIONS.filter(function (x) { return x.key === S.region; })[0];
      label += ' · ' + (rg ? rg.label : '');
    }
    if (S.budget) label += ' · ' + man(S.budget) + '以下';
    if (S.q.trim()) label += ' · 「' + S.q.trim() + '」';
    $('#listTitle').textContent = label + ' の特価';
    var cm = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec((S.meta && S.meta.collectedLabel) || '');
    var cs = cm ? cm[2] + '.' + cm[3] + ' ' + cm[4] + ':' + cm[5] : '';
    $('#resultCount').textContent = num(list.length) + '件' + (cs ? ' · ' + cs + ' 取得時点' : '');
    $('#moreBtn').hidden = list.length <= S.shown;
    renderRecent();
  }

  // ───────── 最近見た特価 ─────────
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

  // ───────── お気に入り（比較リスト） ─────────
  function syncSavedUI() {
    $('#cmpCount').textContent = String(S.saved.length);
    $('#floatCount').textContent = String(S.saved.length);
    $('#floatCmp').hidden = S.saved.length === 0;
    $all('.card').forEach(function (c) {
      var id = c.getAttribute('data-id');
      var on = S.saved.indexOf(id) >= 0;
      var h = $('.heart', c);
      if (!h) return;
      h.classList.toggle('is-on', on);
      h.textContent = on ? '♥' : '♡';
      h.setAttribute('aria-pressed', on ? 'true' : 'false');
      h.setAttribute('aria-label', on ? '比較リストから外す' : '比較リストに追加');
    });
  }
  function toggleSave(id) {
    if (!S.byId[id]) return;
    var i = S.saved.indexOf(id);
    if (i >= 0) { S.saved.splice(i, 1); toast('比較リストから外しました'); }
    else {
      if (S.saved.length >= MAX_CMP) { toast('比較リストは最大' + MAX_CMP + '件まで追加できます'); return; }
      S.saved.push(id);
      toast(S.saved.length === 1 ? '比較リストに追加しました · あと1件で並べて比較！' : '比較リストに追加しました (' + S.saved.length + '/' + MAX_CMP + ')');
    }
    saveLS(LS_SAVED, S.saved);
    syncSavedUI();
    if (!$('#cmpModal').hidden) renderCmpModal();
    if (!$('#dealModal').hidden) renderDealModal(id);
  }

  // ───────── 比較リストモーダル ─────────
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
      '<div class="cc-price">' + yen(d.price) + '</div>' +
      '<div class="cc-note">' + esc(d.priceNote || '') + '</div>' +
      '<div class="cc-meta">' + esc(d.meta || '') + '</div>' +
      '<div class="cc-time">' + esc(whenLabel(d.verifiedAt)) + '</div>' +
      '<div class="cc-act">' +
        '<a class="btn primary mini" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">公式ページ ↗</a>' +
        '<button type="button" class="btn mini line" data-un-save="' + esc(d.id) + '">外す</button>' +
      '</div>' +
    '</div>';
  }
  function renderCmpModal() {
    var arr = S.saved.map(function (id) { return S.byId[id]; }).filter(Boolean);
    $('#cmpTitleCount').textContent = '(' + arr.length + '/' + MAX_CMP + ')';
    var cols = $('#cmpCols');
    var foot = $('#cmpFoot');
    if (!arr.length) {
      cols.innerHTML = '<div class="empty" style="padding:22px 8px"><p class="empty-ico">⚖️</p><p>まだ追加した特価はありません。<br>カードの ♡ を押すと最大4件まで比較リストに追加できます。</p></div>';
      foot.textContent = '';
      return;
    }
    cols.innerHTML = arr.map(cmpColHTML).join('');
    // 節約額計算 (実測価格同士のみ)
    var ps = arr.map(function (d) { return d.price; });
    var lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
    var txt = '追加した' + arr.length + '件のうち最安 ' + yen(lo);
    if (arr.length >= 2 && hi > lo) txt += ' · 最高値より最大 ' + yen(hi - lo) + ' お得';
    if (arr.length < 2) txt += ' · あと1件追加すると並べて比較できます';
    if (arr.length >= 2) txt += ' · ※取得時点の価格です';
    foot.textContent = txt;
  }

  // ───────── グループ比較モーダル ─────────
  function grpRowHTML(d, isLow, big, lowPrice) {
    var saved = S.saved.indexOf(d.id) >= 0;
    var diff = (lowPrice && d.price > lowPrice) ? '最安値 +' + yen(d.price - lowPrice) : (isLow ? '最安値' : '');
    return '<div class="grow' + (big ? ' big' : '') + (isLow ? ' low' : '') + '">' +
      '<span class="gr-src">' + esc(d.source) + '</span>' +
      '<div class="gr-main"><div class="gr-title">' + esc(d.title) + (isLow ? '<span class="badge-low">🏆 最安値</span>' : '') + '</div>' +
      '<div class="gr-meta">' + esc((d.priceNote ? d.priceNote + ' · ' : '') + (d.meta || '')) + '</div></div>' +
      '<div class="gr-price">' + yen(d.price) + '<small>' + esc(diff) + '</small></div>' +
      '<div class="gr-actions">' +
        '<a class="btn primary mini" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">公式 ↗</a>' +
        '<button type="button" class="btn mini line" data-save="' + esc(d.id) + '">' + (saved ? '♥ 追加済み' : '♡ 比較') + '</button>' +
      '</div>' +
    '</div>';
  }
  function openGroup(key) {
    var arr = S.groups[key];
    if (!arr) return;
    var first = arr[0], last = arr[arr.length - 1];
    var t = TYPE_META[first.type];
    $('#grpModalTitle').textContent = '🏆 ' + first.dest + ' ' + t.label + ' 最安値比較';
    var sub = arr.length + '件の実測価格 · 最安 ' + yen(first.price);
    if (last.price > first.price) sub += ' · 最高値より最大 ' + yen(last.price - first.price) + ' お得';
    sub += ' · ※取得時点の価格です';
    $('#grpModalSub').textContent = sub;
    $('#grpRows').innerHTML = arr.map(function (d, i) { return grpRowHTML(d, i === 0, true, first.price); }).join('');
    openModal('#grpModal');
  }

  // ───────── 特価詳細モーダル ─────────
  function renderDealModal(id) {
    var d = S.byId[id]; if (!d) return;
    var saved = S.saved.indexOf(id) >= 0;
    var img = d.img ? '<img src="' + esc(d.img) + '" alt="' + esc(d.title) + '" referrerpolicy="no-referrer" onerror="this.remove()">' : '<span aria-hidden="true">' + regionEmoji(d) + '</span>';
    $('#dealModalTitle').textContent = typeTag(d) + ' · ' + d.dest;
    var groupBtn = d.groupSize >= 2 ? '<button type="button" class="btn soft" data-act="group" data-group="' + esc(d.groupKey) + '">同じ旅先 ' + d.groupSize + '件を比較</button>' : '';
    $('#dealBody').innerHTML =
      '<div class="detail-img">' + img + '</div>' +
      '<div class="detail-body">' +
        '<div class="detail-src"><span class="src">' + esc(d.source) + '</span>' + flag(d) + ' ' + esc(d.country || '') + '</div>' +
        '<h3 class="detail-title">' + esc(d.title) + '</h3>' +
        '<div class="detail-price">' + yen(d.price) + '</div>' +
        '<div class="detail-note">' + esc(d.priceNote || '') + ' · ※変動します</div>' +
        '<p class="detail-meta">' + esc(d.meta || '') + '</p>' +
        '<div class="detail-time">' + esc(whenLabel(d.verifiedAt)) + ' · ' + esc(d.sourceKind || '') + '</div>' +
        '<div class="detail-acts">' +
          '<button type="button" class="btn soft" data-save="' + esc(d.id) + '">' + (saved ? '♥ 比較リストから外す' : '♡ 比較リストに追加') + '</button>' +
          groupBtn +
        '</div>' +
        '<button type="button" class="btn ghost wfull" data-act="weather" data-dest="' + esc(d.dest) + '">☀️ ' + esc(d.dest) + ' の現地天気を見る</button>' +
        '<a class="btn primary" style="height:48px;margin-top:8px" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">公式ページへ ↗</a>' +
        '<p class="sheet-foot">予約・お支払いは各公式サイトで行われます。たびYOは旅行会社ではなく、旅行会社から手数料を受け取りません。</p>' +
      '</div>';
    openModal('#dealModal');
  }
  function openDeal(id) {
    if (!S.byId[id]) return;
    pushRecent(id);
    renderDealModal(id);
  }

  // ───────── 最安値比較 全体ビュー ─────────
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
          '<div class="cg-t"><div class="cg-name"><span aria-hidden="true">' + flag(g.arr[0]) + '</span>' + esc(g.dest) + ' <span class="cg-type">' + esc(TYPE_META[g.type].label) + ' · ' + g.arr.length + '件</span></div>' +
          '<div class="cg-save">最大 ' + man(g.saving) + ' お得</div></div>' +
          '<div class="cg-low">🏆 ' + man(g.lo) + '〜</div>' +
          '<span class="chev" aria-hidden="true">▶</span>' +
        '</summary>' +
        '<div class="cg-rows">' + rows + '</div>' +
      '</details>';
    }).join('') || '<p class="board-empty">' + esc((TYPE_META[S.type] || TYPE_META.package).label) + ' の最安値比較グループはまだ準備中です。</p>';
    var tm = TYPE_META[S.type] || TYPE_META.package;
    var ct = $('#cmpTitle');
    if (ct) ct.innerHTML = '🏆 ' + tm.label + ' 最安値比較 <span id="cmpGroupCount" class="count"></span>';
    var gc = $('#cmpGroupCount'); if (gc) gc.textContent = gl.length + 'グループ';
    renderHubs();
  }

  function renderHubs() {
    $('#hubCount').textContent = String(S.hubs.length);
    var order = ['all', 'domestic', 'asia', 'europe', 'hawaii', 'america', 'oceania', 'mideast', 'cruise'];
    var by = {};
    S.hubs.forEach(function (h) { (by[h.region] = by[h.region] || []).push(h); });
    var html = '';
    order.forEach(function (r) {
      if (!by[r]) return;
      html += '<div class="hub-region">' + esc(HUB_REGION_LABEL[r] || r) + ' <span class="muted">(' + by[r].length + ')</span></div>' +
        '<div class="hub-grid">' + by[r].map(function (h) {
          return '<a class="hub" href="' + esc(h.url) + '" target="_blank" rel="noopener nofollow">' +
            '<span class="hn">' + esc(h.name) + '<span class="hp">' + esc(h.price || '公式ページで確認') + '</span></span>' +
            '<span class="hnote">' + esc(h.note || '') + '</span></a>';
        }).join('') + '</div>';
    });
    $('#hubGroups').innerHTML = html;
  }

  // ───────── 表示切替 ─────────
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

  /* エンター・検索ボタンで明示的に検索したとき — 結果更新 → 完了トースト → モバイルキーボードを閉じ結果の先頭へ */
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
      if (otherTotal > 0) showSearchToast(q, 0, '✅ 「' + q + '」 ' + (TYPE_META[S.type] ? TYPE_META[S.type].label : '') + ' 0件 · 他のカテゴリ ' + otherTotal + '件');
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

  // ───────── ✈️ 旅の必須ツール — ツールバー(為替·緊急連絡·イラストマップ) ─────────
  var fxSeq = 0;

  function ccBadge(cc) {
    return '<span class="cc-badge" aria-hidden="true">' + esc(String(cc || '').toUpperCase()) + '</span>';
  }

  // 💱 リアルタイム為替計算機 (JPY基準)
  function fxCur(code) {
    var list = (S.currencies && S.currencies.currencies) || [];
    for (var i = 0; i < list.length; i++) if (list[i].code === code) return list[i];
    return list[0] || null;
  }
  function fxParse(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; }
  function fxHasVal(v) { return String(v == null ? '' : v).replace(/[^\d.]/g, '') !== ''; }
  function fxFmt(n, dec) {
    if (!isFinite(n)) return '';
    return Number(n).toLocaleString('ja-JP', { maximumFractionDigits: dec == null ? 2 : dec, minimumFractionDigits: 0 });
  }
  function fxJst(ms) {
    var d = new Date(ms + 9 * 3600 * 1000);
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return d.getUTCFullYear() + '.' + p(d.getUTCMonth() + 1) + '.' + p(d.getUTCDate()) + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes());
  }
  function fxJpyPerUnit(code) {
    if (!S.fx || !S.fx.rates) return null;
    var r = Number(S.fx.rates[code]);
    if (!r || !isFinite(r)) return null;
    return 1 / r;
  }
  function fxErrorHtml(title, sub) {
    return '<div class="fx-error"><p class="fx-err-ico" aria-hidden="true">📡</p>' +
      '<p><b>' + esc(title || '今のレートを取得できませんでした') + '</b></p>' +
      '<p class="fx-err-sub">' + esc(sub || 'インターネット接続を確認して再試行してください。') + '</p>' +
      '<button type="button" class="btn soft mini" data-fx-retry>再試行 ↻</button></div>';
  }
  function fxRateHtml(cur, jpu) {
    if (jpu == null) return 'この通貨のレートは今取得できません · 別の通貨を選んでみてください';
    var rd = jpu >= 100 ? 0 : jpu >= 1 ? 2 : jpu >= 0.1 ? 3 : 4;
    var def = cur.default || 1000;
    return '<span>1 ' + esc(cur.code) + ' = <b>' + fxFmt(jpu, rd) + '円</b></span>' +
      '<span class="fx-rate-eg">' + num(def) + ' ' + esc(cur.unit) + ' = ' + fxFmt(Math.round(def * jpu), 0) + '円</span>';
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
    var jpu = fxJpyPerUnit(cur.code);
    var dec = cur.decimals != null ? cur.decimals : 2;
    var val = fxParse(S.fxVal);
    var st = { jpu: jpu, dec: dec, amtStr: '', jpyStr: '' };
    if (S.fxSide === 'jpy') {
      st.amtStr = (jpu != null && fxHasVal(S.fxVal)) ? fxFmt(val / jpu, Math.max(2, dec)) : '';
      st.jpyStr = fxHasVal(S.fxVal) ? fxFmt(Math.round(val), 0) : '';
    } else {
      st.amtStr = fxHasVal(S.fxVal) ? fxFmt(val, dec) : '';
      st.jpyStr = (jpu != null && fxHasVal(S.fxVal)) ? fxFmt(Math.round(val * jpu), 0) : '';
    }
    return st;
  }
  function renderFxCard() {
    var box = $('#fxCard'); if (!box) return;
    var nt = $('#fxNote');
    var cur = fxCur(S.fxCode);
    if (!S.currencies || !cur) {
      box.innerHTML = fxErrorHtml('為替情報を読み込めませんでした', 'しばらくしてから再試行してください。');
      if (nt) nt.textContent = '';
      return;
    }
    if (S.fxLoading) {
      box.innerHTML = '<div class="fx-loading">⏳ リアルタイム為替を読み込み中…</div>';
      if (nt) nt.textContent = '';
      return;
    }
    if (S.fxErr || !S.fx || !S.fx.rates) {
      box.innerHTML = fxErrorHtml('今のレートを取得できませんでした', '偽のレートは表示しません · インターネット接続を確認して再試行してください。');
      if (nt) nt.textContent = '';
      return;
    }
    var meta = S.currencies.meta || {};
    var st = fxState(cur);
    var quick = (cur.code === 'VND' || cur.code === 'IDR' || cur.code === 'KRW') ? [1000, 5000, 10000, 50000, 100000] : (meta.quick || [100, 500, 1000, 5000, 10000]);
    box.innerHTML =
      '<div class="fx-field">' +
        '<div class="fx-ccy">' + ccBadge(cur.cc || cur.code.slice(0, 2)) + '<b>' + esc(cur.code) + '</b><span class="fx-cname">' + esc(cur.name) + '</span>' + (cur.symbol ? '<span class="fx-sym">' + esc(cur.symbol) + '</span>' : '') + '</div>' +
        '<div class="fx-inputrow"><input id="fxAmt" class="fx-in" type="text" inputmode="decimal" autocomplete="off" aria-label="' + esc(cur.name) + ' 金額" value="' + esc(st.amtStr) + '" placeholder="0"><span class="fx-unit">' + esc(cur.unit) + '</span></div>' +
      '</div>' +
      '<div class="fx-eq" aria-hidden="true"><span>⇅</span></div>' +
      '<div class="fx-field fx-krw">' +
        '<div class="fx-ccy">' + ccBadge('JP') + '<b>JPY</b><span class="fx-cname">日本円</span><span class="fx-sym">¥</span></div>' +
        '<div class="fx-inputrow"><input id="fxJpy" class="fx-in" type="text" inputmode="numeric" autocomplete="off" aria-label="日本円の金額" value="' + esc(st.jpyStr) + '" placeholder="0"><span class="fx-unit">円</span></div>' +
      '</div>' +
      '<div class="fx-quick" role="group" aria-label="クイック金額">' + quick.map(function (q) {
        return '<button type="button" class="fxq" data-fxq="' + q + '">' + num(q) + '</button>';
      }).join('') + '</div>' +
      '<p class="fx-rate" id="fxRate">' + fxRateHtml(cur, st.jpu) + '</p>';
    if (nt) nt.textContent = '基準時刻 ' + S.fx.updatedLabel + (S.fx.zone ? '（日本時間）' : '') + ' · ' + S.fx.source + ' · ' + (meta.notice || '');
  }
  function fetchFx(force) {
    if (S.fxLoading) return;
    var meta = (S.currencies && S.currencies.meta) || {};
    if (!force && !S.fxErr && S.fx && S.fx.rates && (Date.now() - S.fx.t) < (meta.cacheMinutes || 15) * 60000) return;
    S.fxLoading = true; S.fxErr = false;
    renderFxCard();
    var seq = ++fxSeq;
    var primary = meta.primaryApi || 'https://open.er-api.com/v6/latest/JPY';
    var fallback = meta.fallbackApi || 'https://api.frankfurter.dev/v1/latest?from=JPY';
    fetch(primary).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.rates || d.result === 'error') throw new Error('bad data');
        return {
          rates: d.rates,
          updatedLabel: d.time_last_update_unix ? fxJst(d.time_last_update_unix * 1000) : '最新公表値',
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
              updatedLabel: (d.date ? String(d.date).replace(/-/g, '.') : '最新') + ' ECB公表',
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
    S.fxCode = cur.code; S.fxSide = 'fx'; S.fxVal = String(cur.default || 100);
    renderFxChips();
    renderFxCard();
    if (!S.fx || !S.fx.rates) fetchFx(false);
  }
  function onFxInput(e) {
    var t = e.target;
    if (!t || (t.id !== 'fxAmt' && t.id !== 'fxJpy')) return;
    var cur = fxCur(S.fxCode); if (!cur) return;
    var jpu = fxJpyPerUnit(cur.code);
    var raw = t.value;
    if (t.id === 'fxAmt') {
      S.fxSide = 'fx'; S.fxVal = raw;
      var jpyEl = $('#fxJpy');
      if (jpyEl) jpyEl.value = (jpu != null && fxHasVal(raw)) ? fxFmt(Math.round(fxParse(raw) * jpu), 0) : '';
    } else {
      var digits = raw.replace(/[^\d]/g, '');
      S.fxSide = 'jpy'; S.fxVal = digits;
      var amtEl = $('#fxAmt');
      if (amtEl) amtEl.value = (jpu != null && digits) ? fxFmt(Number(digits) / jpu, Math.max(2, cur.decimals != null ? cur.decimals : 2)) : '';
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

  // 🆘 海外緊急連絡先 · 在外公館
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
        '<span class="el-go">' + (l.hot ? '緊急' : '電話') + '</span></a>';
    }).join('');
  }
  function renderEmergency() {
    var d = S.emergency, tabs = $('#emTabs'), body = $('#emBody'), hot = $('#emHot'), note = $('#emNote');
    if (!tabs || !body) return;
    if (!d || !d.countries || !d.countries.length) {
      tabs.innerHTML = '';
      if (hot) hot.hidden = true;
      body.innerHTML = '<div class="fx-error"><p class="fx-err-ico" aria-hidden="true">🆘</p><p><b>緊急連絡先情報を読み込めませんでした。</b></p><p class="fx-err-sub">インターネット接続を確認してください。</p></div>';
      if (note) note.textContent = '';
      return;
    }
    if (hot) {
      hot.hidden = false;
      hot.href = emTel(d.hotline.num);
      hot.innerHTML = '<div class="em-hot-top">' + ccBadge(d.hotline.cc || 'JP') + '<span>' + esc(d.hotline.name) + ' · ' + esc(d.hotline.hours) + '</span><span class="em-hot-live">TEL</span></div>' +
        '<div class="em-hot-num"><span>' + esc(d.hotline.num) + '</span><small>すぐに電話 <span aria-hidden="true">›</span></small></div>' +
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
        '<span class="en-top"><span class="en-ico" aria-hidden="true">' + (n.icon || '☎️') + '</span><span class="en-lbl">' + esc(n.label) + '</span><span class="en-go">電話</span></span>' +
        '<strong class="en-num">' + esc(n.num) + '</strong>' +
        (n.note ? '<span class="en-note">' + esc(n.note) + '</span>' : '') +
      '</a>';
    }).join('');
    var offices = (c.offices || []).map(function (o) {
      return '<div class="em-office"><div class="em-office-name">' + esc(o.name) + '</div>' + emLinesHtml(o) + '</div>';
    }).join('');
    body.innerHTML =
      '<div class="em-head">' + ccBadge(c.cc) + esc(c.name) + '<small>現地の緊急番号 ' + (c.numbers || []).length + '件</small></div>' +
      '<div class="em-nums">' + nums + '</div>' +
      '<div class="em-emb"><div class="em-emb-t">' + ccBadge('JP') + ' 在外公館</div><div class="em-emb-name">' + esc(c.embassy.name) + '</div>' + emLinesHtml(c.embassy) + '</div>' +
      offices +
      (c.note ? '<p class="em-cnote">' + esc(c.note) + '</p>' : '');
    if (note) note.textContent = '番号出典: ' + d.meta.verifiedLabel + '. ' + d.meta.notice;
  }
  function openEmModal() {
    renderEmergency();
    openModal('#emModal');
  }

  // 🗺️ 旅先イラストマップ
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
      return '<button type="button" class="' + cls + '" style="left:' + p.x + '%;top:' + p.y + '%" data-mpin="' + i + '" aria-label="' + esc(p.name) + ' のピン" aria-pressed="' + (i === S.mapPin ? 'true' : 'false') + '">' +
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
      '<a class="btn primary mc-go" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Googleマップで経路案内 ↗</a>';
  }
  function renderMapModal() {
    var d = S.maps, tabs = $('#mapTabs');
    if (!tabs) return;
    if (!d || !d.cities || !d.cities.length) {
      tabs.innerHTML = '';
      var art0 = $('#mapArt'); if (art0) art0.innerHTML = '';
      var pins0 = $('#mapPins'); if (pins0) pins0.innerHTML = '';
      var card0 = $('#mapCard'); if (card0) card0.innerHTML = '<div class="fx-error"><p class="fx-err-ico" aria-hidden="true">🗺️</p><p><b>イラストマップ情報を読み込めませんでした。</b></p></div>';
      return;
    }
    var city = mapCity(S.mapCity) || d.cities[0];
    S.mapCity = city.key;
    tabs.innerHTML = d.cities.map(function (c) {
      var on = c.key === S.mapCity;
      return '<button type="button" class="maptab' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-mapcity="' + esc(c.key) + '">' + ccBadge(c.cc) + ' ' + esc(c.name) + '</button>';
    }).join('');
    var art = $('#mapArt');
    if (art) art.innerHTML = (window.TABIYO_MAP_ART && window.TABIYO_MAP_ART[city.key]) || '';
    var mn = $('#mapNote'); if (mn && d.meta) mn.textContent = d.meta.notice || '';
    renderMapPins();
    renderMapCard(city);
  }
  function openMapModal() {
    if (S.maps && S.maps.meta) {
      var sub = $('#mapSub'); if (sub) sub.textContent = S.maps.meta.sub || sub.textContent;
    }
    renderMapModal();
    openModal('#mapModal');
  }
  function initTools() {
    if (S.currencies && S.currencies.currencies && S.currencies.currencies.length) {
      var cur = fxCur(S.fxCode) || S.currencies.currencies[0];
      S.fxCode = cur.code; S.fxSide = 'fx'; S.fxVal = String(cur.default || 100);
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

  // ───────── イベント ─────────
  function bind() {
    // カテゴリタブ（既定: ツアー · 体験は別タブ）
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
    // 検索 (デバウンス — リアルタイム入力ではトーストなしで一覧だけ更新)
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
    // 検索完了通知 (エンター・検索ボタンで明示的に検索したときだけ)
    $('#q').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); runSearchNow(); }
    });
    $('#qGo').addEventListener('click', runSearchNow);
    // 0件結果 → 他のカテゴリで見つかった件数ボタンで移動
    var eo = $('#emptyOthers');
    if (eo) eo.addEventListener('click', function (e) {
      var b = e.target.closest('[data-jump-type]'); if (!b) return;
      selectType(b.getAttribute('data-jump-type'));
    });
    // 並び替え
    $('#sort').addEventListener('change', function (e) { S.sort = e.target.value; applyFilters(); });
    // 表示切替
    $all('.seg-btn').forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); }); });
    $('#openCompare').addEventListener('click', function () { setView('compare'); $('#toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    // ボードカード
    $('#boardScroll').addEventListener('click', function (e) {
      var b = e.target.closest('[data-group]'); if (!b) return;
      openGroup(b.getAttribute('data-group'));
    });
    // グリッド (イベントデリゲーション)
    $('#grid').addEventListener('click', function (e) {
      var wb = e.target.closest('[data-act="weather"]');
      if (wb) { e.preventDefault(); e.stopPropagation(); openWeatherForDest(wb.getAttribute('data-dest')); return; }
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
    // 最近見た特価
    $('#recentScroll').addEventListener('click', function (e) {
      var b = e.target.closest('[data-recent]'); if (!b) return;
      openDeal(b.getAttribute('data-recent'));
    });
    $('#recentClear').addEventListener('click', function () { S.recent = []; saveLS(LS_RECENT, S.recent); renderRecent(); });
    // もっと見る + 無限スクロール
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
    // モーダルを閉じる · モーダル内ボタン（グリッド外）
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
        if (sv.closest('#grpRows')) sv.textContent = on ? '♥ 追加済み' : '♡ 比較';
        else if (sv.closest('#dealBody')) sv.textContent = on ? '♥ 比較リストから外す' : '♡ 比較リストに追加';
        return;
      }
      var off = e.target.closest('[data-act="official"]');
      if (off) { var id1 = off.getAttribute('data-id'); if (id1) pushRecent(id1); return; }
      var wbtn = e.target.closest('[data-act="weather"]');
      if (wbtn) { e.preventDefault(); openWeatherForDest(wbtn.getAttribute('data-dest')); return; }
    });
    // ☀️ 現地の天気 — 1行バー(タップ → 世界の天気モーダル) · 地域タブ · 都市選択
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
    // 🧳 持ち物チェックリスト
    var co = $('#checkOpen');
    if (co) co.addEventListener('click', function () { renderChecklist(); openModal('#checkModal'); });
    var cg = $('#checkGroups');
    if (cg) cg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-check]'); if (!b) return;
      toggleCheck(b.getAttribute('data-check'));
    });
    var cr = $('#checkReset');
    if (cr) cr.addEventListener('click', function () {
      S.checked = []; saveLS(LS_CHECK, S.checked); syncCheckUI(); toast('持ち物チェックをリセットしました');
    });
    // ✈️ 旅の必須ツール — ツールバー3種 + モーダル (為替·緊急連絡·イラストマップ)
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
    $('#cmpOpen').addEventListener('click', function () { renderCmpModal(); openModal('#cmpModal'); });
    $('#floatCmp').addEventListener('click', function () { renderCmpModal(); openModal('#cmpModal'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') $all('.modal').forEach(function (m) { if (!m.hidden) closeModal('#' + m.id); });
    });
  }

  // ───────── 起動 ─────────
  function init() {
    bind();
    loadData().then(function () {
      // カウント
      if ($('#heroCount')) $('#heroCount').textContent = num(S.deals.length);
      if ($('#heroHubs')) $('#heroHubs').textContent = num(S.hubs.length);
      var ft = $('#footMeta');
      if (ft && S.meta) ft.textContent = '取得 ' + (S.meta.collectedLabel || '') + ' 時点 · 実測確認の特価 ' + num(S.deals.length) + '件 · 公式特価ハブ ' + num(S.hubs.length) + 'か所 · タイプ別: ' + Object.keys(S.meta.summary.byType).map(function (k) { return k + ' ' + S.meta.summary.byType[k]; }).join(' / ') + ' · ※取得時点の価格です・変動します';
      renderChips(); renderBoard(); renderRental(); renderCompareView(); applyFilters(); syncSavedUI(); syncTypeView();
      initChecklist(); initWeather(); initTools();
      if (S.saved.length) { renderCmpModal(); }
      // PWA
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      }
    }).catch(function (err) {
      console.error('データ読み込み失敗', err);
      var g = $('#grid');
      if (g) g.innerHTML = '<p style="padding:24px;text-align:center">データを読み込めませんでした。しばらくしてからもう一度お試しください。</p>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
