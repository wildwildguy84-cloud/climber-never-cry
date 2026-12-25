"""픽셀아트 규칙 검사 (AGENTS.md): 1px 한 색, 반투명 0, 안티앨리어싱 없음(=반투명 0), 지정 팔레트 밖 색 0.
사용: python3 tools/check_pixel_rules.py [폴더]   기본: prototype/assets/sprites-pixel
규칙을 어기는 파일이 있으면 종료 코드 1."""
import glob, json, pathlib, sys
import numpy as np
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
folder = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'prototype/assets/sprites-pixel'
pal = {tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in json.load(open(ROOT / 'prototype/assets/palette.json'))['colors']}
bad = 0; used = set()
print(f'{"파일":8} {"크기":>8} {"사용색":>5} {"팔레트밖":>7} {"반투명":>6}')
for p in sorted(glob.glob(str(folder / '*.png'))):
    a = np.array(Image.open(p).convert('RGBA')); al = a[..., 3]
    semi = int(((al > 0) & (al < 255)).sum())
    cols = {tuple(c) for c in a[al == 255][:, :3].reshape(-1, 3)}
    off = len(cols - pal); used |= cols
    if semi or off: bad += 1
    print(f'{pathlib.Path(p).stem:8} {a.shape[1]:>3}x{a.shape[0]:<4} {len(cols):>5} {off:>7} {semi:>6}')
print(f'팔레트 {len(pal)}색 중 사용 {len(used)}색 · 규칙 위반 파일 {bad}개')
sys.exit(1 if bad else 0)
