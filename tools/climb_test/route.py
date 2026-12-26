"""갈래가 있는 오르기 길: 한 번에 손이나 발 하나만 움직이고, 나머지는 놓인 홀드(고정)에 그대로 닿아야 한다."""
import sys, math, numpy as np, itertools, random
def FAR(d):
    """홀드 그림(가로 약 20, 세로 약 12픽셀)이 서로 닿지 않는 거리: 1 이상이면 떨어져 보인다."""
    return math.hypot(d[0] / 27.0, d[1] / 19.0)
sys.path.insert(0, '/home/claude/whole'); import lib as L
P = L.build(); KEYS = list(P)
def _pair(a, b, m):
    ta, tb = P[a][1], P[b][1]
    held = [i for i in range(4) if i != m and ta[i] is not None and tb[i] is not None]
    if len(held) < 2: return 9
    d = np.array([ta[i] - tb[i] for i in held]); o = d.mean(0)
    return max(np.linalg.norm(d[j] - o) / (TOL_HAND if i in (0, 2) else TOL_FOOT) for j, i in enumerate(held))
NEXT = {}
TOL = 1.0; TOL_HAND = 5.0; TOL_FOOT = 8.0   # 손은 5px, 발은 8px 안 (발 그림·홀드가 더 넓다)
def fit(tA, holds, held):
    m = np.mean([holds[i] - tA[i] for i in held], 0); best = None
    for dx in range(-3, 4):
        for dy in range(-3, 4):
            o = 2 * np.round(m / 2) + (2 * dx, 2 * dy)
            e = max(np.linalg.norm(tA[i] + o - holds[i]) / (TOL_HAND if i in (0, 2) else TOL_FOOT) for i in held)
            if best is None or e < best[0]: best = (e, o)
    return best
def steps(state):
    k, o, holds, allh = state
    if k not in NEXT: NEXT[k] = [(kb, m) for kb in KEYS if kb != k for m in range(4) if _pair(k, kb, m) <= 1.4]
    for kb, m in NEXT[k]:
        tb = P[kb][1]
        if True:
            if any((holds[i] is None) != (tb[i] is None) for i in range(4) if i != m): continue
            held = [i for i in range(4) if i != m and holds[i] is not None]
            if len(held) < 2 or (len(held) < 3 and tb[m] is None): continue
            e, ob = fit(tb, holds, held)
            if e > TOL: continue
            nh = None if tb[m] is None else tb[m] + ob
            if nh is not None:
                if holds[m] is not None:
                    d = nh - holds[m]
                    if np.hypot(*d) < 10 or d[1] > 6: continue
                if holds[m] is not None and FAR(nh - holds[m]) < 1: continue   # 놓은 홀드 바로 옆으로는 옮기지 않는다 (두 홀드가 붙어 보임)
                others = [q for q in allh if q is not None and (holds[m] is None or np.hypot(*(q - holds[m])) > 1)]
                near = [q for q in others if FAR(nh - q) < 1]
                if near:   # 가까운 홀드가 있으면 그 홀드를 같이 쓴다 (발이 손이 쓰던 홀드를 딛는 것처럼)
                    q = min(near, key=lambda q: np.hypot(*(nh - q))); snap = 5 if m in (0, 2) else 7.5
                    if np.hypot(*(nh - q)) > snap: continue
                    nh = q.copy()
            elif holds[m] is None: continue
            h2 = list(holds); h2[m] = nh
            yield kb, ob, h2, m, e
def search(n=26, width=160, seed=2):
    random.seed(seed)
    s0 = ('N-arm5-arm5', np.zeros(2), [np.array(p) for p in P['N-arm5-arm5'][1]], [])
    s0 = (s0[0], s0[1], s0[2], list(s0[2]))
    beams = [(0.0, [(s0[0], s0[1], None, 0.0)], s0)]
    for step in range(n):
        nb = []
        for sc, hist, st in beams:
            used = [h[0] for h in hist]
            for kb, ob, h2, m, e in steps(st):
                fam = lambda u: u.replace('-f', '').split('+')[0]
                if fam(kb) in [fam(u) for u in used[-2:]] and not kb.startswith(('N-', 'R-', 'L-')): continue
                var = len(set(fam(u) for u in used + [kb]))
                score = -ob[1] * 0.12 + 45 * var - 6 * e + random.random() * 4
                allh = st[3] + ([h2[m]] if h2[m] is not None else [])
                nb.append((score, hist + [(kb, ob, m, e)], (kb, ob, h2, allh)))
        if not nb: break
        nb.sort(key=lambda x: -x[0])
        # 같은 자세로 끝나는 길이 몰리지 않게
        seen = {}; keep = []
        for x in nb:
            key = (x[2][0], int(x[2][1][1]) // 6)
            if seen.get(key, 0) < 3: keep.append(x); seen[key] = seen.get(key, 0) + 1
            if len(keep) >= width: break
        beams = keep
    return beams[0]
if __name__ == '__main__':
    sc, hist, st = search()
    for h in hist: print(h[0], P[h[0]][2], h[1], h[2], round(h[3], 2))
    print('distinct', len(set(h[0].replace('-f', '').split('+')[0] for h in hist)), 'rise', -hist[-1][1][1], 'max err', round(max(h[3] for h in hist), 1))
