# 기본 샘플용 data.js: 옆이동 시험에서만 쓰는 기본 자세 좌우 반전(mirror)을 뺀다 (페이지 크기 그대로)
import json, sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src).read(); pre = 'const CLIMB_DATA='; d = json.loads(s[len(pre):].strip().rstrip(';'))
ks = [k for k, p in d['poses'].items() if p.get('mirror')]
for k in ks: d['poses'].pop(k); d['img'].pop(k, None)
open(dst, 'w').write(pre + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n'); print('stripped', len(ks))
