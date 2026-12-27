"""암벽화를 1픽셀 = 1도트로 또렷하게 다시 그린다: 뒤꿈치 컵·발등(빨강)·고무 테두리·밑창이 구분되게.
왼발 기준(발끝이 왼쪽 바깥), 오른발은 좌우로 뒤집는다. 밑창 아래 가운데가 홀드 윗면에 닿는 자리."""
import numpy as np
C = {'O': (42, 41, 42), 'D': (64, 62, 66), 'M': (78, 80, 77), 'H': (106, 104, 103), 'R': (207, 81, 63), 'r': (147, 52, 30), 'L': (226, 125, 84), 'S': (38, 31, 55)}
SHOE = [   # 왼발: 오른쪽 위가 발목(뒤꿈치 컵 위 발목 구멍), 왼쪽 아래가 발끝
    ".......OOOO...",
    "......OKKKKO..",
    ".....ODHHMDDO.",
    "....ORLLRDMDO.",
    "...ORLRRRrDDO.",
    "..ORLRRRrrDDDO",
    ".ORRRRRrrrDDDO",
    "OMRRRrrrrDDDDO",
    "OMMMMDDDDDDDDO",
    "OSSSSSSSSSSSSO",
    ".OOOOOOOOOOOO.",
]
C['K'] = (236, 159, 117)
TOE = (3, 11)   # 밑창 바로 아래 발끝 쪽: 홀드 윗면이 닿는 자리
ANK = (9, 1)    # 발목(다리 끝)이 들어오는 자리
LAST = {}; NODRAW = False   # NODRAW: 신발은 그림에 굽지 않고, 놀이 화면에서 홀드 윗면에 맞춰 그린다
def stamp(a, ankle, left=True):
    """ankle(발목, 이미지 좌표)에 신발을 찍고, 홀드에 닿는 자리를 돌려준다."""
    rows = SHOE if left else [r[::-1] for r in SHOE]
    ax = ANK[0] if left else len(SHOE[0]) - 1 - ANK[0]
    tx = TOE[0] if left else len(SHOE[0]) - 1 - TOE[0]
    x0, y0 = int(ankle[0]) - ax, int(ankle[1]) - ANK[1]
    LAST['origin'] = (x0, y0, left)
    if NODRAW: return (x0 + tx + 0.5, y0 + TOE[1] + 0.0)
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '.': continue
            y, x = y0 + j, x0 + i
            if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]: a[y, x, :3] = C[ch]; a[y, x, 3] = 255
    return (x0 + tx + 0.5, y0 + TOE[1] + 0.0)
SHOECOL = {(42,41,42),(64,62,66),(78,80,77),(106,104,103),(38,31,55),(73,59,71),(88,83,90),(79,52,47),(108,83,69),(157,118,100),(41,17,18),(42,17,30),(64,62,66)}
SKINSET = {(247,184,133),(250,205,150),(236,159,117),(248,218,180),(204,120,100),(218,176,152),(236,151,99),(245,231,211)}
SKINLIKE = lambda c: c in SKINSET
def reshoe(a, tip, left):
    """옛 신발(어두운 덩어리)을 지우고, 다리 맨 아래(발목)에 새 신발을 붙인다. 홀드에 닿는 자리를 돌려준다."""
    tx, ty = int(tip[0]), int(tip[1]); H, W = a.shape[:2]
    box = [(y, x) for y in range(max(0, ty - 18), min(H, ty + 14)) for x in range(max(0, tx - 14), min(W, tx + 14))]
    ank = None
    for y in range(max(0, ty - 18), min(H, ty + 14)):
        xs = [x for x in range(max(0, tx - 14), min(W, tx + 14)) if a[y, x, 3] and SKINLIKE(tuple(int(v) for v in a[y, x, :3]))]
        if len(xs) >= 2: ank = (sum(xs) / len(xs), y)
    if ank is None: return tip
    for y, x in box:   # 옛 신발과 발목 아래 자투리를 지운다
        if a[y, x, 3] and (y > ank[1] or (y > ank[1] - 6 and not SKINLIKE(tuple(int(v) for v in a[y, x, :3])))): a[y, x, 3] = 0
    p = stamp(a, (ank[0], ank[1]), left)
    # 남은 자투리 점(4도트 미만 덩어리)은 지운다
    from collections import deque
    seen = set()
    for y, x in box:
        if (y, x) in seen or not a[y, x, 3]: continue
        q = deque([(y, x)]); comp = []; seen.add((y, x))
        while q:
            cy, cx = q.popleft(); comp.append((cy, cx))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = cy + dy, cx + dx
                    if (yy, xx) not in seen and 0 <= yy < H and 0 <= xx < W and a[yy, xx, 3] and abs(yy - ty) < 20 and abs(xx - tx) < 16: seen.add((yy, xx)); q.append((yy, xx))
        if len(comp) < 4:
            for (cy, cx) in comp: a[cy, cx, 3] = 0
    return p
def reshoe_raised(a, tip, left):
    """들어 올린 발: 정강이가 신발 속으로 들어가 있어 다리를 지우지 않고, 옛 신발 덩어리 위에 새 신발을 덮어 그린다."""
    tx, ty = int(tip[0]), int(tip[1]); H, W = a.shape[:2]
    pts = [(y, x) for y in range(max(0, ty - 14), min(H, ty + 14)) for x in range(max(0, tx - 12), min(W, tx + 12)) if a[y, x, 3] and tuple(int(v) for v in a[y, x, :3]) in SHOECOL]
    if not pts: return tip
    ys = [p[0] for p in pts]; xs = [p[1] for p in pts]
    top = min(ys); cx = sum(xs) / len(xs)
    for y, x in pts: a[y, x, 3] = 0
    p = stamp(a, (cx + (2 if left else -2), top + 1), left)
    for y in range(int(p[1]), min(H, ty + 16)):          # 밑창 아래 남은 자투리
        for x in range(max(0, tx - 14), min(W, tx + 14)): a[y, x, 3] = 0
    return p
