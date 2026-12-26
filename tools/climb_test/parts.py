"""원본 그림을 부품으로: 몸통(머리·상의·반바지), 오른팔 8종(idle, arm1~7), 오른다리 2종(펴진 다리 idle, 올린 다리 heel).
왼쪽은 오른쪽을 좌우로 뒤집어 쓴다. 팔은 돌리지 않고(어깨가 뜯겨 보이지 않게), 다리만 엉덩이에서 조금 돌리고
반바지가 위에 덮여 이음매가 보이지 않게 한다."""
import numpy as np, math, sys
from PIL import Image
sys.path.insert(0, '/home/claude/poses'); sys.path.insert(0, '/home/claude/climber-never-cry/tools')
from compose import place, align, CW, CH, pixelize
import pixelize as PZ
ys, xs = np.mgrid[0:CH, 0:CW]
base = place('idle')
FR = {k: (base if k == 'idle' else align(base, k)[0]) for k in ['idle', 'arm1', 'arm2', 'arm3', 'arm4', 'arm5', 'arm6', 'arm7', 'heel']}
def groups(a): return PZ.group_of(a[..., :3].reshape(-1, 3)).reshape(CH, CW)
G = {k: groups(a) for k, a in FR.items()}
head = np.hypot(xs - 120, ys - 50) < 31
ARM_R = ((xs - 120) > 13) & (ys < 112) & ~head          # 그림 오른쪽 팔 (어깨부터)
def leg_mask(k):
    g = G[k]; a = FR[k]; cloth = np.isin(g, ['orange', 'neutral', 'misc']) & (ys < 222)
    top = 168 if k == 'heel' else 190
    return (a[..., 3] > 0) & ((xs - 120) > 1) & (ys > top) & ~cloth
def cut(a, m): o = np.zeros_like(a); o[m] = a[m]; return o
TORSO = base.copy(); TORSO[ARM_R | ARM_R[:, ::-1]] = 0
for side in (1, -1):  # 몸통에서 원래 다리를 지운다 (반바지는 남김)
    lm = leg_mask('idle'); lm = lm if side == 1 else lm[:, ::-1]; TORSO[lm] = 0
ARMS = {k: cut(FR[k], ARM_R & (FR[k][..., 3] > 0)) for k in FR if k != 'heel'}
LEGS = {'straight': cut(FR['idle'], leg_mask('idle')), 'high': cut(FR['heel'], leg_mask('heel'))}
HIP_R = np.array([131., 192.])  # 오른쪽 엉덩이 관절(공통 캔버스)
def mirror(a): return a[:, ::-1].copy()
def tip(a, guess, R=40, cx=120, cy=175):
    al = a[..., 3] > 128; gx, gy = guess; ux, uy = gx - cx, gy - cy; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L
    best = None
    for y in range(max(0, gy - R), min(CH, gy + R)):
        for x in range(max(0, gx - R), min(CW, gx + R)):
            if not al[y, x]: continue
            d = math.hypot(x - gx, y - gy)
            if d > R: continue
            s = (x - cx) * ux + (y - cy) * uy - .5 * d
            if best is None or s > best[0]: best = (s, x, y)
    return np.array(best[1:], float) - 5 * np.array([ux, uy])
ARM_TIP = {k: tip(a, (178, 70) if k in ('arm1', 'arm2') else (175, 20)) for k, a in ARMS.items()}
LEG_TIP = {'straight': tip(LEGS['straight'], (200, 300)), 'high': tip(LEGS['high'], (200, 220))}
def rot_about(a, c, th):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    cs, sn = math.cos(th), math.sin(th)
    # 출력 q → 원본 p = R(-th)(q-c)+c
    M = (cs, sn, c[0] - cs * c[0] - sn * c[1], -sn, cs, c[1] + sn * c[0] - cs * c[1])
    return np.array(im.transform((CW, CH), Image.AFFINE, M, resample=Image.BICUBIC)).astype(float)
def leg_tip(kind, th, side):
    t = LEG_TIP[kind]; v = t - HIP_R; c, s = math.cos(th), math.sin(th); p = HIP_R + np.array([c * v[0] - s * v[1], s * v[0] + c * v[1]])
    return p if side == 1 else np.array([CW - p[0], p[1]])
def arm_tip(kind, side):
    t = ARM_TIP[kind]; return t if side == 1 else np.array([CW - t[0], t[1]])
def compose(cfg):
    """cfg: dict(la, ra: 팔 종류, ll, rl: (다리 종류, 각도))  → RGBA 배열(공통 캔버스)"""
    out = np.zeros((CH, CW, 4))
    def over(o, a):
        m = a[..., 3] > 0; o[m] = a[m]; return o
    for side, (kind, th) in ((1, cfg['rl']), (-1, cfg['ll'])):
        leg = rot_about(LEGS[kind], HIP_R, th)
        out = over(out, leg if side == 1 else mirror(leg))
    out = over(out, TORSO)
    out = over(out, ARMS[cfg['ra']]); out = over(out, mirror(ARMS[cfg['la']]))
    return out
def tips(cfg):  # 게임 순서: 왼손, 오른발, 오른손, 왼발
    return [arm_tip(cfg['la'], -1), leg_tip(*cfg['rl'], 1), arm_tip(cfg['ra'], 1), leg_tip(*cfg['ll'], -1)]
if __name__ == '__main__':
    print({k: v.round(0) for k, v in ARM_TIP.items()}); print({k: v.round(0) for k, v in LEG_TIP.items()})
    test = [dict(la='idle', ra='idle', ll=('straight', 0), rl=('straight', 0)),
            dict(la='idle', ra='idle', ll=('straight', math.radians(-10)), rl=('straight', math.radians(10))),
            dict(la='arm6', ra='arm2', ll=('straight', math.radians(8)), rl=('high', 0))]
    ims = [pixelize(compose(c)) for c in test]
    s = Image.new('RGBA', (len(ims) * 140, 185), (58, 54, 66, 255))
    for i, im in enumerate(ims): s.alpha_composite(im, (i * 140, 0))
    s.resize((s.width * 3, s.height * 3), 0).save('/home/claude/scripts/parts_test.png')
