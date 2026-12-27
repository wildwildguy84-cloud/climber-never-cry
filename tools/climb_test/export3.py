"""데이터 3판: 지금 164자세 + 원본 조합 자세(기본 다리 × 팔 8가지 모두, 몸 전체 원본 + 팔 조합 더, 그 사이 자세).
새 자세는 몸에서 떨어진 조각이 있으면 뺀다. 벽을 까는 길잡이는 예전 164자세만 쓴다(gen)."""
import sys, json, base64, io, pickle, os, numpy as np
from collections import deque
sys.path.insert(0, '/home/claude/whole'); sys.path.insert(0, '/home/claude/holds2'); sys.path.insert(0, '/home/claude/between'); sys.path.insert(0, '/home/claude/more')
import build as B, lib as L, between as BT, more as MO
from PIL import Image
old = json.loads(open('/home/claude/ctest2/data_node.js').read()[len('module.exports='):].rstrip().rstrip(';'))
for k in old['poses']: old['poses'][k]['gen'] = True
W = L.CW * B.K
def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def split_piece(im):
    m = np.array(im)[..., 3] > 0; h, w = m.shape; seen = np.zeros_like(m); sizes = []
    for y in range(h):
        for x in range(w):
            if m[y, x] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = 1; n = 0
                while q:
                    cy, cx = q.popleft(); n += 1
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            yy, xx = cy + dy, cx + dx
                            if 0 <= yy < h and 0 <= xx < w and m[yy, xx] and not seen[yy, xx]: seen[yy, xx] = 1; q.append((yy, xx))
                sizes.append(n)
    sizes.sort(reverse=True); return len(sizes) > 1 and sizes[1] >= 12
def label(k):
    if k.startswith(('N-', 'R-', 'L-')): return 'base'
    k0 = k.replace('-f', '').split('+')[0]
    return k0[:-1] if k0.endswith(('hR', 'hL')) else k0
NAMEH = {'stemh': '스테밍 준비', 'leg1h': '한 발 서기 준비', 'leg2h': '한 발 서기 준비'}
CACHE = '/home/claude/more/pix.pkl'
pix = pickle.load(open(CACHE, 'rb')) if os.path.exists(CACHE) else {}
raw = MO.build()
items = {}
for k, (_, a, t, name) in raw.items(): items[k] = (a, t, name, '+' in k)   # 몸 전체 원본 + 팔 조합은 좌우 반전도
for k, (a, t) in BT.build(sets=MO.MORE_SETS, plain=False).items(): items[k] = (a, t, NAMEH[k.split('+')[0][:-1]], True)
added = dropped = 0
for k, (a, t, name, flip) in items.items():
    if k not in pix: pix[k] = B.pixelize2(a)
    im = pix[k]
    if split_piece(im): dropped += 1; continue
    tips = [None if p is None else [round(float(p[0]), 2), round(float(p[1]), 2)] for p in t]
    old['poses'][k] = {'tips': tips, 'label': label(k), 'name': name or '기본'}; old['img'][k] = uri(im); added += 1
    if flip:
        tf = [None if p is None else [round(W - p[0], 2), p[1]] for p in tips]
        kf = k + '-f'; old['poses'][kf] = {'tips': [tf[2], tf[3], tf[0], tf[1]], 'label': label(k), 'name': (name or '기본') + '(반대)'}; old['img'][kf] = uri(im.transpose(0)); added += 1
pickle.dump(pix, open(CACHE, 'wb'))
js = json.dumps(old, ensure_ascii=False, separators=(',', ':'))
open('/home/claude/ctest2/data.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
open('/home/claude/ctest2/data_node.js', 'w').write('module.exports=' + js + ';\n')
print('added', added, 'dropped (cut-off piece)', dropped, 'total', len(old['poses']), round(len(js) / 1e6, 2), 'MB')
