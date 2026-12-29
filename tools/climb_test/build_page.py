# 시험판 페이지 만들기: 스크립트(데이터·규칙·그리기·화면)를 지금 파일로 바꿔 끼우고, 판 번호를 넣는다.
# 판 번호: 페이지가 열릴 때 climb-version.txt(캐시 안 된 것)와 비교해, 다르면 새 판으로 다시 연다(폰에 옛 판이 남지 않게).
import re, subprocess, sys, time, os
DIR = os.environ.get('DIR', '/home/claude/ctest2/'); PAGE = os.environ.get('PAGE', 'climb-test.html'); VER = os.environ.get('VER', 'climb-version.txt')
src = sys.argv[1]; ver_out = sys.argv[2]
h = open(src, encoding='utf-8').read()
h = re.sub(r"<script>/\*ver\*/.*?</script>", "", h, flags=re.S)   # 지난 판 번호 확인 스크립트는 빼고 다시 넣는다
build = time.strftime('%m%d-%H%M%S', time.gmtime())
parts = re.split(r'(<script>|</script>)', h)
bodies = [i for i, p in enumerate(parts) if i > 0 and parts[i - 1] == '<script>']
assert len(bodies) == 5
for idx, f in zip(bodies[1:], ['data.js', 'climb.js', 'draw.js', 'page.js']):
    extra = ''.join(open(DIR + 'admin/' + g, encoding='utf-8').read() + '\n' for g in ('rig.js', 'admin.js') if f == 'page.js' and os.path.exists(DIR + 'admin/' + g))
    pre = open(DIR + 'phys.js', encoding='utf-8').read() + '\n' if f == 'climb.js' and os.path.exists(DIR + 'phys.js') else ''   # 균형 판정 (12-29, 고해상도 샘플만): climb.js 앞에
    parts[idx] = '\n' + pre + open(DIR + f, encoding='utf-8').read() + '\n' + extra
out = ''.join(parts)
guard = ("<script>/*ver*/(function(){var B='" + build + "';window.CLIMB_BUILD=B;try{fetch('" + VER + "?t='+Date.now(),{cache:'no-store'})"
         ".then(function(r){return r.ok?r.text():''}).then(function(v){v=(v||'').trim();if(v&&v!==B&&location.search.indexOf('v='+v)<0)"
         "location.replace('" + PAGE + "?v='+v)}).catch(function(){})}catch(e){}})();</script>")
out = re.sub(r"<script>/\*ver\*/.*?</script>", "", out, flags=re.S)
out = out.replace('<script>', guard + '<script>', 1)
open(src, 'w', encoding='utf-8').write(out)
open(ver_out, 'w').write(build + '\n')
for i, sc in enumerate(re.findall(r'<script>(.*?)</script>', out, re.S)):
    open(f'/tmp/s{i}.js', 'w').write(sc); r = subprocess.run(['node', '--check', f'/tmp/s{i}.js'], capture_output=True, text=True)
    print(i, 'OK' if r.returncode == 0 else r.stderr[:200])
print('build', build)
