"""게임 손 (사용자 확정 12-27 "이대로 넣어"). 오른손 뒷모습(손등), 1px=1도트. 쫙 편 손 -> 새끼부터 손가락 하나씩 접기 -> 엄지까지 감싼 쥔 손.
색은 원본 그림에 있던 살색만 쓴다(반투명 없음)."""
import json, base64, io, sys
from PIL import Image, ImageDraw
P = {'o': (157, 74, 66), 's': (204, 120, 100), 'k': (236, 159, 117), 'K': (247, 184, 133),
     'H': (250, 205, 150), 'G': (248, 218, 180), 'W': (245, 231, 211)}
OX = 10                      # 엄지 자리 + 기울임 여백
KY = 7                       # 손가락 뿌리(손등 마디) 줄
FING = [  # 이름, 왼쪽 칸 x, 편 길이, 편 손가락이 끝에서 옆으로 벌어지는 칸, 접힌 높이(가운데 마디가 가장 높게)
    ('검지', 3, 5, -2, 2), ('중지', 5, 6, 0, 3), ('약지', 7, 5, 2, 2), ('새끼', 9, 4, 3, 1)]

def hand(folds, thumb, lean=0):
    """folds: 손가락마다 0=편, 1=반쯤, 2=접힘. thumb: 0=벌린 엄지, 1=반쯤, 2=감싼 엄지.
    lean: 손목(13줄)은 그대로 두고 손가락 묶음(7줄 위)을 통째로 옆으로 옮기는 칸 수. 손등·손목만 팔뚝 방향으로 굽는다."""
    global FOLDS; FOLDS = folds
    W, H = 36, 17
    px = {}                   # (x,y) -> (색, 부위)
    def put(x, y, c, part): px[(x + OX, y)] = (c, part)
    # 손등: 4~8줄, 손목: 11~13줄
    for y in range(KY, KY + 4):
        x0, x1 = 3, 10
        if y == KY + 3: x0, x1 = 4, 9
        for x in range(x0, x1 + 1):
            c = 'G'
            if x == x0: c = 'H'
            if x >= x1 - 1: c = 'K'
            if x == x1: c = 'k'
            if y == KY + 3 and x >= x1 - 1: c = 'k'
            put(x, y, c, 'palm')
    for y in range(KY + 4, KY + 7):
        for x in range(4, 9):
            c = 'K' if x < 7 else 'k'
            if x == 5: c = 'H'
            if x == 8: c = 's'
            put(x, y, c, 'palm')
    # 손가락
    for i, (name, bx, L, sp, FH) in enumerate(FING):
        f = folds[i]
        if f == 0:
            for t in range(L):
                y = KY - 1 - t; dx = round(sp * (t + 1) / L)
                top = t == L - 1
                put(bx + dx, y, 'W' if top else 'G', i); put(bx + dx + 1, y, 'G' if top else 'K', i)
            put(bx, KY, 'G', 'palm'); put(bx + 1, KY, 'K', 'palm')
        elif f == 1:   # 반쯤: 둘째 마디가 밝게 솟고, 그 너머 끝마디는 벽 쪽으로 넘어가 어둡게
            Lh = FH + 2; dx = round(sp / 2)
            for t in range(Lh):
                y = KY - 1 - t
                if t == Lh - 1: cl, cr = 'k', 's'        # 끝마디: 벽 쪽으로 굽어 그늘
                elif t == Lh - 2: cl, cr = 'W', 'H'      # 둘째 마디 뼈마디: 밝게
                else: cl, cr = 'G', 'K'
                put(bx + (dx if t >= Lh - 2 else 0), y, cl, i); put(bx + 1 + (dx if t >= Lh - 2 else 0), y, cr, i)
            put(bx, KY, 'G', 'palm'); put(bx + 1, KY, 'K', 'palm')
        else:          # 접힘: 첫 마디만 서고, 둥근 마디가 맨 위. 손등 마디도 솟아 밝다
            for t in range(FH):
                y = KY - 1 - t
                cl, cr = ('W', 'H') if t == FH - 1 else ('G', 'K')
                put(bx, y, cl, i); put(bx + 1, y, cr, i)
            put(bx, KY, 'W', 'palm'); put(bx + 1, KY, 'H', 'palm')
    # 엄지 (오른손이라 몸 안쪽 = 왼쪽)
    TH = {0: [(2, 9, 'H'), (2, 10, 'K'), (1, 9, 'G'), (1, 8, 'H'), (0, 8, 'W'), (0, 7, 'G'), (1, 7, 'K')],
          1: [(2, 9, 'H'), (2, 10, 'K'), (2, 8, 'G'), (1, 8, 'W'), (1, 7, 'G')],
          2: [(2, 6, 'W'), (2, 7, 'H'), (2, 8, 'G'), (2, 9, 'K'), (2, 10, 'k')]}[thumb]
    for x, y, c in TH: put(x, y, c, 'th')
    if lean:   # 줄마다 옆으로 밀어 팔뚝 방향으로 기울인다 (테두리는 민 다음에 다시 두른다)
        px = {(x + (lean if y <= KY else round(lean * (13 - y) / (13 - KY))), y): v for (x, y), v in px.items()}   # 손가락은 그대로 통째로, 손등·손목만 굽힌다
    # 손가락 사이 갈라진 줄: 오른쪽 손가락과 맞닿은 칸은 그늘색
    for (x, y), (c, part) in list(px.items()):
        if isinstance(part, int):
            r = px.get((x + 1, y))
            if r and isinstance(r[1], int) and r[1] != part:
                both = FOLDS[part] == 2 and FOLDS[r[1]] == 2
                px[(x, y)] = ('k' if both else 's', part)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); a = im.load()
    for (x, y), (c, _) in px.items(): a[x, y] = P[c] + (255,)
    # 바깥 테두리: 위아래좌우로 맞닿은 빈 칸 (모서리는 비워 둥글게). 손목 맨 아래는 팔로 이어지므로 비움
    for (x, y) in list(px):
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if (nx, ny) not in px and 0 <= nx < W and 0 <= ny < H and ny < KY + 7 and a[nx, ny][3] == 0:
                a[nx, ny] = P['o'] + (255,)
    return im

STAGES = [
    ('1 쫙 편 손', [0, 0, 0, 0], 0),
    ('2 새끼 접기', [0, 0, 0, 2], 0),
    ('3 약지 접기', [0, 0, 2, 2], 0),
    ('4 중지 접기', [0, 2, 2, 2], 0),
    ('5 검지 접기', [2, 2, 2, 2], 1),
    ('6 엄지까지 감싸 쥔 손', [2, 2, 2, 2], 2),
]
