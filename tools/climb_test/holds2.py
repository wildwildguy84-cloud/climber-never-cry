"""새 홀드 그림 (2픽셀 = 1도트): 실제 인공 홀드처럼 울퉁불퉁한 덩어리 모양, 볼트 구멍, 왼쪽 위 빛·오른쪽 아래 그늘,
벽에 지는 그림자 1도트. 팔레트 44색 안, 반투명 0. 같은 홀드는 어느 손발이 잡아도 같은 그림."""
import json, math, random, pathlib, numpy as np
from PIL import Image
ROOT = pathlib.Path('/home/claude/climber-never-cry')
PAL = set(json.load(open(ROOT / 'prototype/assets/palette.json'))['colors'])
def C(h):
    assert h in PAL, h
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
OUT = C('#261f37'); WALL_SH = C('#2a292a'); BOLT = C('#261f37')
WAYS = [('#cc7864', '#cf513f', '#93341e'), ('#ec9763', '#f48b1e', '#b8562e'), ('#facd96', '#ec9f75', '#b8562e'),
        ('#9e9d93', '#7f8b6a', '#4e504d'), ('#3b948b', '#25747b', '#1e4f6d'), ('#a8d4f2', '#486c67', '#1e4f6d'),
        ('#edcecf', '#a48cb9', '#493b47'), ('#f8dab4', '#cc7864', '#9d4a42')]
TYPES = ['jug', 'sloper', 'pinch', 'edge', 'pocket']
SIZE = 0.8   # 홀드끼리 붙어 보이지 않게 조금 작게 (가장 넓은 것 약 10도트 = 20픽셀)
def shape(t, rnd):
    """도트 격자 위 홀드 모양 함수 (x, y: 가운데 기준 도트)."""
    amp = rnd.uniform(.04, .09); ph = rnd.uniform(0, 6.3); tilt = rnd.uniform(-.25, .25)
    def blob(rx, ry):
        rx, ry = rx * SIZE, ry * SIZE
        def f(x, y):
            xr = x * math.cos(tilt) + y * math.sin(tilt); yr = -x * math.sin(tilt) + y * math.cos(tilt)
            a = math.atan2(yr, xr); r = 1 + amp * math.cos(3 * a + ph)          # 살짝 울퉁불퉁
            return (xr / rx) ** 2 + (yr / ry) ** 2 <= r * r
        return f
    if t == 'jug':
        return blob(5.4, 3.8)                                                                # 손잡이: 둥근 통, 위에 안쪽 그늘 줄
    if t == 'sloper': b = blob(5.6, 3.4); return lambda x, y: b(x, y + .8) and y < 3.2                    # 둥근 언덕
    if t == 'pinch': return blob(3.4, 4.9)                                                                  # 세로로 긴 덩어리
    if t == 'edge': return blob(6.0, 2.9)                                                            # 얇지 않은 넓은 턱 (5도트 높이)
    if t == 'pocket': return blob(4.6, 4.0)
def draw(t, way, seed):
    rnd = random.Random(seed); m = shape(t, rnd); N = 15; h = N // 2
    lt, md, dk = (C(c) for c in way)
    G = np.array([[m(x - h, y - h) for x in range(N)] for y in range(N)])
    for _ in range(2):   # 한 도트짜리 뾰족한 끝과 홈을 다듬는다
        nb = np.zeros_like(G, int)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)): nb += np.roll(np.roll(G, dy, 0), dx, 1)
        G = (G & (nb >= 2)) | (~G & (nb >= 3))
    inside = lambda x, y: 0 <= x < N and 0 <= y < N and bool(G[y, x])
    a = np.zeros((N, N, 4), np.uint8)
    for y in range(N):
        for x in range(N):
            if not inside(x, y):
                if inside(x - 1, y - 1) and not inside(x, y): a[y, x] = WALL_SH          # 벽에 지는 그림자 (오른쪽 아래)
                continue
            edge = not all(inside(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if edge: a[y, x] = OUT; continue
            up = not inside(x, y - 2) or not inside(x - 2, y)
            dn = not inside(x, y + 2) or not inside(x + 2, y)
            a[y, x] = lt if up and not dn else dk if dn else md
    if t == 'pocket':
        for y in range(h - 1, h + 1):
            for x in range(h - 1, h + 2): a[y, x] = OUT
    elif t == 'jug':
        for x in range(h - 3, h + 4):                                                       # 손가락이 걸리는 안쪽 턱
            if inside(x, h - 1) and inside(x, h - 2): a[h - 1, x] = OUT
        for x in range(h - 3, h + 4):
            if inside(x, h): a[h, x] = dk
    else:
        a[h, h] = BOLT                                                                     # 볼트 구멍
    im = Image.fromarray(a, 'RGBA'); return im.resize((N * 2, N * 2), Image.NEAREST)      # 2픽셀 = 1도트
def hold_for(p):
    """홀드 자리로 종류·색이 정해진다 (그릴 때마다 같다)."""
    k = int(round(p[0])) * 73856093 ^ int(round(p[1])) * 19349663
    rnd = random.Random(k); return draw(rnd.choice(TYPES), rnd.choice(WAYS), k)
if __name__ == '__main__':
    sheet = Image.new('RGBA', (len(WAYS) * 32, len(TYPES) * 32), (88, 83, 90, 255))
    for r, t in enumerate(TYPES):
        for c, w in enumerate(WAYS): sheet.alpha_composite(draw(t, w, r * 8 + c), (c * 32 + 1, r * 32 + 1))
    sheet.resize((sheet.width * 3, sheet.height * 3), 0).save('/home/claude/scripts/holds_new.png')
