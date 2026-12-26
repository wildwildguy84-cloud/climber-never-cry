"""자세 묶음: 지금 6장(합친 그림) + 원본 몸 전체 10장(+좌우 반전). 넓은 캔버스(360×340, 골반 180,175)에 놓고
손발 끝을 사지마다 찾는 영역·방향으로 잰다. 게임 순서: 0 왼손, 1 오른발, 2 오른손, 3 왼발."""
import sys, numpy as np, pickle, os
sys.path.insert(0, '/home/claude/whole'); import build as B, extra as X
CW, CH, CX, CY = 360, 340, 180., 175.
ys, xs = np.mgrid[0:CH, 0:CW]; DX, DY = xs - CX, ys - CY
def tip(a, region, d):
    m = (a[..., 3] > 128) & region; yy, xx = np.nonzero(m)
    if len(xx) == 0: return None
    d = np.array(d, float); d /= np.hypot(*d); s = (xx - CX) * d[0] + (yy - CY) * d[1]; i = s.argmax()
    return (np.array([xx[i], yy[i]], float) - 4 * d) * B.K
UP_L = ((DX < 0) & (DY < -40), (-1, -2.5)); UP_R = ((DX > 0) & (DY < -40), (1, -2.5))
DN_L = ((DX < 0) & (DY > 60), (-1, 2.5)); DN_R = ((DX > 0) & (DY > 60), (1, 2.5))
SPEC = {   # 자세 → 사지별 (영역, 방향) 또는 None(홀드 안 잡음)
    'cross': [UP_L, DN_R, ((DY < -60) & (DX > -30), (0.3, -1)), DN_L],
    'drop':  [((DY < -60) & (DX < 30), (-0.2, -1)), ((DX > 25) & (DY > 30) & (DY < 110), (1, 0.4)), UP_R, DN_L],
    'flag':  [UP_L, None, ((DX > 30) & (DY > -40) & (DY < 60), (1, 0.6)), DN_L],
    'stem':  [UP_L, DN_R, UP_R, DN_L],
    'leg1':  [UP_L, ((DX > 15) & (DY > 20) & (DY < 110), (1, 0.8)), UP_R, ((DY > 100), (0, 1))],
    'leg2':  [UP_L, ((DX > 10) & (DY > 40) & (DY < 140), (0.6, 1)), UP_R, ((DY > 120) & (DX < 20), (-0.2, 1))],
    'leg3':  [UP_L, DN_R, UP_R, DN_L],
    'leg4':  [UP_L, ((DY > 120) & (DX > -20), (0.2, 1)), UP_R, ((DX < -15) & (DY > 20) & (DY < 110), (-1, 0.8))],
    'leg5':  [UP_L, ((DY > 120) & (DX > -20), (0.2, 1)), UP_R, ((DX < -15) & (DY > 20) & (DY < 110), (-1, 0.8))],
    'leg6':  [UP_L, ((DY > 120) & (DX > -20), (0.2, 1)), UP_R, ((DX < -15) & (DY > 20) & (DY < 110), (-1, 0.8))],
}
NAME = {'cross': '크로스', 'drop': '드롭니', 'flag': '플래깅', 'stem': '스테밍', 'leg1': '한발서기 오른무릎', 'leg2': '한발서기 무릎옆',
        'leg3': '두발 모으기', 'leg4': '무릎올리기1', 'leg5': '무릎올리기2', 'leg6': '무릎올리기3'}
def pad(a240):
    out = np.zeros((CH, CW, 4)); out[:a240.shape[0], 60:300] = a240[:CH]; return out
CACHE = '/home/claude/whole/lib2.pkl'
SWAPPABLE = ['stem', 'leg1', 'leg2', 'leg3', 'leg4', 'leg5', 'leg6']   # 팔이 위로 곧은 뒷모습이라 원본 팔 그림을 바꿔 끼울 수 있다
ARMSETS = [('arm2', 'arm2'), ('arm5', 'arm2'), ('arm2', 'arm5'), ('arm6', 'arm6'), ('arm5', 'arm5')]
def swapped(k, lk, rk):
    CP = B.CP; base = CP.place(k); R = CP.align(base, rk)[0]; Lf = CP.align(base, lk, True)[0]; a = base.copy()
    for side, D in ((1, R), (-1, Lf)):
        top = B.ARMREG_TOP(side) | B.BAND(side); a[top] = 0; mm = top & (D[..., 3] > 0); a[mm] = D[mm]
        low = (B.ARMREG(side) | B.LOWARM(side)) & (a[..., 3] == 0) & (D[..., 3] > 0) & (B.CP.ys < 160); a[low] = D[low]
    big = pad(a); gl, gr = B.PT.ARM_TIP[lk], B.PT.ARM_TIP[rk]
    return big, B.PT.tip(a, (int(240 - gl[0]), int(gl[1]))), B.PT.tip(a, (int(gr[0]), int(gr[1])))
def build():
    if os.path.exists(CACHE): return pickle.load(open(CACHE, 'rb'))
    P = {}
    for k in [('N', 'arm5', 'arm5'), ('R', 'arm5', 'arm5'), ('N', 'arm2', 'arm2'), ('N', 'arm5', 'arm2'), ('L', 'arm5', 'arm5'), ('N', 'arm2', 'arm5')]:
        a240, t = B.frame(*k); a = pad(a240); P['%s-%s-%s' % k] = (B.pixelize2(a), [np.array(p) + (60 * B.K, 0) for p in t], None)
    for k, spec in SPEC.items():
        a = X.big_canvas(k); t = [None if s is None else tip(a, *s) for s in spec]
        im = B.pixelize2(a); P[k] = (im, t, NAME[k])
        # 좌우 반전: 그림을 뒤집고 왼·오른쪽 사지를 바꾼다
        W = CW * B.K; tf = [None if p is None else np.array([W - p[0], p[1]]) for p in t]
        P[k + '-f'] = (im.transpose(0), [tf[2], tf[3], tf[0], tf[1]], NAME[k] + '(반대)')
        if k in SWAPPABLE:
            for lk, rk in ARMSETS:
                a2, tl, tr = swapped(k, lk, rk); t2 = list(t); t2[0] = (np.array(tl) + (60, 0)) * B.K; t2[2] = (np.array(tr) + (60, 0)) * B.K
                im2 = B.pixelize2(a2); kk = f'{k}+{lk}-{rk}'; P[kk] = (im2, t2, NAME[k])
                tf = [np.array([W - p[0], p[1]]) for p in t2]; P[kk + '-f'] = (im2.transpose(0), [tf[2], tf[3], tf[0], tf[1]], NAME[k] + '(반대)')
    pickle.dump(P, open(CACHE, 'wb')); return P
