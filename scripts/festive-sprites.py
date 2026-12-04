#!/usr/bin/env python3
"""Autumn's Festive artwork: the pumpkin and the hanging bat.

Reads art/seasons/autumn/{pumpkin,bat}.png, keeps the largest connected piece
of each (stray specks and fragments at the edge of the sheet are dropped),
trims it and writes a WebP with alpha to public/seasons/autumn/.

Then lights the pumpkin as a jack-o'-lantern: pumpkin-glow.webp, the same
size, to lay over it. Its eyes, nose and smile (the four dark marks in the
middle of its face) burn with candlelight, white-gold at the heart and
orange at the edges, with a soft bloom round them and a faint warmth through
the skin from inside.

    python3 scripts/festive-sprites.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art" / "seasons" / "autumn"
OUT = ROOT / "public" / "seasons" / "autumn"
# name -> long side in px (drawn at about half that)
SPRITES = {"pumpkin": 320, "bat": 560}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, long_side in SPRITES.items():
        image = Image.open(SRC / f"{name}.png").convert("RGBA")
        alpha = np.array(image)[:, :, 3]
        labels, count = ndimage.label(alpha > 24)
        sizes = ndimage.sum(alpha > 24, labels, range(1, count + 1))
        keep = labels == (int(np.argmax(sizes)) + 1)
        # soft edges of the kept piece come along with it
        keep = ndimage.binary_dilation(keep, iterations=3)
        pixels = np.array(image)
        pixels[:, :, 3] = np.where(keep, pixels[:, :, 3], 0)
        piece = Image.fromarray(pixels)
        piece = piece.crop(piece.getbbox())
        scale = long_side / max(piece.size)
        piece = piece.resize((round(piece.width * scale), round(piece.height * scale)), Image.LANCZOS)
        piece.save(OUT / f"{name}.webp", "WEBP", quality=88, method=6)
        print(f"{name}.webp {piece.size[0]}x{piece.size[1]}")
    lantern(Image.open(OUT / "pumpkin.webp").convert("RGBA"))


def face(pumpkin: np.ndarray) -> np.ndarray:
    """The eyes, nose and smile: dark marks of a modest size in the middle of
    the face (the stem, the outline and the ribs are elsewhere or bigger)."""
    height, width = pumpkin.shape[:2]
    light = pumpkin[:, :, :3].astype(float) @ [0.299, 0.587, 0.114]
    dark = (light < 75) & (pumpkin[:, :, 3] > 200)
    labels, count = ndimage.label(dark)
    marks = np.zeros_like(dark)
    found = 0
    for index, (size, (y, x)) in enumerate(
        zip(ndimage.sum(dark, labels, range(1, count + 1)), ndimage.center_of_mass(dark, labels, range(1, count + 1)))
    ):
        if 100 <= size <= 1000 and 0.4 * height <= y <= 0.75 * height and 0.15 * width <= x <= 0.75 * width:
            marks |= labels == index + 1
            found += 1
    if found != 4:
        raise SystemExit(f"expected the pumpkin's eyes, nose and smile, found {found} marks")
    return marks


def lantern(pumpkin_image: Image.Image) -> None:
    pumpkin = np.array(pumpkin_image)
    marks = ndimage.binary_dilation(face(pumpkin), iterations=1)
    # white-gold at the heart of each mark, orange at its edges
    depth = ndimage.distance_transform_edt(marks)
    heat = np.clip(depth / 3.5, 0, 1)[..., None]
    edge, heart = np.array([255, 150, 32], float), np.array([255, 243, 184], float)
    core = edge + (heart - edge) * heat
    # a soft bloom of light round them, and a faint warmth through the skin
    bloom = ndimage.gaussian_filter(marks.astype(float), 7)
    bloom = np.clip(bloom / bloom.max() * 1.7, 0, 1) * 0.85
    ys, xs = np.nonzero(marks)
    height, width = marks.shape
    yy, xx = np.mgrid[0:height, 0:width]
    reach = np.hypot((xx - xs.mean()) / (width * 0.42), (yy - ys.mean()) / (height * 0.36))
    warmth = np.clip(1 - reach, 0, 1) ** 1.5 * 0.36
    skin = pumpkin[:, :, 3] / 255
    glow_alpha = np.maximum(bloom, warmth) * skin
    glow_colour = np.array([255, 168, 52], float)
    alpha = np.where(marks, 1.0, glow_alpha)
    colour = np.where(marks[..., None], core, glow_colour)
    out = np.dstack([colour, alpha * 255]).round().clip(0, 255).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(OUT / "pumpkin-glow.webp", "WEBP", quality=90, method=6)
    print(f"pumpkin-glow.webp {out.shape[1]}x{out.shape[0]}")


if __name__ == "__main__":
    main()
