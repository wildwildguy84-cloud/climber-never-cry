"""캐릭터 기준 시트: 칸 크기·기준점·관절 자리·부분 모양·팔레트를 한 장에."""
import glob, json, numpy as np
from PIL import Image, ImageDraw, ImageFont
F = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
f14, f18, f24 = (ImageFont.truetype(F, s) for s in (14, 18, 26))
CW, CH, AX, AY = 144, 200, 72, 104          # 칸 크기, 골반 기준점(칸 안 도트 좌표)
PEL = (102.6, 99.75); DX, DY = round(AX - PEL[0]), round(AY - PEL[1])
import base64, io
DATA = json.loads(open('/home/claude/hires/data2_node.js').read()[len('module.exports='):].rstrip().rstrip(';'))
REFK = 'N-arm2-arm2'; ref = Image.open(io.BytesIO(base64.b64decode(DATA['img'][REFK].split(',')[1]))).convert('RGBA'); TIPS = DATA['poses'][REFK]['tips']
# 모든 자세(지금 시험판 824자세 포함)가 차지한 자리
union = np.zeros((CH, CW), bool)
for f in glob.glob('/tmp/allimg_ctest2/*.png') + glob.glob('/tmp/allimg_hires/*.png'):
    a = np.array(Image.open(f).convert('RGBA'))[..., 3] > 0; ys, xs = np.nonzero(a); ys = ys + DY; xs = xs + DX
    ok = (ys >= 0) & (ys < CH) & (xs >= 0) & (xs < CW); assert ok.all(), f; union[ys, xs] = True
S = 3; W, H = 1500, 800
out = Image.new('RGB', (W, H), (34, 34, 38)); d = ImageDraw.Draw(out)
d.text((24, 16), '등산왕 캐릭터 기준 시트  (1픽셀 = 1도트)', font=f24, fill=(245, 231, 211))
# 칸
ox, oy = 24, 70
cell = Image.new('RGBA', (CW, CH), (58, 58, 64, 255)); ca = np.array(cell); ca[union] = (88, 84, 96, 255); cell = Image.fromarray(ca)
cell.alpha_composite(ref, (DX, DY)); big = cell.resize((CW * S, CH * S), Image.NEAREST); out.paste(big, (ox, oy))
for x in range(0, CW + 1, 8): d.line([(ox + x * S, oy), (ox + x * S, oy + CH * S)], fill=(120, 120, 60) if x % 24 else (200, 190, 80), width=1)
for y in range(0, CH + 1, 8): d.line([(ox, oy + y * S), (ox + CW * S, oy + y * S)], fill=(120, 120, 60) if y % 24 else (200, 190, 80), width=1)
d.rectangle([ox, oy, ox + CW * S, oy + CH * S], outline=(245, 231, 211), width=2)
ax, ay = ox + AX * S, oy + AY * S; d.line([(ax - 12, ay), (ax + 12, ay)], fill=(255, 80, 80), width=3); d.line([(ax, ay - 12), (ax, ay + 12)], fill=(255, 80, 80), width=3)
J = {'머리 가운데': (106, 42), '어깨': [(88, 66), (120, 66)], '팔꿈치': [(72, 75), (137, 75)], '엉덩이 관절': [(92, 120), (116, 120)], '무릎': [(82, 140), (126, 140)], '발목': [(70, 162), (138, 162)]}
for name, pts in J.items():
    for (x, y) in (pts if isinstance(pts, list) else [pts]):
        px, py = ox + (x + DX) * S, oy + (y + DY) * S; d.ellipse([px - 5, py - 5, px + 5, py + 5], outline=(90, 220, 255), width=2)
for (x, y) in TIPS:   # 손발이 홀드 윗면에 닿는 자리: 노란 가로줄
    px, py = ox + (x + DX) * S, oy + (y + DY) * S; d.line([(px - 14, py), (px + 14, py)], fill=(255, 230, 0), width=3)
d.text((ox, oy + CH * S + 8), f'칸 {CW}×{CH}도트 · 빨간 십자 = 골반 기준점 ({AX}, {AY})', font=f14, fill=(220, 210, 200)); d.text((ox, oy + CH * S + 48), '노란 줄 = 홀드 윗면이 닿는 자리', font=f14, fill=(220, 210, 200))
d.text((ox, oy + CH * S + 28), '옅은 회색 = 지금 있는 자세 1016가지가 모두 들어온 자리', font=f14, fill=(220, 210, 200))
# 관절 표
tx = ox + CW * S + 30; ty = 70
d.text((tx, ty), '관절 자리 (칸 안 도트 좌표, 기본 자세)', font=f18, fill=(245, 231, 211)); ty += 30
for name, pts in J.items():
    ps = pts if isinstance(pts, list) else [pts]; s = ' · '.join(f'({x + DX}, {y + DY})' for x, y in ps)
    d.text((tx, ty), f'{name}: {s}', font=f14, fill=(90, 220, 255)); ty += 22
d.text((tx, ty + 6), '키: 정수리~발 약 140도트, 머리 약 22도트 (6.5등신)', font=f14, fill=(220, 210, 200)); ty += 40
# 부분 모양 확대
d.text((tx, ty), '부분 모양 (4배)', font=f18, fill=(245, 231, 211)); ty += 30
parts = [('머리', (90, 28, 124, 56)), ('하네스·반바지·초크백', (84, 94, 126, 128)), ('쥔 손', (130, 50, 152, 70)), ('암벽화', (50, 160, 76, 182))]
px = tx
for name, box in parts:
    c = Image.new('RGBA', (box[2] - box[0], box[3] - box[1]), (58, 58, 64, 255)); c.alpha_composite(ref.crop(box)); c = c.resize((c.width * 4, c.height * 4), Image.NEAREST)
    out.paste(c, (px, ty + 22)); d.text((px, ty), name, font=f14, fill=(220, 210, 200)); px += c.width + 16
ty += 22 + 34 * 4 + 20
# 팔레트
a = np.array(ref); cols = {}
for v in a[a[..., 3] > 0][:, :3]: t = tuple(int(x) for x in v); cols[t] = cols.get(t, 0) + 1
pal = sorted(cols, key=lambda c: (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]))
d.text((tx, ty), f'쓰는 색 {len(pal)}가지 (팔레트 44색 안, 반투명 없음)', font=f18, fill=(245, 231, 211)); ty += 30
for i, c in enumerate(pal):
    x0 = tx + (i % 22) * 30; y0 = ty + (i // 22) * 30; d.rectangle([x0, y0, x0 + 26, y0 + 26], fill=c, outline=(20, 20, 20))
ty += ((len(pal) + 21) // 22) * 30 + 16
rules = ['손발과 홀드가 맞닿는 게 가장 중요: 신발 밑창은 홀드 윗면에 얹고(뜨지 않게), 손은 손가락이 윗면을 감싸 쥔다',
         '새 자세는 이 칸(144×200)에 골반 기준점을 맞춰 그린다', '1픽셀 = 1도트, 팔레트 색만, 반투명·번짐 없음', '팔다리는 어깨·엉덩이에서 끊김 없이 이어지고, 관절은 실제로 굽는 방향으로만',
         '머리는 둥근 윤곽(튀어나온 덩어리 없음), 반바지 다리 고리는 끊김 없는 띠', '암벽화: 발목 구멍·빨간 발등·회색 고무 테두리·짙은 밑창, 발끝은 바깥쪽', '빛은 왼쪽 위, 바깥 테두리는 어두운 색']
d.text((tx, ty), '그릴 때 지킬 것', font=f18, fill=(245, 231, 211)); ty += 28
for r in rules: d.text((tx, ty), '· ' + r, font=f14, fill=(220, 210, 200)); ty += 22
out.save('/mnt/project-files/등산왕/climb-test/character-sheet.png'); print(out.size, 'union bbox ok', union.sum())
