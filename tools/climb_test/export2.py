"""시안용 데이터: 지금 시험판 자세 92가지 + 사이 자세(스테밍·한 발 서기에서 다리 한쪽만 기본 다리로 바꾼 것)와 좌우 반전."""
import sys, json, base64, io, numpy as np, pickle, os
sys.path.insert(0, '/home/claude/whole'); sys.path.insert(0, '/home/claude/holds2'); sys.path.insert(0, '/home/claude/between')
import route as R, holds2 as H2, between as BT, build as B, lib as L
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/ctest2'
ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None   # 넣을 사이 자세 종류 (예: stemh,leg1h)
P = dict(R.P); EXC = ('drop', 'flag')
NAME = {'stemh': '스테밍 준비', 'leg1h': '한 발 서기 준비', 'leg2h': '한 발 서기 준비'}
CACHE = '/home/claude/between/hyb.pkl'
if os.path.exists(CACHE): HY = pickle.load(open(CACHE, 'rb'))
else:
    HY = {}
    for k, (a, t) in BT.build().items(): HY[k] = (B.pixelize2(a), t)
    pickle.dump(HY, open(CACHE, 'wb'))
W = L.CW * B.K
def lab_of(k): return k.split('+')[0][:-1]          # stemhR+arm2-arm2 → stemh
for k, (im, t) in HY.items():
    lb = lab_of(k)
    if ONLY and lb not in ONLY: continue
    P[k] = (im, t, NAME[lb])
    tf = [None if p is None else np.array([W - p[0], p[1]]) for p in t]
    P[k + '-f'] = (im.transpose(0), [tf[2], tf[3], tf[0], tf[1]], NAME[lb] + '(반대)')
keys = [k for k in P if not k.startswith(EXC)]
def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def label(k):
    if k.startswith(('N-', 'R-', 'L-')): return 'base'
    k0 = k.replace('-f', '').split('+')[0]
    return k0[:-1] if k0.endswith(('hR', 'hL')) else k0
poses, imgs = {}, {}
for k in keys:
    im, t, name = P[k]
    poses[k] = {'tips': [None if p is None else [round(float(p[0]), 2), round(float(p[1]), 2)] for p in t], 'label': label(k), 'name': name or '기본'}
    imgs[k] = uri(im)
holds = [uri(H2.draw(t, w, hash((t, w[1])) & 0xffff)) for t in H2.TYPES for w in H2.WAYS]
data = {'poses': poses, 'img': imgs, 'next': {}, 'holds': holds, 'K': 0.57}
js = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
open(OUT + '/data.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
open(OUT + '/data_node.js', 'w').write('module.exports=' + js + ';\n')
print(len(keys), 'poses', round(len(js) / 1e6, 2), 'MB')
