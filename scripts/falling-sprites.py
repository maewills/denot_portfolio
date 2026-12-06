#!/usr/bin/env python3
"""Cut falling-piece artwork into sprites.

Each sheet in art/seasons/<season>/ is a transparent PNG holding one or more
separate pieces (a blossom, loose petals, snowflakes). Every piece is cut out,
trimmed, scaled to 192 px on its long side and saved as WebP in
public/seasons/<season>/, named after its sheet: blossom-open.png and
blossom-side.png give blossom-N.webp, petals.png gives petal-N.webp,
snowflakes.png gives snowflake-N.webp. Specks and pieces too faint to see are
dropped. Sheets named pile* are the footer piles and are left alone.

  python3 scripts/falling-sprites.py spring [preview.png]

Prints the file lists to paste into FALLING_ART (src/lib/season/scene/sprites.ts).
"""
import glob
import os
import re
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

SIZE = 192
MIN_AREA = 1500      # px, on the 1024 x 1403 sheet
MIN_INK = 60         # mean alpha of a piece; fainter ones are invisible on paper
# Artwork drawn too faintly to read once it is 30 px across: its opacity is
# multiplied by this before anything else (a dandelion seed's hairs).
GAIN = {"seed": 3.5}
# ... and white-on-white artwork is darkened by this, so it shows on paper.
SHADE = {"seed": 0.5}


def pieces(path, gain=1.0, shade=1.0):
    sheet = Image.open(path).convert("RGBA")
    if gain != 1.0 or shade != 1.0:
        boosted = np.asarray(sheet).copy()
        boosted[..., 3] = np.clip(boosted[..., 3] * gain, 0, 255).astype(np.uint8)
        boosted[..., :3] = (boosted[..., :3] * shade).astype(np.uint8)
        sheet = Image.fromarray(boosted)
    alpha = np.asarray(sheet)[..., 3]
    # join a piece to its own stem and stamens, but not to its neighbours
    labels, count = ndimage.label(ndimage.binary_dilation(alpha > 24, iterations=4))
    out = []
    for i, box in enumerate(ndimage.find_objects(labels), start=1):
        own = (labels[box] == i) & (alpha[box] > 0)
        if own.sum() < MIN_AREA or alpha[box][own].mean() < MIN_INK:
            continue
        cut = np.asarray(sheet)[box].copy()
        cut[..., 3] = np.where(labels[box] == i, cut[..., 3], 0)
        piece = Image.fromarray(cut)
        piece = piece.crop(piece.getchannel("A").getbbox())
        out.append((own.sum(), piece))
    return [p for _, p in sorted(out, key=lambda item: -item[0])]


def main():
    season = sys.argv[1] if len(sys.argv) > 1 else "spring"
    src, dst = f"art/seasons/{season}", f"public/seasons/{season}"
    os.makedirs(dst, exist_ok=True)
    sheets = [p for p in sorted(glob.glob(f"{src}/*.png")) if not os.path.basename(p).startswith("pile")]
    kind_of = lambda path: re.match(r"[a-z]+", os.path.basename(path)).group().rstrip("s")
    names = {kind_of(path): [] for path in sheets}
    for kind in names:
        for old in glob.glob(f"{dst}/{kind}-*.webp"):
            os.remove(old)
    made = []
    for path in sheets:
        kind = kind_of(path)
        for piece in pieces(path, GAIN.get(kind, 1.0), SHADE.get(kind, 1.0)):
            scale = SIZE / max(piece.size)
            piece = piece.resize((max(1, round(piece.width * scale)), max(1, round(piece.height * scale))), Image.LANCZOS)
            names[kind].append(f"/seasons/{season}/{kind}-{len(names[kind]) + 1}.webp")
            piece.save("public" + names[kind][-1], "WEBP", quality=90, method=6)
            made.append(piece)
    for kind, files in names.items():
        print(kind, files)
    if len(sys.argv) > 2:
        sheet = Image.new("RGB", (len(made) * (SIZE + 12) + 12, SIZE + 24), "#c9b9a0")
        for i, piece in enumerate(made):
            sheet.paste(piece, (12 + i * (SIZE + 12), 12), piece)
        sheet.save(sys.argv[2])


if __name__ == "__main__":
    main()
