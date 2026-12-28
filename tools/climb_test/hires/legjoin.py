"""발목 잇기 (12-27, 폰 화면에서 신발이 다리와 떨어져 보이던 것 고침).
모든 발: 자세 그림의 종아리를 발목 위 살색 줄(cut)에서 끊고, 그 아래 다리·자투리를 지운다.
끊은 줄의 색 순서를 legcut 에 적어 두면, 화면에서 신발이 홀드에 맞춰 놓인 자리까지 그 색으로 폭을 줄여 이어 그린다.
확정된 발 3가지(높이 올린 다리 tip, 옆으로 벌린 다리 smear, 안쪽으로 돌린 다리 out)는 shoes[m] 끝에 모양 이름."""
import json, base64, io, sys
import numpy as np
from PIL import Image
SRC = sys.argv[1]
s = open(SRC).read().strip(); d = json.loads(s[len('const CLIMB_DATA='):].rstrip(';'))
BASE = {1: (135, 164), 3: (59, 163)}; BASE_F = {1: (132, 163), 3: (56, 164)}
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
    for y in range(yc + 1, max(bot, ay) + 14):           # 끊은 줄 아래 원본 다리·발 (다리 색·그늘만, 옷·머리·다른 발은 남김)
        for x in range(max(0, lo), min(a.shape[1], hi + 1)):
            if 0 <= y < a.shape[0] and a[y, x, 3] and not near_other(y, x) and tuple(int(v) for v in a[y, x, :3]) in (LEGC | DARK): a[y, x, 3] = 0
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
            if (len(comp) < 24 and not edge) or thin:
                for cy, cx in comp: a[cy, cx, 3] = 0
    return [yc, l0, cols]
stat = {'cut': 0, 'nocut': 0, 'tip': 0, 'smear': 0, 'out': 0}
for k, p in d['poses'].items():
    lab = p.get('label'); kind = {'leg1h': 'tip', 'stem': 'smear', 'leg2h': 'out'}.get(lab)
    B0 = BASE_F if k.endswith('-f') else BASE
    vfeet = ([1, 3] if lab == 'stem' else [m for m in (1, 3) if p['shoes'][m] and tuple(p['shoes'][m][:2]) != B0[m]]) if kind else []
    a = dec(d['img'][k]); lc = [None, None, None, None]
    def ank(m):
        sh = p['shoes'][m]; return (sh[0] + (8.5 if sh[2] else 4.5), sh[1] + 1) if sh else None
    for m in (1, 3):
        sh = p['shoes'][m]
        if not sh: continue
        c = cut(a, sh, other=ank(4 - m))
        if c: lc[m] = c; stat['cut'] += 1
        else: stat['nocut'] += 1
        if m in vfeet: p['shoes'][m] = sh[:3] + [kind]; stat[kind] += 1
    p['legcut'] = lc; d['img'][k] = uri(a)
print(stat)
js = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
open('/home/claude/hires/data.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
open('/home/claude/hires/data_node.js', 'w').write('module.exports=' + js + '\n')
