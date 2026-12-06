"""
Reads the trunks and boughs out of the landscape illustrations, so spring's
paper lanterns hang among the leaves and never on the wood
(src/lib/season/scene/scenery.ts, docs/seasons.md).

    python3 scripts/trunk-mask.py public [preview-dir]

Prints each picture's trunks as the rows of HERO_TRUNKS / ABOUT_TRUNKS:
128 x 86 cells (twice as fine as the foliage mask, for a trunk is thin),
"1" where the cell is wood. A cell counts when a third of it is the dull
grey-brown of a pencilled trunk, where a leaf is a strong orange (DULL),
inside the band of the picture the trees are in (CFG); the mask is then grown by one cell, so a lantern keeps a little
clear of the wood. With a preview directory it also writes
trunks-<name>.png, the picture with the mask laid over it. Needs Pillow.
Re-run it, and paste the rows, whenever a picture is replaced.
"""
import sys, colorsys
from PIL import Image, ImageDraw
d = sys.argv[1]; MW, MH = 128, 86
preview = sys.argv[2] if len(sys.argv) > 2 else None
FILES = {"hero": "denot background transparent bottonm.png", "about": "denot background var flipped.png"}
# top and bottom of the band of the picture the trees are in
CFG = {"hero": (0.0, 0.40), "about": (0.10, 0.66)}
# a leaf is a strong orange (saturation about .65); pencilled wood is duller (about .4)
DULL = .52
for name, (y0, y1) in CFG.items():
    im = Image.open(f"{d}/{FILES[name]}").convert("RGBA"); W, H = im.size
    sm = im.resize((MW * 4, MH * 4), Image.LANCZOS); px = sm.load()
    g = [[0] * MW for _ in range(MH)]
    for r in range(MH):
        for c in range(MW):
            n = 0
            for j in range(4):
                for i in range(4):
                    R, G, B, A = px[c * 4 + i, r * 4 + j]; h, s, v = colorsys.rgb_to_hsv(R / 255, G / 255, B / 255)
                    if A > 128 and (v < .3 or (s < DULL and v < .7)): n += 1
            g[r][c] = 1 if n >= 6 and y0 <= (r + .5) / MH <= y1 else 0
    # a lone dark cell is a shadow in the leaves, not wood
    g = [[1 if g[r][c] and sum(g[rr][cc] for rr in (r-1, r, r+1) for cc in (c-1, c, c+1) if 0 <= rr < MH and 0 <= cc < MW) >= 3 else 0 for c in range(MW)] for r in range(MH)]
    # grow once, so a lantern keeps a little clear of the wood
    e = [[1 if any(g[rr][cc] for rr in (r-1, r, r+1) for cc in (c-1, c, c+1) if 0 <= rr < MH and 0 <= cc < MW) else 0 for c in range(MW)] for r in range(MH)]
    if preview:
        ov = im.copy(); dr = ImageDraw.Draw(ov, "RGBA")
        for r in range(MH):
            for c in range(MW):
                if e[r][c]: dr.rectangle([c * W / MW, r * H / MH, (c + 1) * W / MW, (r + 1) * H / MH], fill=(0, 120, 255, 130))
        bg = Image.new("RGBA", ov.size, (240, 235, 220, 255)); bg.alpha_composite(ov)
        bg.convert("RGB").save(f"{preview}/trunks-{name}.png")
    print(f"// {name}: {sum(map(sum, e))} cells of wood")
    for r in range(MH):
        print('    "' + "".join(str(v) for v in e[r]) + '",')
