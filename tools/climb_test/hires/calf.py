# 종아리에 힘 (12-29 사용자 '종아리 근육이 바짝 서지 않나'): 정강이 위쪽(무릎 아래 20~55%)을 양옆으로 1~2칸 불룩하게. 가장자리 색을 바깥으로 한 칸씩 밀고, 원래 가장자리 칸은 그 안쪽 색으로 (윤곽 그대로). 왼다리(x<104)만.
# python3 calf.py <in.png> <out.png> <knee_y> <end_y>
import sys, math
from PIL import Image
src, dst, ky, ey = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
im = Image.open(src).convert('RGBA'); px = im.load(); W, H = im.size
o = im.copy(); op = o.load()
for y in range(int(ky), int(ey) + 1):
    t = (y - ky) / max(1, ey - ky)
    if t < 0.18 or t > 0.6: continue
    k = round(2.0 * math.sin(math.pi * (t - 0.18) / 0.42))
    if k <= 0: continue
    xs = [x for x in range(0, 104) if px[x, y][3]]
    if not xs: continue
    l, r = min(xs), max(xs)
    for s, e, d in ((l, l + 1, -1), (r, r - 1, 1)):   # 왼쪽 끝, 오른쪽 끝 (오른쪽 끝은 몸 안쪽, 엉덩이 쪽으로 이어지면 건너뜀)
        if d == 1 and px[min(W - 1, r + 1), y][3]: continue
        edge, inner = px[s, y], px[e, y]
        for i in range(1, k + 1): op[s + d * i, y] = edge
        if k >= 1: op[s, y] = inner if inner[3] else edge
o.save(dst)
