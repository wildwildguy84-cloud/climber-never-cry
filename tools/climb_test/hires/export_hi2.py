"""고해상도 샘플 2판: 기본 자세 192가지 + 올라서는 데 필요한 원본 자세(스테밍·한 발 서기·두 발 모으기·무릎 올리기·크로스, 팔 바꿔 끼운 것, 사이 자세)를 1픽셀 = 1도트로.
손은 홀드를 쥔 주먹, 신발은 새 암벽화로 고치고, 닿는 자리(손: 손가락이 감싸는 줄, 발: 밑창 아래)를 기준점으로 쓴다."""
import sys, json, base64, io, pickle, os, numpy as np
sys.path.insert(0, '/home/claude/whole'); sys.path.insert(0, '/home/claude/between'); sys.path.insert(0, '/home/claude/hires')
import build as B, lib as L, extra as X, between as BT, fix_hi as FX, shoe as SH, hand as HD
SH.NODRAW = True; HD.NODRAW = True
from export_hi import pixelize1, uri
from PIL import Image
W = 205
d = json.loads(open('/home/claude/hires/data_node.js').read()[len('module.exports='):].rstrip().rstrip(';'))   # 기본 192자세 (이미 손발 고침)
CACHE = '/home/claude/hires/pix1b.pkl'; pc = pickle.load(open(CACHE, 'rb')) if os.path.exists(CACHE) else {}
NAMEH = {'stemh': '스테밍 준비', 'leg1h': '한 발 서기 준비', 'leg2h': '한 발 서기 준비'}
raw = {}
for k, spec in L.SPEC.items():
    if k in ('drop', 'flag'): continue
    a = X.big_canvas(k); raw[k] = (a, [None if s is None else L.tip(a, *s) for s in spec], L.NAME[k], k)
    if k in L.SWAPPABLE:
        for lk, rk in L.ARMSETS:
            a2, tl, tr = L.swapped(k, lk, rk); t = list(raw[k][1]); t[0] = (np.array(tl) + (60, 0)) * B.K; t[2] = (np.array(tr) + (60, 0)) * B.K
            raw[f'{k}+{lk}-{rk}'] = (a2, t, L.NAME[k], k)
for k, (a, t) in BT.build().items():
    lab = k.split('+')[0][:-1]; raw[k] = (a, t, NAMEH[lab], lab)
def lab_of(k, base):
    return base
n = 0
for k, (a, t, name, lab) in raw.items():
    if k not in pc: pc[k] = pixelize1(a)
    a2 = np.array(FX.fix_head(np.array(pc[k].convert('RGBA')).copy()))
    t = [None if p is None else [float(p[0]), float(p[1])] for p in t]
    hands = [None, None, None, None]
    for i in (0, 2):
        if t[i] is not None: t[i] = HD.regrip(a2, t[i]); o = HD.LAST.pop('origin', None); op = HD.LAST.pop('open', None); hands[i] = (list(o) + [[op[0], op[1], uri(Image.fromarray(op[2], 'RGBA'))]]) if o and op else (list(o) if o else None)
    shoes = [None, None, None, None]
    for i, left in ((3, True), (1, False)):
        if t[i] is not None: t[i] = list((SH.reshoe if t[i][1] > 150 else SH.reshoe_raised)(a2, t[i], left)); o = SH.LAST.pop('origin', None); shoes[i] = list(o) if o else None
    tips = [None if p is None else [round(float(p[0]), 2), round(float(p[1]), 2)] for p in t]
    im = Image.fromarray(a2, 'RGBA'); label = 'cross' if lab == 'cross' else lab
    d['poses'][k] = {'tips': tips, 'label': label, 'name': name, 'shoes': shoes, 'hands': hands}; d['img'][k] = uri(im); n += 1
    tf = [None if p is None else [round(W - p[0], 2), p[1]] for p in tips]
    sw = len(SH.SHOE[0]); sf = [None if q is None else [W - q[0] - sw, q[1], not q[2]] for q in shoes]
    hf = [None if q is None else [q[0], [[W - 1 - r[1], W - 1 - r[0]] for r in q[1]][::-1], not q[2]] + ([[W - q[3][0] - Image.open(io.BytesIO(base64.b64decode(q[3][2].split(',')[1]))).width, q[3][1], q[3][2], 1]] if len(q) > 3 else []) for q in hands]
    d['poses'][k + '-f'] = {'tips': [tf[2], tf[3], tf[0], tf[1]], 'label': label, 'name': name, 'shoes': [sf[2], sf[3], sf[0], sf[1]], 'hands': [hf[2], hf[3], hf[0], hf[1]]}; d['img'][k + '-f'] = uri(im.transpose(0)); n += 1
pickle.dump(pc, open(CACHE, 'wb'))
js = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
open('/home/claude/hires/data2.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
open('/home/claude/hires/data2_node.js', 'w').write('module.exports=' + js + ';\n')
print('added', n, 'total', len(d['poses']), round(len(js) / 1e6, 2), 'MB')
