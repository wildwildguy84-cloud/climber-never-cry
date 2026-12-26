"""원본에 이미 그려져 있지만 아직 안 쓴 몸 전체 자세(cross, drop, flag, stem, leg1~6)를 같은 캔버스에 놓고 손발 끝을 잰다."""
import sys, math, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, '/home/claude/whole'); import build as B
CP = B.CP
def tips4(a):
    al = a[..., 3] > 128; ys, xs = np.nonzero(al); P = np.stack([xs, ys], 1).astype(float); c = np.array([120., 175.])
    out = []
    for d in ((-1, -2.2), (1, 2.2), (1, -2.2), (-1, 2.2)):   # 왼손, 오른발, 오른손, 왼발 (게임 순서)
        d = np.array(d) / np.hypot(*d); s = (P - c) @ d; p = P[s.argmax()]; out.append(tuple((p - 4 * d) * B.K))
    return out
def big_canvas(k, flip=False):
    """flag·stem처럼 넓은 그림도 잘리지 않게 넓은 캔버스에 골반을 맞춰 놓는다."""
    a, pel = CP.load(k, flip); W, H = 360, 340; out = np.zeros((H, W, 4)); ox, oy = int(round(180 - pel[0])), int(round(175 - pel[1]))
    h, w = a.shape[:2]; y0, x0 = max(0, oy), max(0, ox); y1, x1 = min(H, oy + h), min(W, ox + w)
    out[y0:y1, x0:x1] = a[y0 - oy:y1 - oy, x0 - ox:x1 - ox]; return out
if __name__ == '__main__':
    ks = ['idle', 'cross', 'drop', 'flag', 'stem', 'leg1', 'leg2', 'leg3', 'leg4', 'leg5', 'leg6']
    cells = []
    for k in ks:
        a = big_canvas(k); im = B.pixelize2(a); d = ImageDraw.Draw(im)
        # 몸통 폭(등 가운데 줄)으로 그림 크기 비교
        al = a[..., 3] > 128; row = al[140]; xs = np.nonzero(row)[0]
        print(k, 'torso width at y140', xs.max() - xs.min() if len(xs) else 0, 'height', np.ptp(np.nonzero(al.any(1))[0]))
        bg = Image.new('RGBA', im.size, (58, 54, 66, 255)); bg.alpha_composite(im); cells.append(bg)
    w, h = cells[0].size; s = Image.new('RGBA', (w * 6, h * 2), (30, 26, 40, 255))
    for i, c in enumerate(cells): s.alpha_composite(c, ((i % 6) * w, (i // 6) * h))
    s.save('/home/claude/scripts/extra.png')
