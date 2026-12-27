"""원본 조합 자세 더 만들기 (2026-12-27 사용자 선택 '원본 조합으로').
1) 기본 다리(N 양발, R 오른 뒤꿈치, L 왼 뒤꿈치) × 왼팔 × 오른팔: 원본 팔 그림 8가지를 모두 섞는다.
2) 몸 전체 원본(스테밍·한 발 서기 등)에 바꿔 끼우는 팔 조합을 더한다. 굽히거나 돌리지 않는다."""
import sys, pickle, os, numpy as np
sys.path.insert(0, '/home/claude/whole'); import build as B, lib as L
OUT = '/home/claude/more/more.pkl'
ARMS = ['idle', 'arm1', 'arm2', 'arm3', 'arm4', 'arm5', 'arm6', 'arm7']
MORE_SETS = [('arm3', 'arm3'), ('arm4', 'arm4'), ('arm7', 'arm7'), ('arm3', 'arm5'), ('arm5', 'arm3'), ('arm4', 'arm6'), ('arm6', 'arm4'), ('idle', 'idle')]
def build():
    P = pickle.load(open(OUT, 'rb')) if os.path.exists(OUT) else {}
    have = set(L.build().keys())
    for legs in 'NRL':
        for lk in ARMS:
            for rk in ARMS:
                k = f'{legs}-{lk}-{rk}'
                if k in have or k in P: continue
                a240, t = B.frame(legs, lk, rk); a = L.pad(a240)
                P[k] = ('raw', a, [np.array(p) + (60 * B.K, 0) for p in t], None)
        B.save(); pickle.dump(P, open(OUT, 'wb'))
    W = L.CW * B.K
    for k in L.SWAPPABLE:
        t0 = None
        for lk, rk in MORE_SETS:
            kk = f'{k}+{lk}-{rk}'
            if kk in P: continue
            a2, tl, tr = L.swapped(k, lk, rk)
            spec = L.SPEC[k]; import extra as X
            base = X.big_canvas(k); t = [None if s is None else L.tip(base, *s) for s in spec]
            t2 = list(t); t2[0] = (np.array(tl) + (60, 0)) * B.K; t2[2] = (np.array(tr) + (60, 0)) * B.K
            P[kk] = ('raw', a2, t2, L.NAME[k])
        pickle.dump(P, open(OUT, 'wb'))
    return P
if __name__ == '__main__':
    P = build(); print(len(P), 'new raw poses')
