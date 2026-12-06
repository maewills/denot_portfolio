/**
 * The link-in-bio page's landscape (src/app/links): the home page's opening
 * scene, cut into layers by scripts/links-scene.py and moved in parallax.
 * These are the layers and the sums; the markup is
 * src/components/links/BioScene.tsx and what moves it is
 * src/components/links/BioMotion.tsx. docs/links.md tells the whole story.
 */

import scene from "./scene.json";

/** One layer of the painting, back to front. `depth` is how far it moves for
 *  one unit of parallax: 0 would stand still, 1 moves the full reach. */
export type SceneLayer = { name: string; depth: number };

/**
 * Back to front, at the depths scripts/links-scene.py cuts them at: both read
 * them from scene.json, so they cannot part. The meadow's far band moves with
 * the trees whose feet it covers, so the two never part either.
 */
export const SCENE_LAYERS: readonly SceneLayer[] = scene.layers;

/** How many drifting leaves the script writes (leaf-1.webp onwards), from which of the site's leaves. */
export const LEAF_SPRITES = scene.leaves.length;

/** Where a layer's picture is served. */
export const layerSrc = (name: string) => `/links/${name}.webp`;

/** How far, in px, a layer of depth 1 is moved by the pointer at the edge of
 *  the screen (or the phone tilted its furthest), across and down. */
export const REACH = { x: 26, y: 16 } as const;

/** How far, in px, a layer of depth 1 rises from the top of the page to its
 *  foot, and how much it grows: the nearer the layer, the more the walk into
 *  the picture shows. */
export const TRAVEL = 90;
export const DOLLY = 0.05;

/** How many degrees a tilted phone counts as the edge of the screen. */
export const TILT_RANGE = { beta: 18, gamma: 22 } as const;

/** How far a button leans towards the pointer, at its edge, in degrees. */
export const LEAN = 5;

export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/**
 * One step of a value easing towards its target, the same whatever the frame
 * rate: `rate` is the share of the gap closed in a 60th of a second.
 */
export function approach(current: number, target: number, rate: number, dtMs: number): number {
  if (!(dtMs > 0)) return current;
  const kept = (1 - clamp(rate, 0, 1)) ** (dtMs / (1000 / 60));
  return target + (current - target) * kept;
}

/** How far down the page the reader is, 0 at the top to 1 at the foot. A page
 *  that does not scroll is always at the top. */
export function scrollProgress(scrollY: number, scrollHeight: number, viewportHeight: number): number {
  const room = scrollHeight - viewportHeight;
  if (!(room > 0)) return 0;
  return clamp(scrollY / room, 0, 1);
}

/** The pointer's place on the screen as -1..1 across and down, 0 at the centre. */
export function pointerUnit(clientX: number, clientY: number, width: number, height: number): { x: number; y: number } {
  if (!(width > 0) || !(height > 0)) return { x: 0, y: 0 };
  return { x: clamp((clientX / width) * 2 - 1, -1, 1), y: clamp((clientY / height) * 2 - 1, -1, 1) };
}

/**
 * A phone's tilt as the same -1..1, measured from how it was held when the
 * page opened (`rest`), so the picture starts still whatever the angle.
 * `beta` is front-to-back, `gamma` left-to-right (DeviceOrientationEvent).
 */
export function tiltUnit(beta: number, gamma: number, rest: { beta: number; gamma: number }): { x: number; y: number } {
  return {
    x: clamp((gamma - rest.gamma) / TILT_RANGE.gamma, -1, 1),
    y: clamp((beta - rest.beta) / TILT_RANGE.beta, -1, 1),
  };
}

/**
 * Where a layer sits: moved against the pointer (what is near swings the
 * most, as when a head moves), and up and a touch larger as the page scrolls.
 */
export function layerShift(depth: number, pointer: { x: number; y: number }, progress: number) {
  return {
    x: -pointer.x * depth * REACH.x,
    y: -pointer.y * depth * REACH.y,
    rise: -progress * depth * TRAVEL,
    scale: 1 + progress * depth * DOLLY,
  };
}

/** A transform for a layer's pointer shift, rounded so the style string stays short. */
export const translate = (x: number, y: number) => `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;

/** A transform for a layer's scroll shift (used where the browser cannot tie
 *  an animation to the scroll itself). */
export const rise = (y: number, scale: number) => `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;

/**
 * How a button leans under a pointer at (x, y) inside a box of w by h: the
 * edge under the pointer dips away, as a card pressed by a finger. Given as
 * the turn about each axis in degrees (`rx` tips the top away, `ry` turns
 * the right edge away) and as one turn, `angle`, about the axis (ax, ay, 0),
 * for the CSS `rotate` property. A wide button leans less top to bottom than
 * side to side, so it never flips. Also where on it the light falls, as
 * percentages.
 */
export function lean(x: number, y: number, w: number, h: number, max = LEAN) {
  if (!(w > 0) || !(h > 0)) return { rx: 0, ry: 0, ax: 1, ay: 0, angle: 0, mx: 50, my: 50 };
  const u = clamp(x / w, 0, 1);
  const v = clamp(y / h, 0, 1);
  const rx = (0.5 - v) * 2 * max * (h / Math.max(w, h));
  const ry = (u - 0.5) * 2 * max;
  const angle = Math.hypot(rx, ry);
  const round = (n: number, places: number) => Number(n.toFixed(places)) + 0;
  return {
    rx: round(rx, 2),
    ry: round(ry, 2),
    // at the very centre there is no axis to turn about: any will do, at no angle
    ax: angle > 1e-6 ? round(rx / angle, 4) : 1,
    ay: angle > 1e-6 ? round(ry / angle, 4) : 0,
    angle: round(angle, 2),
    mx: round(u * 100, 1),
    my: round(v * 100, 1),
  };
}
