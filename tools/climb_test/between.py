"""사이 자세: 스테밍·한 발 서기 원본 그림에서 다리 한쪽만 기본 자세(원본 다리) 것으로 바꿔 끼운다.
굽히거나 돌리지 않고, 골반 자리를 맞춰 엉덩이 아래만 통째로 바꾼다. 사지 순서: 0 왼손, 1 오른발, 2 오른손, 3 왼발."""
import sys, numpy as np, pickle, os
sys.path.insert(0, '/home/claude/whole'); import build as B, extra as X, lib as L
CW, CH, CX = 360, 340, 180
ys, xs = np.mgrid[0:CH, 0:CW]
def HIP(side):   # build.HIPCUT과 같은 모양, 넓은 캔버스(골반 180,175)
    return ((side * (xs - CX) > 24) & (ys > 128)) | ((side * (xs - CX) > 3) & (ys > 206))
SYMB = L.pad(B.SYM)
def swapleg(W, side, keep=None):
    # keep: 바꿔 끼운 팔 그림 픽셀. 엉덩이 아래로 내려온 팔(팔꿈치·손)은 지우지 않는다 (지우면 팔이 끊긴다)
    a = W.copy(); r = HIP(side)
    if keep is not None: r = r & ~keep
    a[r] = 0; m = r & (SYMB[..., 3] > 0); a[m] = SYMB[m]; return a
DN = {1: L.DN_R, -1: L.DN_L}
NAME = {'stem': '스테밍', 'leg1': '한발서기', 'leg2': '한발서기'}
def build(only=None, sets=None, plain=True):
    out = {}
    for k in ['stem', 'leg1', 'leg2']:
        spec = L.SPEC[k]
        variants = ([('', X.big_canvas(k))] if plain else []) + [(f'+{lk}-{rk}', L.swapped(k, lk, rk)) for lk, rk in (sets or L.ARMSETS)]
        for suf, v in variants:
            if suf: big, tl, tr = v
            else: big = v
            orig = X.big_canvas(k)
            keep = ((big != orig).any(-1) & (big[..., 3] > 0)) if suf else None   # 팔을 바꿔 끼운 자리
            for side, limb in ((1, 1), (-1, 3)):
                a = swapleg(big, side, keep)
                t = [None if s is None else L.tip(a, *s) for s in spec]
                t[limb] = L.tip(a, *DN[side])
                if suf: t[0] = (np.array(tl) + (60, 0)) * B.K; t[2] = (np.array(tr) + (60, 0)) * B.K
                kk = f'{k}h{"R" if side == 1 else "L"}{suf}'
                out[kk] = (a, t)
    return out
if __name__ == '__main__':
    from PIL import Image, ImageDraw
    H = build(); keys = [k for k in H if '+' not in k]
    cells = []
    for k in keys:
        a, t = H[k]; im = B.pixelize2(a); bg = Image.new('RGBA', im.size, (58, 54, 66, 255)); bg.alpha_composite(im); d = ImageDraw.Draw(bg)
        for p in t:
            if p is not None: q = np.array(p) / B.K; d.ellipse([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4], outline=(255, 255, 0, 255))
        d.text((4, 4), k, fill=(255, 255, 255, 255)); cells.append(bg)
    w, h = cells[0].size; s = Image.new('RGBA', (w * 3, h * 2))
    for i, c in enumerate(cells): s.alpha_composite(c, ((i % 3) * w, (i // 3) * h))
    s.save('/home/claude/between/hybrids.png'); print(keys)
