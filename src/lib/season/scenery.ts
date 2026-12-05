/**
 * Where the Festive pieces sit in each landscape illustration.
 *
 * Everything is a fraction of the illustration (0..1 across, 0..1 down), so
 * the pieces hold their place on the tree tops at any screen size
 * (cover.ts). Lights and blossom are only ever placed on a cell of the
 * foliage mask, which scripts/foliage-mask.py reads from the picture itself:
 * replace an illustration and its mask must be regenerated, and its spring
 * tree and dew checked against it.
 */

import { ABOUT_TRUNKS, HERO_TRUNKS } from "./trunks";

export const MASK_COLS = 64;
export const MASK_ROWS = 43;

export interface Landscape {
  /** The picture, for the record: the mask and the positions below belong to it. */
  image: string;
  width: number;
  height: number;
  /** background-position, as fractions. */
  focusX: number;
  focusY: number;
  /** MASK_ROWS rows of MASK_COLS cells; "1" is foliage. */
  mask: string;
  /** Canopy and trunk-side zones for fireflies: [x0, x1, y0, y1]. */
  zones: [number, number, number, number][];
  /** Autumn's pairs of glowing eyes in the trees: [x, y, radius in px at desktop]. */
  eyes: [number, number, number][];
  /** Autumn's pumpkins, sitting on the ground: [x, y of the base, height as a
   *  fraction of the picture's height, 1 to face the other way]. Further back
   *  is smaller. */
  pumpkins: [number, number, number, number][];
  /** Spring's one tree in flower: an ellipse [x, y of its middle, radius
   *  across, radius down] round its crown. Blossom sits on the foliage cells
   *  inside it, and nowhere else. */
  blossomTree: [number, number, number, number];
  /** More trees in flower besides, the same way: an ellipse round each crown. */
  blossomMore: [number, number, number, number][];
  /** Where that tree stands on the grass: [x, y]. Its lamps sit either side
   *  and their light pools there. */
  blossomFoot: [number, number];
  /** TRUNK_ROWS rows of TRUNK_COLS cells; "1" is wood, a trunk or a bough (trunks.ts). */
  trunks: string;
  /** The trees spring's paper lanterns hang in, as boxes [x0, x1, y0, y1]:
   *  they hang at random from the foliage inside them, never over the wood. */
  lanternTrees: [number, number, number, number][];
  /** Spring's soft light in the trees besides the trees in flower: an ellipse
   *  [x, y, radius across, radius down] and how strong it is: 1 is a tree in
   *  flower's, more is that light laid over itself. */
  glows: [number, number, number, number, number][];
  /** A lantern's height, as a fraction of the picture's height. */
  lanternSize: number;
  /** Spring's dew in the grass, catching the low sun: most of it, with a
   *  little on the leaves besides. Boxes [x0, x1, y0, y1] and how many drops
   *  each holds. */
  dew: [number, number, number, number, number][];
}

/** Autumn's Festive artwork (scripts/festive-sprites.py). */
export const PUMPKIN_ART = { src: "/seasons/autumn/pumpkin.webp", width: 310, height: 320 };
/** The pumpkin lit as a jack-o'-lantern, the same size, laid over it: its
 *  eyes, nose and smile burning with candlelight (scripts/festive-sprites.py). */
export const PUMPKIN_GLOW_ART = { src: "/seasons/autumn/pumpkin-glow.webp", width: 310, height: 320 };
export const BAT_ART = { src: "/seasons/autumn/bat.webp", width: 527, height: 560 };

/** Spring's blossom in the tree: the owner's watercolour flowers, the same
 *  pictures that fall (sprites.ts). `soft` is the one painted out of focus,
 *  for the back of the crown. */
export const BLOSSOM_ART = [
  { src: "/seasons/spring/blossom-1.webp", width: 192, height: 162, soft: false },
  { src: "/seasons/spring/blossom-2.webp", width: 175, height: 192, soft: true },
  { src: "/seasons/spring/blossom-3.webp", width: 158, height: 192, soft: false },
] as const;

/** Single petals among the flowers in the tree: the owner's, the same that fall. */
export const PETAL_ART = [
  { src: "/seasons/spring/petal-1.webp", width: 144, height: 192 },
  { src: "/seasons/spring/petal-2.webp", width: 192, height: 167 },
  { src: "/seasons/spring/petal-3.webp", width: 164, height: 192 },
  { src: "/seasons/spring/petal-4.webp", width: 192, height: 178 },
  { src: "/seasons/spring/petal-5.webp", width: 150, height: 192 },
  { src: "/seasons/spring/petal-6.webp", width: 192, height: 168 },
  { src: "/seasons/spring/petal-7.webp", width: 192, height: 168 },
] as const;

const HERO_MASK = [
    "0011000000100000000000000000000000001100000000000000000000000000",
    "0111100001111010000000000000000001011110000000000001001000000000",
    "0010000000100111100000000000000000111111000010000000000000000000",
    "0000000000000011110000000000000000011111100011000000000001000000",
    "0000000000000000110000000000000000000011111011100000000011100000",
    "0111110000000000000000000000000000000011111111110000000011100011",
    "1111111000000000000000000000000000000111111101111000000011000111",
    "0111111110000000000000000000000000000111111110110000000111001111",
    "0011111110000000000000000000000000001111111110000000001110011111",
    "0001111110000000000000000000000000001111111100000000001110011111",
    "0001110011111000000000000000000000001111111000000110000110011111",
    "0001100001111100000000000000000000001111100000000110000110111111",
    "0001000000111100000000000000000000000110000000000010000111111111",
    "0011000000011110000000000000000000000000000000000000000000111011",
    "0000000000000100000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
].join("");

const ABOUT_MASK = [
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "1100011000000000000000000000000000000000000000000000000000000000",
    "1100011100000000000000000000000000000000000000000000000000000000",
    "1100111110000000000000000000000000000000000000000000000000000000",
    "1100111100000000000000000000000000000000000000000000000000000011",
    "1100111000000000000100000000000000000000000000000000000000000011",
    "1100111100000000001110000000000000000000000000000000000000010011",
    "1100111110000000001111100000000000000000000000000000001100111011",
    "1100111100011000001111100000000000000000000000000000001100111011",
    "1100111100011011111111100000000000000000000000000000001101111011",
    "1100111100111111111011000000000000000000000000000111111101111000",
    "1100111100111111111110000000000000000000000000111111111100111000",
    "1100111100111111111110000000000000000000000001111111111100111000",
    "1100111100111111111111111000000000000000000011111111111100111000",
    "1101111100111111111111111000000000000000000011111111111100010000",
    "1101111001111111111111111000000000000000000011111111111110000000",
    "0000100001111111111111111000000000000000000011111111110110000000",
    "0000000001111100000001110000000000000000000111111111110000000000",
    "0000000000000000000000000000000000000000000011111111100000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000000",
].join("");

/** The hero: /denot background transparent bottonm.png */
export const HERO_LANDSCAPE: Landscape = {
  image: "/denot background transparent bottonm.png",
  width: 1536,
  height: 1024,
  focusX: 0.5,
  focusY: 0.6,
  mask: HERO_MASK,
  trunks: HERO_TRUNKS,
  zones: [
    [0.56, 0.74, 0.1, 0.28], [0.7, 0.9, 0.09, 0.3], [0.86, 1, 0.1, 0.34], [0, 0.28, 0.1, 0.34],
    [0.6, 1, 0.3, 0.46], [0, 0.14, 0.3, 0.52],
  ],
  // one pair, in the trees under the nav's Field Notes
  eyes: [[0.64, 0.2, 6]],
  // one far off where the path meets the grass, two nearer; all clear of the
  // words and the library stamp
  pumpkins: [[0.635, 0.5, 0.05, 1], [0.665, 0.8, 0.115, 0], [0.065, 0.83, 0.125, 1]],
  // the lit crown right of the gap in the trees, over the path
  blossomTree: [0.625, 0.205, 0.088, 0.115],
  blossomMore: [],
  blossomFoot: [0.628, 0.452],
  // the middle and lower boughs of the trees right of the words, none in
  // the tree tops (not the great leaves in the corner, which are too near
  // to hang a lantern this size from), clear of the signature in the corner
  lanternTrees: [[0.52, 0.87, 0.16, 0.34], [0.87, 1, 0.2, 0.34]],
  lanternSize: 0.0152,
  // a soft light in the trees under the signature
  glows: [[0.9, 0.265, 0.045, 0.065, 0.9]],
  // most of the dew, in the grass: the meadow right of the path, under the
  // trees above the library stamp and beside it, the near grass right of the
  // path and below the stamp, and the foot of the picture under the words;
  // clear of the words, the buttons, the stamp and the scroll cue
  dew: [
    [0.53, 0.8, 0.42, 0.62, 18], [0.8, 0.98, 0.36, 0.44, 6], [0.94, 1, 0.44, 0.64, 3],
    [0.55, 0.78, 0.62, 0.96, 14], [0.78, 1, 0.64, 0.96, 12], [0.02, 0.45, 0.78, 0.97, 12],
  ],
};

/** "How we work": /denot background var flipped.png */
export const ABOUT_LANDSCAPE: Landscape = {
  image: "/denot background var flipped.png",
  width: 1536,
  height: 1024,
  focusX: 0.5,
  focusY: 0.5,
  mask: ABOUT_MASK,
  trunks: ABOUT_TRUNKS,
  zones: [
    [0, 0.18, 0.3, 0.52], [0.15, 0.4, 0.3, 0.56], [0.66, 0.8, 0.42, 0.6], [0.78, 1, 0.3, 0.56], [0.55, 0.68, 0.38, 0.56],
    [0.1, 0.4, 0.55, 0.62], [0.7, 1, 0.55, 0.64],
  ],
  // none: the hero's one pair is the only eyes on the site
  eyes: [],
  // on the right bank, away from the words
  pumpkins: [[0.8, 0.715, 0.075, 0], [0.955, 0.69, 0.065, 1]],
  // the round tree on the right bank, by the river
  blossomTree: [0.722, 0.495, 0.064, 0.105],
  // the owner's choice: the two round trees on the left bank (behind the
  // words), the bush at the tree's foot, and the three trees to its right
  blossomMore: [
    [0.235, 0.48, 0.04, 0.068], [0.35, 0.488, 0.05, 0.064], [0.7, 0.57, 0.048, 0.064],
    [0.808, 0.503, 0.045, 0.086], [0.883, 0.503, 0.02, 0.06], [0.95, 0.42, 0.03, 0.083],
  ],
  blossomFoot: [0.726, 0.632],
  // the middle and lower boughs of the right bank's trees, none in the tree
  // tops (the left bank's are behind the words)
  lanternTrees: [[0.64, 0.99, 0.45, 0.62]],
  lanternSize: 0.0152,
  // the two trees in flower on the left bank, behind the words: their pieces
  // are dimmed to a quarter there, so their light is laid three times over
  // to read softly
  glows: [[0.235, 0.48, 0.05, 0.08, 3], [0.35, 0.488, 0.06, 0.078, 3]],
  // most of the dew, in the grass: the right bank, its tongue between the
  // bends, the far bank past the bridge and the near bank by the reeds
  // (further left is under the words)
  dew: [
    [0.6, 0.99, 0.63, 0.76, 22], [0.74, 0.99, 0.76, 0.79, 4], [0.47, 0.6, 0.66, 0.71, 6],
    [0.55, 0.68, 0.6, 0.63, 3], [0.4, 0.68, 0.82, 0.99, 14],
  ],
};
