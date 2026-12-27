"""데이터 5판: 새로 그린 오른팔(머리 위로 안쪽 뻗기 등)을 기본 다리 × 원본 왼팔 위에 그리고, 좌우 반전으로 왼팔 판도 만든다."""
import sys, json, base64, io, numpy as np
from collections import deque
sys.path.insert(0, '/home/claude/draw'); import arm as A
from PIL import Image
SRC = '/home/claude/ctest2/data_node_544.js'
d = json.loads(open(SRC).read()[len('module.exports='):].rstrip().rstrip(';'))
HAIR = {(98,35,30),(114,38,20),(147,52,30),(68,19,23),(41,17,18),(79,52,47),(42,17,30)}
NEW = {   # 도트 좌표: 팔꿈치, 손 (어깨는 61.5, 30)
    'over1': ((63, 15), (54, 5)), 'over2': ((64, 17), (57, 3)), 'cross': ((62, 18), (50, 8)), 'up2': ((64, 17), (63, 6)),
}
NAME = {'over1': '머리 위로 뻗기', 'over2': '머리 위로 뻗기', 'cross': '안쪽으로 크게 뻗기', 'up2': '위로 뻗기'}
W = 206   # 게임 좌표 폭 (그림 폭과 같다)
def img(k): return Image.open(io.BytesIO(base64.b64decode(d['img'][k].split(',')[1]))).convert('RGBA')
def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def clean(e):
    m = e[..., 3] > 0; h, w = m.shape; seen = np.zeros_like(m); comps = []
    for y in range(h):
        for x in range(w):
            if m[y, x] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = 1; pts = []
                while q:
                    cy, cx = q.popleft(); pts.append((cy, cx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            yy, xx = cy + dy, cx + dx
                            if 0 <= yy < h and 0 <= xx < w and m[yy, xx] and not seen[yy, xx]: seen[yy, xx] = 1; q.append((yy, xx))
                comps.append(pts)
    comps.sort(key=len, reverse=True)
    for c in comps[1:]:
        for (y, x) in c: e[y, x, 3] = 0
    return e
def main():
  n = 0
  for legs in 'NRL':
      for lk in ['idle', 'arm1', 'arm2', 'arm3', 'arm4', 'arm5', 'arm6', 'arm7']:
          bk = f'{legs}-{lk}-idle'
          if bk not in d['poses']: continue
          dots = A.todots(img(bk))
          for nk, (E, H) in NEW.items():
              e = dots.copy()
              for y in range(0, 28):
                  for x in range(60, e.shape[1]):
                      if e[y, x, 3] and tuple(e[y, x, :3]) not in HAIR: e[y, x, 3] = 0
              A.seg_paint(e, (61.5, 30), E, 4.2, 3.6); A.seg_paint(e, E, H, 3.6, 3.0); A.hand(e, H, np.array(H) - np.array(E))
              e = clean(e); im = A.topx(e)
              t = [list(p) if p else None for p in d['poses'][bk]['tips']]; t[2] = [round(H[0] * 2 + 1, 2), round(H[1] * 2 - 1, 2)]
              k = f'{legs}-{lk}-{nk}'; d['poses'][k] = {'tips': t, 'label': 'base', 'name': NAME[nk]}; d['img'][k] = uri(im)
              tf = [None if p is None else [round(W - p[0], 2), p[1]] for p in t]
              d['poses'][k + '-f'] = {'tips': [tf[2], tf[3], tf[0], tf[1]], 'label': 'base', 'name': NAME[nk]}; d['img'][k + '-f'] = uri(im.transpose(0)); n += 2
  js = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
  open('/home/claude/ctest2/data.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
  open('/home/claude/ctest2/data_node.js', 'w').write('module.exports=' + js + ';\n')
  print('added', n, 'total', len(d['poses']), round(len(js) / 1e6, 2), 'MB')

if __name__ == "__main__": main()
