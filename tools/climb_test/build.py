"""원본 팔다리 그대로 쓰는 오르기: 다리 그림(idle / heel / 뒤집은 heel)에 원본 팔 그림을 골라 붙인다. 굽히거나 돌리지 않는다.
홀드는 손발이 처음 닿은 자리에 고정되고, 자세가 바뀔 때는 몸 전체를 옮겨 잡고 있는 세 홀드에 가장 잘 맞춘다."""
import sys, math, json, itertools, numpy as np, pickle, os
from PIL import Image
sys.path.insert(0, '/home/claude/poses'); import compose as CP, parts as PT
CACHE = '/home/claude/whole/cache9.pkl'
ARMS = ['idle', 'arm1', 'arm2', 'arm3', 'arm4', 'arm5', 'arm6', 'arm7']
HIGH = ['arm5', 'arm6', 'arm7']
K = .57
BASES = {'N': ('idle', False), 'R': ('heel', False), 'L': ('heel', True)}
def ARMREG(side):
    ys, xs = np.mgrid[0:CP.CH, 0:CP.CW]; head = np.hypot(xs - 120, ys - 50) < 31
    return (((xs - 120) * side > 13) & (ys < 112) & ~head) | (((xs - 120) * side > 30) & (ys < 150))
def ARMREG_TOP(side):
    # 어깨·등 윗부분까지 팔 그림 쪽 것을 쓴다 (이음매를 등 가운데로 옮겨 어깨 모양이 원본 그대로 이어지게)
    ys, xs = np.mgrid[0:CP.CH, 0:CP.CW]; head = np.hypot(xs - 120, ys - 50) < 29
    return (((xs - 120) * side > 3) & (ys < 126) & ~head) | (((xs - 120) * side > 13) & (ys < 126))
def BAND(side):
    ys, xs = np.mgrid[0:CP.CH, 0:CP.CW]
    return ((xs - 120) * side > 27) & (ys >= 104) & (ys < 124)
def LOWARM(side):
    ys, xs = np.mgrid[0:CP.CH, 0:CP.CW]
    return ((xs - 120) * side > 13) & (ys >= 104) & (ys < 150)
def HIPCUT_(side):
    ys, xs = np.mgrid[0:CP.CH, 0:CP.CW]
    return (((xs - 120) * side > 24) & (ys > 128)) | (((xs - 120) * side > 3) & (ys > 206))
def _sym():
    a = np.array(Image.open('/home/claude/skin/idle_sym.png').convert('RGBA')).astype(float)
    g = CP.PZ.group_of(a[..., :3].reshape(-1, 3)).reshape(a.shape[:2]); m = (g == 'orange') & (a[..., 3] > 128)
    ys, xs = np.nonzero(m); pel = np.array([xs.mean(), ys.mean()])
    out = np.zeros((CP.CH, CP.CW, 4)); ox, oy = int(round(120 - pel[0])), int(round(175 - pel[1])); h, w = a.shape[:2]
    y0, x0 = max(0, oy), max(0, ox); y1, x1 = min(CP.CH, oy + h), min(CP.CW, ox + w)
    out[y0:y1, x0:x1] = a[y0 - oy:y1 - oy, x0 - ox:x1 - ox]; return out
_b = CP.place('idle'); SYM = CP.swap(_b, CP.align(_b, 'idle', True)[0], HIPCUT_(-1))
def HIPCUT(side):
    ys, xs = np.mgrid[0:CP.CH, 0:CP.CW]
    return (((xs - 120) * side > 24) & (ys > 128)) | (((xs - 120) * side > 3) & (ys > 206))
cache = pickle.load(open(CACHE, 'rb')) if os.path.exists(CACHE) else {}
def frame(legs, lk, rk):
    key = (legs, lk, rk)
    if key in cache: return cache[key]
    base = SYM.copy()
    if legs == 'R': base = CP.swap(base, CP.align(base, 'heel')[0], HIPCUT(1))
    if legs == 'L': base = CP.swap(base, CP.align(base, 'heel', True)[0], HIPCUT(-1))
    b, fl = 'idle', False
    R = base if rk == 'idle' else CP.align(base, rk)[0]
    L = CP.align(base, lk, True)[0]
    keep_r = HIPCUT(1) & (ARMREG(1) & ~ARMREG_TOP(1)) if legs == 'R' else np.zeros((CP.CH, CP.CW), bool)
    keep_l = HIPCUT(-1) & (ARMREG(-1) & ~ARMREG_TOP(-1)) if legs == 'L' else np.zeros((CP.CH, CP.CW), bool)
    a = base.copy()
    for side, D, keep in ((1, R, keep_r), (-1, L, keep_l)):
        top = ARMREG_TOP(side) | (BAND(side) & ~keep)          # 원래 팔과 겨드랑이 자국을 지우는 곳
        a[top] = 0; m = top & (D[..., 3] > 0); a[m] = D[m]
        low = ARMREG(side) & ~keep & (a[..., 3] == 0) & (D[..., 3] > 0)   # 그 아래는 빈 곳에만 팔을 채움 (몸통은 그대로)
        low |= LOWARM(side) & ~keep & (a[..., 3] == 0) & (D[..., 3] > 0)
        a[low] = D[low]
    lg = {'N': [(30, 300), (192, 292)], 'R': [(30, 310), (180, 205)], 'L': [(60, 205), (210, 310)]}[legs]
    gr = PT.ARM_TIP[rk]; gl = PT.ARM_TIP[lk]
    t = [PT.tip(a, (int(240 - gl[0]), int(gl[1]))), PT.tip(a, lg[1]), PT.tip(a, (int(gr[0]), int(gr[1]))), PT.tip(a, lg[0])]
    # 게임 순서: 왼손, 오른발, 오른손, 왼발 (도트 좌표)
    cache[key] = (a, [tuple(np.array(p) * K) for p in t]); return cache[key]
def save(): pickle.dump(cache, open(CACHE, 'wb'))

DOT = 2   # 2픽셀 = 1도트 (사용자 확정 2026-12-26)
def pixelize2(a):
    """원본을 0.285배로 도트화한 뒤 2배로 키운다: 한 도트가 늘 2×2 픽셀, 크기는 1픽셀 버전과 같다."""
    old = CP.PZ.SCALE; CP.PZ.SCALE = CP.PZ.SCALE / DOT
    try:
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
        rgb, al = CP.PZ.downscale(im); full = al >= CP.PZ.ALPHA_CUT; mask = CP.PZ.drop_specks(full, min_px=15)
        px = rgb[mask]; d = ((CP.PZ.srgb_to_lab(px)[:, None, :] - CP.pal_lab[None]) ** 2).sum(2)
        out = np.zeros(al.shape + (4,), np.uint8); out[mask, :3] = CP.palette[d.argmin(1)].astype(np.uint8); out[mask, 3] = 255
    finally:
        CP.PZ.SCALE = old
    small = Image.fromarray(out, 'RGBA'); return small.resize((small.width * DOT, small.height * DOT), Image.NEAREST)
