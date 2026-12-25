"""원본과 픽셀아트 시안 비교판을 만든다 (docs/pixel-mockup/). 원본은 건드리지 않는다."""
import glob, json, pathlib
from PIL import Image, ImageDraw
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, PX, OUT = ROOT / 'prototype/assets/sprites', ROOT / 'prototype/assets/sprites-pixel', ROOT / 'docs/pixel-mockup'
OUT.mkdir(parents=True, exist_ok=True)
BG = (58, 54, 66, 255); Z = 2   # 시안은 2배 최근접 확대(정수 배율)
names = [pathlib.Path(p).stem for p in sorted(glob.glob(str(PX / '*.png')))]
def pair(k):
    px = Image.open(PX / f'{k}.png').convert('RGBA'); W, H = px.width * Z, px.height * Z
    orig = Image.open(SRC / f'{k}.webp').convert('RGBA').resize((W, H), Image.LANCZOS)
    a = Image.new('RGBA', (W, H), BG); a.alpha_composite(orig)
    b = Image.new('RGBA', (W, H), BG); b.alpha_composite(px.resize((W, H), Image.NEAREST))
    return a, b
# 1) 핵심 비교: 4장 크게
focus = ['stem', 'arm4', 'cross', 'leg2']
cells = [pair(k) for k in focus]; w = sum(a.width * 2 + 16 for a, _ in cells) + 16; h = max(a.height for a, _ in cells) + 40
big = Image.new('RGBA', (w, h), (36, 33, 42, 255)); d = ImageDraw.Draw(big); x = 16
for k, (a, b) in zip(focus, cells):
    big.alpha_composite(a, (x, 30)); big.alpha_composite(b, (x + a.width, 30))
    d.text((x, 10), f'{k}: original | pixel', fill=(230, 230, 240)); x += a.width * 2 + 16
big.convert('RGB').save(OUT / 'compare-focus.png')
# 2) 21장 전체 시안 (2배)
pxs = [Image.open(PX / f'{k}.png').convert('RGBA') for k in names]
cw = max(p.width for p in pxs) * Z + 10; chh = 150 * Z + 24; cols = 7
sheet = Image.new('RGBA', (cw * cols, chh * ((len(pxs) + cols - 1) // cols)), BG); d = ImageDraw.Draw(sheet)
for i, (k, p) in enumerate(zip(names, pxs)):
    x, y = (i % cols) * cw, (i // cols) * chh
    sheet.alpha_composite(p.resize((p.width * Z, p.height * Z), Image.NEAREST), (x + (cw - p.width * Z) // 2, y + 4))
    d.text((x + 4, y + chh - 16), k, fill=(230, 230, 240))
sheet.convert('RGB').save(OUT / 'pixel-all-21.png')
# 3) 팔레트 견본
pal = json.load(open(ROOT / 'prototype/assets/palette.json'))
rows = list(pal['groups'].items()); sw = 28
img = Image.new('RGB', (110 + sw * 10, len(rows) * (sw + 6) + 10), (36, 33, 42)); d = ImageDraw.Draw(img)
for r, (g, cols_) in enumerate(rows):
    y = 8 + r * (sw + 6); d.text((8, y + 8), g, fill=(230, 230, 240))
    for i, c in enumerate(cols_): d.rectangle([100 + i * sw, y, 100 + i * sw + sw - 2, y + sw], fill=c)
img.save(OUT / 'palette.png')
print('mockups saved')
