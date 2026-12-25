"""픽셀 홀드·벽·별빛 그림 생성 (AGENTS.md 픽셀아트 규칙).
팔레트(prototype/assets/palette.json) 안의 색만 쓰고, 반투명·안티앨리어싱 없이 1px 한 색으로 찍는다.
출력: prototype/assets/holds-pixel/
  holds.png   — 홀드 종류(행) × 색 8가지(열). 칸 크기 CELL×CELL, 그림은 칸 가운데.
  holds-lit.png — 같은 배치, 잡을 수 있는 홀드용 은색 테두리판.
  wall.png    — 이음매 없이 반복되는 바위 벽 128×128.
  star.png    — 은색 별빛 4단계(7×7씩 가로로).
사용: python3 tools/pixel_holds.py"""
import json, math, pathlib, random
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'prototype/assets/holds-pixel'; OUT.mkdir(parents=True, exist_ok=True)
PAL = set(json.load(open(ROOT / 'prototype/assets/palette.json'))['colors'])
def C(h):
    assert h in PAL, h
    return tuple(int(h[i:i+2], 16) for i in (1, 3, 5)) + (255,)
OUTLINE = C('#261f37')
# HOLD_COLORS 순서: 빨강, 주황, 노랑, 초록, 청록, 파랑, 보라, 분홍 → 팔레트 3단(밝음, 중간, 어두움)
WAYS = [('#cc7864', '#cf513f', '#93341e'), ('#ec9763', '#f48b1e', '#b8562e'), ('#facd96', '#ec9f75', '#b8562e'),
        ('#9e9d93', '#7f8b6a', '#4e504d'), ('#3b948b', '#25747b', '#1e4f6d'), ('#a8d4f2', '#486c67', '#1e4f6d'),
        ('#edcecf', '#a48cb9', '#493b47'), ('#f8dab4', '#cc7864', '#9d4a42')]
TYPES = ['jug', 'pocket', 'crimp', 'sloper', 'pinch', 'volume', 'chip']
CELL = 32
def mask(t):
    """홀드 모양: 칸 좌표(가운데 기준) → 안/밖. 화소 중심으로 판정해 계단 모양 외곽(안티앨리어싱 없음)."""
    def ell(rx, ry, cx=0, cy=0): return lambda x, y: ((x-cx)/rx)**2 + ((y-cy)/ry)**2 <= 1
    if t == 'jug':   e = ell(7, 5); return lambda x, y: e(x, y) and not (y < -1 and abs(x) < 4)  # 위가 파인 손잡이
    if t == 'pocket': return ell(6.5, 5)
    if t == 'crimp': return lambda x, y: abs(x) <= 7.5 and -2.5 <= y <= 2.5 and not (abs(x) > 6.5 and abs(y) > 1.5)
    if t == 'sloper': return lambda x, y: ell(9, 5.5, 0, 1)(x, y) and y > -3.5
    if t == 'pinch': return ell(4, 7)
    if t == 'volume': return lambda x, y: y <= 9.5 and y >= -10.5 + abs(x) * 1.45 - 0 and abs(x) <= 13
    if t == 'chip': return ell(3.5, 2.5)
def draw_hold(t, way, lit):
    lt, md, dk = (C(h) for h in way)
    if t == 'volume': lt, md, dk = C('#81807d'), C('#6a6867'), C('#4e504d')  # 볼륨은 회색 판, 가운데 작은 색 홀드
    m = mask(t); im = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0)); px = im.load(); h = CELL // 2
    inside = lambda x, y: 0 <= x < CELL and 0 <= y < CELL and m(x - h + .5, y - h + .5)
    for y in range(CELL):
        for x in range(CELL):
            if not inside(x, y): continue
            edge = not all(inside(x+dx, y+dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if edge: px[x, y] = OUTLINE; continue
            # 빛은 왼쪽 위에서: 위·왼쪽 가장자리 밝게, 아래·오른쪽 어둡게
            up = not inside(x, y-2) or not inside(x-2, y-1)
            dn = not inside(x, y+2) or not inside(x+2, y+1)
            px[x, y] = lt if up and not dn else dk if dn else md
    if t == 'pocket':  # 손가락 구멍
        for y in range(h-2, h+1):
            for x in range(h-3, h+3):
                if abs(x - h + .5) + abs(y - h + 1) <= 3: px[x, y] = OUTLINE
    if t == 'jug':
        for x in range(h-3, h+3): px[x, h-1] = dk  # 손잡이 안쪽 그늘
    if t == 'volume':  # 볼륨 위 작은 색 홀드
        for y in range(h, h+4):
            for x in range(h-3, h+3):
                d = ((x-h+.5)/3)**2 + ((y-h-1.5)/2)**2
                if d <= 1: px[x, y] = OUTLINE if d > .45 else (C(way[0]) if y == h+1 else C(way[1]))
    if lit:  # 은색 테두리: 외곽선 바깥 1px에 은색, 위·왼쪽은 더 밝게
        src = im.copy().load()
        for y in range(CELL):
            for x in range(CELL):
                if src[x, y][3]: continue
                n = [(x+dx, y+dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
                if any(0 <= a < CELL and 0 <= b < CELL and src[a, b][3] for a, b in n):
                    hi = (0 <= x+1 < CELL and src[x+1, y][3]) or (0 <= y+1 < CELL and src[x, y+1][3])
                    px[x, y] = C('#f5e7d3') if hi else C('#cfbfb4')
    return im
for lit, name in ((False, 'holds.png'), (True, 'holds-lit.png')):
    sheet = Image.new('RGBA', (CELL * len(WAYS), CELL * len(TYPES)), (0, 0, 0, 0))
    for r, t in enumerate(TYPES):
        for c, w in enumerate(WAYS): sheet.paste(draw_hold(t, w, lit), (c * CELL, r * CELL))
    sheet.save(OUT / name)
# 바위 벽: 보로노이 판 + 금(어두운 선) + 위쪽 모서리 밝은 선 + 볼트 구멍. 상하좌우 이음매 없이 반복.
random.seed(25); S = 128
pts = [(random.uniform(0, S), random.uniform(0, S)) for _ in range(22)]
tones = [C(h) for h in ('#58535a', '#4e504d', '#58535a', '#58535a', '#4e504d')]
def near(x, y):
    best = []
    for i, (a, b) in enumerate(pts):
        for ox in (-S, 0, S):
            for oy in (-S, 0, S):
                best.append((math.hypot(x - a - ox, y - b - oy), i))
    best.sort(); return best[0], best[1]
wall = Image.new('RGBA', (S, S)); wp = wall.load(); owner = {}
for y in range(S):
    for x in range(S):
        (d1, i1), (d2, i2) = near(x + .5, y + .5); owner[x, y] = i1
        wp[x, y] = C('#403e42') if d2 - d1 < 1.1 else tones[i1 % len(tones)]
for y in range(S):  # 판 위쪽 모서리 밝게 (금 바로 아래 한 줄)
    for x in range(S):
        if wp[x, y] != C('#403e42') and wp[x, (y - 1) % S] == C('#403e42') and random.random() < .45: wp[x, y] = C('#6a6867')
rnd = random.Random(7)
for _ in range(260):  # 바위 알갱이 점
    x, y = rnd.randrange(S), rnd.randrange(S)
    if wp[x, y] in (C('#58535a'), C('#4e504d')): wp[x, y] = C('#403e42') if rnd.random() < .6 else C('#6a6867')
for bx, by in ((20, 28), (84, 20), (52, 76), (110, 96), (14, 108)):  # 볼트 구멍(티너트)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            wp[(bx+dx) % S, (by+dy) % S] = C('#2a292a') if (dx, dy) == (0, 0) else C('#403e42') if dy >= 0 else C('#81807d')
wall.save(OUT / 'wall.png')
# 은색 별빛 4단계 (7×7): 점 → 작은 십자 → 큰 십자 → 작은 십자
star = Image.new('RGBA', (28, 7), (0, 0, 0, 0)); sp = star.load()
W1, W2, W3 = C('#f5e7d3'), C('#cfbfb4'), C('#a8d4f2')
def plus(o, arm):
    sp[o+3, 3] = W1
    for k in range(1, arm+1):
        for p in ((o+3+k, 3), (o+3-k, 3), (o+3, 3+k), (o+3, 3-k)): sp[p] = W1 if k < arm else W2
    if arm >= 3:
        for p in ((o+2, 2), (o+4, 2), (o+2, 4), (o+4, 4)): sp[p] = W3
plus(0, 0); plus(7, 1); plus(14, 3); plus(21, 2)
star.save(OUT / 'star.png')
print('holds', len(TYPES), 'x', len(WAYS), '| wall', S, '| star 4 frames ->', OUT)
