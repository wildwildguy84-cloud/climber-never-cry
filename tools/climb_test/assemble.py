# 시험판 페이지의 스크립트 3개(규칙·그리기·화면)를 지금 파일로 바꿔 끼운다. 데이터와 벽 그림은 그대로.
import re, sys
src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()
parts = re.split(r'(<script>|</script>)', h)
bodies = [i for i, p in enumerate(parts) if i > 0 and parts[i - 1] == '<script>']
assert len(bodies) == 5, len(bodies)
for idx, f in zip(bodies[2:], ['climb.js', 'draw.js', 'page.js']):
    parts[idx] = '\n' + open(f, encoding='utf-8').read() + '\n'
open(dst, 'w', encoding='utf-8').write(''.join(parts))
