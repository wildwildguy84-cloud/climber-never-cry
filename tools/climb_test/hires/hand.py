"""손: 홀드를 쥔 주먹으로 다시 그린다(1픽셀 = 1도트). 손가락 마디 줄이 홀드 윗면에 걸린다."""
import numpy as np
C = {'O': (157, 74, 66), 'o': (204, 120, 100), 'K': (247, 184, 133), 'H': (250, 205, 150), 'W': (248, 218, 180), 'k': (236, 159, 117)}
FIST = [
    "..oOOOOo..",
    ".OWHWHWHO.",
    "OHKHKHKHKO",
    "OkKkKkKkKO",   # 손가락이 홀드 윗면을 감싸 쥐는 줄
    "OKKKKKKKkO",
    ".OKKKKKkO.",
    "..OKKKkO..",
]
GRIP = 3          # 홀드 윗면이 닿는 줄
SKIN = {(247,184,133),(250,205,150),(236,159,117),(248,218,180),(245,231,211),(204,120,100),(218,176,152),(207,191,180),(232,215,212),(157,74,66),(236,151,99)}
def refist(a, tip):
    tx, ty = int(round(tip[0])), int(round(tip[1])); H, W = a.shape[:2]
    pts = [(y, x) for y in range(max(0, ty - 8), min(H, ty + 7)) for x in range(max(0, tx - 7), min(W, tx + 8)) if a[y, x, 3] and tuple(int(v) for v in a[y, x, :3]) in SKIN]
    if len(pts) < 12: return list(tip)          # 손이 가려진 그림(머리 뒤 등)은 그대로
    HAIR = {(114,38,20),(147,52,30),(98,35,30),(68,19,23),(41,17,18),(79,52,47)}
    for y in range(max(0, ty - 9), min(H, ty + 5)):          # 펼친 손가락과 손바닥을 지운다
        for x in range(max(0, tx - 8), min(W, tx + 9)):
            if a[y, x, 3] and tuple(int(v) for v in a[y, x, :3]) not in HAIR: a[y, x, 3] = 0
    keep = [any(0 <= x + d < W and ty + 9 < H and a[ty + 9, x + d, 3] for d in (-1, 0, 1)) for x in range(W)]
    for y in range(ty + 5, min(H, ty + 9)):                  # 팔뚝으로 이어지지 않는 손가락 자투리
        for x in range(max(0, tx - 8), min(W, tx + 9)):
            if a[y, x, 3] and not keep[x]: a[y, x, 3] = 0
    w = len(FIST[0]); x0 = tx - w // 2; y0 = ty - 1
    for j, row in enumerate(FIST):
        for i, ch in enumerate(row):
            if ch == '.': continue
            y, x = y0 + j, x0 + i
            if 0 <= y < H and 0 <= x < W: a[y, x, :3] = C[ch]; a[y, x, 3] = 255
    return [x0 + w / 2, y0 + GRIP + 0.5]
