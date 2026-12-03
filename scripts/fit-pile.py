#!/usr/bin/env python3
"""Fit a footer pile to the footprint of autumn's.

The page lays every season's piles out exactly as autumn's: same number, same
places, same size. For that to look the same, each picture has to fill its
1024 x 1403 canvas the way "pile of leaves 3.png" does: the heap spanning the
canvas from x = 45 to 1000, sitting on the bottom edge, and no taller than
about 300 px so it stays clear of the words above it. This scales the heap to
that width, sets it on the bottom edge and, only if it is still too tall,
flattens it (never below 70 % of its height).

  python3 scripts/fit-pile.py art/seasons/winter/pile-tall.png public/seasons/winter/pile-main-1.webp
"""
import sys

import numpy as np
from PIL import Image

W, H = 1024, 1403
LEFT, RIGHT, MAX_HEIGHT, MIN_SQUASH = 45, 1000, 300, 0.7


def main(src, dst):
    art = Image.open(src).convert("RGBA")
    alpha = np.asarray(art)[..., 3] > 24
    # the heap itself: rows it covers at least 5 % of, so a loose blossom or
    # snowflake drifting above it does not count
    rows = np.where(alpha.sum(axis=1) > 0.05 * alpha.shape[1])[0]
    top, bottom = rows.min(), np.where(alpha.any(axis=1))[0].max()
    cols = np.where(alpha[top:].any(axis=0))[0]
    left, right = cols.min(), cols.max()

    k = (RIGHT - LEFT) / (right - left)
    squash = max(MIN_SQUASH, min(1.0, MAX_HEIGHT / ((bottom - top) * k)))
    scaled = art.resize((round(art.width * k), round(art.height * k * squash)), Image.LANCZOS)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    out.alpha_composite(
        scaled,
        dest=(max(0, round(LEFT - left * k)), max(0, H - 1 - round(bottom * k * squash))),
        source=(max(0, round(left * k - LEFT)), max(0, round(bottom * k * squash) - (H - 1))),
    )
    out.save(dst, "WEBP", quality=88, method=6)
    print(f"{src}: width x{k:.2f}, height x{k * squash:.2f} -> {dst}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
