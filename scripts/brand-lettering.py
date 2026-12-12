#!/usr/bin/env python3
"""Draw the brand's lettering as outlines: the stamp's, and the repo card's.

The stamp on the site (Bookplate, src/components/ornaments/Ornaments.tsx) sets
its words in live text round two arcs. A logo file cannot count on the font
being there, so this lays each letter along the same arcs and writes the
outlines to src/lib/brand/lettering.json, which `npm run brand` draws from.

Everything it uses is read from the site, so the outlines match the stamp:
  the words      the default Site Copy (`ex.bookplate.top`, `ex.bookplate.bottom`)
  the arcs       the Bookplate's two text paths (BOOKPLATE_ARCS, bookplate.ts)
  the type       `.bookplate text` in src/app/globals.css (size, tracking, weight)
  the font       Ysabeau Office at that weight, fetched from Google Fonts

The repo's card (src/lib/brand/card.ts) has three lines, each set straight
along its baseline as Chrome would set it: their words are Site Copy slots
and their type is src/lib/brand/card.json, in the site's own faces, Fraunces
at its optical size and Ysabeau Office, fetched from Google Fonts the same way.

  pip install -r scripts/requirements.txt   (fonttools and uharfbuzz, pinned)
  python3 scripts/brand-lettering.py [--font path/to/YsabeauOffice-Bold.ttf]
  npm run brand

Run it again when the stamp's or the card's words or type change, or the
stamp's arcs; brand.test.ts says when the outlines no longer match.
docs/brand.md has the whole story.
"""
import argparse
import json
import math
import os
import re
import sys
import urllib.request

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src/lib/brand/lettering.json")
CARD = os.path.join(ROOT, "src/lib/brand/card.json")
FAMILY = "Ysabeau Office"
# A face with an optical size axis, and its range: browsers set it to the
# type's size in CSS pixels (font-optical-sizing: auto), held to the range.
OPTICAL = {"Fraunces": (9, 144)}
# With letter-spacing set, browsers leave out the optional ligatures, so this does too.
FEATURES = {"kern": True, "liga": False, "clig": False, "dlig": False, "hlig": False, "calt": False}


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf8") as f:
        return f.read()


def slot(name):
    """A Site Copy slot's default words, as src/lib/copy/site-copy.ts has them."""
    match = re.search(r'"%s":\s*"([^"]+)"' % re.escape(name), read("src/lib/copy/site-copy.ts"))
    if not match:
        sys.exit(f"No {name} in src/lib/copy/site-copy.ts")
    return match.group(1)


def words():
    return {end: slot(f"ex.bookplate.{end}") for end in ("top", "bottom")}


def arcs():
    """The Bookplate's two text paths: BOOKPLATE_ARCS in src/lib/brand/bookplate.ts, which it draws."""
    match = re.search(r'BOOKPLATE_ARCS = \{ top: "([^"]+)", bottom: "([^"]+)" \}', read("src/lib/brand/bookplate.ts"))
    if not match:
        sys.exit("No BOOKPLATE_ARCS in src/lib/brand/bookplate.ts, the Bookplate's text paths")
    return {"top": match.group(1), "bottom": match.group(2)}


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


def fetch_font(weight, family=FAMILY, opsz=None):
    """The family's TTF at this weight, and optical size if it has one, from
    Google Fonts, which cuts a file for the exact pair (kept in node_modules/.cache)."""
    name = family.replace(" ", "") + (f"-opsz{opsz:g}" if opsz is not None else "") + f"-{weight}.ttf"
    cache = os.path.join(ROOT, "node_modules/.cache/denot-brand", name)
    if os.path.exists(cache):
        return cache
    # An agent Google Fonts doesn't know gets plain TTF files.
    ask = lambda url: urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "brand-lettering"}), timeout=30).read()
    axes = f"opsz,wght@{opsz:g},{weight}" if opsz is not None else f"wght@{weight}"
    css = ask(f"https://fonts.googleapis.com/css2?family={family.replace(' ', '+')}:{axes}").decode()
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


def straight(text, spec):
    """`text` set along a straight baseline from x 0, as Chrome sets it: the
    face at the line's weight and optical size, kerned, tracked after every
    letter but the last. Its outline, in pixels with y down and the baseline
    at 0; its advance; and its ink's box, [left, top, right, bottom]."""
    family, weight, size = spec["family"], spec["weight"], spec["size"]
    low, high = OPTICAL.get(family, (None, None))
    opsz = None if low is None else min(max(size, low), high)
    path = fetch_font(weight, family, opsz)
    font = TTFont(path)
    name = font["name"].getDebugName(4) or ""
    if family not in name:
        sys.exit(f"{path} is {name}, not {family}")
    if font["OS/2"].usWeightClass != weight:
        sys.exit(f"{path} is weight {font['OS/2'].usWeightClass}; the card sets {family} at {weight}")
    shaper = hb.Font(hb.Face(hb.Blob.from_file_path(path)))
    glyph_set, order, upem = font.getGlyphSet(), font.getGlyphOrder(), font["head"].unitsPerEm
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(shaper, buf, FEATURES)
    scale, tracking = size / upem, spec["tracking"] * size
    pen = SVGPathPen(glyph_set, ntos=lambda n: f"{round(n, 2):g}")
    bounds = BoundsPen(glyph_set)
    x = 0.0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        # Font units (y up) to the card's pixels (y down), the pen moved along the line.
        move = (scale, 0, 0, -scale, x + pos.x_offset * scale, -pos.y_offset * scale)
        glyph = glyph_set[order[info.codepoint]]
        glyph.draw(TransformPen(pen, move))
        glyph.draw(TransformPen(bounds, move))
        x += pos.x_advance * scale + tracking
    left, top, right, bottom = bounds.bounds
    return {
        "font": name,
        "opsz": opsz,
        "advance": round(x - tracking, 2),
        "box": [round(left, 2), round(top, 2), round(right, 2), round(bottom, 2)],
        "d": pen.getCommands(),
    }


def card():
    """The repo card's lines (src/lib/brand/card.json), each in its own face."""
    with open(CARD, encoding="utf8") as f:
        lines = json.load(f)
    out = {}
    for key, spec in lines.items():
        said = slot(spec["slot"])
        out[key] = {"words": said, **straight(said.upper() if spec["uppercase"] else said, spec)}
    return out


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
    out["card"] = card()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf8") as f:
        json.dump(out, f, indent=2)
        f.write("\n")
    print(f"Wrote {os.path.relpath(OUT, ROOT)}: {said['top']!r} and {said['bottom']!r} in {name}")
    for key, line in out["card"].items():
        print(f"  the card's {key}: {line['words']!r} in {line['font']}" + (f" at optical size {line['opsz']:g}" if line["opsz"] else ""))


if __name__ == "__main__":
    main()
