"""prototype/assets/holds-pixel/*.png(픽셀 홀드·벽·별빛)을 game.js의 PIX_SRC에 data URI로 넣는다.
사용: python3 tools/pixel_holds.py && python3 tools/embed_pixel_assets.py"""
import base64, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
gp = root / 'prototype' / 'game.js'; s = gp.read_text(encoding='utf-8')
files = sorted((root / 'prototype/assets/holds-pixel').glob('*.png'))
key = lambda p: p.stem.replace('-', '_')
body = '\n'.join(f"{key(p)}:'data:image/png;base64,{base64.b64encode(p.read_bytes()).decode()}'," for p in files).rstrip(',')
block = 'const PIX_SRC={\n' + body + '\n};'
if 'const PIX_SRC={' in s:
    a = s.index('const PIX_SRC={'); b = s.index('\n};', a) + 3; s = s[:a] + block + s[b:]
else:
    anchor = 'const SPRITE_IMG={},SPRITE_DECODED={};'
    s = s.replace(anchor, block + '\nconst PIX_IMG={},PIX_DECODED={};\nfor(const k in PIX_SRC){PIX_IMG[k]=loadDecoded(PIX_SRC[k],()=>{PIX_DECODED[k]=true;});}\nfunction pixReady(k){return !!PIX_DECODED[k]}\n' + anchor, 1)
gp.write_text(s, encoding='utf-8'); print('embedded', [key(p) for p in files])
