#!/usr/bin/env python3
"""Cut falling-piece artwork into sprites.

Each sheet in art/seasons/<season>/ is a transparent PNG holding one or more
separate pieces (a blossom, loose petals). Every piece is cut out, trimmed,
scaled to 192 px on its long side and saved as WebP in public/seasons/<season>/:
pieces from a sheet named blossom* become blossom-N.webp, the rest petal-N.webp.
Specks and pieces too faint to see are dropped.

  python3 scripts/blossom-sprites.py spring [preview.png]

Prints the file list to paste into SPRING_ART (src/lib/season/sprites.ts).
"""
import glob
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

SIZE = 192
MIN_AREA = 1500      # px, on the 1024 x 1403 sheet
MIN_INK = 60         # mean alpha of a piece; fainter ones are invisible on paper


def pieces(path):
    sheet = Image.open(path).convert("RGBA")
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
    for old in glob.glob(f"{dst}/blossom-*.webp") + glob.glob(f"{dst}/petal-*.webp"):
        os.remove(old)
    names = {"blossom": [], "petal": []}
    made = []
    for path in sorted(glob.glob(f"{src}/*.png")):
        kind = "blossom" if os.path.basename(path).startswith("blossom") else "petal"
        for piece in pieces(path):
            # a small second flower on a blossom sheet is still a blossom
            scale = SIZE / max(piece.size)
            piece = piece.resize((max(1, round(piece.width * scale)), max(1, round(piece.height * scale))), Image.LANCZOS)
            names[kind].append(f"/seasons/{season}/{kind}-{len(names[kind]) + 1}.webp")
            piece.save("public" + names[kind][-1], "WEBP", quality=90, method=6)
            made.append(piece)
    for kind, files in names.items():
        print(kind, files)
    if len(sys.argv) > 2:
        sheet = Image.new("RGB", (len(made) * (SIZE + 12) + 12, SIZE + 24), "#f6efe0")
        for i, piece in enumerate(made):
            sheet.paste(piece, (12 + i * (SIZE + 12), 12), piece)
        sheet.save(sys.argv[2])


if __name__ == "__main__":
    main()
