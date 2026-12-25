"""캐릭터 스프라이트를 픽셀아트 규칙(AGENTS.md)에 맞춘 시안으로 바꾼다. 원본은 건드리지 않는다.
사용: python3 tools/pixelize.py   (저장소 루트에서)
- 입력: prototype/assets/sprites/*.webp (원본, 그대로 보존)
- 출력: prototype/assets/sprites-pixel/*.png (1/2 해상도, 전용 팔레트, 반투명 0)
        prototype/assets/palette.json (색 그룹별 전용 팔레트)
        docs/pixel-mockup/*.png (원본·시안 비교판)
팔레트는 색 그룹(피부·청록 상의·주황 핫팬츠·머리/갈색·무채색·기타)마다 정해진 개수만큼 단계를 뽑아,
청록·주황·피부 단계가 회색으로 뭉개지지 않게 한다."""
import glob, json, os, pathlib
import numpy as np
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'prototype/assets/sprites'
OUT = ROOT / 'prototype/assets/sprites-pixel'
MOCK = ROOT / 'docs/pixel-mockup'
SCALE = 0.57          # 도트 해상도: 원본 300px → 171px. 게임에서 손발이 홀드에 닿는 평균 크기라 1배(정수)로 그대로 그린다
ALPHA_CUT = 128       # 이 값 이상만 불투명 픽셀, 나머지는 완전 투명 (반투명 0)
GROUPS = {'skin': 10, 'teal': 7, 'orange': 6, 'hair': 6, 'neutral': 10, 'misc': 5}

def srgb_to_lab(rgb):
    c = rgb / 255.0
    c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]])
    xyz = c @ M.T / np.array([.95047, 1., 1.08883])
    f = np.where(xyz > .008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])], 1)

def group_of(rgb):
    hsv = np.array(Image.fromarray(rgb.reshape(-1, 1, 3).astype(np.uint8)).convert('HSV')).reshape(-1, 3) / 255.0
    h, s, v = hsv[:, 0] * 360, hsv[:, 1], hsv[:, 2]
    g = np.full(len(rgb), 'misc', dtype=object)
    g[(h >= 150) & (h <= 215) & (s > .18)] = 'teal'
    warm = ((h < 50) | (h > 340)) & (s > .18)
    g[warm & (s > .55) & (v > .62) & (h >= 12) & (h <= 40)] = 'orange'
    g[warm & (v <= .5)] = 'hair'
    g[warm & (g == 'misc')] = 'skin'
    g[s <= .18] = 'neutral'
    return g

def kmeans(x, k, it=25, seed=1):
    if len(x) <= k: return x
    order = np.argsort(x[:, 0]); init = x[order[np.linspace(0, len(x) - 1, k).astype(int)]]
    c = init.copy()
    for _ in range(it):
        d = ((x[:, None, :] - c[None, :, :]) ** 2).sum(2); a = d.argmin(1)
        for j in range(k):
            m = a == j
            if m.any(): c[j] = x[m].mean(0)
    return c

def drop_specks(mask, min_px=16):
    """몸에서 떨어진 작은 점(원본의 잔여 픽셀이 불투명이 된 것)을 지운다. 8방향(대각선 포함)으로 이어진 덩어리 기준."""
    h, w = mask.shape; seen = np.zeros_like(mask); keep = np.zeros_like(mask)
    for y0 in range(h):
        for x0 in range(w):
            if not mask[y0, x0] or seen[y0, x0]: continue
            stack = [(y0, x0)]; seen[y0, x0] = True; comp = []
            while stack:
                y, x = stack.pop(); comp.append((y, x))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True; stack.append((ny, nx))
            if len(comp) >= min_px:
                for y, x in comp: keep[y, x] = True
    return keep

def downscale(im):
    w, h = round(im.width * SCALE), round(im.height * SCALE)
    a = np.array(im.convert('RGBA')).astype(np.float64)
    pm = a.copy(); pm[..., :3] *= a[..., 3:4] / 255.0           # 알파 곱해서 줄여야 외곽이 검게 번지지 않는다
    small = np.array(Image.fromarray(pm.astype(np.float32)[..., 0]).resize((w, h), Image.BOX))
    chans = [np.array(Image.fromarray(pm[..., i].astype(np.float32)).resize((w, h), Image.BOX)) for i in range(4)]
    al = chans[3]; rgb = np.stack(chans[:3], -1) / np.maximum(al[..., None], 1e-6) * 255.0
    return np.clip(rgb, 0, 255), al

def main():
    files = sorted(glob.glob(str(SRC / '*.webp')))
    data = {}
    for p in files:
        rgb, al = downscale(Image.open(p)); data[pathlib.Path(p).stem] = (rgb, al)
    allpx = np.concatenate([d[0][d[1] >= ALPHA_CUT] for d in data.values()])
    grp = group_of(allpx); lab = srgb_to_lab(allpx)
    rng = np.random.default_rng(7); palette = []; pal_groups = {}
    for g, k in GROUPS.items():
        m = grp == g
        if not m.any(): continue
        x = lab[m]; idx = rng.choice(len(x), min(len(x), 40000), replace=False); x = x[idx]
        cl = kmeans(x, k)
        # 각 중심에 가장 가까운 실제 색을 팔레트 색으로 쓴다 (없는 색을 만들지 않게)
        src = allpx[m][idx]; cols = []
        for c in cl:
            j = ((x - c) ** 2).sum(1).argmin(); cols.append([int(v) for v in np.round(src[j])])
        cols = sorted({tuple(c) for c in cols}, key=lambda c: sum(c))
        pal_groups[g] = ['#%02x%02x%02x' % c for c in cols]; palette += cols
    palette = np.array(palette, dtype=np.float64); pal_lab = srgb_to_lab(palette)
    OUT.mkdir(parents=True, exist_ok=True); MOCK.mkdir(parents=True, exist_ok=True)
    report = {}
    for k, (rgb, al) in data.items():
        h, w = al.shape; full = al >= ALPHA_CUT; mask = drop_specks(full)
        report_specks = int(full.sum() - mask.sum())
        px = rgb[mask]; d = ((srgb_to_lab(px)[:, None, :] - pal_lab[None]) ** 2).sum(2)
        out = np.zeros((h, w, 4), np.uint8); out[mask, :3] = palette[d.argmin(1)].astype(np.uint8); out[mask, 3] = 255
        Image.fromarray(out, 'RGBA').save(OUT / f'{k}.png', optimize=True)
        report[k] = {'size': [w, h], 'specks_removed': report_specks}
    json.dump({'rule': 'AGENTS.md 픽셀아트 규칙', 'scale': SCALE, 'alpha_cut': ALPHA_CUT, 'groups': pal_groups,
               'colors': ['#%02x%02x%02x' % tuple(int(v) for v in c) for c in palette]},
              open(ROOT / 'prototype/assets/palette.json', 'w'), ensure_ascii=False, indent=1)
    print('palette colors', len(palette), {g: len(v) for g, v in pal_groups.items()})
    print('stray pixels removed', {k: v['specks_removed'] for k, v in report.items() if v['specks_removed']})
    return data

if __name__ == '__main__':
    main()
