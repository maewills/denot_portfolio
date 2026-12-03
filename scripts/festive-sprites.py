#!/usr/bin/env python3
"""Autumn's Festive artwork: the pumpkin and the hanging bat.

Reads art/seasons/autumn/{pumpkin,bat}.png, keeps the largest connected piece
of each (stray specks and fragments at the edge of the sheet are dropped),
trims it and writes a WebP with alpha to public/seasons/autumn/.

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


if __name__ == "__main__":
    main()
