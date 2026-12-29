# 12-29 (사용자 '몸은 자연스러운데 머리카락이 자꾸 바뀜'): 모든 자세에 같은 머리 그림 한 장(캐릭터 시트 = 기본 자세 N 머리)을 쓴다.
# 자세마다 고개 자리(머리 아래쪽 모양이 맞는 곳)를 찾아, 원래 머리카락을 지우고 같은 머리를 그 자리에 붙인다. 팔이 머리 앞이면 팔은 그대로 둔다.
import numpy as np
from collections import deque
HAIR = [(0x72,0x26,0x14),(0x93,0x34,0x1e),(0x62,0x23,0x1e),(0x44,0x13,0x17),(0xb8,0x56,0x2e),(0x9d,0x4a,0x42),(0x29,0x11,0x12)]
EXTRA = [(0xc2,0x6e,0x4a),(0xe2,0x7d,0x54),(0x4f,0x34,0x2f)]
def cmask(a, cols):
    m = np.zeros(a.shape[:2], bool)
    for c in cols: m |= (a[:,:,0]==c[0])&(a[:,:,1]==c[1])&(a[:,:,2]==c[2])&(a[:,:,3]>0)
    return m
class Stamp:
    Y0, Y1, X0, X1 = 31, 53, 93, 119          # 기본 자세 그림에서 머리만 있는 칸 (목·어깨 위)
    def __init__(self, N):
        self.N = N; H, W = N.shape[:2]
        self.S = np.zeros((H, W), bool); self.S[self.Y0:self.Y1 + 1, self.X0:self.X1 + 1] = N[self.Y0:self.Y1 + 1, self.X0:self.X1 + 1, 3] > 0
        hm = cmask(N, HAIR) & self.S; self.low = hm.copy(); self.low[:self.Y0 + 13] = False   # 머리 아래쪽(목 위)으로 자리를 맞춘다
    def locate(self, a):
        M = cmask(a, HAIR); M[90:] = False
        ly, lx = np.nonzero(self.low); w = 1 + (ly - ly.min()) / 3.0   # 아래로 갈수록 무겁게 (목에 붙는 줄)
        best = None
        for dy in range(-12, 22):
            for dx in range(-22, 23):
                yy, xx = ly + dy, lx + dx
                ok = (yy >= 0) & (yy < a.shape[0]) & (xx >= 0) & (xx < a.shape[1])
                sc = (w[ok] * M[yy[ok], xx[ok]]).sum() / w.sum()
                if not best or sc > best[0]: best = (sc, dy, dx)
        return best
    def apply(self, a):
        sc, dy, dx = self.locate(a); H, W = a.shape[:2]
        hair = cmask(a, HAIR + EXTRA)
        y1 = self.Y1 + dy; x0, x1 = self.X0 + dx - 6, self.X1 + dx + 6
        win = np.zeros((H, W), bool); win[:max(0, y1 + 1), max(0, x0):min(W, x1 + 1)] = True
        o = a.copy(); cut = hair & win; o[cut] = 0
        sy, sx = np.nonzero(self.S)
        for y, x in zip(sy, sx):
            ty, tx = y + dy, x + dx
            if 0 <= ty < H and 0 <= tx < W and (cut[ty, tx] or a[ty, tx, 3] == 0): o[ty, tx] = self.N[y, x]
        # 남은 머리카락 부스러기(5칸 미만 덩어리)를 지운다 (머리 둘레만)
        hm = cmask(o, HAIR + EXTRA); reg = np.zeros((H, W), bool); reg[max(0, self.Y0 + dy - 15):min(H, y1 + 8), max(0, x0 - 10):min(W, x1 + 11)] = True
        hm0 = cmask(o, HAIR + EXTRA); hm &= reg; seen = np.zeros_like(hm); crumbs = 0
        for y0, x0_ in zip(*np.nonzero(hm)):
            if seen[y0, x0_]: continue
            q = deque([(y0, x0_)]); seen[y0, x0_] = True; comp = []
            while q:
                y, x = q.popleft(); comp.append((y, x))
                for ny in (y - 1, y, y + 1):
                    for nx in (x - 1, x, x + 1):
                        if 0 <= ny < H and 0 <= nx < W and hm[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; q.append((ny, nx))
            if len(comp) >= 5: continue
            cs = set(comp); touch = False   # 살·옷에 붙은 칸(팔 그늘 등)은 머리카락 부스러기가 아니다
            for y, x in comp:
                for ny in (y - 1, y, y + 1):
                    for nx in (x - 1, x, x + 1):
                        if 0 <= ny < H and 0 <= nx < W and (ny, nx) not in cs and o[ny, nx, 3] > 0 and not hm0[ny, nx]: touch = True
            if touch: continue
            for y, x in comp: o[y, x] = 0
            crumbs += len(comp)
        # 머리 둘레에 떠 있는 작은 조각(머리 뒤로 비치던 손가락 줄 같은 점)도 지운다: 머리 밖, 팔·몸과 이어지지 않은 15칸 미만 조각
        pasted = np.zeros((H, W), bool)
        for y, x in zip(sy, sx):
            ty, tx = y + dy, x + dx
            if 0 <= ty < H and 0 <= tx < W: pasted[ty, tx] = True
        op = (o[:, :, 3] > 0) & ~pasted; seen = np.zeros_like(op); bits = 0
        ry0, ry1 = max(0, self.Y0 + dy - 10), min(H, self.Y0 + dy + 14)
        for y0, x0_ in zip(*np.nonzero(op[ry0:ry1, max(0, x0 - 6):min(W, x1 + 7)])):
            y0 += ry0; x0_ += max(0, x0 - 6)
            if seen[y0, x0_]: continue
            q = deque([(y0, x0_)]); seen[y0, x0_] = True; comp = []
            while q and len(comp) < 15:
                y, x = q.popleft(); comp.append((y, x))
                for ny in (y - 1, y, y + 1):
                    for nx in (x - 1, x, x + 1):
                        if 0 <= ny < H and 0 <= nx < W and op[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; q.append((ny, nx))
            if len(comp) < 15 and not q:
                for y, x in comp: o[y, x] = 0
                bits += len(comp)
        return o, dict(score=round(float(sc), 2), dy=int(dy), dx=int(dx), cut=int(cut.sum()), crumbs=crumbs, bits=bits)
