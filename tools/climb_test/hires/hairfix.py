# 12-29 (사용자 '머리가 가일이다..'): 원본 그림 일부 자세(다리 든 자세들)는 머리 위에 각진 덩어리가 솟아 있다.
# 캐릭터 시트 규칙 '머리는 둥근 윤곽(튀어나온 덩어리 없음)'대로, 그 덩어리만 지우고 머리 윗부분을 기본 자세(N) 머리로 채운다. 머리 말고는 건드리지 않는다.
import numpy as np
HAIR = [(0x72,0x26,0x14),(0x93,0x34,0x1e),(0x62,0x23,0x1e),(0x44,0x13,0x17),(0xb8,0x56,0x2e),(0x9d,0x4a,0x42),(0x29,0x11,0x12)]
EXTRA = [(0xc2,0x6e,0x4a),(0xe2,0x7d,0x54),(0x4f,0x34,0x2f)]   # 머리 밝은 곱슬 (팔 그늘에도 쓰여서 머리 자리 안에서만 머리로 본다)
def hairmask(a, extra=False):
    m = np.zeros(a.shape[:2], bool)
    for c in HAIR + (EXTRA if extra else []): m |= (a[:,:,0]==c[0])&(a[:,:,1]==c[1])&(a[:,:,2]==c[2])&(a[:,:,3]>0)
    return m
class Fixer:
    def __init__(self, N):   # N: 기본 자세 그림 (RGBA 배열)
        self.N = N; self.NM = hairmask(N); self.NM[60:] = False; self.NM[:, :90] = False; self.NM[:, 119:] = False
        ys, xs = np.nonzero(self.NM); self.top = ys.min()
        self.NT = (N[:, :, 3] > 0); self.NT[self.top + 13:] = False; self.NT[:, :92] = False; self.NT[:, 118:] = False   # 기본 머리 윗부분 (곱슬 밝은 칸 포함)
    def match(self, a, flip):
        N, NM = (self.N[:, ::-1], self.NM[:, ::-1]) if flip else (self.N, self.NM)
        M = hairmask(a); best = None
        low = NM.copy(); low[:self.top + 10] = False   # 머리 아래쪽(곱슬 부분)으로 자리를 맞춘다
        ly, lx = np.nonzero(low)
        for dy in range(-4, 16):
            for dx in range(-14, 15):
                yy, xx = ly + dy, lx + dx
                ok = (yy >= 0) & (yy < a.shape[0]) & (xx >= 0) & (xx < a.shape[1])
                sc = M[yy[ok], xx[ok]].sum() / len(ly)
                if not best or sc > best[0]: best = (sc, dy, dx)
        return best, M, N, NM
    @staticmethod
    def flat(a):   # 민무늬 덩어리: #722614가 상하좌우로 꽉 찬 칸 수 (머리 위 덩어리가 있는 자세만 많다: 50 넘음, 보통 머리는 11 아래)
        c = (a[:80,:,0]==0x72)&(a[:80,:,1]==0x26)&(a[:80,:,2]==0x14)&(a[:80,:,3]>0)
        return int((c[1:-1,1:-1]&c[:-2,1:-1]&c[2:,1:-1]&c[1:-1,:-2]&c[1:-1,2:]).sum())
    def fix(self, a, force=False):   # force: 머리 위 작은 상투(스테밍·크로스 자세)도 둥글게
        if self.flat(a) < 14 and not force: return a, None
        b = None
        for flip in (False, True):
            r = self.match(a, flip)
            if not b or r[0][0] > b[0][0]: b = r + (flip,)
        (sc, dy, dx), M, N, NM, flip = b
        H, W = a.shape[:2]
        ys, xs = np.nonzero(NM); seam = self.top + 13
        # 머리 높이를 기본 머리와 같게: 아래 끝(목 위 어두운 머리 줄)에 맞춰 윗부분을 내린다 (맞춘 자리보다 0~4칸)
        hw = M.copy(); hw[75:] = False; hw[:, :max(0, xs.min() + dx)] = False; hw[:, min(W, xs.max() + dx + 1):] = False
        if hw.any(): dy = int(min(dy + 4, max(dy, np.nonzero(hw)[0].max() - ys.max())))
        x0, x1 = xs.min() + dx - 6, xs.max() + dx + 7
        o = a.copy()
        win = np.zeros_like(M); win[:seam + dy, max(0, x0):min(W, x1)] = True
        cut = hairmask(a, True) & win; o[cut] = 0          # 머리 윗부분(덩어리 포함) 머리카락을 지우고
        NT = self.NT[:, ::-1] if flip else self.NT
        for y, x in zip(*np.nonzero(NT)):           # 기본 자세 머리 윗부분(둥근 윤곽)을 같은 자리에
            ty, tx = y + dy, x + dx
            if 0 <= ty < H and 0 <= tx < W and (cut[ty, tx] or o[ty, tx, 3] == 0): o[ty, tx] = N[y, x]
        return o, dict(score=round(float(sc), 2), dy=int(dy), dx=int(dx), flip=flip, cut=int(cut.sum()))
