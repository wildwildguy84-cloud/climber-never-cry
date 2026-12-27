"""데이터 4판: 542자세 + 원본 드롭니·플래깅(좌우 반전 포함). 예전엔 홀드 자리가 안 이어져 뺐던 것."""
import sys, json, base64, io, numpy as np
sys.path.insert(0, '/home/claude/whole'); sys.path.insert(0, '/home/claude/holds2')
import route as R, build as B, lib as L
W = L.CW * B.K
d = json.loads(open('/home/claude/ctest2/data_node_542.js').read()[len('module.exports='):].rstrip().rstrip(';'))
def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
n = 0
for k, (im, t, name) in R.P.items():
    if not k.startswith(('drop',)): continue
    tips = [None if p is None else [round(float(p[0]), 2), round(float(p[1]), 2)] for p in t]
    lab = k.split('-')[0].split('+')[0]
    d['poses'][k] = {'tips': tips, 'label': lab, 'name': name or lab}; d['img'][k] = uri(im); n += 1
    if not k.endswith('-f') and k + '-f' not in R.P:
        tf = [None if p is None else [round(W - p[0], 2), p[1]] for p in tips]
        d['poses'][k + '-f'] = {'tips': [tf[2], tf[3], tf[0], tf[1]], 'label': lab, 'name': (name or lab) + '(반대)'}; d['img'][k + '-f'] = uri(im.transpose(0)); n += 1
print([k for k in d['poses'] if k.startswith('drop')])
js = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
open('/home/claude/ctest2/data.js', 'w').write('const CLIMB_DATA=' + js + ';\n')
open('/home/claude/ctest2/data_node.js', 'w').write('module.exports=' + js + ';\n')
print('added', n, 'total', len(d['poses']))
