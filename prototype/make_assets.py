#!/usr/bin/env python3
"""Extract embedded image assets for Climber Never Cry from approved samples.

Sources (all in ~/workspace/climbing-game-sample-20261225):
- character-sheet-v3.webp : short-cut / back-muscle character (torso, shoe, hand, skin)
- wide-view-sheet.webp    : rock wall + golden glass textures, hold texture
- shots/ice-1.png         : ice wall texture
- rope-office-dot-sheet.webp : office staff for the building eye-contact event

Outputs optimized WebP files in ./assets and rewrites the IMG_SRC block in
game.js with data URIs, then rebuilds index.html (inline css+js) and copies it
to ~/workspace/your_files/climber-never-cry.html so the game stays one file.
"""
import base64
import io
import os
import re

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.expanduser("~/workspace/climber-never-cry-prototype")
SAMPLES = os.path.expanduser("~/workspace/climbing-game-sample-20261225")
OUT = os.path.join(ROOT, "assets")
os.makedirs(OUT, exist_ok=True)


def load(path):
    return Image.open(os.path.join(SAMPLES, path)).convert("RGB")


def cutout(img, tol=42):
    """Remove the cream studio background by flood-filling from the edges."""
    a = np.asarray(img).astype(int)
    bg = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), axis=0)
    dist = np.sqrt(((a - bg) ** 2).sum(axis=2))
    near = dist < tol
    labels, _ = ndimage.label(near)
    edge = set(np.unique(np.concatenate(
        [labels[0], labels[-1], labels[:, 0], labels[:, -1]]))) - {0}
    mask = np.isin(labels, list(edge))
    alpha = np.where(mask, 0, 255).astype(np.uint8)
    # soften the rim by one pixel so it does not look pasted on
    alpha = np.asarray(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(0.7)))
    out = np.dstack([np.asarray(img), alpha])
    return Image.fromarray(out, "RGBA")


def save(img, name, quality=82):
    path = os.path.join(OUT, name)
    img.save(path, "WEBP", quality=quality, method=6)
    print(name, img.size, os.path.getsize(path) // 1024, "KB")
    return path


sheet = load("assets/character-sheet-v3.webp")
wide = load("assets/wide-view-sheet.webp")
ice_shot = load("assets/ice-climb-pose.webp")
office_sheet = load("assets/rope-office-dot-sheet.webp")

assets = {}

# --- character: back view, short cut, open-back top, orange shorts, chalk bag.
# Central crop only, so the IK arms are not duplicated by sprite arms.
torso = cutout(sheet.crop((982, 32, 1132, 318)))
_ta = np.asarray(torso).copy()
_ta[190:, :30, 3] = 0   # sprite forearms/hands at the sides: IK arms replace them
_ta[190:, 120:, 3] = 0
torso = Image.fromarray(_ta, "RGBA")
assets["torso"] = save(torso, "torso.webp", 88)

# --- approved chalk character (2026-12-25): torso from the standing figure
# in the chalk sample. Rock theme only; ice/building keep the old rendering.
chalk = load("shots/media-generation-retro-2d-pixel-art-game-charac-0-9ae31859-a38d-4815-bfc0-955b522f74a7.webp")
_crop = chalk.crop((160, 1110, 340, 1488))
_a = np.asarray(_crop).astype(int)
_bg = np.array([21, 19, 32])
_dist = np.sqrt(((_a - _bg) ** 2).sum(axis=2))
_labels, _ = ndimage.label(_dist < 30)
_edge = set(np.unique(np.concatenate(
    [_labels[0], _labels[-1], _labels[:, 0], _labels[:, -1]]))) - {0}
_alpha = np.where(np.isin(_labels, list(_edge)) | (_dist < 16), 0, 255).astype(np.uint8)
for _y in range(_alpha.shape[0]):
    if _y < 40:
        _alpha[_y, :35] = 0; _alpha[_y, 145:] = 0
    elif _y < 150:
        _alpha[_y, :18] = 0; _alpha[_y, 162:] = 0
    elif _y < 310:  # back: exclude arms hanging at the sides
        _alpha[_y, :34] = 0; _alpha[_y, 134 if _y > 185 else 146:] = 0
    else:           # shorts + chalk bag
        _alpha[_y, :22] = 0; _alpha[_y, 158:] = 0
_lab, _n = ndimage.label(_alpha > 0)
_sizes = ndimage.sum(_alpha > 0, _lab, range(1, _n + 1))
_alpha = np.where(_lab == np.argmax(_sizes) + 1, 255, 0).astype(np.uint8)
_alpha = np.asarray(Image.fromarray(_alpha).filter(ImageFilter.GaussianBlur(0.6)))
_torso = Image.fromarray(np.dstack([np.asarray(_crop), _alpha]), "RGBA")
_torso = _torso.crop(_torso.getbbox())
assets["torso"] = save(_torso, "torso-chalk.webp", 90)

# climbing shoe + taped hand, cropped from the same back view
assets["shoe"] = save(cutout(sheet.crop((972, 482, 1046, 534))), "shoe.webp", 88)
assets["hand"] = save(cutout(sheet.crop((88, 292, 138, 372))), "hand.webp", 88)

# skin / muscle texture for limb strokes (thigh of the back view)
assets["skin"] = save(chalk.crop((185, 1510, 245, 1630)).resize((96, 128)),
                      "skin.webp", 80)

# --- terrain textures -------------------------------------------------------
# rock wall: right panel of the wide-view sheet, avoiding HUD and character
rock = wide.crop((960, 300, 1440, 1240)).resize((390, 610))
assets["rock"] = save(rock, "rock.webp", 72)

# ice wall: right strip of the ice sample (no character, no UI text)
ice = ice_shot.crop((1012, 240, 1152, 1080)).resize((390, 610))
assets["ice"] = save(ice, "ice.webp", 72)

# golden glass: left panel of the wide-view sheet, used inside window panes
glass = office_sheet.crop((720, 1320, 1152, 1792)).resize((390, 610))
assets["glass"] = save(glass, "glass.webp", 72)

# hold texture: colorful holds on rock, clipped inside hold shapes
assets["hold"] = save(wide.crop((1080, 420, 1320, 660)).resize((160, 160)),
                      "hold.webp", 78)

# office staff (dot style) for the building eye-contact event
assets["office"] = save(office_sheet.crop((920, 520, 1152, 880)).resize((174, 270)),
                        "office.webp", 78)

# --- embed into game.js between markers ------------------------------------
def data_uri(path):
    with open(path, "rb") as f:
        return "data:image/webp;base64," + base64.b64encode(f.read()).decode()


block = "const IMG_SRC={\n" + ",\n".join(
    f"{k}:'{data_uri(v)}'" for k, v in assets.items()) + "\n};"
game_path = os.path.join(ROOT, "game.js")
game = open(game_path).read()
game, n = re.subn(r"const IMG_SRC=\{.*?\n\};", block, game, flags=re.S)
assert n == 1, "IMG_SRC markers not found in game.js"
open(game_path, "w").write(game)
print("game.js IMG_SRC updated,", len(game) // 1024, "KB")

# --- rebuild single-file index.html -----------------------------------------
index_path = os.path.join(ROOT, "index.html")
html = open(index_path).read()
css = open(os.path.join(ROOT, "style.css")).read()
html = re.sub(r"<style>.*?</style>", "<style>\n" + css.strip() + "\n</style>",
              html, flags=re.S)
html = re.sub(r"<script>.*?</script>",
              lambda m: "<script>\n" + game.strip() + "\n</script>",
              html, flags=re.S)
open(index_path, "w").write(html)
dest = os.path.expanduser("~/workspace/your_files/climber-never-cry.html")
open(dest, "w").write(html)
print("index.html + your_files copy:", len(html) // 1024, "KB")
