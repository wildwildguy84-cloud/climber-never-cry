"""새 자세 시험: 같은 크기로 그려진 원본 프레임(idle·arm·heel 계열)에서 팔이나 다리 부분을 골라 합친다.
몸을 자르거나 굽히지 않고, 원본에 그려진 팔·다리를 그대로 옮겨 붙인 뒤 기존 방식으로 도트화한다."""
import sys, numpy as np, json, pathlib
from PIL import Image
ROOT = pathlib.Path('/home/claude/climber-never-cry'); SPR = ROOT / 'prototype/assets/sprites'
sys.path.insert(0, str(ROOT / 'tools')); import pixelize as PZ
PAL = json.load(open(ROOT / 'prototype/assets/palette.json'))['colors']
palette = np.array([[int(c[i:i+2], 16) for i in (1, 3, 5)] for c in PAL], float); pal_lab = PZ.srgb_to_lab(palette)
CW, CH = 240, 320  # 공통 캔버스(원본 좌표), 골반을 (120, 175)에 둔다
def load(k, flip=False):
    im = Image.open(SPR / f'{k}.webp').convert('RGBA')
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    a = np.array(im).astype(float)
    g = PZ.group_of(a[..., :3].reshape(-1, 3)).reshape(a.shape[:2]); m = (g == 'orange') & (a[..., 3] > 128)
    ys, xs = np.nonzero(m); pel = np.array([xs.mean(), ys.mean()])
    return a, pel
def place(k, flip=False, d=(0, 0)):
    a, pel = load(k, flip); out = np.zeros((CH, CW, 4)); ox, oy = int(round(120 - pel[0] + d[0])), int(round(175 - pel[1] + d[1]))
    h, w = a.shape[:2]; y0, x0 = max(0, oy), max(0, ox); y1, x1 = min(CH, oy + h), min(CW, ox + w)
    out[y0:y1, x0:x1] = a[y0 - oy:y1 - oy, x0 - ox:x1 - ox]; return out
def align(base, k, flip=False):
    """몸통(등 가운데) 그림이 가장 잘 겹치는 위치를 ±6px 안에서 찾는다."""
    best = None
    for dy in range(-6, 7):
        for dx in range(-6, 7):
            d = place(k, flip, (dx, dy)); r = (slice(95, 165), slice(95, 145))
            m = (base[r][..., 3] > 200) & (d[r][..., 3] > 200)
            if m.sum() < 500: continue
            e = np.abs(base[r][..., :3] - d[r][..., :3])[m].mean()
            if best is None or e < best[0]: best = (e, dx, dy, d)
    return best[3], best[0]
ys, xs = np.mgrid[0:CH, 0:CW]
def arm_region(side):  # side=+1 오른팔(그림 오른쪽), -1 왼팔
    head = np.hypot(xs - 120, ys - 50) < 31
    return ((xs - 120) * side > 13) & (ys < 112) & ~head
def leg_region(side):
    return ((xs - 120) * side > 2) & (ys > 186)
def swap(base, donor, region):
    out = base.copy(); out[region] = 0; m = region & (donor[..., 3] > 0); out[m] = donor[m]
    # 이음매: 원래 몸통 쪽 픽셀은 그대로, 비어 있는 곳만 채운다
    return out
def pixelize(a):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    rgb, al = PZ.downscale(im); full = al >= PZ.ALPHA_CUT; mask = PZ.drop_specks(full, min_px=60)  # 합칠 때 남은 조각까지 지운다
    px = rgb[mask]; d = ((PZ.srgb_to_lab(px)[:, None, :] - pal_lab[None]) ** 2).sum(2)
    out = np.zeros(al.shape + (4,), np.uint8); out[mask, :3] = palette[d.argmin(1)].astype(np.uint8); out[mask, 3] = 255
    return Image.fromarray(out, 'RGBA')
if __name__ == '__main__':
    od = pathlib.Path('/home/claude/poses/out'); od.mkdir(exist_ok=True)
    arm5 = place('arm5'); arm5f, e1 = align(arm5, 'arm5', True)
    P1 = swap(arm5, arm5f, arm_region(-1))                       # 두 손 다 높이
    heel = place('heel'); a5f_h, e2 = align(heel, 'arm5', True)
    P2 = swap(heel, a5f_h, arm_region(-1))                        # 오른발 높이 + 왼손 높이
    heelf = place('heel', True); a5_hf, e3 = align(heelf, 'arm5')
    P3 = swap(heelf, a5_hf, arm_region(1))                        # 왼발 높이 + 오른손 높이
    print('align err', round(e1, 1), round(e2, 1), round(e3, 1))
    for n, a in (('both_high', P1), ('rf_high_lh_high', P2), ('lf_high_rh_high', P3)):
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(od / f'{n}_hi.png'); pixelize(a).save(od / f'{n}.png')
    for n, k, f in (('idle', 'idle', 0), ('arm5', 'arm5', 0), ('heel', 'heel', 0)):
        a = place(k, f); pixelize(a).save(od / f'{n}.png')
