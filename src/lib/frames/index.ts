/**
 * The frames on the Art page: carved wooden frames, drawn in code and
 * rendered once to pictures in public/frames by `npm run frames`.
 *
 * Each is a moulding (designs.ts) carved in a wood (woods.ts), or the oval
 * (oval.ts). site-pages.css hangs them with CSS `border-image` (the oval as a
 * background), and src/app/art/page.tsx chooses which picture hangs in which.
 * docs/frames.md says how they are made and how to add one.
 */
import { buildFrame, type Moulding } from "./build";
import { Carver } from "./carving";
import * as MOULDINGS from "./designs";
import { buildOval, OVAL_H, OVAL_W } from "./oval";
import { WOODS, type Wood } from "./woods";

/** Pixels to one unit of carving in the rectangular frames' pictures. */
export const SCALE = 5 / 3;
/** The width of every moulding in its picture, in pixels: the CSS `border-image-slice`. */
export const SLICE = 100;
/** Pixels to one unit in the oval's picture. It hangs at most 330 pixels wide, so 600 is enough on a sharp screen. */
export const OVAL_SCALE = 1;

/** Where the pictures go, from the repo's root, and where the site serves them. */
export const FRAMES_DIR = "public/frames";
export const FRAMES_URL = "/frames";

/** Every carving starts from the same seed, so the same code always draws the same frame. */
const SEED = 7;

interface Rectangular {
  kind: "moulding";
  moulding: Moulding;
  wood: Wood;
  /** One line on what it is, for docs and tests. */
  about: string;
}
interface Oval {
  kind: "oval";
  wood: Wood;
  about: string;
}
export type Frame = Rectangular | Oval;

export const FRAMES = {
  oak: { kind: "moulding", moulding: MOULDINGS.oak, wood: WOODS.oak, about: "old oak: bead and reel, an acanthus scroll, a row of pearls; acanthus over each corner" },
  walnut: { kind: "moulding", moulding: MOULDINGS.walnut, wood: WOODS.walnut, about: "dark walnut: rope twist, a plain frieze, leaf tips on a pale fruitwood slip" },
  mahogany: { kind: "moulding", moulding: MOULDINGS.mahogany, wood: WOODS.mahogany, about: "mahogany: bead and reel, egg and dart, a polished ogee, reeds" },
  ebony: { kind: "moulding", moulding: MOULDINGS.ebony, wood: WOODS.ebony, about: "ebonised pear: the rippled and waved mouldings of 1600s Holland" },
  chestnut: { kind: "moulding", moulding: MOULDINGS.chestnut, wood: WOODS.chestnut, about: "chestnut: rococo C-scrolls round a shell, acanthus, a shell over each corner" },
  fruitwood: { kind: "moulding", moulding: MOULDINGS.fruitwood, wood: WOODS.fruitwood, about: "cherry: a bobbin frame, a row of turned balls" },
  pine: { kind: "moulding", moulding: MOULDINGS.pine, wood: WOODS.pine, about: "stripped pine: gadroons, reeds and leaf tips" },
  oval: { kind: "oval", wood: WOODS.walnut, about: "a walnut oval: pearls, a laurel wreath tied with a bow, beads" },
} satisfies Record<string, Frame>;

export type FrameName = keyof typeof FRAMES;
export const FRAME_NAMES = Object.keys(FRAMES) as FrameName[];

/** The size of a frame's picture, in pixels. */
export function frameSize(name: FrameName): { width: number; height: number } {
  const frame: Frame = FRAMES[name];
  if (frame.kind === "oval") return { width: Math.round(OVAL_W * OVAL_SCALE), height: Math.round(OVAL_H * OVAL_SCALE) };
  const { T, P } = frame.moulding;
  const side = Math.round((2 * T + P) * SCALE);
  return { width: side, height: side };
}

/** A frame, as the SVG that `npm run frames` renders to its picture. */
export function frameSvg(name: FrameName): string {
  const frame: Frame = FRAMES[name];
  if (frame.kind === "oval") return buildOval(frame.wood, OVAL_SCALE);
  return buildFrame(frame.moulding, frame.wood, new Carver(frame.moulding.P, frame.moulding.T, SEED), SCALE);
}
