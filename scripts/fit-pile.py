#!/usr/bin/env python3
"""Fit a footer pile to the footprint of autumn's.

The page lays every season's piles out exactly as autumn's: same number, same
places, same size. For that to look the same, each picture has to fill its
1024 x 1403 canvas the way "art/seasons/autumn/pile-main.png" does: the heap spanning the
canvas from x = 45 to 1000, sitting on the bottom edge, and no taller than
about 300 px so it stays clear of the words above it. This scales the heap to
that width, sets it on the bottom edge and, only if it is still too tall,
flattens it (never below 70 % of its height).

  python3 scripts/fit-pile.py art/seasons/winter/pile-tall.png public/seasons/winter/pile-main-1.webp

A picture that cannot be flattened without spoiling it (grass with round
dandelion heads) takes --whole instead: it is scaled evenly, heads and all,
until it is 400 px tall, and centred. It ends up narrower than a leaf pile,
which the overlap between neighbouring piles absorbs.

  python3 scripts/fit-pile.py --whole art/seasons/summer/pile-dandelions.png public/seasons/summer/pile-dandelions.webp

A piece that is placed by hand rather than as a pile (a tuft of grass along
the front, GROUND_ART's `front`) only needs its empty margins cut off:

  python3 scripts/fit-pile.py --trim art/seasons/summer/front-thick.png public/seasons/summer/front-thick.webp

A large original can be scaled down as it is trimmed, to no wider than
--max-width pixels (a tuft is drawn a few hundred pixels wide at most, so
480 is sharp on a 2x desktop and a 3x phone):

  python3 scripts/fit-pile.py --trim --max-width=480 art/seasons/summer/front-tuft-1.webp public/seasons/summer/front-tuft-1.webp

--max-height does the same by height. --largest keeps only the largest
connected piece, dropping loose bits drawn beside it: summer's two dandelion
clocks are one drawing, alone and with its two drifting seeds, both 400 px tall
so they are drawn at the same scale and stay sharp on a 3x phone:

  python3 scripts/fit-pile.py --trim --largest --max-height=400 art/seasons/summer/stem-full.png public/seasons/summer/stem-1.webp
  python3 scripts/fit-pile.py --trim --max-height=400 art/seasons/summer/stem-full.png public/seasons/summer/stem-seeds.webp
"""
import sys

import numpy as np
from PIL import Image

W, H = 1024, 1403
LEFT, RIGHT, MAX_HEIGHT, MIN_SQUASH = 45, 1000, 300, 0.7
WHOLE_HEIGHT = 400


def whole(art, dst):
    alpha = np.asarray(art)[..., 3] > 60
    rows = np.where(alpha.sum(axis=1) > 3)[0]
    cols = np.where(alpha.any(axis=0))[0]
    top, bottom, left, right = rows.min(), rows.max(), cols.min(), cols.max()
    k = min(WHOLE_HEIGHT / (bottom - top), (RIGHT - LEFT) / (right - left))
    scaled = art.crop((left, top, right + 1, art.height)).resize(
        (round((right - left + 1) * k), round((art.height - top) * k)), Image.LANCZOS
    )
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    out.alpha_composite(scaled, dest=((W - scaled.width) // 2, H - 1 - round((bottom - top) * k)),
                        source=(0, 0, scaled.width, min(scaled.height, round((bottom - top) * k) + 1)))
    out.save(dst, "WEBP", quality=88, method=6)
    return k


def main(src, dst, keep_shape=False):
    art = Image.open(src).convert("RGBA")
    if keep_shape:
        print(f"{src}: x{whole(art, dst):.2f} -> {dst}")
        return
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


def largest_piece(art):
    """The image with everything but its largest connected piece made clear."""
    from scipy import ndimage

    rgba = np.asarray(art).copy()
    labels, count = ndimage.label(rgba[..., 3] > 20)
    if count > 1:
        sizes = ndimage.sum(np.ones_like(labels), labels, range(1, count + 1))
        # a few pixels round it, for its soft edge
        keep = ndimage.binary_dilation(labels == 1 + int(np.argmax(sizes)), iterations=3)
        rgba[..., 3] = np.where(keep, rgba[..., 3], 0)
    return Image.fromarray(rgba, "RGBA")


def trim(src, dst, max_width=None, max_height=None, largest=False):
    art = Image.open(src).convert("RGBA")
    if largest:
        art = largest_piece(art)
    # rows and columns with real ink in them: a stray speck far from the piece does not count
    alpha = np.asarray(art)[..., 3] > 60
    rows = np.where(alpha.sum(axis=1) > 3)[0]
    cols = np.where(alpha[rows.min():rows.max() + 1].sum(axis=0) > 1)[0]
    art = art.crop((int(cols.min()), int(rows.min()), int(cols.max()) + 1, int(rows.max()) + 1))
    if max_width and art.width > max_width:
        art = art.resize((max_width, round(art.height * max_width / art.width)), Image.LANCZOS)
    if max_height and art.height > max_height:
        art = art.resize((round(art.width * max_height / art.height), max_height), Image.LANCZOS)
    art.save(dst, "WEBP", quality=88, method=6)
    print(f"{src}: {art.width}x{art.height} -> {dst}")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--trim" in sys.argv:
        def option(name):
            values = [int(a.split("=", 1)[1]) for a in sys.argv[1:] if a.startswith(f"--{name}=")]
            return values[0] if values else None
        trim(args[0], args[1], option("max-width"), option("max-height"), "--largest" in sys.argv)
    else:
        main(args[0], args[1], "--whole" in sys.argv)
