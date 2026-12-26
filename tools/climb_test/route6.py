"""다듬은 오르기 길: 기본 오르기 사이에 크로스·스테밍, 한 발 서기(두 발 모으기 → 한 발로 서서 무릎 올리기 → 기본 자세로 복귀)를 번갈아 넣는다.
드롭니·플래깅은 뺀다. 홀드는 고정, 한 번에 손이나 발 하나(또는 두 발 다시 딛기)만 움직인다."""
import sys, numpy as np, collections
sys.path.insert(0, '/home/claude/whole'); import route as R, route5 as R5
P = R.P; fam = R5.fam
EXCLUDE = ('drop', 'flag')
def ok_goal(kb, g):
    k = kb.replace('-f', '')
    return k == g if ('+' in g or g.startswith(('N-', 'R-', 'L-'))) else fam(kb) == g
MAXRUN = 1   # 같은 동작은 바로 이어서 나오지 않는다 (기본 오르기 제외)
MAXBASE = 6  # 기본 오르기도 여섯 번 넘게 이어지지 않게
ONELEG = ('leg1', 'leg2', 'leg4', 'leg5', 'leg6')
ONELEG_MAX = 99   # 묶음 제한은 끔: 걸면 길이 일찍 막힘 (2개: 17번, 4개: 33번에서 막힘)
def label(k):
    return 'base' if k.startswith(('N-', 'R-', 'L-')) else fam(k)
def group(k):
    l = label(k); return 'oneleg' if l in ONELEG else l
def run_ok(prev, kb):
    lab = label(kb); grp = group(kb)
    n = 0
    for p in reversed(prev):
        if label(p) == lab: n += 1
        else: break
    if n >= (MAXBASE if lab == 'base' else MAXRUN): return False
    g = 0
    for p in reversed(prev):
        if group(p) == grp: g += 1
        else: break
    return grp != 'oneleg' or g < ONELEG_MAX   # 한 발 서기·무릎 올리기 묶음은 몇 번까지만 이어서
def bfs(st, goal, depth=8, cap=60000, prev=()):
    q = collections.deque([(st, [])]); seen = set(); n = 0
    while q:
        s, path = q.popleft(); n += 1
        if n > cap: break
        if len(path) >= depth: continue
        for kb, ob, h2, m, e in R5.all_steps(s):
            if kb.startswith(EXCLUDE): continue
            if not run_ok(list(prev) + [p[0] for p in path], kb): continue
            key = (kb, tuple(ob))
            if key in seen: continue
            seen.add(key); add = [h2[i] for i in ((m,) if isinstance(m, int) else m) if h2[i] is not None]
            ns = (kb, ob, h2, s[3] + add); np_ = path + [(kb, ob, m, e, h2)]
            if ok_goal(kb, goal): return ns, np_
            q.append((ns, np_))
    return None, None
LAP = ['R-arm5-arm5', 'N-arm2-arm2', 'stem', 'cross', 'N-arm5-arm5', 'L-arm5-arm5', 'N-arm2-arm2', 'N-arm5-arm5',
       'leg3', 'leg1', 'leg4+arm5-arm5', 'L-arm5-arm5', 'N-arm2-arm2', 'stem', 'N-arm5-arm5', 'leg3', 'leg2', 'leg5', 'L-arm5-arm5', 'N-arm2-arm2', 'N-arm5-arm5']
def run(laps=2):
    s = ('N-arm5-arm5', np.zeros(2), [np.array(p) for p in P['N-arm5-arm5'][1]]); s = s + (list(s[2]),)
    hist = [(s[0], s[1], None, 0.0, s[2])]; missed = []
    for g in LAP * laps:
        ns, path = bfs(s, g, prev=[h[0] for h in hist[-4:]])
        if ns is None: missed.append(g); continue
        s = ns; hist += path
    return hist, missed
if __name__ == '__main__':
    hist, missed = run()
    for h in hist: print(h[0], P[h[0]][2], h[1], h[2], round(h[3], 2))
    print('missed', missed, 'moves', len(hist) - 1, 'rise', -hist[-1][1][1])
