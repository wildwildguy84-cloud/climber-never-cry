"""새 팔 그림을 도트로 직접 그린다 (2픽셀 = 1도트, 팔레트 색만, 반투명 없음).
기본 자세 그림에서 한쪽 팔(어깨 위)을 지우고, 어깨에서 이어지는 새 팔을 그린다."""
import numpy as np, math
from PIL import Image
SK = {'out': (157, 74, 66), 'dark': (194, 110, 74), 'shade': (204, 120, 100), 'mid': (236, 159, 117), 'base': (247, 184, 133), 'hi': (250, 205, 150), 'hi2': (248, 218, 180), 'hand': (245, 231, 211)}
def todots(im):
    a = np.array(im.convert('RGBA')); return a[::2, ::2].copy()
def topx(d): return Image.fromarray(np.repeat(np.repeat(d, 2, 0), 2, 1), 'RGBA')
def seg_paint(d, P, Q, w0, w1, light=(-1, -0.4), z=None):
    """P→Q 선분을 굵기 w0→w1(도트)로 칠한다. 바깥 테두리는 어둡게, 빛 쪽은 밝게."""
    h, w = d.shape[:2]; P = np.array(P, float); Q = np.array(Q, float); v = Q - P; L = np.hypot(*v); u = v / L; n = np.array([-u[1], u[0]])
    lit = np.dot(n, light) > 0
    for y in range(h):
        for x in range(w):
            p = np.array([x + .5, y + .5]) - P; t = np.dot(p, u) / L
            if t < -0.15 or t > 1.1: continue
            tt = min(max(t, 0), 1); r = (w0 + (w1 - w0) * tt) / 2; s = np.dot(p, n)
            if t < 0 or t > 1:
                c = P + u * L * tt; dd = np.hypot(x + .5 - c[0], y + .5 - c[1])
                if dd > r: continue
                s = s if abs(s) <= r else math.copysign(r, s)
            if abs(s) > r: continue
            k = s / r if lit else -s / r     # +1: 빛 쪽 가장자리, -1: 그림자 쪽 가장자리
            col = SK['out'] if k < -0.62 else SK['shade'] if k < -0.2 else SK['mid'] if k < 0.25 else SK['base'] if k < 0.62 else SK['hi']
            d[y, x, :3] = col; d[y, x, 3] = 255
def hand(d, H, u):
    """손: 손바닥 덩어리 + 손가락 몇 개 (밝은 색)."""
    H = np.array(H, float); u = np.array(u, float) / np.hypot(*u); n = np.array([-u[1], u[0]])
    for a in np.linspace(-1.3, 1.3, 9):
        for b in np.linspace(-1.6, 1.0, 9):
            q = H + n * a + u * b; x, y = int(q[0]), int(q[1])
            if 0 <= y < d.shape[0] and 0 <= x < d.shape[1]: d[y, x, :3] = SK['hi2'] if b > -0.6 else SK['base']; d[y, x, 3] = 255
    for a in (-1.2, -0.2, 0.8):
        q = H + n * a + u * 2.0; x, y = int(q[0]), int(q[1]); d[y, x, :3] = SK['hand']; d[y, x, 3] = 255
SH = {'out': (42, 41, 42), 'dark': (64, 62, 66), 'mid': (78, 80, 77), 'hi': (106, 104, 103), 'red': (226, 125, 84), 'sole': (38, 31, 55)}
def shoe(d, F, u, heel=True):
    """신발: 다리 끝 F에서 방향 u로, 어두운 회색 덩어리. heel이면 뒤꿈치가 F(홀드에 거는 곳)."""
    F = np.array(F, float); u = np.array(u, float) / np.hypot(*u); n = np.array([-u[1], u[0]])
    for a in np.linspace(-2.0, 2.0, 15):
        for b in np.linspace(-1.6, 2.8, 17):
            q = F + n * a + u * b; x, y = int(q[0]), int(q[1])
            if not (0 <= y < d.shape[0] and 0 <= x < d.shape[1]): continue
            c = SH['out'] if abs(a) > 1.5 or b > 2.4 or b < -1.3 else SH['hi'] if (a < -0.5 and b < 1.2) else SH['mid'] if a < 0.5 else SH['dark']
            if -0.8 < b < 0.3 and a > 0.7: c = SH['red']
            d[y, x, :3] = c; d[y, x, 3] = 255
