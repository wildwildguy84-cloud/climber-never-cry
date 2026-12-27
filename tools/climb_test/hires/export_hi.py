"""고해상도 샘플: 기본 다리(N·R·L) × 원본 팔 8×8 = 기본 오르기 자세만, 1픽셀 = 1도트로 다시 도트화한다(지금보다 도트가 가로세로 두 배)."""
import sys, json, base64, io, pickle, os, numpy as np
sys.path.insert(0, '/home/claude/whole'); import build as B, lib as L
sys.path.insert(0, '/home/claude/hires'); import fix_hi as FX, shoe as SH, hand as HD
SH.NODRAW = True; HD.NODRAW = True
from PIL import Image
CP = B.CP
def pixelize1(a):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    rgb, al = CP.PZ.downscale(im); full = al >= CP.PZ.ALPHA_CUT; mask = CP.PZ.drop_specks(full, min_px=30)
    px = rgb[mask]; d = ((CP.PZ.srgb_to_lab(px)[:, None, :] - CP.pal_lab[None]) ** 2).sum(2)
    out = np.zeros(al.shape + (4,), np.uint8); out[mask, :3] = CP.palette[d.argmin(1)].astype(np.uint8); out[mask, 3] = 255
    return Image.fromarray(out, 'RGBA')
old = json.loads(open('/home/claude/ctest2/data_node_164.js').read()[len('module.exports='):].rstrip().rstrip(';'))
def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
ARMS = ['idle', 'arm1', 'arm2', 'arm3', 'arm4', 'arm5', 'arm6', 'arm7']
poses, imgs = {}, {}
CACHE = '/home/claude/hires/pix1.pkl'; pc = pickle.load(open(CACHE, 'rb')) if os.path.exists(CACHE) else {}
for legs in 'NRL':
    for lk in ARMS:
        for rk in ARMS:
            k = f'{legs}-{lk}-{rk}'
            a240, t = B.frame(legs, lk, rk); a = L.pad(a240)
            if k not in pc: pc[k] = pixelize1(a)
            tips = [[round(float(p[0] + 60 * B.K), 2), round(float(p[1]), 2)] for p in t]
            a2 = np.array(FX.fix(pc[k], legs)).copy()
            # 손은 홀드를 쥔 주먹으로, 신발은 또렷하게: 닿는 자리(손: 손가락이 감싸는 줄, 발: 밑창 아래)를 새 기준점으로
            hands = [None, None, None, None]
            for i in (0, 2): tips[i] = HD.regrip(a2, tips[i]); o = HD.LAST.pop('origin', None); op = HD.LAST.pop('open', None); hands[i] = (list(o) + [[op[0], op[1], uri(Image.fromarray(op[2], 'RGBA'))]]) if o and op else (list(o) if o else None)
            shoes = [None, None, None, None]
            tips[3] = list((SH.reshoe_raised if legs == 'L' else SH.reshoe)(a2, tips[3], True)); shoes[3] = list(SH.LAST.pop('origin', (0, 0, True)))
            tips[1] = list((SH.reshoe_raised if legs == 'R' else SH.reshoe)(a2, tips[1], False)); shoes[1] = list(SH.LAST.pop('origin', (0, 0, False)))
            tips = [[round(float(p[0]), 2), round(float(p[1]), 2)] for p in tips]
            poses[k] = {'tips': tips, 'label': 'base', 'name': '기본', 'shoes': shoes, 'hands': hands}; imgs[k] = uri(Image.fromarray(a2, 'RGBA'))
pickle.dump(pc, open(CACHE, 'wb'))
print('check', poses['N-idle-idle']['tips'], old['poses'].get('N-idle-idle', {}).get('tips'), pc['N-idle-idle'].size)
data = {'poses': poses, 'img': imgs, 'next': {}, 'holds': old['holds'], 'holdTop': json.load(open('/home/claude/hires/hold_top.json')), 'K': 0.57}
js = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
open('/home/claude/hires/data.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
open('/home/claude/hires/data_node.js', 'w').write('module.exports=' + js + ';\n')
print(len(poses), 'poses', round(len(js) / 1e6, 2), 'MB')
