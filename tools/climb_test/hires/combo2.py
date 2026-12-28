"""다리 자세 조합 늘리기 2 (12-28 사용자 '둘 다'): 원본 조합 방식 그대로.
몸통·다리 = 그 다리 자세(B) 원본의 팔 조합들에서 같은 자리 다수결로 구한 '팔 없는 몸'. 팔 = N 자세 원본 팔(N 팔 8가지 다수결로 팔만 떼어 냄)을
B 원본이 쓴 것과 같은 자리 옮김(왼·오른 따로)으로 얹는다. python3 combo2.py <data.hand2.js> <out.js> [check|팔조합목록.json]"""
import json, base64, io, sys, collections
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]; MODE = sys.argv[3] if len(sys.argv) > 3 else 'all'
s = open(SRC).read().strip(); pre = s[:s.index('=') + 1]; d = json.loads(s[len(pre):].rstrip(';'))
def dec(u): return np.array(Image.open(io.BytesIO(base64.b64decode(u.split(',', 1)[1]))).convert('RGBA'))
def uri(a):
    b = io.BytesIO(); Image.fromarray(a, 'RGBA').save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
P, IMG = d['poses'], d['img']; W, H = 205, 194; MID = 102
ARMS = ['idle'] + ['arm%d' % i for i in range(1, 8)]
def key(a): return a[:, :, 0].astype(np.int64) * 16777216 + a[:, :, 1].astype(np.int64) * 65536 + a[:, :, 2].astype(np.int64) * 256 + a[:, :, 3]
def majority(arrs):
    ks = np.stack([key(a) for a in arrs]); out = np.zeros(arrs[0].shape, np.uint8); cnt = np.zeros(arrs[0].shape[:2], int)
    for i, a in enumerate(arrs):
        c = (ks == ks[i]).sum(0); better = c > cnt; out[better] = a[better]; cnt[better] = c[better]
    return out, cnt
# N 팔 떼어 내기: 왼팔 c = N-c-arm5 와 (왼팔 8가지 다수결) 이 다른 칠한 픽셀, 오른팔도 같게
NL = {c: dec(IMG['N-%s-arm5' % c]) for c in ARMS}; NR = {c: dec(IMG['N-arm5-%s' % c]) for c in ARMS}
tL, _ = majority(list(NL.values())); tR, _ = majority(list(NR.values()))
xs = np.arange(W)[None, :]
AL = {c: ((key(NL[c]) != key(tL)) & (NL[c][:, :, 3] > 0) & (xs < MID + 6)) for c in ARMS}
AR = {c: ((key(NR[c]) != key(tR)) & (NR[c][:, :, 3] > 0) & (xs > MID - 6)) for c in ARMS}
def shifted(mask, img, dx, dy):
    m2 = np.zeros_like(mask); v2 = np.zeros_like(img)
    ys, xx = np.nonzero(mask); y2, x2 = ys + dy, xx + dx; ok = (y2 >= 0) & (y2 < H) & (x2 >= 0) & (x2 < W)
    m2[y2[ok], x2[ok]] = True; v2[y2[ok], x2[ok]] = img[ys[ok], xx[ok]]; return m2, v2
def best_shift(target, mask, img):
    best = None
    for dy in range(-10, 11):
        for dx in range(-10, 11):
            m2, v2 = shifted(mask, img, dx, dy); ok = (key(v2) == key(target)) & m2; sc = int(ok.sum())
            if best is None or sc > best[0]: best = (sc, dx, dy)
    return best
bases = sorted({k.split('+')[0] for k in P if '+' in k and not k.endswith('-f')})
stat = collections.Counter(); made = 0
for B in bases:
    have = {k.split('+')[1]: dec(IMG[k]) for k in P if k.startswith(B + '+') and not k.endswith('-f')}
    # 팔 없는 몸: 왼쪽은 왼팔이 다른 조합끼리, 오른쪽은 오른팔이 다른 조합끼리 다수결
    torso, cnt = majority(list(have.values()))
    # B 원본이 N 팔을 얹은 자리 옮김: B+arm5-arm5 의 팔이 N arm5 팔과 가장 잘 겹치는 옮김
    a55 = have['arm5-arm5']
    sl = best_shift(a55, AL['arm5'], NL['arm5']); sr = best_shift(a55, AR['arm5'], NR['arm5'])
    a55 = have['arm5-arm5']; N55 = dec(IMG['N-arm5-arm5'])
    def build(la, ra):
        # B+arm5-arm5 원본에, N 자세에서 arm5-arm5 → 새 팔로 바뀐 픽셀만(허리 위, 왼·오른 따로) B가 팔을 얹은 자리 옮김으로 덮어쓴다
        out = a55.copy(); tgt = dec(IMG['N-%s-%s' % (la, ra)]); dm = key(tgt) != key(N55); dm[90:] = False
        for side, (sc, dx, dy) in (('L', sl), ('R', sr)):
            m = dm.copy()
            if side == 'L': m[:, MID + 6:] = False
            else: m[:, :MID - 6] = False
            m2, v2 = shifted(m, tgt, dx, dy); out[m2] = v2[m2]
        return out
    if MODE == 'check':
        for arms, img in have.items():
            if arms.count('-') != 1: continue
            la, ra = arms.split('-'); r = build(la, ra); diff = int(((key(r) != key(img)) & ((r[:, :, 3] > 0) | (img[:, :, 3] > 0))).sum())
            print(B, arms, 'shift', sl[1:], sr[1:], 'diff', diff)
        continue
    SEL = None if MODE == 'all' else set(json.load(open(MODE)))
    ref = P[B + '+arm5-arm5']
    for la in ARMS:
        for ra in ARMS:
            k = B + '+' + la + '-' + ra
            if k in P or (SEL is not None and k not in SEL): continue
            img = build(la, ra); pn = P['N-%s-%s' % (la, ra)]
            p = json.loads(json.dumps(ref)); p.pop('legcut', None); p['gen'] = False; p['combo'] = True
            tl, tr = pn['tips'][0], pn['tips'][2]
            p['tips'] = [[tl[0] + sl[1], tl[1] + sl[2]], ref['tips'][1], [tr[0] + sr[1], tr[1] + sr[2]], ref['tips'][3]]
            hd = pn.get('hands') or [None] * 4
            p['hands'] = [[hd[0][0] + sl[1], hd[0][1] + sl[2], hd[0][2], hd[0][3]] if hd[0] else None, None, [hd[2][0] + sr[1], hd[2][1] + sr[2], hd[2][2], hd[2][3]] if hd[2] else None, None]
            P[k] = p; IMG[k] = uri(img); made += 1
if MODE != 'check':
    # 좌우 반전 (-f): 기존과 같은 방법
    def hw(hdx):
        fr = d['handImg'].get(('L' if hdx[2] else 'R') + str(hdx[3])); return dec(fr[0]).shape[1] if fr else 0
    for k in [k for k in P if P[k].get('combo') and not k.endswith('-f')]:
        p = P[k]; q = json.loads(json.dumps(p)); t = p['tips']
        q['tips'] = [[W - t[2][0], t[2][1]] if t[2] else None, [W - t[3][0], t[3][1]] if t[3] else None, [W - t[0][0], t[0][1]] if t[0] else None, [W - t[1][0], t[1][1]] if t[1] else None]
        sh = p['shoes']; f = lambda x: [W - x[0] - 14, x[1], not x[2]] if x else None; q['shoes'] = [None, f(sh[3]), None, f(sh[1])]
        hd = p['hands']; g = lambda x: [W - x[0] - hw(x), x[1], not x[2], x[3]] if x else None; q['hands'] = [g(hd[2]), None, g(hd[0]), None]
        P[k + '-f'] = q; IMG[k + '-f'] = uri(dec(IMG[k])[:, ::-1].copy()); made += 1
    print('made', made, 'poses', len(P))
    open(OUT, 'w').write(pre + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
