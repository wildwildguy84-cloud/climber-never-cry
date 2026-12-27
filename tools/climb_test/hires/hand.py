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
LAST = {}; NODRAW = False   # NODRAW: 손을 그림에 굽지 않고 지우기만 한다 (화면에서 홀드에 맞춰 그림)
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
    if NODRAW: LAST['origin'] = (tx, ty, bool(left)); return [tx + 0.5, ty + 0.5]
    rows = [r[::-1] for r in GRIPHAND] if left else GRIPHAND
    w = len(rows[0]); x0 = tx - w // 2; y0 = ty - 2
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '.': continue
            y, x = y0 + j, x0 + i
            if 0 <= y < H and 0 <= x < W: a[y, x, :3] = C[ch]; a[y, x, 3] = 255
    return [x0 + w / 2, y0 + GRIP + 0.5]

def regrip(a, tip, left=None):
    """원본 손 모양은 그대로 두고 그립만 더한다: 손가락 끝마디(맨 위 몇 줄)만 접어 지우고, 접힌 자리를 기록한다.
    접힌 손가락 끝(마디 윤곽·밝은 마디)은 화면에서 홀드 종류에 맞춰 그린다. 손등·손목·엄지는 원본 그대로."""
    tx, ty = int(round(tip[0])), int(round(tip[1])); H, W = a.shape[:2]
    def hand_px(y, x): return 0 <= y < H and 0 <= x < W and a[y, x, 3] and tuple(int(v) for v in a[y, x, :3]) not in HAIR
    pts = [(y, x) for y in range(max(0, ty - 8), min(H, ty + 7)) for x in range(max(0, tx - 7), min(W, tx + 8)) if a[y, x, 3] and tuple(int(v) for v in a[y, x, :3]) in SKIN]
    if len(pts) < 12: return list(tip)
    if left is None: left = tx < W / 2
    ys = [y for y, x in pts if abs(x - tx) <= 6]
    yt = min(ys) if ys else ty
    fy = yt + 3                      # 이 줄 위(끝마디)를 접는다
    runs, x = [], tx - 8
    while x <= tx + 8:
        if hand_px(fy + 1, x):
            x0 = x
            while x <= tx + 8 and hand_px(fy + 1, x): x += 1
            runs.append([x0, x - 1])
        x += 1
    if not runs: return list(tip)
    lo, hi = min(r[0] for r in runs) - 1, max(r[1] for r in runs) + 1
    y0c, x0c = max(0, yt - 2), max(0, lo); crop = np.zeros((fy + 1 - y0c, min(W, hi + 1) - x0c, 4), np.uint8)   # 편 손가락 끝마디 (뻗는 동안 화면에서 다시 그린다)
    for y in range(max(0, yt - 2), fy + 1):
        for xx in range(max(0, lo), min(W, hi + 1)):
            if hand_px(y, xx): crop[y - y0c, xx - x0c] = a[y, xx]; a[y, xx, 3] = 0
    LAST['open'] = (x0c, y0c, crop)
    cx = sum((r[0] + r[1]) / 2 for r in runs) / len(runs)
    LAST['origin'] = (fy, runs, bool(left))
    return [round(cx + 0.5, 2), fy + 1.5]
