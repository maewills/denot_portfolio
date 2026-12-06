#!/usr/bin/env python3
"""Cut the hero landscape into depth layers for the link-in-bio page.

The page (src/app/links) draws the home page's opening landscape behind its
buttons and moves it in parallax: what is near moves more than what is far.
This splits the one painting into five layers, back to front:

  back         the sky, the haze and the far hedge where the path ends
  right        the stand of trees on the right
  ground-far   the meadow, from the end of the path down to the first leaves
  ground-near  the meadow at the viewer's feet, with the fallen leaves
  left         the near tree on the left: its trunk, its twigs, the maple
               branch that hangs into the picture, the saplings at its foot

At rest the five layers stack back into the painting exactly (see compose()).
Each layer also holds a plausible fill behind what is in front of it, so when
a nearer layer moves, what it uncovers is sky or grass, never a second copy
of the tree. The fill is a push-pull fill: the wash round a hole (not its
pencil lines), carried in from every side and blended smooth, with the
paper's grain laid back over it so it reads as painted. Each tree is picked
out whole, by what touches what, so no zone's edge ever cuts a leaf in two.

It also writes the drifting leaves the page lets fall (leaf-<n>.webp): six of
the site's watercolour leaves, small enough for a phone on mobile data.

    python3 scripts/links-scene.py [preview-dir]

With a preview directory it writes each layer over a checkerboard, the
layers recomposed at rest (which must match the painting), and the scene
pulled apart as the page moves it, to check for ghosts by eye.
Needs Pillow, NumPy and SciPy at the versions in scripts/requirements.txt
(pip install -r scripts/requirements.txt; npm run links:scene). Re-run it
whenever the painting is replaced; the zones in covers() are fractions of the
painting and may need moving. docs/links.md tells the whole story.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "public" / "scenes" / "hero-landscape.png"
OUT = ROOT / "public" / "links"

# The layers and the leaves, shared with the page (src/lib/bio-scene/parallax.ts
# reads the same file, so the two cannot part).
SCENE = json.loads((ROOT / "src" / "lib" / "bio-scene" / "scene.json").read_text())

# The leaves that drift down the page: which of public/seasons/autumn/leaf-<n>.png, and the
# long side each is written at (drawn at about a third of that on screen).
LEAVES = SCENE["leaves"]
LEAF_SIDE = 150

# How far each layer moves for one unit of parallax, as on the page. Only
# used for the preview's pulled-apart frames.
DEPTH = {layer["name"]: layer["depth"] for layer in SCENE["layers"]}

ORDER = [layer["name"] for layer in SCENE["layers"]]


def hero_grade(rgb: np.ndarray) -> np.ndarray:
    """Autumn's grade of the hero picture, `contrast(1.05) saturate(1.1)`
    (--hero-grade, season-tokens.css), baked in as a browser applies it, so
    the page needs no filter in autumn. Other seasons regrade it with
    --scene-grade, as the "How we work" band does."""
    c = (rgb / 255 - 0.5) * 1.05 + 0.5
    s = 1.1
    matrix = np.array([
        [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
        [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
        [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
    ])
    return np.clip(c @ matrix.T, 0, 1) * 255


def smooth(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    """0 below edge0, 1 above edge1, a smooth S between (edge1 < edge0 runs it backwards)."""
    t = np.clip((x - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def sky_mask(rgb: np.ndarray) -> np.ndarray:
    """The pale, unsaturated paper of the sky and the haze."""
    hsv = np.asarray(Image.fromarray(rgb).convert("HSV")).astype(float)
    return (hsv[..., 1] < 52) & (hsv[..., 2] > 196)


def object_cover(solid: np.ndarray, rim: int) -> np.ndarray:
    """A soft cover for a cut-out: the thing itself, a rim of `rim` px of what
    is round it (so its own anti-aliased edge goes with it), a 1.5 px edge."""
    grown = ndimage.binary_dilation(solid, iterations=rim)
    return np.clip(ndimage.gaussian_filter(grown.astype(float), 1.0) * 1.15, 0, 1)


def covers(rgb: np.ndarray) -> dict[str, np.ndarray]:
    """How much of each pixel each layer covers (0..1), before anything is
    in front of it. The back covers everything."""
    h, w = rgb.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    fx, fy = x / w, y / h
    open_sky = sky_mask(rgb)
    # What a tree is made of: pencil (trunks, twigs, saplings, blades of
    # grass, darker than the haze) and leaves (saturated). The pale haze and
    # grass between them is the distance seen through the tree, and stays
    # behind with the sky. Gaps of a pixel inside a stroke are closed.
    hsv = np.asarray(Image.fromarray(rgb).convert("HSV")).astype(float)
    pencil = hsv[..., 2] < 205
    leaves = (hsv[..., 1] > 105) & (hsv[..., 2] > 150)
    solid = ndimage.binary_closing((pencil | leaves) & ~open_sky, iterations=1)

    def tree(mask: np.ndarray) -> np.ndarray:
        """The tree in a zone: the largest connected piece (trunk, twigs and
        the leaves on their stems) and any piece within a few pixels of it (a
        leaf whose stem the pencil left out). A stroke of the hedge or the
        far wood that does not touch the tree stays where it is."""
        labels, count = ndimage.label(mask)
        if not count:
            return mask
        sizes = ndimage.sum(mask, labels, range(1, count + 1))
        main = labels == 1 + int(np.argmax(sizes))
        near = np.unique(labels[ndimage.binary_dilation(main, iterations=6) & mask])
        return np.isin(labels, near[near > 0])

    # The near tree on the left: the branch and its leaves across the top,
    # the trunk and saplings below, fading out into the grass at their feet
    # (the trunk runs further down at the very edge). Below the branch, where
    # the saplings' grass runs on into the hedge, it fades out sideways over a
    # few dozen pixels, so a moving edge is never a straight line.
    left_base = np.interp(fx, [0, 0.08, 0.15, 1], [0.62, 0.62, 0.5, 0.5])
    left_tree = tree(solid & (fx < 0.36) & (fy < left_base))
    beside = 1 + (smooth(0.24, 0.18, fx) - 1) * smooth(0.4, 0.46, fy)
    left = object_cover(left_tree, 4) * beside * smooth(left_base, left_base - 0.07, fy)

    # The trees on the right, all the way down to the meadow: the far band of
    # meadow lies over their feet, and moves with them. Their grass fades out
    # sideways into the hedge in the same way.
    right_tree = tree(solid & (((fx > 0.46) & (fy < 0.3)) | ((fx > 0.49) & (fy < 0.55))))
    beside = 1 + (smooth(0.5, 0.56, fx) - 1) * smooth(0.3, 0.36, fy)
    right = object_cover(right_tree, 3) * beside * smooth(0.55, 0.5, fy)

    # The meadow, in two bands: far from the end of the path, near from the first leaves.
    # The far band rises higher under the near tree on the left, so the grass
    # round its saplings travels with the meadow and none of it is left
    # behind on the back layer to show as the near tree walks past.
    far_top = np.interp(fx, [0, 0.2, 0.3, 1], [0.36, 0.36, 0.43, 0.43])
    ground_far = smooth(far_top, far_top + 0.09, fy)
    # The near band rises under the near tree too, so the tree's feet fade
    # into ground that moves almost with them: what the tree uncovers as it
    # walks past is a few pixels of meadow, not a long smear of fill.
    near_top = np.interp(fx, [0, 0.2, 0.3, 1], [0.47, 0.47, 0.565, 0.565])
    ground_near = smooth(near_top, near_top + 0.06, fy)
    return {"back": np.ones((h, w)), "right": right, "ground-far": ground_far, "ground-near": ground_near, "left": left}


def push_pull(rgb: np.ndarray, known: np.ndarray) -> np.ndarray:
    """Fill where `known` is 0 with the colours round it, carried in from every
    side: averaged down to a coarse grid where every cell has some colour,
    then brought back up, each level filling only the gaps of the one below."""
    h, w = known.shape
    if h <= 2 or w <= 2:
        weight = known.sum()
        mean = (rgb * known[..., None]).sum((0, 1)) / max(weight, 1e-6)
        return np.broadcast_to(mean, rgb.shape).copy()
    ph, pw = h + h % 2, w + w % 2
    pr = np.pad(rgb * known[..., None], ((0, ph - h), (0, pw - w), (0, 0)), mode="edge")
    pk = np.pad(known, ((0, ph - h), (0, pw - w)), mode="edge")
    k2 = pk.reshape(ph // 2, 2, pw // 2, 2).sum((1, 3))
    c2 = pr.reshape(ph // 2, 2, pw // 2, 2, 3).sum((1, 3))
    coarse = push_pull(c2 / np.maximum(k2, 1e-6)[..., None], np.minimum(k2, 1))
    up = np.stack(
        [np.asarray(Image.fromarray(coarse[..., c].astype(np.float32), "F").resize((pw, ph), Image.BILINEAR)) for c in range(3)],
        axis=-1,
    )[:h, :w]
    return rgb * known[..., None] + up * (1 - known[..., None])


def wash_weight(rgb: np.ndarray) -> np.ndarray:
    """How much each pixel is the painting's wash rather than a pencil line or
    a fleck of bright paper: 1 where it is close to the colour round it,
    falling to almost nothing where it stands out. A fill carried in from the
    wash stays a plain wash."""
    luma = rgb @ np.array([0.2126, 0.7152, 0.0722])
    local = ndimage.median_filter(luma, size=9)
    return np.clip(1 - np.abs(luma - local) / 24, 0.03, 1)


def grain(rgb: np.ndarray, sky: np.ndarray) -> np.ndarray:
    """The paper's tooth: what the painting's sky has that a smooth fill has
    not, tiled from the open sky so it can be laid over a fill."""
    detail = rgb - ndimage.gaussian_filter(rgb, (2.5, 2.5, 0))
    ys, xs = np.nonzero(ndimage.binary_erosion(sky, iterations=12))
    # the largest square of clear sky that fits
    cy, cx = int(np.median(ys)), int(np.median(xs))
    size = 96
    patch = detail[cy - size // 2 : cy + size // 2, cx - size // 2 : cx + size // 2]
    # mirror-tile so the seams meet
    tile = np.concatenate([patch, patch[:, ::-1]], axis=1)
    tile = np.concatenate([tile, tile[::-1]], axis=0)
    reps = (rgb.shape[0] // tile.shape[0] + 1, rgb.shape[1] // tile.shape[1] + 1, 1)
    return np.tile(tile, reps)[: rgb.shape[0], : rgb.shape[1]]


def fade(rgba: np.ndarray) -> tuple[float, float]:
    """Where the painting's own fade at its foot starts and ends, as fractions
    of its height: it is opaque above the first and clear at the second, in a
    straight line between. The page draws this fade once, over the whole
    scene (mask-image on .bio-scene-frame, links.css), so the layers are cut
    from the painting opaque: a layer moving over another then never shows
    the paper through a seam."""
    rows = rgba[..., 3].astype(float).mean(1) / 255
    ys = np.arange(len(rows))
    start = int(ys[rows < 0.999][0])
    tail = ys >= start + 4
    slope, at0 = np.polyfit(ys[tail], rows[tail], 1)
    return (1 - at0) / slope / len(rows), -at0 / slope / len(rows)


def layers(rgba: np.ndarray) -> dict[str, np.ndarray]:
    """The five RGBA layers. Over-composited back to front at rest they give
    the painting back: each layer is the painting wherever any of it shows,
    and its alpha is set so the five share each pixel between them."""
    rgb = hero_grade(rgba[..., :3].astype(float))
    # opaque: the fade at the foot is the page's (see fade())
    opacity = np.ones(rgba.shape[:2])
    cover = covers(rgba[..., :3])
    texture = grain(rgb, sky_mask(rgba[..., :3]))
    wash = wash_weight(rgb)

    # What of each layer shows at rest: its cover, less what is in front.
    shows: dict[str, np.ndarray] = {}
    through = np.ones(opacity.shape)
    for name in reversed(ORDER):
        shows[name] = cover[name] * through
        through = through * (1 - cover[name])

    out: dict[str, np.ndarray] = {}
    transmit = np.ones(opacity.shape)
    for name in reversed(ORDER):
        share = opacity * shows[name]
        # Where the layers in front cover the painting entirely, this layer
        # gives nothing at rest but still needs its own cover, so that what
        # the front uncovers as it moves is solid. Elsewhere it takes exactly
        # its share of the painting's opacity.
        covered = transmit < 1e-3
        alpha = np.where(covered, opacity * cover[name], np.clip(share / np.maximum(transmit, 1e-3), 0, 1))
        transmit = transmit * (1 - alpha)
        hidden = shows[name] < 1e-3

        # the fill is carried in from the wash round the hidden part, not from
        # its pencil lines, which would smear into dark blots
        fill = push_pull(rgb, (~hidden) * wash)
        # grain over the fill only, where it is not a feathered edge of known paint
        fill = np.where(hidden[..., None], np.clip(fill + texture * 0.9, 0, 255), rgb)
        out[name] = np.dstack([fill, alpha * 255]).round().clip(0, 255).astype(np.uint8)
    return out


def compose(parts: dict[str, np.ndarray], shift: dict[str, tuple[int, int]] | None = None) -> Image.Image:
    """The layers over each other, each moved by its (dx, dy), on the page's paper."""
    base = parts["back"]
    canvas = Image.new("RGBA", (base.shape[1], base.shape[0]), (242, 228, 196, 255))
    for name in ORDER:
        layer = Image.fromarray(parts[name], "RGBA")
        dx, dy = (shift or {}).get(name, (0, 0))
        moved = Image.new("RGBA", layer.size, (0, 0, 0, 0))
        moved.paste(layer, (dx, dy))
        canvas = Image.alpha_composite(canvas, moved)
    return canvas


def write_leaves() -> None:
    for i, n in enumerate(LEAVES, start=1):
        leaf = Image.open(ROOT / "public" / "seasons" / "autumn" / f"leaf-{n}.png").convert("RGBA")
        # the leaf itself: its largest piece, without the specks round it
        px = np.array(leaf)
        labels, count = ndimage.label(px[..., 3] > 24)
        sizes = ndimage.sum(px[..., 3] > 24, labels, range(1, count + 1))
        keep = ndimage.binary_dilation(labels == 1 + int(np.argmax(sizes)), iterations=3)
        px[..., 3] = np.where(keep, px[..., 3], 0)
        leaf = Image.fromarray(px)
        leaf = leaf.crop(leaf.getbbox())
        scale = LEAF_SIDE / max(leaf.size)
        leaf = leaf.resize((round(leaf.width * scale), round(leaf.height * scale)), Image.LANCZOS)
        leaf.save(OUT / f"leaf-{i}.webp", "WEBP", quality=86, method=6)
        print(f"leaf-{i}.webp {leaf.size[0]}x{leaf.size[1]} ({(OUT / f'leaf-{i}.webp').stat().st_size // 1024} KB)")


def main() -> None:
    preview = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    OUT.mkdir(parents=True, exist_ok=True)
    rgba = np.asarray(Image.open(SOURCE).convert("RGBA"))
    parts = layers(rgba)
    for name, px in parts.items():
        path = OUT / f"{name}.webp"
        Image.fromarray(px, "RGBA").save(path, "WEBP", quality=82, alpha_quality=90, method=6)
        print(f"{name}.webp {px.shape[1]}x{px.shape[0]} ({path.stat().st_size // 1024} KB)")
    write_leaves()

    top, bottom = fade(rgba)
    print(f"fade: opaque to {top:.1%}, clear at {bottom:.1%} (links.css, .bio-scene-frame)")
    rest = np.asarray(compose(parts)).astype(float)
    graded = np.dstack([hero_grade(rgba[..., :3].astype(float)).round(), np.full(rgba.shape[:2], 255)]).astype(np.uint8)
    painting = np.asarray(compose({**{n: np.zeros_like(rgba) for n in ORDER}, "back": graded})).astype(float)
    error = np.abs(rest - painting)[..., :3]
    print(f"at rest: mean error {error.mean():.3f}, worst {error.max():.0f} of 255")

    if preview:
        preview.mkdir(parents=True, exist_ok=True)
        check = np.indices((rgba.shape[0], rgba.shape[1])).sum(0) // 24 % 2
        board = np.dstack([np.where(check, 200, 150)] * 3 + [np.full(check.shape, 255)]).astype(np.uint8)
        for name, px in parts.items():
            Image.alpha_composite(Image.fromarray(board), Image.fromarray(px, "RGBA")).convert("RGB").save(preview / f"layer-{name}.png")
        compose(parts).convert("RGB").save(preview / "rest.png")
        for label, (ux, uy) in {"left-up": (-1, -1), "right-down": (1, 1)}.items():
            shift = {n: (round(ux * 40 * DEPTH[n]), round(uy * 40 * DEPTH[n])) for n in ORDER}
            compose(parts, shift).convert("RGB").save(preview / f"pulled-{label}.png")


if __name__ == "__main__":
    main()
