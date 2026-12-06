"""
Reads the tree tops out of the landscape illustrations, for the Festive
lights and blossom to sit on (src/lib/season/scene/scenery.ts, docs/seasons.md).

    python3 scripts/foliage-mask.py public [preview-dir] [--json out.json]

Prints each picture's mask as the rows of HERO_MASK / ABOUT_MASK: 64 x 43
cells, "1" where the cell is foliage. A cell counts when most of it is the
orange of autumn leaves, inside the band of the picture where the canopy is
(CFG: top, bottom, minimum saturation); the mask is then shrunk by one cell
so pieces sit inside the foliage, not on its edge. With a preview directory
it also writes mask-<name>.png, the picture with the mask laid over it.
Needs Pillow. Re-run it, and paste the rows, whenever a picture is replaced.
"""
import sys, json, colorsys
from PIL import Image, ImageDraw
d = sys.argv[1]; MW, MH = 64, 43
preview = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith("--") else None
FILES = {"hero": "denot background transparent bottonm.png", "about": "denot background var flipped.png"}
CFG = {"hero": (0.0, 0.36, .34), "about": (0.10, 0.60, .42)}
out = {}
for name, (y0, y1, smin) in CFG.items():
    im = Image.open(f"{d}/{FILES[name]}").convert("RGB"); W, H = im.size
    sm = im.resize((MW * 4, MH * 4), Image.LANCZOS); px = sm.load()
    g = [[0] * MW for _ in range(MH)]
    for r in range(MH):
        for c in range(MW):
            n = 0
            for j in range(4):
                for i in range(4):
                    R, G, B = px[c * 4 + i, r * 4 + j]; h, s, v = colorsys.rgb_to_hsv(R / 255, G / 255, B / 255)
                    if 0.03 < h < 0.12 and s > smin and v > 0.5: n += 1
            fy = (r + .5) / MH
            g[r][c] = 1 if n >= 9 and y0 <= fy <= y1 else 0
    # erode once so pieces sit inside the foliage, not on its edge
    e = [[1 if g[r][c] and sum(g[rr][cc] for rr in (r-1, r, r+1) for cc in (c-1, c, c+1) if 0 <= rr < MH and 0 <= cc < MW) >= 6 else 0 for c in range(MW)] for r in range(MH)]
    out[name] = "".join(str(v) for row in e for v in row)
    if preview:
        ov = im.copy().convert("RGBA"); dr = ImageDraw.Draw(ov, "RGBA")
        for r in range(MH):
            for c in range(MW):
                if e[r][c]: dr.rectangle([c * W / MW, r * H / MH, (c + 1) * W / MW, (r + 1) * H / MH], fill=(0, 120, 255, 120))
        ov.convert("RGB").resize((900, 600)).save(f"{preview}/mask-{name}.png")
    print(f"// {name}: {sum(map(sum, e))} foliage cells")
    for r in range(MH):
        print('    "' + out[name][r * MW:(r + 1) * MW] + '",')
if "--json" in sys.argv:
    json.dump(out, open(sys.argv[sys.argv.index("--json") + 1], "w"))
