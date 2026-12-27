"""확정된 발 3가지를 게임에 넣는다 (사용자 12-27 "나머지는 바뀐 거로 고정").
- 높이 올린 다리(leg1h, 움직인 발): 뒤꿈치를 든 신발 'tip'
- 옆으로 벌린 다리(stem, 두 발): 뒤꿈치를 낮춘 신발 'smear'
- 안쪽으로 돌린 다리(leg2h, 움직인 발): 신발을 뒤집어 바깥 모서리 'out'
자세 그림: 종아리를 발목 위 살색 줄에서 끊고, 그 줄 색 순서 그대로 폭만 줄여 신발 발목 구멍(원래 자리)까지 이어 그린다.
신발 자리·닿는 자리(tips)는 바꾸지 않는다. shoes[m] 끝에 모양 이름만 붙인다."""
import json, base64, io, sys
import numpy as np
from PIL import Image
SRC = sys.argv[1]
s = open(SRC).read().strip(); d = json.loads(s[len('const CLIMB_DATA='):].rstrip(';'))
BASE = {1: (135, 164), 3: (59, 163)}; BASE_F = {1: (132, 163), 3: (56, 164)}   # -f 는 좌우 뒤집은 자세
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
def join(a, sh, cut=7, ank=4):
    left = sh[2]; ac = sh[0] + (8.5 if left else 4.5); ay = sh[1] + 1      # 신발 발목 구멍 가운데 (원래 자리)
    rows, bot = leg_rows(a, int(round(ac)), ay)
    if bot is None or len(rows) < 6: return False
    def bright(y):
        l, r = rows[y]; px = [a[y, x] for x in range(l, r + 1)]; return sum(1 for p in px if p[0] > 180) / len(px)
    cand = [y for y in range(bot - cut, bot - cut - 8, -1) if y in rows and rows[y][1] - rows[y][0] >= 3 and bright(y) >= 0.7]
    if not cand: return False
    yc = cand[0]; l0, r0 = rows[yc]; src = [a[yc, x].copy() for x in range(l0, r0 + 1)]
    for y in range(yc + 1, max(bot, ay) + 4):
        for x in range(int(ac) - 12, int(ac) + 13):
            if 0 <= x < a.shape[1] and 0 <= y < a.shape[0]: a[y, x, 3] = 0
    c0 = (l0 + r0) / 2; w0 = r0 - l0 + 1
    for y in range(yc + 1, ay + 2):
        t = (y - yc) / (ay + 1 - yc); w = max(ank, round(w0 + (ank + 2 - w0) * min(1, t * 1.15)))
        c = c0 + (ac - c0) * t; l = int(round(c - w / 2))
        for i in range(w):
            j = round(i * (len(src) - 1) / max(1, w - 1))
            if 0 <= l + i < a.shape[1] and 0 <= y < a.shape[0]: a[y, l + i] = src[j]
    return True
stat = {'tip': 0, 'smear': 0, 'out': 0, 'skip': 0}
for k, p in d['poses'].items():
    lab = p.get('label'); kind = {'leg1h': 'tip', 'stem': 'smear', 'leg2h': 'out'}.get(lab)
    if not kind: continue
    B0 = BASE_F if k.endswith('-f') else BASE
    feet = [1, 3] if lab == 'stem' else [m for m in (1, 3) if p['shoes'][m] and tuple(p['shoes'][m][:2]) != B0[m]]
    a = dec(d['img'][k]); ch = False
    for m in feet:
        sh = p['shoes'][m]
        if not sh: continue
        if join(a, sh): p['shoes'][m] = sh[:3] + [kind]; stat[kind] += 1; ch = True
        else: stat['skip'] += 1
    if ch: d['img'][k] = uri(a)
print(stat)
js = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
open('/home/claude/hires/data.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
open('/home/claude/hires/data_node.js', 'w').write('module.exports=' + js + '\n')
