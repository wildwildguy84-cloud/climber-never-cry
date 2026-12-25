"""prototype/game.js의 SPRITE_SRC(캐릭터 프레임 data URI)와 SPRITE_META 크기를 지정 폴더의 그림으로 바꾼다.
사용: python3 tools/embed_sprites.py prototype/assets/sprites-pixel
앵커(손발 위치)와 골반 위치는 그림 크기에 대한 비율이라 그대로 쓴다."""
import base64, json, pathlib, re, sys
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent
folder = root / (sys.argv[1] if len(sys.argv) > 1 else 'prototype/assets/sprites-pixel')
gp = root / 'prototype' / 'game.js'; s = gp.read_text(encoding='utf-8')
files = {p.stem: p for p in sorted(folder.glob('*.png'))}
a = s.index('const SPRITE_SRC={\n') + len('const SPRITE_SRC={\n'); b = s.index('\n};', a)
lines = [f"{k}:'data:image/png;base64,{base64.b64encode(p.read_bytes()).decode()}'," for k, p in files.items()]
s = s[:a] + '\n'.join(lines).rstrip(',') + s[b:]
m = re.search(r'const SPRITE_META=(\{.*?\});', s)
meta = json.loads(re.sub(r'(\w+):\[', r'"\1":[', m.group(1)))
for k, p in files.items():
    if k in meta:
        w, h = Image.open(p).size; meta[k][0], meta[k][1] = w, h
txt = 'const SPRITE_META={' + ','.join(f'{k}:{json.dumps(v, separators=(",", ":"))}' for k, v in meta.items()) + '};'
s = s[:m.start()] + txt + s[m.end():]
gp.write_text(s, encoding='utf-8'); print('embedded', len(files), 'frames from', folder.name)
