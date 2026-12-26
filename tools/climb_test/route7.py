"""되돌아가며 찾기: 목표 동작마다 후보 길을 여러 개 모아 두고, 뒤에서 막히면 앞 목표의 다른 후보로 바꾼다.
규칙: 같은 동작(기본 오르기 제외) 두 번까지만 연달아, 홀드 간격 유지, 홀드 고정."""
import sys, numpy as np, collections, time
sys.path.insert(0, '/home/claude/whole'); import route6 as R6, route5 as R5
P = R6.P
def bfs_multi(st, goal, prev, k=4, depth=7, cap=25000):
    q = collections.deque([(st, [])]); seen = set(); n = 0; out = []
    while q and len(out) < k:
        s, path = q.popleft(); n += 1
        if n > cap: break
        if len(path) >= depth: continue
        for kb, ob, h2, m, e in R5.all_steps(s):
            if kb.startswith(R6.EXCLUDE): continue
            if not R6.run_ok(list(prev) + [p[0] for p in path], kb): continue
            key = (kb, tuple(ob))
            if key in seen: continue
            seen.add(key); add = [h2[i] for i in ((m,) if isinstance(m, int) else m) if h2[i] is not None]
            ns = (kb, ob, h2, s[3] + add); np_ = path + [(kb, ob, m, e, h2)]
            if R6.ok_goal(kb, goal): out.append((ns, np_)); continue
            q.append((ns, np_))
    return out
GOALS = R6.LAP * 2
T0 = time.time(); BEST = [None]
def dfs(gi, s, hist, skips):
    if BEST[0] is None or len(hist) > len(BEST[0]): BEST[0] = list(hist)
    if gi >= len(GOALS): return True
    if time.time() - T0 > 1400: return False
    for ns, path in bfs_multi(s, GOALS[gi], [h[0] for h in hist[-4:]]):
        if dfs(gi + 1, ns, hist + path, skips): return True
    if skips < 6: return dfs(gi + 1, s, hist, skips + 1)   # 이 목표는 건너뛴다
    return False
import pickle, os
SAVE = '/home/claude/whole/route7_best.pkl'
def run():
    if os.path.exists(SAVE): return pickle.load(open(SAVE, 'rb'))
    s = ('N-arm5-arm5', np.zeros(2), [np.array(p) for p in P['N-arm5-arm5'][1]]); s = s + (list(s[2]),)
    hist = [(s[0], s[1], None, 0.0, s[2])]; ok = dfs(0, s, hist, 0)
    pickle.dump((BEST[0], ok), open(SAVE, 'wb')); return BEST[0], ok
if __name__ == '__main__':
    hist, ok = run(); labs = [R6.label(h[0]) for h in hist]
    print('complete', ok, 'moves', len(hist) - 1, 'rise', -hist[-1][1][1]); print(' '.join(labs))
