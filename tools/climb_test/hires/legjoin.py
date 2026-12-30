import sys
"""발목 잇기 (12-27, 폰 화면에서 신발이 다리와 떨어져 보이던 것 고침).
모든 발: 자세 그림의 종아리를 발목 위 살색 줄(cut)에서 끊고, 그 아래 다리·자투리를 지운다.
끊은 줄의 색 순서를 legcut 에 적어 두면, 화면에서 신발이 홀드에 맞춰 놓인 자리까지 그 색으로 폭을 줄여 이어 그린다.
확정된 발 3가지(높이 올린 다리 tip, 옆으로 벌린 다리 smear, 안쪽으로 돌린 다리 out)는 shoes[m] 끝에 모양 이름."""
import json, base64, io, sys, os
import numpy as np
from PIL import Image
SRC = sys.argv[1]
s = open(SRC).read().strip(); d = json.loads(s[len('const CLIMB_DATA='):].rstrip(';'))
BASE = {1: (135, 164), 3: (59, 163)}; BASE_F = {1: (132, 163), 3: (56, 164)}
# 12-29 (사용자 '왼쪽으로도 이동하고 오른쪽으로도 이동하게'): 기본 자세(N·R·L) 좌우 반전(-f)을 만든다. 다리 조합 자세의 -f와 같은 방법 (combo2.py).
# 오른쪽으로 가는 길은 찾아지는데 왼쪽은 막혀서: 기본 자세는 R·L이 서로 꼭 거울이 아니다 (들어 올린 발 높이가 7칸 다름)
def _dec0(u): return np.array(Image.open(io.BytesIO(base64.b64decode(u.split(',', 1)[1]))).convert('RGBA'))
def _uri0(a):
    b = io.BytesIO(); Image.fromarray(a, 'RGBA').save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
_W = 205; _mir = 0
def _hw(x):
    fr = d['handImg'].get(('L' if x[2] else 'R') + str(x[3])); return _dec0(fr[0]).shape[1] if fr else 0
for _k in [k for k in d['poses'] if k[:2] in ('N-', 'R-', 'L-') and not k.endswith('-f') and (k + '-f') not in d['poses']]:
    p = d['poses'][_k]; q = json.loads(json.dumps(p)); t = p['tips']
    q['tips'] = [[_W - t[2][0], t[2][1]] if t[2] else None, [_W - t[3][0], t[3][1]] if t[3] else None, [_W - t[0][0], t[0][1]] if t[0] else None, [_W - t[1][0], t[1][1]] if t[1] else None]
    sh = p['shoes']; f = lambda x: [_W - x[0] - 14, x[1], not x[2]] + x[3:] if x else None; q['shoes'] = [None, f(sh[3]), None, f(sh[1])]
    hd = p.get('hands') or [None] * 4; g = lambda x: [_W - x[0] - _hw(x), x[1], not x[2], x[3]] if x else None; q['hands'] = [g(hd[2]), None, g(hd[0]), None]
    q['mirror'] = True; d['poses'][_k + '-f'] = q; d['img'][_k + '-f'] = _uri0(_dec0(d['img'][_k])[:, ::-1].copy()); _mir += 1
print('mirror base', _mir)
LEGC = {(247,184,133),(250,205,150),(236,159,117),(248,218,180),(204,120,100),(218,176,152),(236,151,99),(245,231,211),(157,74,66),
        (79,52,47),(41,17,18),(42,17,30),(108,83,69),(157,118,100),(73,59,71),(88,83,90),(42,41,42),(64,62,66),(38,31,55),(194,110,74),(184,86,46)}
def dec(u): return np.array(Image.open(io.BytesIO(base64.b64decode(u.split(',', 1)[1]))).convert('RGBA'))
def uri(a):
    b = io.BytesIO(); Image.fromarray(a, 'RGBA').save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def leg_rows(a, ax, ay):
    rows = {}; bot = None
    for y in range(ay + 2, ay - 30, -1):
        xs = [x for x in range(ax - 10, ax + 11) if 0 <= x < a.shape[1] and 0 <= y < a.shape[0] and a[y, x, 3]]
        if not xs:
            if bot is not None:
                if len(rows) >= 5: break
                rows, bot = {}, None
            continue
        runs, st = [], xs[0]
        for p, q in zip(xs, xs[1:] + [None]):
            if q != p + 1: runs.append((st, p)); st = q
        c = rows[y + 1] if (y + 1) in rows else (ax, ax)
        cc = (c[0] + c[1]) / 2; run = min(runs, key=lambda r: abs((r[0] + r[1]) / 2 - cc))
        rows[y] = run; bot = y if bot is None else bot
    return rows, bot
DARK = {(147,52,30),(98,35,30),(114,38,20),(68,19,23)}   # 원본 다리 아래쪽 그늘 (12-28: 신발 옆으로 남아 뚫려 보이던 것)
def cut(a, sh, cutn=3, other=None):
    left = sh[2]; ac = sh[0] + (8.5 if left else 4.5); ay = sh[1] + 1
    rows, bot = leg_rows(a, int(round(ac)), ay)
    if bot is None or len(rows) < 4: return None
    def bright(y):
        l, r = rows[y]; px = [a[y, x] for x in range(l, r + 1)]; return sum(1 for p in px if p[0] > 180) / len(px)
    cand = [y for y in range(bot - cutn, bot - cutn - 8, -1) if y in rows and rows[y][1] - rows[y][0] >= 3 and bright(y) >= 0.7]
    if not cand:   # 밝은 살색 줄이 없으면 더 위에서, 그래도 없으면 폭 4 이상인 가장 낮은 줄
        # 12-28: 신발에 가장 가까운 줄부터 찾는다 (위에서 끊으면 무릎 접은 자세(L)에서 발목이 10줄 넘게 늘어나 보였다)
        cand = [y for y in range(bot - cutn, bot - 22, -1) if y in rows and rows[y][1] - rows[y][0] >= 3 and bright(y) >= 0.5] or \
               [y for y in range(bot - cutn, bot - 22, -1) if y in rows and rows[y][1] - rows[y][0] >= 3]
    if not cand: return None
    yc = cand[0]; l0, r0 = rows[yc]
    cols = ['#%02x%02x%02x' % tuple(int(v) for v in a[yc, x, :3]) for x in range(l0, r0 + 1)]
    lo, hi = min(l0, int(ac)) - 10, max(r0, int(ac)) + 10
    def near_other(y, x): return other is not None and abs(x - other[0]) <= 8 and other[1] - 14 <= y <= other[1] + 6
    # 12-28 (폰 화면 '엉덩이'): 상자 안을 통째로 지우면 무릎 올린 자세에서 반바지·엉덩이·초크백까지 잘려 나갔다.
    # 이제는 끊은 줄 바로 아래 정강이에서 시작해 다리 색으로 이어진 부분만 지운다. 옷 색 둘레 2칸은 절대 안 지운다.
    H_, W_ = a.shape[:2]; LD = LEGC | DARK
    col = lambda y, x: tuple(int(v) for v in a[y, x, :3])
    cloth = np.zeros((H_, W_), bool)
    for y in range(max(0, yc - 30), min(H_, max(bot, ay) + 16)):
        for x in range(max(0, lo - 12), min(W_, hi + 13)):
            if a[y, x, 3] and col(y, x) not in LD: cloth[y, x] = True
    prot = cloth.copy()
    for _ in range(2):
        q = prot.copy(); q[1:] |= prot[:-1]; q[:-1] |= prot[1:]; q[:, 1:] |= prot[:, :-1]; q[:, :-1] |= prot[:, 1:]; prot = q
    ok = lambda y, x: yc < y < max(bot, ay) + 14 and lo <= x <= hi and 0 <= y < H_ and 0 <= x < W_ and a[y, x, 3] and not prot[y, x] and not near_other(y, x) and col(y, x) in LD
    seen_f = set(); st_ = [(yc + 1, x) for x in range(l0, r0 + 1) if ok(yc + 1, x)]
    for p_ in st_: seen_f.add(p_)
    while st_:
        cy, cx = st_.pop()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                np_ = (cy + dy, cx + dx)
                if np_ not in seen_f and ok(*np_): seen_f.add(np_); st_.append(np_)
    for cy, cx in seen_f: a[cy, cx, 3] = 0
    # 남은 자투리 점(옛 신발·끈 조각): 상자 안에서 떨어진 작은 덩어리(24픽셀 미만, 상자 가장자리에 안 닿음)만 지운다. 반바지·몸은 남김
    y0b, y1b, x0b, x1b = yc + 1, max(bot, ay) + 14, max(0, lo), min(a.shape[1] - 1, hi)
    seen = set()
    for y in range(y0b, y1b):
        for x in range(x0b, x1b + 1):
            if (y, x) in seen or not (0 <= y < a.shape[0]) or not a[y, x, 3]: continue
            comp, q, edge = [], [(y, x)], False; seen.add((y, x))
            while q:
                cy, cx = q.pop(); comp.append((cy, cx))
                if cy in (y0b, y1b - 1) or cx in (x0b, x1b): edge = True
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if y0b <= ny < y1b and x0b <= nx <= x1b and ny < a.shape[0] and (ny, nx) not in seen and a[ny, nx, 3]: seen.add((ny, nx)); q.append((ny, nx))
            xs_ = [c[1] for c in comp]; per = {}
            for cy, cx in comp: per[cy] = per.get(cy, 0) + 1
            thin = (max(xs_) - min(xs_) <= 2 or max(per.values()) <= 2) and len(comp) <= 40   # 가는 줄(원본 다리 테두리 조각, 비스듬한 것도 12-28)
            legonly = all(tuple(int(v) for v in a[cy, cx, :3]) in (LEGC | DARK) and not prot[cy, cx] for cy, cx in comp)
            if legonly and ((len(comp) < 24 and not edge) or thin):
                for cy, cx in comp: a[cy, cx, 3] = 0
    # 12-28 ('발목 꺾였다고'): 정강이가 내려오는 방향(끊은 줄 위 6줄 가운데 → 끊은 줄 가운데, 줄마다 옆으로 몇 칸)을 적어 두면,
    # 화면에서 발목을 그 방향 그대로 이어 그리고, 신발도 그 줄 위에만 놓는다
    up = next((yc - k for k in (6, 5, 4, 7, 8, 3) if (yc - k) in rows and rows[yc - k][1] - rows[yc - k][0] >= 3), None)
    c_dn = (l0 + r0) / 2; slope = 0.0
    if up is not None: slope = round((c_dn - (rows[up][0] + rows[up][1]) / 2) / (yc - up), 3)
    return [yc, l0, cols, slope]
stat = {'cut': 0, 'nocut': 0, 'tip': 0, 'smear': 0, 'out': 0}
for k, p in d['poses'].items():
    lab = p.get('label'); kind = {'leg1h': 'tip', 'stem': 'smear', 'leg2h': 'out'}.get(lab)
    B0 = BASE_F if k.endswith('-f') else BASE
    vfeet = ([1, 3] if lab == 'stem' else [m for m in (1, 3) if p['shoes'][m] and tuple(p['shoes'][m][:2]) != B0[m]]) if kind else []
    a = dec(d['img'][k]); lc = [None, None, None, None]
    # 12-28: L·R 자세에 팔 arm2(팔꿈치를 내린 팔)를 붙인 원본 조합은 팔꿈치 아래가 빠져 손이 떨어져 보였다.
    # 같은 팔을 쓴 N 자세 원본에서 팔꿈치 부분만(몸통은 같은 그림) 빈 자리에 옮겨 붙인다
    if k[:2] in ('R-', 'L-'):
        pa = k.split('+')[0].split('-')
        if len(pa) >= 3:
            src = 'N-' + pa[1] + '-' + pa[2] + ('-f' if k.endswith('-f') else '')
            _fx = (lambda a_, b_: (205 - b_, 205 - a_)) if k.endswith('-f') else (lambda a_, b_: (a_, b_))   # 좌우 반전 자세는 팔꿈치 자리도 반전
            for want, (x0b, x1b) in (((k.startswith('R-') and pa[2] == 'arm2'), _fx(118, 148)), ((k.startswith('L-') and pa[1] == 'arm2'), _fx(62, 94))):
                if want and src in d['img']:
                    b = dec(d['img'][src])
                    for y in range(60, 84):
                        for x in range(x0b, x1b):
                            if b[y, x, 3] and not a[y, x, 3]: a[y, x] = b[y, x]
                    stat['armfix'] = stat.get('armfix', 0) + 1
    def ank(m):
        sh = p['shoes'][m]; return (sh[0] + (8.5 if sh[2] else 4.5), sh[1] + 1) if sh else None
    for m in (1, 3):
        sh = p['shoes'][m]
        if not sh: continue
        # 12-28 (폰 '엉덩이'): 무릎을 몸 앞으로 접은 L(왼발)·R(오른발) 자세는 원본에 정강이가 없고 무릎 밑이 엉덩이와 이어져 있다.
        # 끊으면 무릎이 몸에서 떨어지고 엉덩이가 파여서, 원본 그대로 두고 신발만 무릎 밑에 그린다
        _hid = {'L-': 3, 'R-': 1}.get(k[:2]); _hid = (4 - _hid if _hid and k.endswith('-f') else _hid)   # 좌우 반전 자세는 접은 다리도 반대쪽
        if _hid == m: continue
        c = cut(a, sh, other=ank(4 - m))
        if c: lc[m] = c; stat['cut'] += 1
        else: stat['nocut'] += 1
        if m in vfeet: p['shoes'][m] = sh[:3] + [kind]; stat[kind] += 1
    # 12-28 ('검수안했어?'): 손을 그린 채로 몸에서 떨어진 작은 조각(손 바꿀 때 남은 점 등)은 지우고,
    # 그래도 큰 조각이 떨어져 있으면(원본 조합에서 팔뚝이 빠진 자세) 게임에서 쓰지 않게 broken 표시
    un = a[:, :, 3] > 0; HM = np.zeros_like(un)
    for hm in (0, 2):
        hd = (p.get('hands') or [None] * 4)[hm]
        if not hd: continue
        fr = d['handImg'].get(('L' if hd[2] else 'R') + str(hd[3]))
        if not fr: continue
        for f in (0, 5):
            hi_ = dec(fr[f])[:, :, 3] > 0; y0, x0 = hd[1], hd[0]
            for yy, xx in zip(*np.nonzero(hi_)):
                Y, X = y0 + yy, x0 + xx
                if 0 <= Y < un.shape[0] and 0 <= X < un.shape[1]: HM[Y, X] = True
    U = un | HM; labm = -np.ones(U.shape, int); comps = []
    for y0_, x0_ in zip(*np.nonzero(U)):
        if labm[y0_, x0_] >= 0: continue
        q = [(y0_, x0_)]; labm[y0_, x0_] = len(comps); pts = []
        while q:
            cy, cx = q.pop(); pts.append((cy, cx))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < U.shape[0] and 0 <= nx < U.shape[1] and U[ny, nx] and labm[ny, nx] < 0: labm[ny, nx] = len(comps); q.append((ny, nx))
        comps.append(pts)
    comps.sort(key=len, reverse=True); p.pop('broken', None)
    # 그림만 놓고 본 덩어리: 몸 본체에 안 붙은 작은 조각(손 바꾸며 남은 자국 등)은 손 그림에 닿아 있어도 지운다
    lab2 = -np.ones(un.shape, int); sc = []
    for y0_, x0_ in zip(*np.nonzero(un)):
        if lab2[y0_, x0_] >= 0: continue
        q = [(y0_, x0_)]; lab2[y0_, x0_] = len(sc); pts2 = []
        while q:
            cy, cx = q.pop(); pts2.append((cy, cx))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < un.shape[0] and 0 <= nx < un.shape[1] and un[ny, nx] and lab2[ny, nx] < 0: lab2[ny, nx] = len(sc); q.append((ny, nx))
        sc.append(pts2)
    sc.sort(key=len, reverse=True)
    for pts2 in sc[1:]:
        if len(pts2) < 30:
            for y, x in pts2: a[y, x, 3] = 0
            stat['dots2'] = stat.get('dots2', 0) + 1
    for pts in comps[1:]:
        if len(pts) < 30 and not any(HM[y, x] for y, x in pts):
            for y, x in pts: a[y, x, 3] = 0
            stat['dots'] = stat.get('dots', 0) + 1
        else: p['broken'] = True
    if p.get('broken'): stat['broken'] = stat.get('broken', 0) + 1
    p['legcut'] = lc; d['img'][k] = uri(a)
print(stat)
# 12-28 ('발이 떠 보여'): 홀드 그림마다 칸별 윗면(맨 위 칠한 줄), 신발 그림 3가지의 밑창(맨 아래 줄의 칠한 칸).
# 화면과 닿는 자리 고르기가 같은 값으로, 밑창 바로 아래가 그 홀드의 실제 윗면이 되게 맞춘다
d['holdProf'] = []
for u in d['holds']:
    hm = dec(u)[:, :, 3] > 0; prof = []
    for x in range(hm.shape[1]):
        ys = np.nonzero(hm[:, x])[0]; prof.append(int(ys[0]) if len(ys) else None)
    d['holdProf'].append(prof)
import re
dsrc = open('/home/claude/hires/draw.js').read(); d['shoeSole'] = {}
for nm, key in (('SHOE', 'SHOE'), ('SHOE_TIP', 'TIP'), ('SHOE_SMEAR', 'SMEAR')):
    rows_ = json.loads(re.search(r'const ' + nm + r' = (\[[^\]]*\])', dsrc).group(1))
    last = rows_[-1]; d['shoeSole'][key] = {'h': len(rows_), 'w': len(rows_[0]), 'cols': [i for i, ch in enumerate(last) if ch != '.']}
print('sole', d['shoeSole'])
# 12-29 (사용자 '머리가 가일이다..' → '몸은 자연스러운데 머리카락이 자꾸 바뀜'): 모든 자세에 같은 머리 그림 한 장(기본 자세 N 머리 = 캐릭터 시트)을 쓴다.
# 자세마다 고개 자리를 찾아 원래 머리카락을 지우고 같은 머리를 붙인다 (headstamp.py, 머리와 머리 둘레 떠 있는 점만. 몸·손·발은 그대로)
sys.path.insert(0, '/home/claude/hires'); from headstamp import Stamp
_hs = Stamp(dec(d['img']['N-arm2-arm2'])); _low = []   # 캐릭터 시트 머리 칸과 같은 그림
for k in d['poses']:
    o, inf = _hs.apply(dec(d['img'][k])); d['img'][k] = uri(o)
    if inf['score'] < 0.85: _low.append((k, inf['score']))
print('headstamp', len(d['poses']), 'low', _low[:8])
# 12-29 (사용자 '중력방향을 생각해 … 물리엔진부터'): 자세마다 무게중심 = 몸 그림 칠한 칸들의 가운데 (자세 그림 좌표)
for k, p in d['poses'].items():
    a = dec(d['img'][k]); ys, xs = np.nonzero(a[:, :, 3] > 0); p['com'] = [round(float(xs.mean()) + .5, 1), round(float(ys.mean()) + .5, 1)]
js = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
open(os.environ.get('OUTDIR', '/home/claude/hires') + '/data.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
open(os.environ.get('OUTDIR', '/home/claude/hires') + '/data_node.js', 'w').write('module.exports=' + js + '\n')
