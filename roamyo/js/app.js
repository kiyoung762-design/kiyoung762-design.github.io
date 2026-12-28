/* RoamYO — app.js (Daonsoft · Australia) */
(function () {
  'use strict';

  /* 📢 AdMob slot note — no ads are shown on the web (enabled:false).
     Used only by the Google Play app wrapper for a single bottom banner slot. */
  var AD_CONFIG = {
    enabled: false,
    publisherId: 'pub-7932532790006409',
    nativeOnly: true
  };

  var MAX_CMP = 4;
  var PAGE = 24;
  var LS_SAVED = 'roamyo.saved.v1';
  var LS_RECENT = 'roamyo.recent.v1';
  var LS_CHECK = 'roamyo.checklist.v1';
  var LS_WCITY = 'roamyo.wcity.v1';
  var LS_WUNIT = 'roamyo.wunit.v1';

  /* ☀️ World weather cities (Open-Meteo · free · no API key · Australia edition · °C default · Sydney default) */
  var WEATHER_CITIES = [
    { key: 'sydney', name: 'Sydney', country: 'Australia', flag: '🇦🇺', lat: -33.8688, lon: 151.2093, aliases: ['sydney', 'nsw', 'new south wales'] },
    { key: 'melbourne', name: 'Melbourne', country: 'Australia', flag: '🇦🇺', lat: -37.8136, lon: 144.9631, aliases: ['melbourne', 'victoria'] },
    { key: 'brisbane', name: 'Brisbane', country: 'Australia', flag: '🇦🇺', lat: -27.4698, lon: 153.0251, aliases: ['brisbane', 'queensland'] },
    { key: 'gold-coast', name: 'Gold Coast', country: 'Australia', flag: '🇦🇺', lat: -28.0167, lon: 153.4, aliases: ['gold coast', 'surfers paradise'] },
    { key: 'cairns', name: 'Cairns', country: 'Australia', flag: '🇦🇺', lat: -16.9186, lon: 145.7781, aliases: ['cairns'] },
    { key: 'perth', name: 'Perth', country: 'Australia', flag: '🇦🇺', lat: -31.9505, lon: 115.8605, aliases: ['perth', 'western australia'] },
    { key: 'adelaide', name: 'Adelaide', country: 'Australia', flag: '🇦🇺', lat: -34.9285, lon: 138.6007, aliases: ['adelaide', 'south australia'] },
    { key: 'hobart', name: 'Hobart', country: 'Australia', flag: '🇦🇺', lat: -42.8821, lon: 147.3272, aliases: ['hobart', 'tasmania'] },
    { key: 'darwin', name: 'Darwin', country: 'Australia', flag: '🇦🇺', lat: -12.4634, lon: 130.8456, aliases: ['darwin', 'northern territory'] },
    { key: 'canberra', name: 'Canberra', country: 'Australia', flag: '🇦🇺', lat: -35.2809, lon: 149.13, aliases: ['canberra', 'act'] },
    { key: 'newcastle', name: 'Newcastle', country: 'Australia', flag: '🇦🇺', lat: -32.9283, lon: 151.7817, aliases: ['newcastle'] },
    { key: 'sunshine-coast', name: 'Sunshine Coast', country: 'Australia', flag: '🇦🇺', lat: -26.65, lon: 153.0667, aliases: ['sunshine coast', 'maroochydore', 'noosa'] },
    { key: 'townsville', name: 'Townsville', country: 'Australia', flag: '🇦🇺', lat: -19.259, lon: 146.8169, aliases: ['townsville'] },
    { key: 'uluru', name: 'Uluru', country: 'Australia', flag: '🇦🇺', lat: -25.2406, lon: 130.9889, aliases: ['uluru', 'ayers rock', 'yulara', 'red centre'] },
    { key: 'launceston', name: 'Launceston', country: 'Australia', flag: '🇦🇺', lat: -41.4332, lon: 147.1441, aliases: ['launceston'] },
    { key: 'byron-bay', name: 'Byron Bay', country: 'Australia', flag: '🇦🇺', lat: -28.6474, lon: 153.602, aliases: ['byron bay', 'ballina', 'byron'] },
    { key: 'port-douglas', name: 'Port Douglas', country: 'Australia', flag: '🇦🇺', lat: -16.4836, lon: 145.4652, aliases: ['port douglas'] },
    { key: 'broome', name: 'Broome', country: 'Australia', flag: '🇦🇺', lat: -17.9614, lon: 122.2359, aliases: ['broome', 'kimberley'] },
    { key: 'hamilton-island', name: 'Hamilton Island', country: 'Australia', flag: '🇦🇺', lat: -20.352, lon: 148.953, aliases: ['hamilton island', 'whitsundays', 'whitsunday'] },
    { key: 'margaret-river', name: 'Margaret River', country: 'Australia', flag: '🇦🇺', lat: -33.95, lon: 115.075, aliases: ['margaret river', 'busselton'] },
    { key: 'airlie-beach', name: 'Airlie Beach', country: 'Australia', flag: '🇦🇺', lat: -20.2685, lon: 148.7187, aliases: ['airlie beach'] },
    { key: 'alice-springs', name: 'Alice Springs', country: 'Australia', flag: '🇦🇺', lat: -23.698, lon: 133.8807, aliases: ['alice springs'] },
    { key: 'auckland', name: 'Auckland', country: 'New Zealand', flag: '🇳🇿', lat: -36.8485, lon: 174.7633, aliases: ['auckland', 'new zealand'] },
    { key: 'wellington', name: 'Wellington', country: 'New Zealand', flag: '🇳🇿', lat: -41.2865, lon: 174.7762, aliases: ['wellington'] },
    { key: 'christchurch', name: 'Christchurch', country: 'New Zealand', flag: '🇳🇿', lat: -43.5321, lon: 172.6362, aliases: ['christchurch'] },
    { key: 'queenstown', name: 'Queenstown', country: 'New Zealand', flag: '🇳🇿', lat: -45.0312, lon: 168.6626, aliases: ['queenstown'] },
    { key: 'dunedin', name: 'Dunedin', country: 'New Zealand', flag: '🇳🇿', lat: -45.8788, lon: 170.5028, aliases: ['dunedin'] },
    { key: 'rotorua', name: 'Rotorua', country: 'New Zealand', flag: '🇳🇿', lat: -38.1368, lon: 176.2497, aliases: ['rotorua'] },
    { key: 'nadi', name: 'Nadi', country: 'Fiji', flag: '🇫🇯', lat: -17.7765, lon: 177.4356, aliases: ['nadi', 'fiji', 'denarau'] },
    { key: 'suva', name: 'Suva', country: 'Fiji', flag: '🇫🇯', lat: -18.1416, lon: 178.4419, aliases: ['suva'] },
    { key: 'port-vila', name: 'Port Vila', country: 'Vanuatu', flag: '🇻🇺', lat: -17.7333, lon: 168.3273, aliases: ['port vila', 'vanuatu'] },
    { key: 'rarotonga', name: 'Rarotonga', country: 'Cook Islands', flag: '🇨🇰', lat: -21.2367, lon: -159.7777, aliases: ['rarotonga', 'cook islands', 'aitutaki'] },
    { key: 'papeete', name: 'Papeete', country: 'French Polynesia', flag: '🇵🇫', lat: -17.5373, lon: -149.5665, aliases: ['papeete', 'tahiti', 'bora bora', 'french polynesia'] },
    { key: 'noumea', name: 'Nouméa', country: 'New Caledonia', flag: '🇳🇨', lat: -22.2758, lon: 166.458, aliases: ['noumea', 'nouméa', 'new caledonia'] },
    { key: 'apia', name: 'Apia', country: 'Samoa', flag: '🇼🇸', lat: -13.8507, lon: -171.7513, aliases: ['apia', 'samoa'] },
    { key: 'bali', name: 'Bali', country: 'Indonesia', flag: '🇮🇩', lat: -8.6705, lon: 115.2126, aliases: ['bali', 'ubud', 'seminyak', 'denpasar', 'canggu', 'nusa dua', 'kuta', 'legian', 'sanur', 'jimbaran'] },
    { key: 'jakarta', name: 'Jakarta', country: 'Indonesia', flag: '🇮🇩', lat: -6.2088, lon: 106.8456, aliases: ['jakarta'] },
    { key: 'tokyo', name: 'Tokyo', country: 'Japan', flag: '🇯🇵', lat: 35.6762, lon: 139.6503, aliases: ['tokyo', 'narita', 'haneda'] },
    { key: 'osaka', name: 'Osaka', country: 'Japan', flag: '🇯🇵', lat: 34.6937, lon: 135.5023, aliases: ['osaka', 'kansai', 'kyoto'] },
    { key: 'kyoto', name: 'Kyoto', country: 'Japan', flag: '🇯🇵', lat: 35.0116, lon: 135.7681, aliases: ['kyoto'] },
    { key: 'seoul', name: 'Seoul', country: 'South Korea', flag: '🇰🇷', lat: 37.5665, lon: 126.978, aliases: ['seoul', 'korea', 'incheon'] },
    { key: 'busan', name: 'Busan', country: 'South Korea', flag: '🇰🇷', lat: 35.1796, lon: 129.0756, aliases: ['busan'] },
    { key: 'jeju', name: 'Jeju', country: 'South Korea', flag: '🇰🇷', lat: 33.4996, lon: 126.5312, aliases: ['jeju'] },
    { key: 'bangkok', name: 'Bangkok', country: 'Thailand', flag: '🇹🇭', lat: 13.7563, lon: 100.5018, aliases: ['bangkok', 'thailand'] },
    { key: 'phuket', name: 'Phuket', country: 'Thailand', flag: '🇹🇭', lat: 7.8804, lon: 98.3923, aliases: ['phuket'] },
    { key: 'chiang-mai', name: 'Chiang Mai', country: 'Thailand', flag: '🇹🇭', lat: 18.7883, lon: 98.9853, aliases: ['chiang mai'] },
    { key: 'krabi', name: 'Krabi', country: 'Thailand', flag: '🇹🇭', lat: 8.0863, lon: 98.9063, aliases: ['krabi', 'koh samui', 'samui'] },
    { key: 'ho-chi-minh-city', name: 'Ho Chi Minh City', country: 'Vietnam', flag: '🇻🇳', lat: 10.8231, lon: 106.6297, aliases: ['ho chi minh', 'saigon', 'hcmc', 'vietnam'] },
    { key: 'hanoi', name: 'Hanoi', country: 'Vietnam', flag: '🇻🇳', lat: 21.0278, lon: 105.8342, aliases: ['hanoi'] },
    { key: 'da-nang', name: 'Da Nang', country: 'Vietnam', flag: '🇻🇳', lat: 16.0544, lon: 108.2022, aliases: ['da nang', 'danang', 'hoi an'] },
    { key: 'phnom-penh', name: 'Phnom Penh', country: 'Cambodia', flag: '🇰🇭', lat: 11.5564, lon: 104.9282, aliases: ['phnom penh', 'cambodia', 'siem reap'] },
    { key: 'singapore', name: 'Singapore', country: 'Singapore', flag: '🇸🇬', lat: 1.3521, lon: 103.8198, aliases: ['singapore'] },
    { key: 'kuala-lumpur', name: 'Kuala Lumpur', country: 'Malaysia', flag: '🇲🇾', lat: 3.139, lon: 101.6869, aliases: ['kuala lumpur', 'malaysia', 'kl'] },
    { key: 'penang', name: 'Penang', country: 'Malaysia', flag: '🇲🇾', lat: 5.4141, lon: 100.3288, aliases: ['penang'] },
    { key: 'hong-kong', name: 'Hong Kong', country: 'Hong Kong', flag: '🇭🇰', lat: 22.3193, lon: 114.1694, aliases: ['hong kong'] },
    { key: 'taipei', name: 'Taipei', country: 'Taiwan', flag: '🇹🇼', lat: 25.033, lon: 121.5654, aliases: ['taipei', 'taiwan'] },
    { key: 'manila', name: 'Manila', country: 'Philippines', flag: '🇵🇭', lat: 14.5995, lon: 120.9842, aliases: ['manila', 'philippines'] },
    { key: 'cebu', name: 'Cebu', country: 'Philippines', flag: '🇵🇭', lat: 10.3157, lon: 123.8854, aliases: ['cebu'] },
    { key: 'delhi', name: 'Delhi', country: 'India', flag: '🇮🇳', lat: 28.6139, lon: 77.209, aliases: ['delhi', 'new delhi', 'india'] },
    { key: 'mumbai', name: 'Mumbai', country: 'India', flag: '🇮🇳', lat: 19.076, lon: 72.8777, aliases: ['mumbai', 'bombay'] },
    { key: 'colombo', name: 'Colombo', country: 'Sri Lanka', flag: '🇱🇰', lat: 6.9271, lon: 79.8612, aliases: ['colombo', 'sri lanka'] },
    { key: 'kathmandu', name: 'Kathmandu', country: 'Nepal', flag: '🇳🇵', lat: 27.7172, lon: 85.324, aliases: ['kathmandu', 'nepal'] },
    { key: 'maldives', name: 'Maldives', country: 'Maldives', flag: '🇲🇻', lat: 4.1755, lon: 73.5093, aliases: ['maldives', 'male', 'malé'] },
    { key: 'beijing', name: 'Beijing', country: 'China', flag: '🇨🇳', lat: 39.9042, lon: 116.4074, aliases: ['beijing', 'china'] },
    { key: 'shanghai', name: 'Shanghai', country: 'China', flag: '🇨🇳', lat: 31.2304, lon: 121.4737, aliases: ['shanghai'] },
    { key: 'chengdu', name: 'Chengdu', country: 'China', flag: '🇨🇳', lat: 30.5728, lon: 104.0668, aliases: ['chengdu'] },
    { key: 'xian', name: 'Xi\'an', country: 'China', flag: '🇨🇳', lat: 34.3416, lon: 108.9398, aliases: ['xi\'an', 'xian'] },
    { key: 'guangzhou', name: 'Guangzhou', country: 'China', flag: '🇨🇳', lat: 23.1291, lon: 113.2644, aliases: ['guangzhou', 'shenzhen'] },
    { key: 'london', name: 'London', country: 'United Kingdom', flag: '🇬🇧', lat: 51.5074, lon: -0.1278, aliases: ['london', 'heathrow', 'gatwick', 'uk', 'united kingdom', 'england'] },
    { key: 'paris', name: 'Paris', country: 'France', flag: '🇫🇷', lat: 48.8566, lon: 2.3522, aliases: ['paris', 'france'] },
    { key: 'rome', name: 'Rome', country: 'Italy', flag: '🇮🇹', lat: 41.9028, lon: 12.4964, aliases: ['rome', 'roma', 'italy'] },
    { key: 'milan', name: 'Milan', country: 'Italy', flag: '🇮🇹', lat: 45.4642, lon: 9.19, aliases: ['milan', 'milano'] },
    { key: 'venice', name: 'Venice', country: 'Italy', flag: '🇮🇹', lat: 45.4408, lon: 12.3155, aliases: ['venice', 'venezia'] },
    { key: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', flag: '🇳🇱', lat: 52.3676, lon: 4.9041, aliases: ['amsterdam', 'netherlands'] },
    { key: 'barcelona', name: 'Barcelona', country: 'Spain', flag: '🇪🇸', lat: 41.3874, lon: 2.1686, aliases: ['barcelona', 'spain'] },
    { key: 'madrid', name: 'Madrid', country: 'Spain', flag: '🇪🇸', lat: 40.4168, lon: -3.7038, aliases: ['madrid'] },
    { key: 'dublin', name: 'Dublin', country: 'Ireland', flag: '🇮🇪', lat: 53.3498, lon: -6.2603, aliases: ['dublin', 'ireland'] },
    { key: 'athens', name: 'Athens', country: 'Greece', flag: '🇬🇷', lat: 37.9838, lon: 23.7275, aliases: ['athens', 'greece'] },
    { key: 'santorini', name: 'Santorini', country: 'Greece', flag: '🇬🇷', lat: 36.3932, lon: 25.4615, aliases: ['santorini', 'mykonos', 'crete'] },
    { key: 'istanbul', name: 'Istanbul', country: 'Turkey', flag: '🇹🇷', lat: 41.0082, lon: 28.9784, aliases: ['istanbul', 'turkey', 'türkiye'] },
    { key: 'antalya', name: 'Antalya', country: 'Turkey', flag: '🇹🇷', lat: 36.8969, lon: 30.7133, aliases: ['antalya', 'bodrum'] },
    { key: 'berlin', name: 'Berlin', country: 'Germany', flag: '🇩🇪', lat: 52.52, lon: 13.405, aliases: ['berlin', 'germany'] },
    { key: 'munich', name: 'Munich', country: 'Germany', flag: '🇩🇪', lat: 48.1351, lon: 11.582, aliases: ['munich', 'frankfurt'] },
    { key: 'prague', name: 'Prague', country: 'Czechia', flag: '🇨🇿', lat: 50.0755, lon: 14.4378, aliases: ['prague', 'czechia'] },
    { key: 'vienna', name: 'Vienna', country: 'Austria', flag: '🇦🇹', lat: 48.2082, lon: 16.3738, aliases: ['vienna', 'austria'] },
    { key: 'budapest', name: 'Budapest', country: 'Hungary', flag: '🇭🇺', lat: 47.4979, lon: 19.0402, aliases: ['budapest', 'hungary'] },
    { key: 'zurich', name: 'Zurich', country: 'Switzerland', flag: '🇨🇭', lat: 47.3769, lon: 8.5417, aliases: ['zurich', 'switzerland', 'geneva'] },
    { key: 'lisbon', name: 'Lisbon', country: 'Portugal', flag: '🇵🇹', lat: 38.7223, lon: -9.1393, aliases: ['lisbon', 'portugal'] },
    { key: 'porto', name: 'Porto', country: 'Portugal', flag: '🇵🇹', lat: 41.1579, lon: -8.6291, aliases: ['porto'] },
    { key: 'reykjavik', name: 'Reykjavik', country: 'Iceland', flag: '🇮🇸', lat: 64.1466, lon: -21.9426, aliases: ['reykjavik', 'iceland'] },
    { key: 'copenhagen', name: 'Copenhagen', country: 'Denmark', flag: '🇩🇰', lat: 55.6761, lon: 12.5683, aliases: ['copenhagen', 'denmark'] },
    { key: 'stockholm', name: 'Stockholm', country: 'Sweden', flag: '🇸🇪', lat: 59.3293, lon: 18.0686, aliases: ['stockholm', 'sweden'] },
    { key: 'oslo', name: 'Oslo', country: 'Norway', flag: '🇳🇴', lat: 59.9139, lon: 10.7522, aliases: ['oslo', 'norway'] },
    { key: 'helsinki', name: 'Helsinki', country: 'Finland', flag: '🇫🇮', lat: 60.1699, lon: 24.9384, aliases: ['helsinki', 'finland'] },
    { key: 'dubrovnik', name: 'Dubrovnik', country: 'Croatia', flag: '🇭🇷', lat: 42.6507, lon: 18.0944, aliases: ['dubrovnik', 'croatia', 'split'] },
    { key: 'edinburgh', name: 'Edinburgh', country: 'United Kingdom', flag: '🇬🇧', lat: 55.9533, lon: -3.1883, aliases: ['edinburgh', 'scotland'] },
    { key: 'brussels', name: 'Brussels', country: 'Belgium', flag: '🇧🇪', lat: 50.8503, lon: 4.3517, aliases: ['brussels', 'belgium'] },
    { key: 'new-york', name: 'New York', country: 'United States', flag: '🇺🇸', lat: 40.7128, lon: -74.006, aliases: ['nyc', 'new york city', 'new york', 'usa', 'united states'] },
    { key: 'los-angeles', name: 'Los Angeles', country: 'United States', flag: '🇺🇸', lat: 34.0522, lon: -118.2437, aliases: ['los angeles', 'la', 'l.a.'] },
    { key: 'san-francisco', name: 'San Francisco', country: 'United States', flag: '🇺🇸', lat: 37.7749, lon: -122.4194, aliases: ['san francisco', 'sfo'] },
    { key: 'las-vegas', name: 'Las Vegas', country: 'United States', flag: '🇺🇸', lat: 36.1699, lon: -115.1398, aliases: ['las vegas', 'vegas'] },
    { key: 'honolulu', name: 'Honolulu', country: 'United States', flag: '🇺🇸', lat: 21.3069, lon: -157.8583, aliases: ['honolulu', 'hawaii', 'oahu', 'maui'] },
    { key: 'miami', name: 'Miami', country: 'United States', flag: '🇺🇸', lat: 25.7617, lon: -80.1918, aliases: ['miami', 'florida'] },
    { key: 'orlando', name: 'Orlando', country: 'United States', flag: '🇺🇸', lat: 28.5383, lon: -81.3792, aliases: ['orlando', 'disney'] },
    { key: 'chicago', name: 'Chicago', country: 'United States', flag: '🇺🇸', lat: 41.8781, lon: -87.6298, aliases: ['chicago'] },
    { key: 'dallas', name: 'Dallas', country: 'United States', flag: '🇺🇸', lat: 32.7767, lon: -96.797, aliases: ['dallas', 'texas'] },
    { key: 'seattle', name: 'Seattle', country: 'United States', flag: '🇺🇸', lat: 47.6062, lon: -122.3321, aliases: ['seattle'] },
    { key: 'vancouver', name: 'Vancouver', country: 'Canada', flag: '🇨🇦', lat: 49.2827, lon: -123.1207, aliases: ['vancouver'] },
    { key: 'toronto', name: 'Toronto', country: 'Canada', flag: '🇨🇦', lat: 43.6532, lon: -79.3832, aliases: ['toronto', 'canada'] },
    { key: 'cancun', name: 'Cancún', country: 'Mexico', flag: '🇲🇽', lat: 21.1619, lon: -86.8515, aliases: ['cancun', 'mexico', 'riviera maya'] },
    { key: 'rio-de-janeiro', name: 'Rio de Janeiro', country: 'Brazil', flag: '🇧🇷', lat: -22.9068, lon: -43.1729, aliases: ['rio de janeiro', 'rio', 'brazil'] },
    { key: 'buenos-aires', name: 'Buenos Aires', country: 'Argentina', flag: '🇦🇷', lat: -34.6037, lon: -58.3816, aliases: ['buenos aires', 'argentina'] },
    { key: 'lima', name: 'Lima', country: 'Peru', flag: '🇵🇪', lat: -12.0464, lon: -77.0428, aliases: ['lima', 'peru', 'machu picchu'] },
    { key: 'dubai', name: 'Dubai', country: 'United Arab Emirates', flag: '🇦🇪', lat: 25.2048, lon: 55.2708, aliases: ['dubai', 'uae'] },
    { key: 'abu-dhabi', name: 'Abu Dhabi', country: 'United Arab Emirates', flag: '🇦🇪', lat: 24.4539, lon: 54.3773, aliases: ['abu dhabi'] },
    { key: 'doha', name: 'Doha', country: 'Qatar', flag: '🇶🇦', lat: 25.2854, lon: 51.531, aliases: ['doha', 'qatar'] },
    { key: 'cape-town', name: 'Cape Town', country: 'South Africa', flag: '🇿🇦', lat: -33.9249, lon: 18.4241, aliases: ['cape town', 'south africa'] },
    { key: 'johannesburg', name: 'Johannesburg', country: 'South Africa', flag: '🇿🇦', lat: -26.2041, lon: 28.0473, aliases: ['johannesburg', 'joburg'] },
    { key: 'cairo', name: 'Cairo', country: 'Egypt', flag: '🇪🇬', lat: 30.0444, lon: 31.2357, aliases: ['cairo', 'egypt'] },
    { key: 'marrakech', name: 'Marrakech', country: 'Morocco', flag: '🇲🇦', lat: 31.6295, lon: -7.9811, aliases: ['marrakech', 'marrakesh', 'morocco'] },
    { key: 'mauritius', name: 'Mauritius', country: 'Mauritius', flag: '🇲🇺', lat: -20.1609, lon: 57.5012, aliases: ['mauritius', 'port louis'] },
    { key: 'nairobi', name: 'Nairobi', country: 'Kenya', flag: '🇰🇪', lat: -1.2921, lon: 36.8219, aliases: ['nairobi', 'kenya', 'safari'] }
  ];

  /* ☀️ Region tabs (Australia edition · grouped for quick scanning) */
  var WEATHER_REGIONS = [
    { key: 'all', label: 'All', emoji: '🌏', countries: null },
    { key: 'australia', label: 'Australia', emoji: '🇦🇺', countries: ['Australia'] },
    { key: 'nz-pacific', label: 'NZ & Pacific', emoji: '🌺', countries: ['New Zealand', 'Fiji', 'Vanuatu', 'Cook Islands', 'French Polynesia', 'New Caledonia', 'Samoa'] },
    { key: 'asia', label: 'Asia', emoji: '🏮', countries: ['Indonesia', 'Japan', 'South Korea', 'Thailand', 'Vietnam', 'Cambodia', 'Singapore', 'Malaysia', 'Hong Kong', 'Taiwan', 'Philippines', 'India', 'Sri Lanka', 'Nepal', 'Maldives', 'China'] },
    { key: 'europe', label: 'Europe', emoji: '🏰', countries: ['United Kingdom', 'Ireland', 'France', 'Italy', 'Netherlands', 'Spain', 'Greece', 'Turkey', 'Germany', 'Czechia', 'Austria', 'Hungary', 'Switzerland', 'Portugal', 'Iceland', 'Denmark', 'Sweden', 'Norway', 'Finland', 'Croatia', 'Belgium'] },
    { key: 'americas', label: 'Americas', emoji: '🗽', countries: ['United States', 'Canada', 'Mexico', 'Brazil', 'Argentina', 'Peru'] },
    { key: 'middleeast-africa', label: 'Middle East & Africa', emoji: '🦁', countries: ['United Arab Emirates', 'Qatar', 'South Africa', 'Egypt', 'Morocco', 'Mauritius', 'Kenya'] }
  ];

  var TYPE_META = {
    all: { label: 'All', emoji: '✨' },
    package: { label: 'Packages', emoji: '🧳' },
    flight: { label: 'Flights', emoji: '✈️' },
    hotel: { label: 'Hotels', emoji: '🏨' },
    cruise: { label: 'Cruises', emoji: '🚢' },
    rental: { label: 'Car Hire', emoji: '🚗' },
    tour: { label: 'Tours', emoji: '🎫' }
  };
  /* Six category tabs — Packages is the default */
  var TYPE_TABS = ['package', 'flight', 'hotel', 'cruise', 'rental', 'tour'];
  var SINGULAR = { package: 'Package', flight: 'Flight', hotel: 'Hotel', cruise: 'Cruise', rental: 'Car', tour: 'Tour' };
  var REGIONS = [
    { key: 'all', label: 'All', emoji: '' },
    { key: 'australia', label: 'Australia', emoji: '🇦🇺' },
    { key: 'pacific', label: 'NZ & Pacific', emoji: '🌺' },
    { key: 'asia', label: 'Asia', emoji: '🏮' },
    { key: 'europe', label: 'Europe', emoji: '🏰' },
    { key: 'northamerica', label: 'USA & Canada', emoji: '🗽' },
    { key: 'southamerica', label: 'Latin America', emoji: '🌎' },
    { key: 'middleeast', label: 'Middle East', emoji: '🕌' },
    { key: 'africa', label: 'Africa', emoji: '🦁' }
  ];
  var BUDGETS = [
    { v: 0, label: 'Any budget' },
    { v: 500, label: 'Under A$500' },
    { v: 1000, label: 'Under A$1,000' },
    { v: 2000, label: 'Under A$2,000' },
    { v: 5000, label: 'Under A$5,000' },
    { v: 10000, label: 'Under A$10,000' }
  ];
  var REGION_EMOJI = { australia: '🇦🇺', pacific: '🌺', asia: '🏮', europe: '🏰', northamerica: '🗽', southamerica: '🌎', middleeast: '🕌', africa: '🦁', cruise: '🚢' };
  var HUB_REGION_ORDER = ['all', 'flight', 'hotel', 'package', 'cruise', 'car', 'tour'];
  var HUB_REGION_LABEL = {
    all: 'Top Deal Sites', flight: 'Flights', hotel: 'Hotels & Stays', package: 'Holiday Packages',
    cruise: 'Cruises', car: 'Car Hire', tour: 'Tours, Attractions & Travel'
  };
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  var S = {
    deals: [], byId: {}, groups: {}, hubs: [], meta: null, rental: null, checklist: null,
    type: 'package', region: 'all', budget: 0, sort: 'rec', q: '',
    view: 'list', shown: PAGE,
    saved: [], recent: [], filtered: [],
    checked: [], weatherCity: null, wcache: {}, wseq: 0, wRegion: 'all', wErr: false, wUnit: 'C',
    currencies: null, emergency: null, maps: null,
    fx: null, fxCode: 'USD', fxSide: 'fx', fxVal: '100', fxLoading: false, fxErr: false,
    emKey: 'australia', mapCity: null, mapPin: 0
  };

  // ───────── Utilities ─────────
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function num(n) { return Number(n || 0).toLocaleString('en-AU'); }
  function money(n) {
    n = Number(n || 0);
    if (Math.abs(n - Math.round(n)) < 0.005) return 'A$' + num(Math.round(n));
    return 'A$' + n.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function usd(n) { return money(n); }
  function man(n) { return money(n); }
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
    // '2026-12-28T09:30:37+09:00' → 'Dec 28, 09:30'
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || '');
    if (!m) return '';
    return Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ', ' + m[4] + ':' + m[5];
  }
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 1900);
  }
  /* Search toast — only when the user explicitly searches (Enter or Go button) */
  var searchToastTimer = null;
  var searchTmr = null;
  function showSearchToast(q, n, alt) {
    var t = $('#searchToast');
    if (!t) return;
    t.textContent = alt ? alt
      : (n > 0
        ? '✅ Found ' + n.toLocaleString('en-AU') + ' results for "' + q + '"'
        : 'No results for "' + q + '"');
    t.classList.remove('on');
    void t.offsetWidth;
    t.classList.add('on');
    clearTimeout(searchToastTimer);
    searchToastTimer = setTimeout(function () { t.classList.remove('on'); }, 2500);
  }

  // ───────── Load data ─────────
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
      // Groups (type + dest)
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
      var wu = loadLS(LS_WUNIT, 'C');
      S.wUnit = (wu === 'F') ? 'F' : 'C';
    });
  }

  // ───────── Filter chips ─────────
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

  // ───────── Board (top lowest-price summary) ─────────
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
  var TYPE_ORDER = { package: 0, flight: 1, hotel: 2, tour: 3, cruise: 4 };

  function renderBoard() {
    var tm = TYPE_META[S.type] || TYPE_META.package;
    var titleEl = $('#boardTitle');
    if (titleEl) titleEl.innerHTML = '<span class="h2-ico">' + tm.emoji + '</span> ' + tm.label + ' · Lowest price';
    var gl = groupList().filter(function (g) { return S.type === 'all' || g.type === S.type; });
    gl.sort(function (a, b) { return (b.saving - a.saving) || (a.lo - b.lo); });
    var pick = gl.slice(0, 8);
    var box = $('#boardScroll');
    box.innerHTML = pick.map(function (g) {
      var first = g.arr[0];
      return '<button type="button" class="bcard" data-group="' + esc(g.key) + '">' +
        '<span class="bt">' + esc(TYPE_META[g.type].emoji + ' ' + TYPE_META[g.type].label) + '</span>' +
        '<span class="bd"><span class="fl" aria-hidden="true">' + flag(first) + '</span>' + esc(g.dest) + '</span>' +
        '<span class="bp"><span class="trophy" aria-hidden="true">🏆</span>from ' + usd(g.lo) + '</span>' +
        '<span class="bm">' + g.arr.length + ' places compared</span>' +
        '<span class="bs">Save up to ' + man(g.saving) + '</span>' +
        '</button>';
    }).join('') || '<p class="board-empty">' + esc(tm.label) + ' price comparisons are coming soon.</p>';
    var gc = $('#cmpGroupCount'); if (gc) gc.textContent = gl.length + ' groups';
  }

  // ───────── Cars (International Driving Permit + official rental hubs) ─────────
  function renderRental() {
    var box = $('#rentalView'); if (!box) return;
    var r = S.rental;
    if (!r) { box.innerHTML = '<p class="board-empty">Could not load car hire info. Please try again shortly.</p>'; return; }
    var d = r.idp || {};
    var hubs = r.hubs || [];
    var docs = (d.docs || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var where = (d.where || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var notes = (d.notes || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    box.innerHTML =
      '<div class="sec-head"><h2><span class="h2-ico">🚗</span> Car Hire</h2><span class="count">' + esc((r.meta && r.meta.verifiedLabel) || '') + '</span></div>' +
      '<p class="sec-sub">Need wheels overseas? Get an International Driving Permit and book through official car hire sites. <span class="muted">※ Check prices on each official site</span></p>' +
      '<article class="idp-card">' +
        '<div class="idp-top"><span class="idp-ico" aria-hidden="true">🪪</span><div><h3 class="idp-title">' + esc(d.title || 'International Driving Permit (IDP)') + '</h3><p class="idp-src">Source: ' + esc(d.source || '') + '</p></div></div>' +
        '<div class="idp-facts">' +
          '<div class="idp-fact"><span>Fee</span><b>' + esc(d.fee || '') + '</b></div>' +
          '<div class="idp-fact"><span>Valid for</span><b>' + esc(d.validity || '') + '</b></div>' +
          '<div class="idp-fact wide"><span>Photo</span><b>' + esc(d.photo || '') + '</b></div>' +
        '</div>' +
        '<div class="idp-block"><h4>📋 What you need</h4><ul class="idp-list">' + docs + '</ul></div>' +
        '<div class="idp-block"><h4>📍 Where to get it</h4><ul class="idp-list">' + where + '</ul></div>' +
        '<div class="idp-block warn"><h4>⚠️ Good to know</h4><ul class="idp-list">' + notes + '</ul></div>' +
        '<div class="idp-actions">' +
          '<a class="btn primary" href="' + esc(d.sourceUrl) + '" target="_blank" rel="noopener nofollow">See the official AAA guide ↗</a>' +
          '<a class="btn gold" href="https://www.internationaldrivingpermitsonline.com.au/" target="_blank" rel="noopener nofollow">🌐 Apply online — AAA IDP ↗</a>' +
        '</div>' +
      '</article>' +
      '<div class="sec-head rental-head"><h2><span class="h2-ico">🔎</span> Official Car Hire Sites</h2><span class="count">' + hubs.length + ' places</span></div>' +
      '<div class="rental-hubs">' + hubs.map(function (h) {
        return '<a class="rental-hub" href="' + esc(h.url) + '" target="_blank" rel="noopener nofollow">' +
          '<span class="rh-top"><b class="rh-name">' + esc(h.name) + '</b><span class="rh-tag">' + esc(h.tag || '') + '</span></span>' +
          '<span class="rh-desc">' + esc(h.desc || '') + '</span>' +
          '<span class="rh-go">Check official site ↗</span>' +
        '</a>';
      }).join('') + '</div>' +
      '<p class="rental-note">' + esc((r.meta && r.meta.notice) || '') + '</p>';
  }

  // ───────── 🧳 Packing checklist (saved in localStorage) ─────────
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
    var cp = S.checklist; if (!cp) { box.innerHTML = '<p class="board-empty">Could not load the packing list.</p>'; return; }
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
    if (cc) cc.textContent = done + ' / ' + total + (total > 0 && done === total ? ' — all packed! 🎉' : ' packed');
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

  // ───────── ☀️ Live local weather (Open-Meteo · no API key · honest error state, never fake numbers) ─────────
  function wmoInfo(code) {
    code = Number(code);
    if (code === 0) return { e: '☀️', t: 'Clear' };
    if (code === 1) return { e: '🌤️', t: 'Mostly clear' };
    if (code === 2) return { e: '⛅', t: 'Partly cloudy' };
    if (code === 3) return { e: '☁️', t: 'Overcast' };
    if (code === 45 || code === 48) return { e: '🌫️', t: 'Fog' };
    if (code >= 51 && code <= 57) return { e: '🌦️', t: 'Drizzle' };
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { e: '🌧️', t: 'Rain' };
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { e: '🌨️', t: 'Snow' };
    if (code >= 95) return { e: '⛈️', t: 'Thunderstorm' };
    return { e: '🌡️', t: 'Weather' };
  }
  function outfitAdvice(f, pop) {
    var s;
    if (f >= 82) s = 'T-shirt, shorts and one light layer is enough';
    else if (f >= 73) s = 'T-shirts and linen — light and breathable';
    else if (f >= 64) s = 'Light long sleeves or a cardigan';
    else if (f >= 54) s = 'Bring a jacket or cardigan';
    else if (f >= 41) s = 'A coat or heavy jacket is a must';
    else s = 'Bundle up: parka, scarf and gloves';
    if (pop >= 50) s += ' · Pack an umbrella';
    return s;
  }
  function findWeatherCity(dest) {
    var d = String(dest || '').trim().toLowerCase();
    if (!d) return null;
    var i, c;
    for (i = 0; i < WEATHER_CITIES.length; i++) {
      c = WEATHER_CITIES[i];
      if (c.name.toLowerCase() === d) return c;
      if (c.aliases && c.aliases.indexOf(d) >= 0) return c;
    }
    for (i = 0; i < WEATHER_CITIES.length; i++) {
      c = WEATHER_CITIES[i];
      if (d.indexOf(c.name.toLowerCase()) >= 0) return c;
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
  function outfitKey(f, pop) {
    var k = f >= 73 ? 'T-shirt' : f >= 64 ? 'Cardigan' : f >= 54 ? 'Jacket' : f >= 41 ? 'Coat' : 'Parka';
    if (pop >= 50) k += '·Umbrella';
    return k;
  }
  function cToF(c) { return c * 9 / 5 + 32; }
  function fToC(f) { return (f - 32) * 5 / 9; }
  function tempPair(f) {
    // returns {main, other} strings honoring S.wUnit (°C default)
    var c = fToC(f);
    if (S.wUnit === 'C') return { main: Math.round(c) + '°C', other: Math.round(f) + '°F' };
    return { main: Math.round(f) + '°F', other: Math.round(c) + '°C' };
  }
  var W_MORE_DEFAULT = 'World weather <span aria-hidden="true">▾</span>';
  function setWeatherBar(ico, mainHtml, fit, moreHtml) {
    var sum = $('#wSum'), more = $('#wMore');
    if (sum) sum.innerHTML = '<span class="w-sum-ico" aria-hidden="true">' + ico + '</span><span class="w-sum-main">' + mainHtml + '</span>' +
      (fit ? '<span class="w-sum-fit">' + esc(fit) + '</span>' : '');
    if (more) more.innerHTML = moreHtml || W_MORE_DEFAULT;
  }
  function syncUnitBtn() {
    var b = $('#wUnit');
    if (b) { b.textContent = S.wUnit === 'C' ? '°C' : '°F'; b.setAttribute('aria-label', 'Temperature unit: ' + (S.wUnit === 'C' ? 'Celsius — switch to Fahrenheit' : 'Fahrenheit — switch to Celsius')); }
  }
  function initWeather() {
    if (!$('#wBar') || !$('#wCard')) return;
    var saved = loadLS(LS_WCITY, null);
    var key = (saved && weatherCityByKey(saved)) ? saved : WEATHER_CITIES[0].key;
    S.wRegion = weatherRegionOf(weatherCityByKey(key) || WEATHER_CITIES[0]);
    syncUnitBtn();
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
    setWeatherBar('⏳', esc(city.name) + ' · loading weather…');
    wrap.innerHTML = '<div class="w-loading">Loading local weather for ' + esc(city.name) + '…</div>';
    var seq = ++S.wseq;
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + city.lat + '&longitude=' + city.lon +
      '&current=temperature_2m,apparent_temperature,weather_code,precipitation_probability,relative_humidity_2m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&temperature_unit=celsius&timezone=auto&forecast_days=4';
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
        setWeatherBar('🌥️', 'Could not load weather', '', 'Try again <span aria-hidden="true">↻</span>');
        wrap.innerHTML = '<div class="w-error"><p class="w-err-ico" aria-hidden="true">🌥️</p>' +
          '<p><b>' + esc(city.name) + '</b> — could not load local weather.</p>' +
          '<button type="button" class="btn soft mini" id="wRetry">Reload</button></div>';
        var rb = $('#wRetry');
        if (rb) rb.addEventListener('click', function () { delete S.wcache[city.key]; selectWeatherCity(city.key); });
      });
  }
  function renderWeatherCard(city, d) {
    var wrap = $('#wCard'); if (!wrap) return;
    var cur = d.current || {}, dy = d.daily || {};
    var w = wmoInfo(cur.weather_code);
    var cNow = Number(cur.temperature_2m);
    var f = cToF(cNow);
    var feelsC = cur.apparent_temperature != null ? Number(cur.apparent_temperature) : null;
    var feels = feelsC != null ? cToF(feelsC) : null;
    var pop = null;
    if (cur.precipitation_probability != null) pop = Math.round(Number(cur.precipitation_probability));
    else if (dy.precipitation_probability_max && dy.precipitation_probability_max[0] != null) pop = Math.round(Number(dy.precipitation_probability_max[0]));
    var advice = outfitAdvice(f, pop == null ? 0 : pop);
    var tp = tempPair(f);
    setWeatherBar(w.e, '<b>' + esc(city.name) + '</b> <em>' + tp.main + '</em> · ' + esc(w.t) + (pop != null && pop >= 10 ? ' · ' + pop + '%' : ''), outfitKey(f, pop == null ? 0 : pop));
    var times = dy.time || [];
    var dows = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var days = '';
    for (var i = 0; i < Math.min(4, times.length); i++) {
      var dt = new Date(times[i] + 'T00:00:00');
      var label = i === 0 ? 'Today' : (i === 1 ? 'Tomorrow' : dows[dt.getDay()]);
      var ww = wmoInfo(dy.weather_code ? dy.weather_code[i] : 0);
      var hiC = Number(dy.temperature_2m_max[i]);
      var loC = Number(dy.temperature_2m_min[i]);
      var hi = S.wUnit === 'C' ? Math.round(hiC) : Math.round(cToF(hiC));
      var lo = S.wUnit === 'C' ? Math.round(loC) : Math.round(cToF(loC));
      var dp = (dy.precipitation_probability_max && dy.precipitation_probability_max[i] != null) ? Math.round(Number(dy.precipitation_probability_max[i])) : null;
      days += '<div class="w-day' + (i === 0 ? ' is-today' : '') + '">' +
        '<span class="wd-lbl">' + label + ' <small>' + times[i].slice(5).replace('-', '/') + '</small></span>' +
        '<span class="wd-ico" aria-hidden="true">' + ww.e + '</span>' +
        '<span class="wd-temp"><b>' + hi + '°</b> / ' + lo + '°</span>' +
        '<span class="wd-pop">💧 ' + (dp == null ? '–' : dp + '%') + '</span></div>';
    }
    var feelsTxt = feelsC != null ? ' · Feels like ' + (S.wUnit === 'C' ? Math.round(feelsC) + '°C' : Math.round(feels) + '°F') : '';
    wrap.innerHTML =
      '<div class="w-current">' +
        '<div class="w-main">' +
          '<span class="w-ico" aria-hidden="true">' + w.e + '</span>' +
          '<div class="w-info">' +
            '<div class="w-cityline">' + esc(city.name) + ' <span class="w-country">' + esc(city.country) + ' · Now</span></div>' +
            '<div class="w-temp">' + tp.main.replace(/°[FC]/, '') + '<span>' + tp.main.slice(-2) + '</span> <span style="font-size:13px;font-weight:800;color:#6b7f95">/ ' + tp.other + '</span></div>' +
            '<div class="w-cond">' + esc(w.t) + feelsTxt + (pop != null ? ' · Rain chance ' + pop + '%' : '') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="w-outfit">🧥 <b>What to wear</b> ' + esc(advice) + '</div>' +
      '</div>' +
      '<div class="w-days">' + days + '</div>' +
      '<p class="w-note">Open-Meteo live · ' + (cur.time ? esc(String(cur.time).replace('T', ' ')) : '') + '</p>';
  }
  function toggleUnit() {
    S.wUnit = S.wUnit === 'F' ? 'C' : 'F';
    saveLS(LS_WUNIT, S.wUnit);
    syncUnitBtn();
    var city = weatherCityByKey(S.weatherCity);
    var cached = city && S.wcache[city.key];
    if (city && cached) renderWeatherCard(city, cached.d);
  }
  function openWeatherModal() {
    var city = weatherCityByKey(S.weatherCity) || WEATHER_CITIES[0];
    S.wRegion = weatherRegionOf(city);
    renderWeatherRegions();
    renderWeatherCities();
    syncUnitBtn();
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
      toast('"' + (dest || '') + '" is not in the weather list · pick a nearby city');
    }
  }

  // ───────── Apply filters ─────────
  function matchQuery(d, q) {
    if (!q) return true;
    var hay = (d.title + ' ' + d.dest + ' ' + d.country + ' ' + d.source + ' ' + d.type + ' ' +
      (TYPE_META[d.type] ? TYPE_META[d.type].label : '') + ' ' + (d.meta || '') + ' ' + (d.priceNote || '')).toLowerCase();
    var parts = q.split(/\s+/);
    for (var i = 0; i < parts.length; i++) { if (parts[i] && hay.indexOf(parts[i]) < 0) return false; }
    return true;
  }
  /* When the current tab has 0 matches — how many other categories have (search query · region & budget filters applied) */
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
    var low = d.isLow ? '<span class="tlow"><span aria-hidden="true">🏆</span> Lowest price</span>' : '';
    var cmpBtn = (d.groupSize >= 2)
      ? '<button type="button" class="btn soft" data-act="group" data-group="' + esc(d.groupKey) + '">Compare ' + d.groupSize + '</button>'
      : '';
    return '<article class="card" data-id="' + esc(d.id) + '" tabindex="0">' +
      '<div class="thumb">' +
        '<div class="fallback" aria-hidden="true"><span>' + regionEmoji(d) + '</span></div>' + img +
        '<div class="grad"></div>' +
        '<span class="tdest">' + flag(d) + ' ' + esc(d.dest) + '</span>' +
        '<button type="button" class="heart' + (isSaved ? ' is-on' : '') + '" data-act="save" aria-label="' + (isSaved ? 'Remove from compare bag' : 'Add to compare bag') + '" aria-pressed="' + (isSaved ? 'true' : 'false') + '">' + (isSaved ? '♥' : '♡') + '</button>' +
        low +
        '<span class="ttype">' + esc(TYPE_META[d.type] ? TYPE_META[d.type].emoji + ' ' + typeTag(d) : typeTag(d)) + '</span>' +
      '</div>' +
      '<div class="cbody">' +
        '<div class="src-row"><span class="src">' + esc(d.source) + '</span>' + (d.country && d.type !== 'cruise' ? '<span class="typetag">' + esc(d.country) + '</span>' : '') +
          '<button type="button" class="wchip" data-act="weather" data-dest="' + esc(d.dest) + '" aria-label="' + esc(d.dest) + ' local weather">☀️ Weather</button></div>' +
        '<h3 class="ctitle">' + esc(d.title) + '</h3>' +
        '<div class="prow"><span class="price">' + money(d.price) + '</span><span class="pnote">' + esc(d.priceNote || '') + '</span></div>' +
        '<p class="cmeta">' + esc(d.meta || '') + '</p>' +
        '<div class="cact">' + cmpBtn +
          '<a class="btn primary official" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">Official site ↗</a>' +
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
        ? 'No ' + tm0.label + ' deals found for "' + S.q.trim() + '".'
        : 'No deals match those filters.';
      var ot = otherTypeCounts();
      var eo = $('#emptyOthers');
      if (eo) eo.innerHTML = ot.length
        ? '<p class="eo-lead">Found in other categories — tap to switch</p>' + ot.map(function (o) {
            var m = TYPE_META[o.type];
            return '<button type="button" class="eo-btn" data-jump-type="' + o.type + '">' + m.emoji + ' ' + m.label + ' <b>' + num(o.n) + '</b> →</button>';
          }).join('')
        : '';
    } else {
      var eo2 = $('#emptyOthers'); if (eo2) eo2.innerHTML = '';
    }
    var label = (S.type === 'all' ? 'All' : (SINGULAR[S.type] || TYPE_META[S.type].label));
    if (S.region !== 'all') {
      var rg = REGIONS.filter(function (x) { return x.key === S.region; })[0];
      label += ' · ' + (rg ? rg.label : '');
    }
    if (S.budget) label += ' · Under ' + usd(S.budget);
    if (S.q.trim()) label += ' · "' + S.q.trim() + '"';
    $('#listTitle').textContent = label + ' deals';
    var cm = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec((S.meta && S.meta.collectedLabel) || '');
    var cs = cm ? Number(cm[3]) + ' ' + MONTHS[Number(cm[2]) - 1] + ', ' + cm[4] + ':' + cm[5] : '';
    $('#resultCount').textContent = num(list.length) + ' deals' + (cs ? ' · collected ' + cs : '');
    $('#moreBtn').hidden = list.length <= S.shown;
    renderRecent();
  }

  // ───────── Recently viewed deals ─────────
  function renderRecent() {
    var wrap = $('#recentWrap');
    var arr = S.recent.map(function (id) { return S.byId[id]; }).filter(Boolean);
    if (!arr.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    $('#recentScroll').innerHTML = arr.map(function (d) {
      var img = d.img ? '<img src="' + esc(d.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '<span class="rnoph" aria-hidden="true">' + regionEmoji(d) + '</span>';
      return '<button type="button" class="rchip" data-recent="' + esc(d.id) + '">' + img +
        '<span class="rt">' + esc(d.title) + '</span><span class="rp">' + usd(d.price) + '</span></button>';
    }).join('');
  }
  function pushRecent(id) {
    S.recent = [id].concat(S.recent.filter(function (x) { return x !== id; })).slice(0, 8);
    saveLS(LS_RECENT, S.recent);
    renderRecent();
  }

  // ───────── Compare bag (saved deals) ─────────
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
      h.setAttribute('aria-label', on ? 'Remove from compare bag' : 'Add to compare bag');
    });
  }
  function toggleSave(id) {
    if (!S.byId[id]) return;
    var i = S.saved.indexOf(id);
    if (i >= 0) { S.saved.splice(i, 1); toast('Removed from compare bag'); }
    else {
      if (S.saved.length >= MAX_CMP) { toast('Your compare bag holds up to ' + MAX_CMP + ' deals'); return; }
      S.saved.push(id);
      toast(S.saved.length === 1 ? 'Added to compare bag · add one more to compare side by side!' : 'Added to compare bag (' + S.saved.length + '/' + MAX_CMP + ')');
    }
    saveLS(LS_SAVED, S.saved);
    syncSavedUI();
    if (!$('#cmpModal').hidden) renderCmpModal();
    if (!$('#dealModal').hidden) renderDealModal(id);
  }

  // ───────── Compare bag modal ─────────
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
      '<div class="cc-price">' + usd(d.price) + '</div>' +
      '<div class="cc-note">' + esc(d.priceNote || '') + '</div>' +
      '<div class="cc-meta">' + esc(d.meta || '') + '</div>' +
      '<div class="cc-time">Collected ' + esc(whenLabel(d.verifiedAt)) + '</div>' +
      '<div class="cc-act">' +
        '<a class="btn primary mini" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">Official ↗</a>' +
        '<button type="button" class="btn mini line" data-un-save="' + esc(d.id) + '">Remove</button>' +
      '</div>' +
    '</div>';
  }
  function renderCmpModal() {
    var arr = S.saved.map(function (id) { return S.byId[id]; }).filter(Boolean);
    $('#cmpTitleCount').textContent = '(' + arr.length + '/' + MAX_CMP + ')';
    var cols = $('#cmpCols');
    var foot = $('#cmpFoot');
    if (!arr.length) {
      cols.innerHTML = '<div class="empty" style="padding:22px 8px"><p class="empty-ico">⚖️</p><p>No deals in your compare bag yet.<br>Tap ♡ on a card to add up to 4 deals.</p></div>';
      foot.textContent = '';
      return;
    }
    cols.innerHTML = arr.map(cmpColHTML).join('');
    var ps = arr.map(function (d) { return d.price; });
    var lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
    var txt = 'Lowest of ' + arr.length + ': ' + usd(lo);
    if (arr.length >= 2 && hi > lo) txt += ' · save up to ' + usd(hi - lo) + ' vs the highest';
    if (arr.length < 2) txt += ' · add one more to compare side by side';
    if (arr.length >= 2) txt += ' · verify on the official site';
    foot.textContent = txt;
  }

  // ───────── Group comparison modal ─────────
  function grpRowHTML(d, isLow, big, lowPrice) {
    var saved = S.saved.indexOf(d.id) >= 0;
    var diff = (lowPrice && d.price > lowPrice) ? '+' + usd(d.price - lowPrice) + ' over lowest' : (isLow ? 'Lowest price' : '');
    return '<div class="grow' + (big ? ' big' : '') + (isLow ? ' low' : '') + '">' +
      '<span class="gr-src">' + esc(d.source) + '</span>' +
      '<div class="gr-main"><div class="gr-title">' + esc(d.title) + (isLow ? '<span class="badge-low">🏆 Lowest price</span>' : '') + '</div>' +
      '<div class="gr-meta">' + esc((d.priceNote ? d.priceNote + ' · ' : '') + (d.meta || '')) + '</div></div>' +
      '<div class="gr-price">' + usd(d.price) + '<small>' + esc(diff) + '</small></div>' +
      '<div class="gr-actions">' +
        '<a class="btn primary mini" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">Official ↗</a>' +
        '<button type="button" class="btn mini line" data-save="' + esc(d.id) + '">' + (saved ? '♥ Added' : '♡ Compare') + '</button>' +
      '</div>' +
    '</div>';
  }
  function openGroup(key) {
    var arr = S.groups[key];
    if (!arr) return;
    var first = arr[0], last = arr[arr.length - 1];
    var t = TYPE_META[first.type];
    $('#grpModalTitle').textContent = '🏆 ' + first.dest + ' · ' + t.label + ' price comparison';
    var sub = arr.length + ' verified prices · lowest ' + usd(first.price);
    if (last.price > first.price) sub += ' · save up to ' + usd(last.price - first.price) + ' vs the highest';
    sub += ' · verify on the official site';
    $('#grpModalSub').textContent = sub;
    $('#grpRows').innerHTML = arr.map(function (d, i) { return grpRowHTML(d, i === 0, true, first.price); }).join('');
    openModal('#grpModal');
  }

  // ───────── Deal detail modal ─────────
  function renderDealModal(id) {
    var d = S.byId[id]; if (!d) return;
    var saved = S.saved.indexOf(id) >= 0;
    var img = d.img ? '<img src="' + esc(d.img) + '" alt="' + esc(d.title) + '" referrerpolicy="no-referrer" onerror="this.remove()">' : '<span aria-hidden="true">' + regionEmoji(d) + '</span>';
    $('#dealModalTitle').textContent = typeTag(d) + ' · ' + d.dest;
    var groupBtn = d.groupSize >= 2 ? '<button type="button" class="btn soft" data-act="group" data-group="' + esc(d.groupKey) + '">Compare ' + d.groupSize + ' ' + d.dest + ' deals</button>' : '';
    $('#dealBody').innerHTML =
      '<div class="detail-img">' + img + '</div>' +
      '<div class="detail-body">' +
        '<div class="detail-src"><span class="src">' + esc(d.source) + '</span>' + flag(d) + ' ' + esc(d.country || '') + '</div>' +
        '<h3 class="detail-title">' + esc(d.title) + '</h3>' +
        '<div class="detail-price">' + usd(d.price) + '</div>' +
        '<div class="detail-note">' + esc(d.priceNote || '') + ' · prices can change</div>' +
        '<p class="detail-meta">' + esc(d.meta || '') + '</p>' +
        '<div class="detail-time">Collected ' + esc(whenLabel(d.verifiedAt)) + ' · ' + esc(d.sourceKind || '') + '</div>' +
        '<div class="detail-acts">' +
          '<button type="button" class="btn soft" data-save="' + esc(d.id) + '">' + (saved ? '♥ Remove from compare bag' : '♡ Add to compare bag') + '</button>' +
          groupBtn +
        '</div>' +
        '<button type="button" class="btn ghost wfull" data-act="weather" data-dest="' + esc(d.dest) + '">☀️ ' + esc(d.dest) + ' local weather</button>' +
        '<a class="btn primary" style="height:48px;margin-top:8px" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow" data-act="official" data-id="' + esc(d.id) + '">Official site ↗</a>' +
        '<p class="sheet-foot">Booking and payment happen on each official site. RoamYO is not a travel agency and earns A$0 agency commission.</p>' +
      '</div>';
    openModal('#dealModal');
  }
  function openDeal(id) {
    if (!S.byId[id]) return;
    pushRecent(id);
    renderDealModal(id);
  }

  // ───────── Full price comparison ─────────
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
          '<div class="cg-t"><div class="cg-name"><span aria-hidden="true">' + flag(g.arr[0]) + '</span>' + esc(g.dest) + ' <span class="cg-type">' + esc(TYPE_META[g.type].label) + ' · ' + g.arr.length + ' places</span></div>' +
          '<div class="cg-save">Save up to ' + man(g.saving) + '</div></div>' +
          '<div class="cg-low">🏆 from ' + man(g.lo) + '</div>' +
          '<span class="chev" aria-hidden="true">▶</span>' +
        '</summary>' +
        '<div class="cg-rows">' + rows + '</div>' +
      '</details>';
    }).join('') || '<p class="board-empty">' + esc((TYPE_META[S.type] || TYPE_META.package).label) + ' price comparisons are coming soon.</p>';
    var tm = TYPE_META[S.type] || TYPE_META.package;
    var ct = $('#cmpTitle');
    if (ct) ct.innerHTML = '🏆 ' + tm.label + ' · Price comparison <span id="cmpGroupCount" class="count"></span>';
    var gc = $('#cmpGroupCount'); if (gc) gc.textContent = gl.length + ' groups';
    renderHubs();
  }

  function renderHubs() {
    $('#hubCount').textContent = String(S.hubs.length);
    var by = {};
    S.hubs.forEach(function (h) { (by[h.region] = by[h.region] || []).push(h); });
    var html = '';
    HUB_REGION_ORDER.forEach(function (r) {
      if (!by[r]) return;
      html += '<div class="hub-region">' + esc(HUB_REGION_LABEL[r] || r) + ' <span class="muted">(' + by[r].length + ')</span></div>' +
        '<div class="hub-grid">' + by[r].map(function (h) {
          return '<a class="hub" href="' + esc(h.url) + '" target="_blank" rel="noopener nofollow">' +
            '<span class="hn">' + esc(h.name) + '<span class="hp">' + esc(h.price || 'Check official page') + '</span></span>' +
            '<span class="hnote">' + esc(h.note || '') + '</span></a>';
        }).join('') + '</div>';
    });
    $('#hubGroups').innerHTML = html;
  }

  // ───────── View switching ─────────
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

  /* Explicit search (Enter or Go): refresh results → toast → close mobile keyboard and scroll to results */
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
      if (otherTotal > 0) showSearchToast(q, 0, '✅ Found 0 results for "' + q + '" in ' + (TYPE_META[S.type] ? TYPE_META[S.type].label : '') + ' · ' + otherTotal + ' in other categories');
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

  // ───────── ✈️ Travel tools — toolbar (currency · emergency · map guide) ─────────
  var fxSeq = 0;

  function ccBadge(cc) {
    return '<span class="cc-badge" aria-hidden="true">' + esc(String(cc || '').toUpperCase()) + '</span>';
  }

  // 💱 Live currency converter (base: AUD)
  function fxCur(code) {
    var list = (S.currencies && S.currencies.currencies) || [];
    for (var i = 0; i < list.length; i++) if (list[i].code === code) return list[i];
    return list[0] || null;
  }
  function fxParse(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; }
  function fxHasVal(v) { return String(v == null ? '' : v).replace(/[^\d.]/g, '') !== ''; }
  function fxFmt(n, dec) {
    if (!isFinite(n)) return '';
    return Number(n).toLocaleString('en-AU', { maximumFractionDigits: dec == null ? 2 : dec, minimumFractionDigits: 0 });
  }
  function fxUtc(ms) {
    var d = new Date(ms);
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ' UTC';
  }
  function fxRateOf(code) {
    // units of `code` per 1 AUD
    if (code === 'AUD') return 1;
    if (!S.fx || !S.fx.rates) return null;
    var r = Number(S.fx.rates[code]);
    if (!r || !isFinite(r)) return null;
    return r;
  }
  function fxErrorHtml(title, sub) {
    return '<div class="fx-error"><p class="fx-err-ico" aria-hidden="true">📡</p>' +
      '<p><b>' + esc(title || 'Could not load exchange rates right now') + '</b></p>' +
      '<p class="fx-err-sub">' + esc(sub || 'Check your internet connection and try again.') + '</p>' +
      '<button type="button" class="btn soft mini" data-fx-retry>Try again ↻</button></div>';
  }
  function fxRateHtml(cur, rate) {
    if (rate == null) return 'This currency rate cannot be loaded right now · try another currency';
    var rd = rate >= 1000 ? 0 : rate >= 100 ? 2 : rate >= 1 ? 2 : rate >= 0.1 ? 4 : 5;
    var def = cur.default || 100;
    return '<span>1 AUD = <b>' + fxFmt(rate, rd) + ' ' + esc(cur.code) + '</b></span>' +
      '<span class="fx-rate-eg">' + num(def) + ' AUD = ' + fxFmt(def * rate, rd > 0 ? 2 : 0) + ' ' + esc(cur.code) + '</span>';
  }
  function renderFxChips() {
    var box = $('#fxCur'); if (!box) return;
    var list = (S.currencies && S.currencies.currencies) || [];
    box.innerHTML = list.map(function (c) {
      var on = c.code === S.fxCode;
      return '<button type="button" class="fxcur' + (on ? ' is-on' : '') + '" data-fx="' + esc(c.code) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        ccBadge(c.cc || c.code.slice(0, 2)) + '<b>' + esc(c.code) + '</b></button>';
    }).join('');
  }
  function fxState(cur) {
    var rate = fxRateOf(cur.code); // foreign units per 1 AUD
    var dec = cur.decimals != null ? cur.decimals : 2;
    var val = fxParse(S.fxVal);
    var st = { rate: rate, dec: dec, amtStr: '', audStr: '' };
    if (S.fxSide === 'aud') {
      // AUD field was edited
      st.audStr = fxHasVal(S.fxVal) ? fxFmt(val, 0) : '';
      st.amtStr = (rate != null && fxHasVal(S.fxVal)) ? fxFmt(val * rate, dec) : '';
    } else {
      st.amtStr = fxHasVal(S.fxVal) ? fxFmt(val, dec) : '';
      st.audStr = (rate != null && fxHasVal(S.fxVal)) ? fxFmt(val / rate, 2) : '';
    }
    return st;
  }
  function renderFxCard() {
    var box = $('#fxCard'); if (!box) return;
    var nt = $('#fxNote');
    var cur = fxCur(S.fxCode);
    if (!S.currencies || !cur) {
      box.innerHTML = fxErrorHtml('Could not load currency data', 'Please try again shortly.');
      if (nt) nt.textContent = '';
      return;
    }
    if (S.fxLoading) {
      box.innerHTML = '<div class="fx-loading">⏳ Loading live exchange rates…</div>';
      if (nt) nt.textContent = '';
      return;
    }
    if (S.fxErr || !S.fx || !S.fx.rates) {
      box.innerHTML = fxErrorHtml('Could not load exchange rates right now', 'We never show made-up rates · check your connection and try again.');
      if (nt) nt.textContent = '';
      return;
    }
    var meta = S.currencies.meta || {};
    var st = fxState(cur);
    var quick = meta.quick || [10, 50, 100, 500, 1000];
    box.innerHTML =
      '<div class="fx-field">' +
        '<div class="fx-ccy">' + ccBadge(cur.cc || cur.code.slice(0, 2)) + '<b>' + esc(cur.code) + '</b><span class="fx-cname">' + esc(cur.name) + '</span>' + (cur.symbol ? '<span class="fx-sym">' + esc(cur.symbol) + '</span>' : '') + '</div>' +
        '<div class="fx-inputrow"><input id="fxAmt" class="fx-in" type="text" inputmode="decimal" autocomplete="off" aria-label="' + esc(cur.name) + ' amount" value="' + esc(st.amtStr) + '" placeholder="0"><span class="fx-unit">' + esc(cur.code) + '</span></div>' +
      '</div>' +
      '<div class="fx-eq" aria-hidden="true"><span>⇅</span></div>' +
      '<div class="fx-field fx-krw">' +
        '<div class="fx-ccy">' + ccBadge('AU') + '<b>AUD</b><span class="fx-cname">Australian Dollar</span><span class="fx-sym">A$</span></div>' +
        '<div class="fx-inputrow"><input id="fxUsd" class="fx-in" type="text" inputmode="decimal" autocomplete="off" aria-label="Australian Dollar amount" value="' + esc(st.audStr) + '" placeholder="0"><span class="fx-unit">AUD</span></div>' +
      '</div>' +
      '<div class="fx-quick" role="group" aria-label="Quick AUD amounts">' + quick.map(function (q) {
        return '<button type="button" class="fxq" data-fxq="' + q + '">' + money(q) + '</button>';
      }).join('') + '</div>' +
      '<p class="fx-rate" id="fxRate">' + fxRateHtml(cur, st.rate) + '</p>';
    if (nt) nt.textContent = 'Rate time ' + S.fx.updatedLabel + ' · ' + S.fx.source + ' · ' + (meta.notice || '');
  }
  function fetchFx(force) {
    if (S.fxLoading) return;
    var meta = (S.currencies && S.currencies.meta) || {};
    if (!force && !S.fxErr && S.fx && S.fx.rates && (Date.now() - S.fx.t) < (meta.cacheMinutes || 15) * 60000) return;
    S.fxLoading = true; S.fxErr = false;
    renderFxCard();
    var seq = ++fxSeq;
    var primary = meta.primaryApi || 'https://open.er-api.com/v6/latest/AUD';
    var fallback = meta.fallbackApi || 'https://api.frankfurter.dev/v1/latest?from=AUD';
    fetch(primary).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.rates || d.result === 'error') throw new Error('bad data');
        return {
          rates: d.rates,
          updatedLabel: d.time_last_update_unix ? fxUtc(d.time_last_update_unix * 1000) : 'latest',
          source: 'exchangerate-api.com (open.er-api.com)',
          t: Date.now()
        };
      })
      .catch(function () {
        return fetch(fallback).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
          .then(function (d) {
            if (!d || !d.rates) throw new Error('bad data');
            return {
              rates: d.rates,
              updatedLabel: (d.date ? String(d.date) : 'latest') + ' · ECB reference rates',
              source: 'frankfurter.dev (ECB)',
              t: Date.now()
            };
          });
      })
      .then(function (out2) {
        if (seq !== fxSeq) return;
        S.fx = out2; S.fxLoading = false; S.fxErr = false;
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
    if (!t || (t.id !== 'fxAmt' && t.id !== 'fxUsd')) return;
    var cur = fxCur(S.fxCode); if (!cur) return;
    var rate = fxRateOf(cur.code);
    var raw = t.value;
    if (t.id === 'fxAmt') {
      S.fxSide = 'fx'; S.fxVal = raw;
      var audEl = $('#fxUsd');
      if (audEl) audEl.value = (rate != null && fxHasVal(raw)) ? fxFmt(fxParse(raw) / rate, 2) : '';
    } else {
      var rawAud = raw.replace(/[^\d.]/g, '');
      S.fxSide = 'aud'; S.fxVal = rawAud;
      var amtEl = $('#fxAmt');
      if (amtEl) amtEl.value = (rate != null && fxHasVal(rawAud)) ? fxFmt(fxParse(rawAud) * rate, cur.decimals != null ? cur.decimals : 2) : '';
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

  // 🆘 Emergency numbers · AU abroad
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
        '<span class="el-go">' + (l.hot ? '24H' : 'Call') + '</span></a>';
    }).join('');
  }
  function renderEmergency() {
    var d = S.emergency, tabs = $('#emTabs'), body = $('#emBody'), hot = $('#emHot'), note = $('#emNote');
    if (!tabs || !body) return;
    if (!d || !d.countries || !d.countries.length) {
      tabs.innerHTML = '';
      if (hot) hot.hidden = true;
      body.innerHTML = '<div class="fx-error"><p class="fx-err-ico" aria-hidden="true">🆘</p><p><b>Could not load emergency numbers.</b></p><p class="fx-err-sub">Check your internet connection.</p></div>';
      if (note) note.textContent = '';
      return;
    }
    if (hot) {
      hot.hidden = false;
      hot.href = emTel(d.hotline.num);
      hot.innerHTML = '<div class="em-hot-top">' + ccBadge(d.hotline.cc || 'GB') + '<span>' + esc(d.hotline.name) + ' · ' + esc(d.hotline.hours) + '</span><span class="em-hot-live">24H</span></div>' +
        '<div class="em-hot-num"><span>' + esc(d.hotline.num) + '</span><small>Tap to call <span aria-hidden="true">›</span></small></div>' +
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
        '<span class="en-top"><span class="en-ico" aria-hidden="true">' + (n.icon || '☎️') + '</span><span class="en-lbl">' + esc(n.label) + '</span><span class="en-go">Call</span></span>' +
        '<strong class="en-num">' + esc(n.num) + '</strong>' +
        (n.note ? '<span class="en-note">' + esc(n.note) + '</span>' : '') +
      '</a>';
    }).join('');
    var offices = (c.offices || []).map(function (o) {
      return '<div class="em-office"><div class="em-office-name">' + esc(o.name) + '</div>' + emLinesHtml(o) + '</div>';
    }).join('');
    body.innerHTML =
      '<div class="em-head">' + ccBadge(c.cc) + esc(c.name) + '<small>' + (c.numbers || []).length + ' local numbers</small></div>' +
      '<div class="em-nums">' + nums + '</div>' +
      '<div class="em-emb"><div class="em-emb-t">' + ccBadge('AU') + ' ' + esc(c.embLabel || 'Australian embassy / high commission / consulate') + '</div><div class="em-emb-name">' + esc(c.embassy.name) + '</div>' + emLinesHtml(c.embassy) + '</div>' +
      offices +
      (c.note ? '<p class="em-cnote">' + esc(c.note) + '</p>' : '');
    if (note) note.textContent = 'Source: ' + d.meta.verifiedLabel + '. ' + d.meta.notice;
  }
  function openEmModal() {
    renderEmergency();
    openModal('#emModal');
  }

  // 🗺️ Illustrated city map guide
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
      return '<button type="button" class="' + cls + '" style="left:' + p.x + '%;top:' + p.y + '%" data-mpin="' + i + '" aria-label="' + esc(p.name) + ' pin" aria-pressed="' + (i === S.mapPin ? 'true' : 'false') + '">' +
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
      '<a class="btn primary mc-go" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Google Maps directions ↗</a>';
  }
  function renderMapModal() {
    var d = S.maps, tabs = $('#mapTabs');
    if (!tabs) return;
    if (!d || !d.cities || !d.cities.length) {
      tabs.innerHTML = '';
      var art0 = $('#mapArt'); if (art0) art0.innerHTML = '';
      var pins0 = $('#mapPins'); if (pins0) pins0.innerHTML = '';
      var card0 = $('#mapCard'); if (card0) card0.innerHTML = '<div class="fx-error"><p class="fx-err-ico" aria-hidden="true">🗺️</p><p><b>Could not load the map guide.</b></p></div>';
      return;
    }
    var city = mapCity(S.mapCity) || d.cities[0];
    S.mapCity = city.key;
    tabs.innerHTML = d.cities.map(function (c) {
      var on = c.key === S.mapCity;
      return '<button type="button" class="maptab' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-mapcity="' + esc(c.key) + '">' + ccBadge(c.cc) + ' ' + esc(c.name) + '</button>';
    }).join('');
    var art = $('#mapArt');
    if (art) art.innerHTML = (window.ROAMYO_MAP_ART && window.ROAMYO_MAP_ART[city.key]) || '';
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

  // ───────── Events ─────────
  function bind() {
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
    // Search (debounced — live typing only refreshes the list, no toast)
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
    // Search confirm toast (only on Enter or the Go button)
    $('#q').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); runSearchNow(); }
    });
    $('#qGo').addEventListener('click', runSearchNow);
    // Empty result → jump to categories that have matches
    var eo = $('#emptyOthers');
    if (eo) eo.addEventListener('click', function (e) {
      var b = e.target.closest('[data-jump-type]'); if (!b) return;
      selectType(b.getAttribute('data-jump-type'));
    });
    // Sort
    $('#sort').addEventListener('change', function (e) { S.sort = e.target.value; applyFilters(); });
    // View toggle
    $all('.seg-btn').forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); }); });
    $('#openCompare').addEventListener('click', function () { setView('compare'); $('#toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    // Board cards
    $('#boardScroll').addEventListener('click', function (e) {
      var b = e.target.closest('[data-group]'); if (!b) return;
      openGroup(b.getAttribute('data-group'));
    });
    // Grid (event delegation)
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
    // Recently viewed
    $('#recentScroll').addEventListener('click', function (e) {
      var b = e.target.closest('[data-recent]'); if (!b) return;
      openDeal(b.getAttribute('data-recent'));
    });
    $('#recentClear').addEventListener('click', function () { S.recent = []; saveLS(LS_RECENT, S.recent); renderRecent(); });
    // Load more + infinite scroll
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
    // Modal close · buttons inside modals (outside the grid)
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
        if (sv.closest('#grpRows')) sv.textContent = on ? '♥ Added' : '♡ Compare';
        else if (sv.closest('#dealBody')) sv.textContent = on ? '♥ Remove from compare bag' : '♡ Add to compare bag';
        return;
      }
      var off = e.target.closest('[data-act="official"]');
      if (off) { var id1 = off.getAttribute('data-id'); if (id1) pushRecent(id1); return; }
      var wbtn = e.target.closest('[data-act="weather"]');
      if (wbtn) { e.preventDefault(); openWeatherForDest(wbtn.getAttribute('data-dest')); return; }
    });
    // ☀️ World weather — 1-line bar (tap → World Weather modal) · region tabs · city select · unit toggle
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
    var wuBtn = $('#wUnit');
    if (wuBtn) wuBtn.addEventListener('click', toggleUnit);
    // 🧳 Packing checklist
    var co = $('#checkOpen');
    if (co) co.addEventListener('click', function () { renderChecklist(); openModal('#checkModal'); });
    var cg = $('#checkGroups');
    if (cg) cg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-check]'); if (!b) return;
      toggleCheck(b.getAttribute('data-check'));
    });
    var cr = $('#checkReset');
    if (cr) cr.addEventListener('click', function () {
      S.checked = []; saveLS(LS_CHECK, S.checked); syncCheckUI(); toast('Packing checklist reset');
    });
    // ✈️ Travel tools — 3 chips + modals (currency · emergency · map guide)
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
        if (q) { S.fxSide = 'aud'; S.fxVal = q.getAttribute('data-fxq'); renderFxCard(); }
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

  // ───────── Start ─────────
  function init() {
    bind();
    loadData().then(function () {
      if ($('#heroCount')) $('#heroCount').textContent = num(S.deals.length);
      if ($('#heroHubs')) $('#heroHubs').textContent = num(S.hubs.length);
      var ft = $('#footMeta');
      if (ft && S.meta) ft.textContent = 'Collected ' + (S.meta.collectedLabel || '') + ' · ' + num(S.deals.length) + ' verified deals · ' + num(S.hubs.length) + ' official deal hubs · By type: ' + Object.keys(S.meta.summary.byType).map(function (k) { return k + ' ' + S.meta.summary.byType[k]; }).join(' / ') + ' · Prices can change after collection';
      renderChips(); renderBoard(); renderRental(); renderCompareView(); applyFilters(); syncSavedUI(); syncTypeView();
      initChecklist(); initWeather(); initTools();
      if (S.saved.length) { renderCmpModal(); }
      // PWA
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      }
    }).catch(function (err) {
      console.error('Data load failed', err);
      var g = $('#grid');
      if (g) g.innerHTML = '<p style="padding:24px;text-align:center">Could not load the data. Please try again shortly.</p>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
