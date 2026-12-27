"""손: 홀드를 쥔 손 (1픽셀 = 1도트, 원본 살색만). 손가락 4개가 홀드 윗면 위로 굽어 걸리고, 그 아래 손등·엄지·손목이 이어진다."""
import numpy as np
C = {'o': (157, 74, 66), 's': (204, 120, 100), 'k': (236, 159, 117), 'K': (247, 184, 133), 'H': (250, 205, 150), 'W': (248, 218, 180)}
GRIPHAND = [   # 오른손 (엄지가 왼쪽 = 몸 안쪽). 손가락은 한 덩어리로 둥글게 말아 홀드를 감싸 쥔다. 왼손은 좌우로 뒤집는다
    "...oooo....",
    ".ooHWWHoo..",
    "oHWWHWWHKo.",
    "oKHKKHKKkko",
    "okKKKKKKkso",
    "TTkKKKKKkso",
    "oTTKKKKkkso",
    ".ooKKKKkso.",
    "...oKKKkso.",
    "...okKkso..",
]
C['T'] = (236, 159, 117)
GRIP = 2          # 이 줄이 홀드 윗면에 닿는다 (손가락 끝은 그 위로 굽어 걸림)
SKIN = {(247,184,133),(250,205,150),(236,159,117),(248,218,180),(245,231,211),(204,120,100),(218,176,152),(207,191,180),(232,215,212),(157,74,66),(236,151,99)}
HAIR = {(114,38,20),(147,52,30),(98,35,30),(68,19,23),(41,17,18),(79,52,47)}
def refist(a, tip, left=None):
    tx, ty = int(round(tip[0])), int(round(tip[1])); H, W = a.shape[:2]
    pts = [(y, x) for y in range(max(0, ty - 8), min(H, ty + 7)) for x in range(max(0, tx - 7), min(W, tx + 8)) if a[y, x, 3] and tuple(int(v) for v in a[y, x, :3]) in SKIN]
    if len(pts) < 12: return list(tip)          # 손이 가려진 그림(머리 뒤 등)은 그대로
    if left is None: left = tx < W / 2
    for y in range(max(0, ty - 9), min(H, ty + 5)):          # 펼친 손가락과 손바닥을 지운다
        for x in range(max(0, tx - 8), min(W, tx + 9)):
            if a[y, x, 3] and tuple(int(v) for v in a[y, x, :3]) not in HAIR: a[y, x, 3] = 0
    keep = [any(0 <= x + d < W and ty + 10 < H and a[ty + 10, x + d, 3] for d in (-1, 0, 1)) for x in range(W)]
    for y in range(ty + 5, min(H, ty + 10)):                 # 팔뚝으로 이어지지 않는 손가락 자투리
        for x in range(max(0, tx - 8), min(W, tx + 9)):
            if a[y, x, 3] and not keep[x]: a[y, x, 3] = 0
    rows = [r[::-1] for r in GRIPHAND] if left else GRIPHAND
    w = len(rows[0]); x0 = tx - w // 2; y0 = ty - 2
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '.': continue
            y, x = y0 + j, x0 + i
            if 0 <= y < H and 0 <= x < W: a[y, x, :3] = C[ch]; a[y, x, 3] = 255
    return [x0 + w / 2, y0 + GRIP + 0.5]
