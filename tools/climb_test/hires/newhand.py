"""게임 손을 새 손 7단계(hand7.py)로 바꾼다 (사용자 12-27 "이대로 넣어").
자세 그림에 남은 원본 손등(끝마디는 이미 떼어 둠)을 지우고, 손 자리를 [x0, y0, left, lean] 으로 적는다.
x0, y0 = 손 그림(36x17)의 왼쪽 위가 자세 그림에서 놓이는 자리. 손가락 묶음은 원래 닿던 자리(fy 줄, 손가락 가운데)에, 손목은 팔뚝 가운데에.
화면에서는 뻗는 동안 1(편 손), 홀드에 닿으면 2~6을 차례로 그린다."""
import json, base64, io, sys
import numpy as np
from PIL import Image
sys.path.insert(0, '/home/claude/hires'); import hand7 as F
SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/hires/data.js'
s = open(SRC).read().strip(); d = json.loads(s[len('const CLIMB_DATA='):].rstrip(';'))
HAIR = {(114,38,20),(147,52,30),(98,35,30),(68,19,23),(41,17,18),(79,52,47)}
# 손을 지울 때는 손 색(살색·초크·손 테두리)만 지운다. 머리카락·옷·초크백 픽셀은 남긴다 (12-27 몸 위에 구멍 나던 것 고침)
HANDC = {(247,184,133),(250,205,150),(236,159,117),(248,218,180),(204,120,100),(218,176,152),(236,151,99),(245,231,211),(157,74,66),(237,206,207),(207,191,180),(157,118,100),(164,140,185),(232,215,212)}
def handpx(a, y, x): return 0 <= y < a.shape[0] and 0 <= x < a.shape[1] and a[y, x, 3] and tuple(int(v) for v in a[y, x, :3]) in HANDC
LMAX = 3
def dec(u): return np.array(Image.open(io.BytesIO(base64.b64decode(u.split(',',1)[1]))).convert('RGBA'))
def uri(a):
    b = io.BytesIO(); Image.fromarray(a, 'RGBA').save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def skin(a, y, x): return 0 <= y < a.shape[0] and 0 <= x < a.shape[1] and a[y, x, 3] and tuple(int(v) for v in a[y, x, :3]) not in HAIR
def span(a, y, cx, lo, hi):
    if not skin(a, y, cx):
        for dx in (1, -1, 2, -2, 3, -3):
            if skin(a, y, cx + dx): cx += dx; break
        else: return None
    l = r = cx
    while l - 1 >= lo and skin(a, y, l - 1): l -= 1
    while r + 1 <= hi and skin(a, y, r + 1): r += 1
    return l, r
stat = {'hands': 0, 'lean': {}, 'jog': {}}
for k, p in d['poses'].items():
    if not any(p['hands']): continue
    a = dec(d['img'][k]); changed = False
    for m in (0, 2):
        hd = p['hands'][m]
        if not hd: continue
        fy, runs, left = hd[0], hd[1], hd[2]
        lo, hi = min(r[0] for r in runs) - 3, max(r[1] for r in runs) + 3
        cx = sum((r[0] + r[1]) / 2 for r in runs) / len(runs)
        rows = []; c = int(round(cx))
        for y in range(fy + 1, fy + 16):
            sp = span(a, y, c, lo - 4, hi + 4); rows.append(sp)
            if sp: c = (sp[0] + sp[1]) // 2
        w = [(r[1] - r[0] + 1) if r else 0 for r in rows]
        o = next((i for i in range(3, 15) if 0 < w[i] <= 6), 8)
        # 원본 손(손등·엄지·남은 끝마디 조각) 지우기: 손목 줄 위, 손 둘레 상자 안의 살 픽셀 (머리카락은 남김)
        for y in range(max(0, fy - 8), fy + 1 + o):
            for x in range(max(0, lo - 4), min(a.shape[1], hi + 5)):
                if handpx(a, y, x): a[y, x, 3] = 0
        fr = rows[9] or rows[8] or rows[o]
        fc = (fr[0] + fr[1]) / 2 if fr else cx
        # 화면 기준 오른손 그림(엄지 왼쪽). 왼손(left)은 좌우를 뒤집어 그린다
        want = ((cx - fc) if not left else (fc - cx)) - 0.5   # 뒤집기 전 그림에서 손가락 묶음이 손목보다 옆으로 가 있는 칸
        lean = int(max(-LMAX, min(LMAX, round(want))))
        ex = want - lean                                       # 다 못 기울인 만큼은 반씩 손 전체를 손목 쪽으로 옮긴다
        # 손가락 가운데(그림 x = 6.5+OX+lean, 뒤집으면 35-그것)를 cx+0.5 에
        fxc = 6.5 + F.OX + lean + 0.5
        if left: fxc = 36 - fxc
        x0 = int(round(cx + 0.5 - fxc - (ex / 2 if not left else -ex / 2))); y0 = fy - 3
        p['hands'][m] = [x0, y0, bool(left), lean]
        wxc = (6 + F.OX + 0.5) if not left else 36 - (6 + F.OX + 0.5)
        jog = round((x0 + wxc) - (fc + 0.5)); stat['jog'][jog] = stat['jog'].get(jog, 0) + 1
        stat['lean'][lean] = stat['lean'].get(lean, 0) + 1; stat['hands'] += 1; changed = True
    if changed: d['img'][k] = uri(a)
# 손 그림: 'R'/'L' + lean → 6단계 (1 편 손 … 6 엄지까지 감싼 손)
HI = {}
for lean in range(-LMAX, LMAX + 1):
    for side in 'RL':
        fr = []
        for n, f, t in F.STAGES:
            im = np.array(F.hand(f, t, lean))
            if side == 'L': im = im[:, ::-1].copy()
            fr.append(uri(im))
        HI[side + str(lean)] = fr
d['handImg'] = HI
print(json.dumps(stat, ensure_ascii=False))
js = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
open('/home/claude/hires/data.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
open('/home/claude/hires/data_node.js', 'w').write('module.exports=' + js + '\n')
