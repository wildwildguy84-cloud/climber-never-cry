"""데이터 6판: 새로 그린 힐훅 다리(오른발을 옆으로 높이 들어 뒤꿈치로 거는 자세) 3가지 × 원본 팔 조합, 좌우 반전 포함."""
import sys, json, base64, io, numpy as np
sys.path.insert(0, '/home/claude/draw'); import arm as A, export5 as E5
from PIL import Image
d = json.loads(open('/home/claude/ctest2/data_node_728.js').read()[len('module.exports='):].rstrip().rstrip(';'))
HOOK = {'hook1': ((75, 62), (79, 50)), 'hook2': ((77, 58), (82, 45)), 'hook3': ((74, 67), (81, 57))}
ARMS = ['idle', 'arm3', 'arm5', 'arm7']
W = 206; n = 0
def img(k): return Image.open(io.BytesIO(base64.b64decode(d['img'][k].split(',')[1]))).convert('RGBA')
for lk in ARMS:
    for rk in ARMS:
        bk = f'N-{lk}-{rk}'
        if bk not in d['poses']: continue
        dots = A.todots(img(bk))
        for hk, (K, F) in HOOK.items():
            e = dots.copy()
            for y in range(60, e.shape[0]):
                for x in range(59, e.shape[1]):
                    if y >= 62 or x >= 62: e[y, x, 3] = 0
            A.seg_paint(e, (61, 61), K, 7.0, 5.0); A.seg_paint(e, K, F, 5.2, 3.2); A.shoe(e, F, np.array(F) - np.array(K))
            e = E5.clean(e); im = A.topx(e)
            t = [list(p) if p else None for p in d['poses'][bk]['tips']]; t[1] = [F[0] * 2 + 1, F[1] * 2 + 1]
            k = f'hook-{lk}-{rk}-{hk}'; d['poses'][k] = {'tips': t, 'label': 'hook', 'name': '힐훅'}; d['img'][k] = E5.uri(im)
            tf = [None if p is None else [round(W - p[0], 2), p[1]] for p in t]
            d['poses'][k + '-f'] = {'tips': [tf[2], tf[3], tf[0], tf[1]], 'label': 'hook', 'name': '힐훅'}; d['img'][k + '-f'] = E5.uri(im.transpose(0)); n += 2
js = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
open('/home/claude/ctest2/data.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
open('/home/claude/ctest2/data_node.js', 'w').write('module.exports=' + js + ';\n')
print('added', n, 'total', len(d['poses']), round(len(js) / 1e6, 2), 'MB')
