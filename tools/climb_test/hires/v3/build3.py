# 고해상도 오르기 3판 페이지 만들기 (판 번호 확인 포함)
import json, re, time, subprocess
D = '/home/claude/hires/v3/'
d = json.loads(open('/home/claude/hires/data2_node.js').read()[len('module.exports='):].rstrip().rstrip(';'))
wall = open('/tmp/wall_src.txt').read().strip()
T = open(D + 'torso.json').read()
build = time.strftime('%m%d-%H%M%S', time.gmtime())
PAGE, VER = 'climb-hires-test.html', 'climb-hires-version.txt'
guard = ("(function(){var B='" + build + "';window.CLIMB_BUILD=B;try{fetch('" + VER + "?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.text():''})"
         ".then(function(v){v=(v||'').trim();if(v&&v!==B&&location.search.indexOf('v='+v)<0)location.replace('" + PAGE + "?v='+v)}).catch(function(){})}catch(e){}})();")
html = f"""<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>등산왕 고해상도 샘플</title>
<style>html,body{{margin:0;background:#2a282e;color:#f5e7d3;font-family:system-ui,sans-serif;overscroll-behavior:none}}
#wrap{{position:relative;max-width:430px;margin:0 auto}}canvas{{width:100%;display:block;image-rendering:pixelated;touch-action:none}}
#top{{position:absolute;top:8px;left:10px;right:10px;display:flex;justify-content:space-between;font-size:15px;text-shadow:0 1px 0 #000}}
#again{{background:#3c3a40;color:#f5e7d3;border:1px solid #6a6670;border-radius:6px;padding:2px 10px}}
#toast{{position:absolute;left:0;right:0;bottom:70px;text-align:center;font-size:15px;transition:opacity .3s;text-shadow:0 1px 0 #000}}
#tip{{text-align:center;font-size:12px;color:#b8aea6;padding:6px}}</style></head><body><div id="wrap">
<canvas id="cv" width="390" height="700"></canvas>
<div id="top"><span><b id="h">0.0m</b> · <span id="n">0번</span></span><button id="again">다시</button></div><div id="toast"></div></div>
<div id="tip">가고 싶은 홀드를 찍어요 · 한 번에 손이나 발 하나씩</div>
<script>{guard}</script>
<script>window.WALL_SRC={json.dumps(wall)};window.HOLDS={json.dumps(d['holds'])};window.HOLD_TOP={json.dumps(d['holdTop'])};window.TORSO={T};</script>
<script>{open(D + 'body.js').read()}</script>
<script>{open(D + 'climb3.js').read()}</script>
<script>{open(D + 'page3.js').read()}</script>
<script>(function(){{var t=document.getElementById('tip');if(t)t.textContent+=' · 판 '+window.CLIMB_BUILD}})();</script>
</body></html>"""
open(D + PAGE, 'w').write(html); open(D + VER, 'w').write(build + '\n')
for i, sc in enumerate(re.findall(r'<script>(.*?)</script>', html, re.S)):
    open(f'/tmp/v3s{i}.js', 'w').write(sc); r = subprocess.run(['node', '--check', f'/tmp/v3s{i}.js'], capture_output=True, text=True); print(i, 'OK' if r.returncode == 0 else r.stderr[:300])
print('build', build, round(len(html) / 1e6, 2), 'MB')
