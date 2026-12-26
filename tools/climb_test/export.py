"""시험판용 데이터 내보내기: 자세 그림(2픽셀 1도트 PNG), 손발 끝 좌표, 이어질 수 있는 자세 짝 표, 홀드 그림."""
import sys, json, base64, io, numpy as np
sys.path.insert(0, '/home/claude/whole'); sys.path.insert(0, '/home/claude/holds2')
import route as R, holds2 as H2
from PIL import Image
P = R.P; EXC = ('drop', 'flag')
keys = [k for k in P if not k.startswith(EXC)]
def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def label(k): return 'base' if k.startswith(('N-', 'R-', 'L-')) else k.replace('-f', '').split('+')[0]
poses = {}
imgcache = {}
for k in keys:
    im, t, name = P[k]
    poses[k] = {'tips': [None if p is None else [round(float(p[0]), 2), round(float(p[1]), 2)] for p in t], 'label': label(k), 'name': name or '기본'}
    imgcache[k] = uri(im)
nxt = {k: [[kb, m] for kb in keys if kb != k for m in range(4) if R._pair(k, kb, m) <= 1.4] for k in keys}
holds = []
for t in H2.TYPES:
    for w in H2.WAYS: holds.append(uri(H2.draw(t, w, hash((t, w[1])) & 0xffff)))
data = {'poses': poses, 'img': imgcache, 'next': nxt, 'holds': holds, 'K': 0.57}
open('/home/claude/ctest/data.js', 'w').write('const CLIMB_DATA=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(keys), 'poses', sum(len(v) for v in nxt.values()), 'pairs', round(len(open('/home/claude/ctest/data.js').read()) / 1e6, 2), 'MB')
