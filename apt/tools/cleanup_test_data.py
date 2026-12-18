"""검증 중간에 실패했을 때 파일럿 단지에 남은 테스트 자료를 정리한다.
사용: python3 tools/_cleanup.py
"""
import json, urllib.request, urllib.error, datetime

API_KEY = 'AIzaSyCOt6SBU_DNb_3qNi0wrFjXN8BrtZAFRdg'
PROJECT = 'giyeong-apps'
CODE = 'JH3156'
BASE = f'https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents/apt_complexes/{CODE}'


def token():
    req = urllib.request.Request(
        f'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key={API_KEY}',
        data=json.dumps({'returnSecureToken': True}).encode(), headers={'Content-Type': 'application/json'})
    return json.loads(urllib.request.urlopen(req, timeout=20).read())['idToken']


def call(method, url, data=None, tok=None):
    headers = {'Authorization': 'Bearer ' + tok}
    if data is not None:
        headers['Content-Type'] = 'application/json'
        data = json.dumps(data).encode()
    req = urllib.request.Request(url, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            body = r.read()
            return r.status, (json.loads(body) if body else None)
    except urllib.error.HTTPError as e:
        return e.code, e.read()[:200]


def plain(v):
    """Firestore Value → python"""
    if 'stringValue' in v: return v['stringValue']
    if 'integerValue' in v: return int(v['integerValue'])
    if 'doubleValue' in v: return float(v['doubleValue'])
    if 'booleanValue' in v: return v['booleanValue']
    if 'nullValue' in v: return None
    if 'arrayValue' in v: return [plain(x) for x in v['arrayValue'].get('values', [])]
    if 'mapValue' in v: return {k: plain(x) for k, x in v['mapValue'].get('fields', {}).items()}
    return None


def tf(v):
    """python → Firestore Value"""
    if v is None: return {'nullValue': None}
    if isinstance(v, bool): return {'booleanValue': v}
    if isinstance(v, int): return {'integerValue': str(v)}
    if isinstance(v, float): return {'doubleValue': v}
    if isinstance(v, str): return {'stringValue': v}
    if isinstance(v, list): return {'arrayValue': {'values': [tf(x) for x in v]}}
    if isinstance(v, dict): return {'mapValue': {'fields': {k: tf(x) for k, x in v.items()}}}
    return {'stringValue': str(v)}


def main():
    tok = token()
    # 1) 목록 조회
    targets = {'complaints': [], 'renovations': [], 'visitors': [], 'votes': [], 'notices': [], 'polls': [], 'plans': [], 'checks': []}
    for col in targets:
        code, body = call('GET', f'{BASE}/{col}?pageSize=200', tok=tok)
        docs = (body or {}).get('documents', []) if code == 200 else []
        targets[col] = [(d['name'].split('/')[-1], {k: plain(v) for k, v in d.get('fields', {}).items()}) for d in docs]

    dels = []
    for id_, c in targets['complaints']:
        t = c.get('title', '')
        if ('센서등' in t) or ('101호 앞 복도 벽면' in t) or ('층간소음' in (c.get('reportType') or '')) or ('간담회' in t):
            dels.append(('complaints', id_))
    for id_, r in targets['renovations']:
        if r.get('unitKey') == '101-1203':
            dels.append(('renovations', id_))
    for id_, v in targets['visitors']:
        if '23나' in (v.get('plate') or ''):
            dels.append(('visitors', id_))
    for id_, v in targets['votes']:
        if id_ == 'sample-poll-led__101-1203' or '간담회' in str(v.get('pollId', '')) or v.get('unitKey') == '101-1203':
            dels.append(('votes', id_))
    for id_, p in targets['polls']:
        if '간담회 일정 투표' in (p.get('title') or ''):
            dels.append(('polls', id_))
    for id_, n in targets['notices']:
        if '방역소독 안내 (12/23' in (n.get('title') or ''):
            dels.append(('notices', id_))
    for id_, p in targets['plans']:
        if (p.get('title') or '').startswith('E2E') or '테스트' in (p.get('title') or ''):
            dels.append(('plans', id_))

    out = []
    for col, id_ in dels:
        code, _ = call('DELETE', f'{BASE}/{col}/{id_}?key={API_KEY}', tok=tok)
        out.append((col, id_, code))
    print('deleted:', out)

    # 2) 점검 항목 원복(시드 기준값으로)
    today = datetime.date.today()
    def ds(d): return d.isoformat()
    seed_checks = {
        'check-elevator': ('승강기 월간 정기점검', '승강기', 30, 20, '완료', '전 동 정상 운행'),
        'check-fire': ('소방설비 점검 (소화기·감지기)', '소방', 90, 60, '완료', '소화기 압력 정상, 감지기 시험 통과'),
        'check-water': ('저수조 청소·수질검사', '수질', 180, 170, '완료', '수질검사 적합 판정'),
        'check-power': ('전기실·기계실 점검', '전기·기계', 30, 28, '완료', ''),
        'check-park': ('지하주차장 배수·환기 점검', '주차장', 90, 85, '완료', ''),
        'check-cctv': ('공동현관·CCTV 점검', '건축·외벽', 30, 10, '완료', '녹화 정상'),
        'check-play': ('어린이놀이터 안전점검', '놀이터', 30, 40, '이상', '미끄럼틀 손잡이 파손 — 교체 요청'),
        'check-wall': ('옥상·외벽 안전점검', '건축·외벽', 180, 60, '완료', ''),
    }
    now = int(datetime.datetime.now().timestamp() * 1000)
    for id_, (name, cat, cycle, ago, status, memo) in seed_checks.items():
        last = today - datetime.timedelta(days=ago)
        nxt = last + datetime.timedelta(days=cycle)
        doc = {
            'name': name, 'category': cat, 'cycle': cycle,
            'lastDate': ds(last), 'nextDate': ds(nxt), 'status': status, 'memo': memo, 'updatedAt': now,
            'history': [{'date': ds(last), 'result': status, 'memo': memo}],
        }
        fields = {k: tf(v) for k, v in doc.items()}
        code, body = call('PATCH', f'{BASE}/checks/{id_}?key={API_KEY}', data={'fields': fields}, tok=tok)
        print('restore', id_, code)


if __name__ == '__main__':
    main()
