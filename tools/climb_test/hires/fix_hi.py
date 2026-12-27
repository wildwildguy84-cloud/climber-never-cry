"""고해상도 자세 다듬기(1px = 1도트): 1) 머리 왼쪽 아래 머리카락 윤곽을 매끈하게 2) 왼쪽 엉덩이 반바지·다리 고리를 끊김 없이 다시 그린다. 원본 색만 쓴다."""
import numpy as np
HAIR = {(114,38,20),(147,52,30),(98,35,30),(68,19,23),(41,17,18),(79,52,47)}
SKIN = {(247,184,133),(250,205,150),(204,120,100),(236,159,117),(157,74,66),(194,110,74),(248,218,180),(245,231,211),(236,151,99),(226,125,84),(218,176,152)}
def lerp(pts, v):
    for (a, b), (c, d) in zip(pts, pts[1:]):
        if a <= v <= c: return b + (d - b) * (v - a) / (c - a) if c != a else b
    return pts[0][1] if v < pts[0][0] else pts[-1][1]
def fix_head(a, cx=106.5, cy=43.0, rx=12.6, ry=11.6):
    for y in range(28, 54):
        for x in range(80, 107):
            c = tuple(int(v) for v in a[y, x, :3]); on = a[y, x, 3] > 0
            e = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2
            if y > 49: continue                       # 목 띠는 그대로
            if e > 1.0 and on and c in HAIR: a[y, x, 3] = 0           # 윤곽 밖으로 튀어나온 머리카락 덩어리
            elif e <= 1.0:
                if not on or c not in HAIR and c not in SKIN: a[y, x, :3] = (114, 38, 20); a[y, x, 3] = 255
                if e > 0.80 and x < cx: a[y, x, :3] = (68, 19, 23) if e > 0.9 else (98, 35, 30); a[y, x, 3] = 255   # 바깥 테두리는 어둡게
    return a
def fix_hip(a):
    EDGE = [(100, 94), (104, 90), (108, 87), (113, 85), (118, 84)]          # 반바지 왼쪽 윤곽 (y → x)
    BAND = [(83, 117), (90, 119.5), (97, 121)]                              # 다리 고리 위쪽 선 (x → y)
    for y in range(100, 127):
        for x in range(81, 96):
            c = tuple(int(v) for v in a[y, x, :3]); on = a[y, x, 3] > 0
            xl = lerp(EDGE, y); yb = lerp(BAND, x)
            if y < yb and x >= xl:                         # 반바지 천
                d = x - xl
                col = (41, 17, 18) if d < 1 else (184, 86, 46) if d < 2 else (224, 92, 30) if d < 4 or 7 <= d < 8 else (244, 139, 30)   # 천 주름 한 줄
                if y < 103: col = (41, 17, 18) if d < 1 else (98, 35, 30)   # 위쪽 허리띠 쪽
                a[y, x, :3] = col; a[y, x, 3] = 255
            elif yb <= y < yb + 3 and x >= xl - 1:          # 다리 고리 (끊김 없는 띠)
                a[y, x, :3] = [(147, 52, 30), (98, 35, 30), (68, 19, 23)][int(y - yb)]; a[y, x, 3] = 255
            elif on and c not in SKIN: a[y, x, 3] = 0       # 다리 살이 아닌 자투리는 지운다
    return a
def fix(im, legs='N'):
    from PIL import Image
    a = np.array(im.convert('RGBA')).copy(); a = fix_head(a)
    if legs != 'L': a = fix_hip(a)   # L은 왼다리를 들어 올린 그림이라 엉덩이 쪽이 다르다
    return Image.fromarray(a, 'RGBA')
