"""에어패스 납품실적 xlsx → 앱 데이터(JSON) 빌드.

입력:  /workspace/tmp/airpass_data/*.xlsx  (구글 시트에서 내보낸 원본)
출력:  airpass/data/complexes.json · meta.json · models.json

정제 규칙
· NO. 1~213 (1~100 + 101~213 시트) + NO. 294~713 (전체목록 시트, 관리사무소 전화번호 포함) = 633행
· 같은 단지가 규격만 달리해 두 번 적힌 중복 4쌍(363·364, 401·402, 498·499, 536·537)은
  한 단지로 묶는다(대수·연락처·발주처·수량이 모두 같을 때만). 대수는 한 번만 센다.
· 규격 표기 통일: '150CMH 외' / '150CMH외' / '150CMH外' / '150CHM외' → 150CMH + 혼합(외)
· 지역: 시·도(sido)와 세부지역(district)으로 나누고, 권역(area) 7개로 묶는다.
· 전화번호: 전체목록 시트의 '관리사무소 전화번호'가 있으면 넣고, '확인필요'는 빈 값.
  팩스번호는 시트에 없으므로 모두 빈 값으로 두고 관리자 앱에서 입력·저장한다.
"""
import json, re, sys, collections
from pathlib import Path
import openpyxl

SRC = Path('/workspace/tmp/airpass_data')
OUT = Path(__file__).resolve().parent.parent / 'data'
OUT.mkdir(parents=True, exist_ok=True)


def num(v):
    try:
        return int(float(str(v).replace(',', '').strip()))
    except Exception:
        return None


def clean(v):
    if v is None:
        return ''
    return re.sub(r'\s+', ' ', str(v)).strip()


# ── 1. 세 시트에서 행 읽기 ────────────────────────────────────────────────
def rows_from(path, sheet, start):
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb[sheet]
    out = []
    for r in list(ws.iter_rows(values_only=True))[start:]:
        no = num(r[0]) if r and r[0] is not None else None
        if no is None or not (1 <= no <= 713):
            continue
        out.append(r)
    return out


raw = []
for r in rows_from(SRC / 'airpass_1_100.xlsx', '1~100번 납품실적', 7):
    raw.append({'no': num(r[0]), 'builder': clean(r[1]), 'name': clean(r[2]), 'specRaw': clean(r[3]),
                'qty': num(r[4]) or 0, 'regionRaw': clean(r[5]), 'phoneRaw': clean(r[6]),
                'note': clean(r[7]), 'src': '1~100'})
for r in rows_from(SRC / 'airpass_1_100.xlsx', '101~213번 추가실적', 7):
    raw.append({'no': num(r[0]), 'builder': clean(r[1]), 'name': clean(r[2]), 'specRaw': clean(r[3]),
                'qty': num(r[4]) or 0, 'regionRaw': clean(r[5]), 'phoneRaw': clean(r[6]),
                'note': clean(r[7]), 'src': '101~213'})
for r in rows_from(SRC / 'airpass_all_summary.xlsx', '납품실적 전체목록(1~713)', 4):
    raw.append({'no': num(r[0]), 'builder': clean(r[1]), 'name': clean(r[2]), 'specRaw': clean(r[3]),
                'qty': num(r[4]) or 0, 'regionRaw': clean(r[5]), 'phoneRaw': clean(r[6]),
                'note': clean(r[7]) if len(r) > 7 else '', 'src': '전체목록'})

raw.sort(key=lambda x: x['no'])
assert len({x['no'] for x in raw}) == len(raw), 'NO 중복!'

# ── 2. 규격 정규화 ─────────────────────────────────────────────────────────
def norm_spec(s):
    t = (s or '').replace(' ', '').replace('外', '외').upper().replace('CHM', 'CMH')
    m = re.search(r'(\d+)\s*CMH', t)
    base = (m.group(1) + 'CMH') if m else ''
    mixed = ('외' in t) or t.endswith('+')
    return base, mixed


# ── 3. 지역 정규화 ─────────────────────────────────────────────────────────
SIDO_MAP = {
    '서울': '서울', '경기': '경기', '인천': '인천', '부산': '부산', '대구': '대구', '광주': '광주',
    '대전': '대전', '울산': '울산', '세종': '세종', '세종특별자치시': '세종', '강원': '강원',
    '충북': '충북', '충남': '충남', '전북': '전북', '전남': '전남', '경북': '경북', '경남': '경남', '제주': '제주',
}
AREA_OF = {
    '광주': 'honam', '전남': 'honam',
    '서울': 'metro', '경기': 'metro', '인천': 'metro',
    '대전': 'chungcheong', '세종': 'chungcheong', '충남': 'chungcheong', '충북': 'chungcheong',
    '부산': 'yeongnam', '대구': 'yeongnam', '울산': 'yeongnam', '경남': 'yeongnam', '경북': 'yeongnam',
    '전북': 'jeonbuk', '강원': 'gangwon', '제주': 'gangwon', '미상': 'unknown',
}
AREA_ORDER = [('all', '전체'), ('honam', '광주·전남'), ('metro', '서울·경기·인천'), ('chungcheong', '충청'),
              ('yeongnam', '영남'), ('jeonbuk', '전북'), ('gangwon', '강원·제주'), ('unknown', '기타')]
SIDO_ORDER = ['서울', '경기', '인천', '부산', '대구', '울산', '경남', '경북', '광주', '전남', '전북', '대전', '세종', '충남', '충북', '강원', '제주', '미상']


def norm_region(raw_region):
    t = clean(raw_region)
    if not t or t in ('-', '기타/미상'):
        return '미상', '', '기타/미상'
    head = t.split()[0].split('/')[0]
    sido = SIDO_MAP.get(head, SIDO_MAP.get(t, '미상'))
    rest = t[len(head):].strip()
    district = clean(rest).strip('-/ ')
    if sido == '미상' and head == '광주':  # '광주/기타'
        sido, district = '광주', '기타'
    return sido, district, t


def norm_phone(p):
    t = clean(p).replace(' ', '')
    if not t or t in ('-', '확인필요', '없음', '미확인'):
        return ''
    return t


def norm_name(n):
    return re.sub(r'\s+', '', n).lower()


for x in raw:
    base, mixed = norm_spec(x['specRaw'])
    x['spec'] = base or '미상'
    x['mixed'] = mixed
    sido, district, region = norm_region(x['regionRaw'])
    x['sido'] = sido
    x['district'] = district
    x['region'] = region
    x['area'] = AREA_OF.get(sido, 'unknown')
    x['phone'] = norm_phone(x['phoneRaw'])
    x['fax'] = ''
    del x['phoneRaw']

# ── 4. 같은 단지 중복 쌍 묶기 ──────────────────────────────────────────────
# 조건: 이름 같고, 발주처·수량·전화번호가 모두 같고, 규격만 다를 때 → 한 단지(다중 규격)
by_name = collections.defaultdict(list)
for x in raw:
    by_name[norm_name(x['name'])].append(x)

merged_out = set()
cards = []
merged_pairs = []
for key, grp in by_name.items():
    if len(grp) == 2:
        a, b = grp
        # 발주처·수량·전화번호·시도가 모두 같으면 같은 단지를 두 줄로 적은 것(규격만 다르거나 완전히 같은 경우)
        if (a['builder'] == b['builder'] and a['qty'] == b['qty'] and a['phone'] == b['phone']
                and a['sido'] == b['sido'] and a['phone'] != ''):
            merged_out.update([a['no'], b['no']])
            merged_pairs.append([a['no'], b['no']])
            base = dict(a)
            base['nos'] = [a['no'], b['no']]
            sp = [{'spec': a['spec'], 'mixed': a['mixed'], 'raw': a['specRaw']}]
            if (b['spec'], b['mixed']) != (a['spec'], a['mixed']):
                sp.append({'spec': b['spec'], 'mixed': b['mixed'], 'raw': b['specRaw']})
            base['specs'] = sp
            base['merged'] = True
            base['mergedKind'] = 'spec' if len(sp) > 1 else 'same'
            cards.append(base)

for x in raw:
    if x['no'] in merged_out:
        continue
    c = dict(x)
    c['nos'] = [x['no']]
    c['specs'] = [{'spec': x['spec'], 'mixed': x['mixed'], 'raw': x['specRaw']}]
    c['merged'] = False
    cards.append(c)

cards.sort(key=lambda c: c['nos'][0])

# 표시용 규격 문자열 (예: "150CMH 외 · 250CMH 외")
def spec_text(c):
    return ' · '.join(s['spec'] + (' 외' if s['mixed'] else '') for s in c['specs'])


for i, c in enumerate(cards):
    c['id'] = 'c' + str(c['nos'][0])
    c['specText'] = spec_text(c)
    c['mainSpec'] = c['specs'][0]['spec']
    c['dupName'] = (not c['merged']) and len(by_name[norm_name(c['name'])]) > 1
    # 내보낼 필드만
    for k in ('specRaw', 'mixed', 'spec', 'no'):
        pass

out_items = []
for c in cards:
    out_items.append({
        'id': c['id'],
        'nos': c['nos'],
        'name': c['name'],
        'builder': c['builder'],
        'spec': c['mainSpec'],
        'specText': c['specText'],
        'specs': c['specs'],
        'merged': c['merged'],
        'mergedKind': c.get('mergedKind', ''),
        'dupName': c['dupName'],
        'qty': c['qty'],
        'region': c['region'],
        'sido': c['sido'],
        'district': c['district'],
        'area': c['area'],
        'phone': c['phone'],
        'fax': '',
        'note': c.get('note', ''),
        'src': c['src'],
    })

# ── 5. 통계(meta) ──────────────────────────────────────────────────────────
detail_qty_raw = sum(x['qty'] for x in raw)
detail_qty = sum(c['qty'] for c in cards)
TOTAL_COUNT, TOTAL_QTY = 713, 466548
AGG_QTY = 131074          # NO. 1~293 일괄 집계분 (요약 시트 기준)
agg_count = 713 - len(raw)   # 상세가 없는 이전 누적 80개 단지
agg_qty = TOTAL_QTY - detail_qty_raw


def agg(cards_, f):
    d = {}
    for c in cards_:
        k = f(c)
        e = d.setdefault(k, {'count': 0, 'qty': 0})
        e['count'] += 1
        e['qty'] += c['qty']
    return d


area_d = agg(cards, lambda c: c['area'])
areas = [{'id': 'all', 'label': '전체', 'count': len(cards), 'qty': detail_qty}]
for aid, label in AREA_ORDER[1:]:
    e = area_d.get(aid, {'count': 0, 'qty': 0})
    areas.append({'id': aid, 'label': label, 'count': e['count'], 'qty': e['qty']})

sido_d = agg(cards, lambda c: c['sido'])
sidos = [{'sido': s, 'count': sido_d[s]['count'], 'qty': sido_d[s]['qty']} for s in SIDO_ORDER if s in sido_d]
# 세부 지역 목록 (시도 → 구/군)
districts = collections.defaultdict(lambda: collections.defaultdict(lambda: {'count': 0, 'qty': 0}))
for c in cards:
    d = districts[c['sido']][c['district'] or '기타']
    d['count'] += 1
    d['qty'] += c['qty']
districts_out = {s: [{'name': k, 'count': v['count'], 'qty': v['qty']}
                     for k, v in sorted(districts[s].items(), key=lambda kv: (-kv[1]['count'], kv[0]))]
                 for s in districts}

spec_d = {}
for c in cards:
    for sp in sorted(set(s['spec'] for s in c['specs'])):
        e = spec_d.setdefault(sp, {'count': 0, 'qty': 0})
        e['count'] += 1
        e['qty'] += c['qty']
specs = [{'spec': k, 'count': v['count'], 'qty': v['qty']}
         for k, v in sorted(spec_d.items(), key=lambda kv: (-kv[1]['count'], kv[0]))]

builders_d = agg(cards, lambda c: c['builder'])
builders = [{'name': k, 'count': v['count'], 'qty': v['qty']}
            for k, v in sorted(builders_d.items(), key=lambda kv: (-kv[1]['qty'], kv[0]))[:20]]

phone_known = sum(1 for c in cards if c['phone'])
phone_unknown = len(cards) - phone_known
phone_from_sheet = sum(1 for x in raw if x['phone'])

meta = {
    'generated': '2026-12-18',
    'source': '(주)에어패스 아파트 환기장비 납품실적 및 관리사무소 연락처 대장 (구글 시트)',
    'ledger': {
        'totalCount': TOTAL_COUNT, 'totalQty': TOTAL_QTY,
        'detailRows': len(raw), 'detailQtyRaw': detail_qty_raw,
        'detailCards': len(cards), 'detailQty': detail_qty,
        'mergedPairs': merged_pairs, 'mergedCount': len(merged_pairs),
        'aggregateCount': agg_count, 'aggregateQty': agg_qty, 'aggregateRange': '214~293',
        'aggregateNote': 'NO. 214~293 구간은 개별 명단 없이 일괄 집계분으로만 존재합니다(요약 시트 기준).',
        'phoneKnown': phone_known, 'phoneUnknown': phone_unknown,
        'phoneFromSheet': phone_from_sheet,
        'phoneMissingInSheet': len(raw) - phone_from_sheet,
    },
    'areas': areas, 'sidos': sidos, 'districts': districts_out, 'specs': specs, 'topBuilders': builders,
}

(OUT / 'complexes.json').write_text(json.dumps({'version': meta['generated'], 'items': out_items},
                                               ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
(OUT / 'meta.json').write_text(json.dumps(meta, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

# ── 6. 모델별 필터 참고 규격 (브리즈케어 고객DB 교체관리 시트에서 확인된 3종) ────
models = {
    'note': '고객 관리 시트(브리즈케어)에 기록된 모델별 필터 규격 3종입니다. 같은 CMH라도 제조사·연식에 따라 치수가 다르니 주문 전 기기 명판의 모델명 또는 실측(가로×세로×두께)으로 확인해 주세요.',
    'items': [
        {'brand': '힘펠', 'model': 'HRD-150', 'cmh': '150', 'size': '290×235×25', 'w': 290, 'h': 235, 'd': 25},
        {'brand': '경동나비엔', 'model': 'TAC-150', 'cmh': '150', 'size': '310×240×30', 'w': 310, 'h': 240, 'd': 30},
        {'brand': '하츠', 'model': 'VFU-150', 'cmh': '150', 'size': '280×220×25', 'w': 280, 'h': 220, 'd': 25},
    ],
    'brands': ['힘펠', '경동나비엔', '하츠', '에어패스', '삼성전자', 'LG전자', '대우', '신성엔지니어링', '한일', '오텍', '기타'],
    'guide': [
        '전열교환기 앞면(점검구 옆) 명판 스티커에서 모델명을 확인하세요. 예: 힘펠 HRD-150',
        '모델명이 없으면 필터를 꺼내 가로×세로×두께를 자로 재어 입력해 주세요.',
        '같은 150CMH라도 제조사·연식에 따라 필터 치수가 다릅니다.',
        '등록되지 않은 모델도 문의를 남기면 확인해서 안내해 드립니다.',
    ],
}
(OUT / 'models.json').write_text(json.dumps(models, ensure_ascii=False, indent=1), encoding='utf-8')

print('detail rows:', len(raw), '→ cards:', len(cards), 'qty raw:', detail_qty_raw, '→ qty:', detail_qty)
print('merged pairs:', merged_pairs)
print('phones:', phone_known, '/', len(cards), '(unknown', phone_unknown, ')')
print('areas:', [(a['id'], a['count'], a['qty']) for a in areas])
print('sidos:', [(s['sido'], s['count']) for s in sidos])
print('specs:', specs)
print('agg:', agg_count, agg_qty, 'sum check:', detail_qty_raw + agg_qty, TOTAL_QTY)
print('sizes:', (OUT / 'complexes.json').stat().st_size, (OUT / 'meta.json').stat().st_size)
