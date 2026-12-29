# 무릎 아래 굽히기 시안 (12-29 사용자 '시안 먼저'). 허벅지·몸은 원본 그대로, 정강이만 무릎을 축으로 원본 색 그대로 돌려(가장 가까운 칸 색, 번짐 없음) 다시 놓는다.
# python3 shinbend.py <pose.png> <meta.json> <out_dir>   meta: {"legs":{"3":{"knee":[83,136],"angles":[...],"scale":[...]}}, "pose":{...}}
import sys, json, math, os
from PIL import Image
src, metaf, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
im = Image.open(src).convert('RGBA'); W, H = im.size; px = im.load()
meta = json.load(open(metaf)); P = meta['pose']
def shin_mask(K, d0, side):
    m = set()
    for y in range(H):
        for x in range(W):
            if px[x, y][3] == 0: continue
            if (side < 0 and x >= 104) or (side > 0 and x < 104): continue
            u = (x + .5 - K[0]) * d0[0] + (y + .5 - K[1]) * d0[1]
            if u > -0.5 and y > K[1] - 8: m.add((x, y))
    return m
res = {}
for ms, L in meta['legs'].items():
    m = int(ms); lc = P['legcut'][m]; K = L['knee']; side = -1 if K[0] < 104 else 1
    C0 = [lc[1] + (len(lc[2]) - 1) / 2 + .5, lc[0] + .5]
    v0 = [C0[0] - K[0], C0[1] - K[1]]; L0 = math.hypot(*v0); d0 = [v0[0] / L0, v0[1] / L0]; n0 = [-d0[1], d0[0]]
    mask = shin_mask(K, d0, side)
    for ang in L['angles']:
        for sc in L.get('scale', [1.0]):
            a = math.radians(ang); d1 = [d0[0] * math.cos(a) - d0[1] * math.sin(a), d0[0] * math.sin(a) + d0[1] * math.cos(a)]; n1 = [-d1[1], d1[0]]; L1 = L0 * sc
            o = im.copy(); op = o.load()
            KEEP = 2.5   # 무릎 바로 아래 몇 줄은 원본 그대로 둔다 (무릎 모양)
            for (x, y) in mask:
                u = (x + .5 - K[0]) * d0[0] + (y + .5 - K[1]) * d0[1]
                if u > KEEP: op[x, y] = (0, 0, 0, 0)
            # 새 정강이: 원본 정강이 칸을 잘게(3x3) 나눠 앞으로 옮겨 찍는다. 무릎에서 6줄에 걸쳐 조금씩 굽어(한 점에서 꺾이지 않게), 길이는 무릎 아래부터 sc배
            endy = K[1] + d1[1] * L1
            BEND = 6.0
            for (x, y) in sorted(mask, key=lambda q: (q[0] + .5 - K[0]) * d0[0] + (q[1] + .5 - K[1]) * d0[1]):
                for sx3 in (1/6, .5, 5/6):
                    for sy3 in (1/6, .5, 5/6):
                        qx, qy = x + sx3 - K[0], y + sy3 - K[1]; u = qx * d0[0] + qy * d0[1]; w = qx * n0[0] + qy * n0[1]
                        if u <= KEEP: continue
                        t = min(1.0, (u - KEEP) / BEND); ph = a * t
                        uu = KEEP + (u - KEEP) * sc
                        dx_, dy_ = d0[0] * math.cos(ph) - d0[1] * math.sin(ph), d0[0] * math.sin(ph) + d0[1] * math.cos(ph)
                        # 굽는 동안은 지나온 길을 따라 (원호에 가깝게): 굽기 전 KEEP까지는 원래 방향, 그 뒤는 평균 방향으로
                        ph2 = a * t / 2 if t < 1 else a - a * BEND / (2 * max(uu - KEEP, BEND))
                        mx, my = d0[0] * math.cos(ph2) - d0[1] * math.sin(ph2), d0[0] * math.sin(ph2) + d0[1] * math.cos(ph2)
                        cx_ = K[0] + KEEP * d0[0] + (uu - KEEP) * mx; cy_ = K[1] + KEEP * d0[1] + (uu - KEEP) * my
                        tx, ty = cx_ + w * (-dy_), cy_ + w * dx_
                        X, Y = int(math.floor(tx)), int(math.floor(ty))
                        if 0 <= X < W and 0 <= Y < H: op[X, Y] = px[x, y]
            # 끝 자리: 실제 끝 점
            tipx = K[0] + KEEP * d0[0]; tipy = K[1] + KEEP * d0[1]
            ph2 = a - a * BEND / (2 * max((L0 - KEEP) * sc, BEND)); mx, my = d0[0] * math.cos(ph2) - d0[1] * math.sin(ph2), d0[0] * math.sin(ph2) + d0[1] * math.cos(ph2)
            endy = tipy + (L0 - KEEP) * sc * my
            # 무릎에서 돌린 자리 바깥쪽에 생긴 틈을 둘레 색으로 메운다 (무릎 반지름 9칸 안, 빈 칸 둘레 8칸 중 5칸 넘게 다리면)
            for it in range(3):
                fill = []
                for y in range(int(K[1]) - 6, int(K[1]) + 12):
                    for x in range(int(K[0]) - 10, int(K[0]) + 11):
                        if not (0 <= x < W and 0 <= y < H) or op[x, y][3]: continue
                        if math.hypot(x + .5 - K[0], y + .5 - K[1]) > 9: continue
                        nb = [op[x + i, y + j] for i in (-1, 0, 1) for j in (-1, 0, 1) if (i or j) and 0 <= x + i < W and 0 <= y + j < H and op[x + i, y + j][3]]
                        if len(nb) >= 5: fill.append((x, y, max(set(nb), key=nb.count)))
                for x, y, c in fill: op[x, y] = c
            # 돌리며 생긴 들쭉날쭉한 가장자리 다듬기: 정강이 자리에서 홀로 삐져나온 칸은 빼고, 움푹 빈 칸은 둘레 색으로 (무릎 아래만)
            def legside(x): return (x < 104) if side < 0 else (x >= 104)
            for it in range(2):
                rm, add = [], []
                for y in range(int(K[1]) + 2, min(H, int(endy) + 1)):
                    for x in range(W):
                        if not legside(x): continue
                        nb = [op[x + i, y + j] for i in (-1, 0, 1) for j in (-1, 0, 1) if (i or j) and 0 <= x + i < W and 0 <= y + j < H and op[x + i, y + j][3]]
                        if op[x, y][3] and len(nb) <= 2: rm.append((x, y))
                        elif not op[x, y][3] and len(nb) >= 6: add.append((x, y, max(set(nb), key=nb.count)))
                for x, y in rm: op[x, y] = (0, 0, 0, 0)
                for x, y, c in add: op[x, y] = c
            # 끝은 가로 한 줄로 끊는다 (그 아래는 draw.js가 발목·신발을 잇는다)
            yc = int(math.floor(endy)) - 1
            row = [x for x in range(W) if op[x, yc][3] and ((x < 104) if side < 0 else (x >= 104))]
            if not row: continue
            l0 = min(row); l1 = max(row)
            for y in range(yc + 1, H):
                for x in range(W):
                    if ((x < 104) if side < 0 else (x >= 104)) and (x, y) not in [] and op[x, y][3] and y > yc and abs(x - (l0 + l1) / 2) < 14 and y > K[1] + 4: op[x, y] = (0, 0, 0, 0)
            cols = ['#%02x%02x%02x' % op[x, yc][:3] for x in range(l0, l1 + 1)]
            nlc = [yc, l0, cols, d1[0] / d1[1]]
            c0n = l0 + (len(cols) - 1) / 2 + .5; dx = c0n - C0[0]; dy = (yc + .5) - C0[1]
            sh = P['shoes'][m][:]; sh[0] = round(sh[0] + dx); sh[1] = round(sh[1] + dy)
            tp = P['tips'][m][:]; tp[0] = tp[0] + round(dx); tp[1] = tp[1] + round(dy)
            key = 'mock-m%d-a%+d-s%.2f' % (m, ang, sc)
            o.save(os.path.join(out, key + '.png'))
            res[key] = {'m': m, 'legcut': nlc, 'shoe': sh, 'tip': tp}
json.dump(res, open(os.path.join(out, 'mock.json'), 'w'))
print(len(res))
