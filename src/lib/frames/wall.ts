/**
 * Which frame hangs where on the Art page: an eclectic wall, each picture in
 * a carved wooden frame of its own, as in an old house where nothing quite
 * matches. No two neighbours match, and the oval only takes a portrait.
 *
 * Names only, so the page doesn't load the code that draws the frames.
 */
import type { FrameName } from "./index";

/** Round the wall in order; the drawings start at the first. */
export const WALL: readonly FrameName[] = ["oak", "walnut", "ebony", "oval", "mahogany", "chestnut", "pine", "fruitwood", "oak", "walnut", "ebony"];

/** The frame for the picture at `i` along the wall. A landscape would be squeezed by the oval, so it takes the next frame along. */
export function frameFor(i: number, wide = false): FrameName {
  const at = (k: number) => WALL[k % WALL.length];
  return wide && at(i) === "oval" ? at(i + 1) : at(i);
}

/** Where a chapter's pictures start along the wall, after Image-making's. */
export const CHAPTER_OFFSET = 6;

/** The frames of the plates that stand in for a chapter's pictures, until it has some. */
export const PLATE_FRAMES: readonly FrameName[] = ["walnut", "chestnut", "ebony"];
