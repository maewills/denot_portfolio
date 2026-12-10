#!/usr/bin/env python3
"""Draw the bookplate stamp's lettering as outlines, for the logo and icons.

The stamp on the site (Bookplate, src/components/ornaments/Ornaments.tsx) sets
its words in live text round two arcs. A logo file cannot count on the font
being there, so this lays each letter along the same arcs and writes the
outlines to src/lib/brand/lettering.json, which `npm run brand` draws from.

Everything it uses is read from the site, so the outlines match the stamp:
  the words      the default Site Copy (`ex.bookplate.top`, `ex.bookplate.bottom`)
  the arcs       the Bookplate's two text paths
  the type       `.bookplate text` in src/app/globals.css (size, tracking, weight)
  the font       Ysabeau Office at that weight, fetched from Google Fonts

  pip install -r scripts/requirements.txt   (fonttools and uharfbuzz, pinned)
  python3 scripts/brand-lettering.py [--font path/to/YsabeauOffice-Bold.ttf]
  npm run brand

Run it again when the stamp's words, arcs or type change; brand.test.ts says
when the outlines no longer match the stamp. docs/brand.md has the whole story.
"""
import argparse
import json
import math
import os
import re
import sys
import urllib.request

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src/lib/brand/lettering.json")
FAMILY = "Ysabeau Office"
# With letter-spacing set, browsers leave out the optional ligatures, so this does too.
FEATURES = {"kern": True, "liga": False, "clig": False, "dlig": False, "hlig": False, "calt": False}


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf8") as f:
        return f.read()


def words():
    copy = read("src/lib/copy/site-copy.ts")
    found = {}
    for end in ("top", "bottom"):
        match = re.search(r'"ex\.bookplate\.%s":\s*"([^"]+)"' % end, copy)
        if not match:
            sys.exit(f"No ex.bookplate.{end} in src/lib/copy/site-copy.ts")
        found[end] = match.group(1)
    return found


def arcs():
    """The Bookplate's two text paths, `${id}t` and `${id}b`."""
    source = read("src/components/ornaments/Ornaments.tsx")
    bookplate = source[source.index("export function Bookplate"):]
    found = {}
    for end, suffix in (("top", "t"), ("bottom", "b")):
        match = re.search(r'id=\{`\$\{id\}%s`\} d="([^"]+)"' % suffix, bookplate)
        if not match:
            sys.exit(f"No {end} text path in the Bookplate (src/components/ornaments/Ornaments.tsx)")
        found[end] = match.group(1)
    return found


def type_style():
    """Size, tracking and weight from `.bookplate text` in globals.css, in px (the stamp's own units)."""
    block = re.search(r"\.bookplate text\s*\{([^}]*)\}", read("src/app/globals.css"))
    if not block:
        sys.exit("No `.bookplate text` rule in src/app/globals.css")
    rule = dict(re.findall(r"([a-z-]+):\s*([^;]+);", block.group(1)))
    px = lambda value: float(re.fullmatch(r"([\d.]+)px", value.strip()).group(1))
    if "var(--font-sans)" not in rule.get("font-family", ""):
        sys.exit("The stamp is no longer set in --font-sans (Ysabeau Office); teach this script its font")
    return {
        "size": px(rule["font-size"]),
        "tracking": px(rule["letter-spacing"]),
        "weight": int(rule["font-weight"]),
        "uppercase": rule.get("text-transform", "").strip() == "uppercase",
    }


class Semicircle:
    """An SVG half-circle arc, `M x1 y A r r 0 0 sweep x2 y`, walked from its start."""

    def __init__(self, d):
        nums = [float(n) for n in re.findall(r"-?[\d.]+", d)]
        if not re.fullmatch(r"\s*M[^A]+A[^A]+", d) or len(nums) != 9:
            sys.exit(f"Not a single arc: {d}")
        x1, y1, rx, ry, _, large, sweep, x2, y2 = nums
        if rx != ry or abs(y1 - y2) > 1e-9 or abs(abs(x2 - x1) - 2 * rx) > 1e-9:
            sys.exit(f"Not a half circle across its own width: {d}")
        self.d, self.r, self.sweep = d, rx, int(sweep)
        self.cx, self.cy = (x1 + x2) / 2, y1
        self.start = math.atan2(y1 - self.cy, x1 - self.cx)
        self.length = math.pi * self.r

    def at(self, s):
        """The point `s` along the arc and the direction it runs there (radians, SVG's y-down)."""
        turn = self.start + (s / self.r if self.sweep else -s / self.r)
        x, y = self.cx + self.r * math.cos(turn), self.cy + self.r * math.sin(turn)
        return x, y, turn + (math.pi / 2 if self.sweep else -math.pi / 2)


def fetch_font(weight):
    """The family's TTF at this weight, from Google Fonts (kept in node_modules/.cache)."""
    cache = os.path.join(ROOT, "node_modules/.cache/denot-brand", f"YsabeauOffice-{weight}.ttf")
    if os.path.exists(cache):
        return cache
    # An agent Google Fonts doesn't know gets plain TTF files.
    ask = lambda url: urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "brand-lettering"}), timeout=30).read()
    css = ask(f"https://fonts.googleapis.com/css2?family={FAMILY.replace(' ', '+')}:wght@{weight}").decode()
    url = re.search(r"url\((https://[^)]+)\)", css).group(1)
    os.makedirs(os.path.dirname(cache), exist_ok=True)
    with open(cache, "wb") as f:
        f.write(ask(url))
    return cache


def letter(text, arc, style, shaper, glyph_set, order, upem):
    """`text` laid along `arc` as one outline: each glyph's baseline on the
    arc, turned to it at the glyph's middle, the line centred on the arc."""
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(shaper, buf, FEATURES)
    scale = style["size"] / upem
    advances = [p.x_advance * scale for p in buf.glyph_positions]
    # Tracking follows every letter; the last one's is left off so the ink, not the box, is centred.
    width = sum(advances) + style["tracking"] * (len(advances) - 1)
    if width > arc.length:
        sys.exit(f'"{text}" is longer than its arc')
    pen = SVGPathPen(glyph_set, ntos=lambda n: f"{round(n, 3):g}")
    s = (arc.length - width) / 2
    for info, pos, advance in zip(buf.glyph_infos, buf.glyph_positions, advances):
        x, y, turn = arc.at(s + advance / 2)
        cos, sin = math.cos(turn), math.sin(turn)
        dx, dy = pos.x_offset * scale - advance / 2, pos.y_offset * scale
        # Font units (y up) to the stamp's: scale, flip, turn to the arc, move onto it.
        glyph_set[order[info.codepoint]].draw(TransformPen(pen, (
            scale * cos, scale * sin, scale * sin, -scale * cos,
            x + cos * dx - sin * -dy, y + sin * dx + cos * -dy,
        )))
        s += advance + style["tracking"]
    return pen.getCommands()


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--font", help="Ysabeau Office at the stamp's weight (TTF); fetched from Google Fonts if left out")
    args = parser.parse_args()
    style = type_style()
    path = args.font or fetch_font(style["weight"])
    font = TTFont(path)
    name = font["name"].getDebugName(4)
    if FAMILY not in (name or ""):
        sys.exit(f"{path} is {name}, not {FAMILY}")
    if font["OS/2"].usWeightClass != style["weight"]:
        sys.exit(f"{path} is weight {font['OS/2'].usWeightClass}; the stamp is set at {style['weight']}")
    shaper = hb.Font(hb.Face(hb.Blob.from_file_path(path)))
    glyph_set, order, upem = font.getGlyphSet(), font.getGlyphOrder(), font["head"].unitsPerEm
    paths, said = arcs(), words()
    out = {
        "font": name,
        "size": style["size"],
        "tracking": style["tracking"],
    }
    for end in ("top", "bottom"):
        text = said[end].upper() if style["uppercase"] else said[end]
        out[end] = {"words": said[end], "arc": paths[end], "d": letter(text, Semicircle(paths[end]), style, shaper, glyph_set, order, upem)}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf8") as f:
        json.dump(out, f, indent=2)
        f.write("\n")
    print(f"Wrote {os.path.relpath(OUT, ROOT)}: {said['top']!r} and {said['bottom']!r} in {name}")


if __name__ == "__main__":
    main()
