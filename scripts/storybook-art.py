#!/usr/bin/env python3
"""Fit the book's characters to the canvas the book expects.

Each original in art/storybook/ is cleaned (the faint haze around a cut-out
and any fragment cut off by the edge of the sheet are dropped), then scaled
and set on a transparent canvas the way the earlier characters were drawn:
864 x 1184, standing on a baseline at y = 1095, no taller than 925 px and no
wider than 700 px. A wide subject (the car) gets a landscape canvas it fills.

    python3 scripts/storybook-art.py

Prints each file's size, for ILLUSTRATIONS in src/data/illustrations.ts.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art" / "storybook"
OUT = ROOT / "public" / "storybook"
W, H, BASELINE, MAX_H, MAX_W = 864, 1184, 1095, 925, 700
WIDE = {"car"}          # landscape subjects
WIDE_W, WIDE_MARGIN = 1184, 24


def clean(image: Image.Image) -> Image.Image:
    pixels = np.array(image.convert("RGBA"))
    alpha = pixels[..., 3]
    solid = alpha > 24
    labels, count = ndimage.label(solid)
    sizes = ndimage.sum(solid, labels, range(1, count + 1))
    biggest = int(np.argmax(sizes)) + 1
    edge = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    keep = np.zeros_like(solid)
    for label in range(1, count + 1):
        if label == biggest or (sizes[label - 1] >= 150 and label not in edge):
            keep |= labels == label
    pixels[..., 3] = np.where(keep, alpha, 0)
    out = Image.fromarray(pixels)
    return out.crop(out.getbbox())


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for src in sorted(SRC.iterdir()):
        name = src.stem
        piece = clean(Image.open(src))
        if name in WIDE:
            k = (WIDE_W - 2 * WIDE_MARGIN) / piece.width
            piece = piece.resize((round(piece.width * k), round(piece.height * k)), Image.LANCZOS)
            canvas = Image.new("RGBA", (WIDE_W, piece.height + 2 * WIDE_MARGIN), (0, 0, 0, 0))
            canvas.alpha_composite(piece, (WIDE_MARGIN, WIDE_MARGIN))
        else:
            k = min(MAX_H / piece.height, MAX_W / piece.width)
            piece = piece.resize((round(piece.width * k), round(piece.height * k)), Image.LANCZOS)
            canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            canvas.alpha_composite(piece, ((W - piece.width) // 2, BASELINE - piece.height))
        canvas.save(OUT / f"{name}.webp", "WEBP", quality=90, method=6)
        print(f"{name}.webp {canvas.width}x{canvas.height}")


if __name__ == "__main__":
    main()
