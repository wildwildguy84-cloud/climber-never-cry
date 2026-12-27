"""데이터 7판: 새로 그린 플래깅 다리(오른발을 홀드에서 떼어 옆으로 뻗어 균형 잡기) 2가지 × 원본 팔 조합, 좌우 반전 포함."""
import sys, json, base64, io, numpy as np
sys.path.insert(0, '/home/claude/draw'); import arm as A, export5 as E5
from PIL import Image
d = json.loads(open('/home/claude/ctest2/data_node_824.js').read()[len('module.exports='):].rstrip().rstrip(';'))
HOOK = {'flag2': ((74, 65), (87, 63)), 'flag3': ((74, 62), (88, 56))}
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
            t = [list(p) if p else None for p in d['poses'][bk]['tips']]; t[1] = None
            k = f'flag-{lk}-{rk}-{hk}'; d['poses'][k] = {'tips': t, 'label': 'flag', 'name': '플래깅'}; d['img'][k] = E5.uri(im)
            tf = [None if p is None else [round(W - p[0], 2), p[1]] for p in t]
            d['poses'][k + '-f'] = {'tips': [tf[2], tf[3], tf[0], tf[1]], 'label': 'flag', 'name': '플래깅'}; d['img'][k + '-f'] = E5.uri(im.transpose(0)); n += 2
js = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
open('/home/claude/ctest2/data.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
open('/home/claude/ctest2/data_node.js', 'w').write('module.exports=' + js + ';\n')
print('added', n, 'total', len(d['poses']), round(len(js) / 1e6, 2), 'MB')
