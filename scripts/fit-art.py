#!/usr/bin/env python3
"""Fit a replacement illustration to the one it replaces.

Scales the new picture so its subject is as tall as the old one's and sits on
the same baseline, centred on the same spot, on a canvas of the old shape; and
takes the pale matte out of its soft edge so it reads on a dark ground.
Fine lines that stand clear of the body (whiskers) are left as drawn.

  python3 scripts/fit-art.py art/cat.webp public/cat4.png public/slider/cat.webp [width]
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage


def box(img, threshold=128):
    ys, xs = np.where(np.asarray(img)[..., 3] > threshold)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def defringe(img):
    px = np.asarray(img).astype(float)
    alpha = px[..., 3]
    solid = alpha > 8
    body = ndimage.binary_opening(solid, iterations=7)       # without whiskers and hair tips
    depth = ndimage.distance_transform_edt(solid)
    core = (depth > 9) & (alpha > 250)
    _, (iy, ix) = ndimage.distance_transform_edt(~core, return_indices=True)
    inner = px[iy, ix, :3]                                    # nearest colour from well inside
    mix = np.clip(1 - alpha / 255, 0, 1) * (body & (depth <= 12))
    px[..., :3] = px[..., :3] * (1 - mix[..., None]) + inner * mix[..., None]
    return Image.fromarray(px.round().astype(np.uint8))


def main():
    new_path, old_path, out_path = sys.argv[1:4]
    old = Image.open(old_path).convert("RGBA")
    new = defringe(Image.open(new_path).convert("RGBA"))
    width = int(sys.argv[4]) if len(sys.argv) > 4 else 2000
    height = round(width * old.height / old.width)
    target = [v * width / old.width for v in box(old)]
    have = box(new)
    scale = (target[3] - target[1]) / (have[3] - have[1])
    piece = new.resize((round(new.width * scale), round(new.height * scale)), Image.LANCZOS)
    x = round((target[0] + target[2]) / 2 - (have[0] + have[2]) / 2 * scale)
    y = round(target[3] - have[3] * scale)
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    layer.paste(piece, (x, y))
    canvas.alpha_composite(layer)
    canvas.save(out_path, "WEBP", quality=92, method=6)
    print(out_path, canvas.size, "scale", round(scale, 3), "box", box(canvas), "was", [round(v) for v in target])


if __name__ == "__main__":
    main()
