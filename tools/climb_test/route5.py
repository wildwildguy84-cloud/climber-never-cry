"""두 발을 한 번에 옮기는 '발 다시 딛기'도 허용: 두 손은 홀드 그대로, 두 발만 새 홀드로. (실제 클라이밍에서 발 모으기·발 바꾸기)"""
import sys, numpy as np, collections
sys.path.insert(0, '/home/claude/whole'); import route as R
FAR = R.FAR
P = R.P; KEYS = R.KEYS; fam = lambda u: u.replace('-f', '').split('+')[0]
def feet_steps(state):
    k, o, holds, allh = state
    for kb in KEYS:
        if kb == k: continue
        tb = P[kb][1]
        if tb[0] is None or tb[2] is None or tb[1] is None or tb[3] is None: continue
        e, ob = R.fit(tb, holds, [0, 2])
        if e > 1: continue
        n1, n3 = tb[1] + ob, tb[3] + ob
        if np.hypot(*(n1 - holds[1])) < 10 and np.hypot(*(n3 - holds[3])) < 10: continue
        if (np.hypot(*(n1 - holds[1])) > 1 and R.FAR(n1 - holds[1]) < 1) or (np.hypot(*(n3 - holds[3])) > 1 and R.FAR(n3 - holds[3]) < 1): continue
        if n1[1] > holds[1][1] + 12 or n3[1] > holds[3][1] + 12: continue   # 발을 크게 내리지는 않는다
        bad = False
        for j, nn in ((1, n1), (3, n3)):
            near = [q for q in allh if q is not None and np.hypot(*(q - holds[j])) > 1 and FAR(nn - q) < 1]
            if near:
                q = min(near, key=lambda q: np.hypot(*(nn - q)))
                if np.hypot(*(nn - q)) > 7.5: bad = True
                elif j == 1: n1 = q.copy()
                else: n3 = q.copy()
        if bad: continue
        h2 = list(holds); h2[1], h2[3] = n1, n3
        yield kb, ob, h2, (1, 3), e
def all_steps(s):
    yield from R.steps(s)
    yield from feet_steps(s)
def bfs(st, goal, depth=5, cap=8000):
    q = collections.deque([(st, [])]); seen = set(); n = 0
    while q:
        s, path = q.popleft(); n += 1
        if n > cap: break
        if len(path) >= depth: continue
        for kb, ob, h2, m, e in all_steps(s):
            key = (kb, tuple(ob))
            if key in seen: continue
            seen.add(key); add = [h2[i] for i in ((m,) if isinstance(m, int) else m) if h2[i] is not None]
            ns = (kb, ob, h2, s[3] + add); np_ = path + [(kb, ob, m, e)]
            if fam(kb) == fam(goal): return ns, np_
            q.append((ns, np_))
    return None, None
GOAL = ['R-arm5-arm5', 'N-arm2-arm2', 'cross', 'leg3', 'leg1', 'leg4', 'flag', 'leg2', 'drop', 'stem', 'N-arm5-arm5', 'L-arm5-arm5', 'N-arm2-arm2', 'leg5', 'leg6', 'cross', 'N-arm5-arm5']
def run():
    s = ('N-arm5-arm5', np.zeros(2), [np.array(p) for p in P['N-arm5-arm5'][1]]); s = s + (list(s[2]),)
    hist = [(s[0], s[1], None, 0.0)]; missed = []
    for g in GOAL:
        ns, path = bfs(s, g)
        if ns is None: missed.append(g); continue
        s = ns; hist += path
    return hist, missed
if __name__ == '__main__':
    hist, missed = run()
    for h in hist: print(h[0], P[h[0]][2], h[1], h[2], round(h[3], 2))
    print('missed', missed, 'moves', len(hist) - 1, 'families', sorted(set(fam(h[0]) for h in hist)), 'rise', -hist[-1][1][1])
