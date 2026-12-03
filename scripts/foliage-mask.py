import sys, json, colorsys
from PIL import Image, ImageDraw
d = sys.argv[1]; MW, MH = 64, 43
CFG = {"hero": (0.0, 0.36, .34), "about": (0.10, 0.60, .42)}
out = {}
for name, (y0, y1, smin) in CFG.items():
    im = Image.open(f"{d}/assets/{name}.webp").convert("RGB"); W, H = im.size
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
    ov = im.copy().convert("RGBA"); dr = ImageDraw.Draw(ov, "RGBA")
    for r in range(MH):
        for c in range(MW):
            if e[r][c]: dr.rectangle([c * W / MW, r * H / MH, (c + 1) * W / MW, (r + 1) * H / MH], fill=(0, 120, 255, 120))
    ov.convert("RGB").resize((900, 600)).save(f"{d}/shots/mask-{name}.png")
    print(name, sum(map(sum, e)))
json.dump(out, open(f"{d}/work/masks.json", "w"))
