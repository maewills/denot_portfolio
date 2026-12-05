/**
 * The arithmetic behind the Selected Work page turn (see Folio.tsx).
 *
 * A turning page is cut into narrow vertical strips, each hinged to the one
 * before it. Giving every strip a little more rotation than the last makes the
 * sheet curl like paper instead of swinging like a card. Everything here is a
 * pure function of the turn's progress: 0 is the page lying on the right,
 * 1 is the page turned over to the left.
 */

export type FolioMode = "spread" | "leaf";
export type TurnMethod = "click" | "drag" | "key" | "nav" | "catchword";

/** Below this width the book is one page at a time. Mirrors Folio.module.css. */
export const SPREAD_MIN_WIDTH = 900;

export const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));

export const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);
export const linear = (t: number): number => t;

/** How many strips a page is cut into. More strips, smoother curl, more DOM. */
export function stripCount(mode: FolioMode): number {
  return mode === "spread" ? 14 : 11;
}

/**
 * The angle of each strip from flat, in degrees, hinge first.
 * The free edge leads and the hinge follows, so the sheet is flat at both ends
 * of the turn and curled in between.
 */
export function stripAngles(progress: number, count: number): number[] {
  const p = clamp(progress);
  const tip = 180 * (1 - Math.pow(1 - p, 1.65));
  const root = 180 * Math.pow(p, 1.65);
  return Array.from({ length: count }, (_, k) => {
    const along = count > 1 ? k / (count - 1) : 1;
    return root + (tip - root) * Math.pow(along, 1.2);
  });
}

/** Each strip is rotated relative to the one it hangs from. */
export function stripRotations(angles: number[]): number[] {
  return angles.map((angle, k) => -(angle - (k ? angles[k - 1] : 0)));
}

/** How dark a strip is: darkest edge-on, clear when flat. The back is lit more. */
export function stripShade(angle: number): number {
  const front = angle < 90;
  return (front ? 0.5 : 0.2) * Math.sin((angle * Math.PI) / 180);
}

/**
 * How far the sheet reaches from the hinge once projected flat, as a fraction
 * of the page width: positive over the right page, negative over the left.
 */
export function leafReach(angles: number[]): number {
  if (!angles.length) return 0;
  const sum = angles.reduce((total, angle) => total + Math.cos((angle * Math.PI) / 180), 0);
  return sum / angles.length;
}

/** The shadows the sheet casts on the pages beneath it. */
export function castShadows(progress: number, reach: number): { opacity: number; right: number; left: number } {
  return {
    opacity: 0.5 * Math.sin(Math.PI * clamp(progress)),
    right: clamp(reach + 0.14),
    left: clamp(-reach + 0.14),
  };
}

/**
 * On a phone there is no left page for the sheet to land on, so it fades out
 * once it has passed upright.
 */
export function leafOpacity(progress: number, mode: FolioMode): number {
  return mode === "leaf" ? clamp(1 - (progress - 0.5) / 0.32) : 1;
}

/** How far the pointer has to travel to turn a page completely. */
export function dragSpan(pageWidth: number, mode: FolioMode): number {
  return mode === "spread" ? pageWidth * 1.5 : Math.min(pageWidth * 0.85, 520);
}

/** Turn progress for a drag of `dx` pixels in direction `dir` (1 forward, -1 back). */
export function dragProgress(dx: number, dir: 1 | -1, span: number): number {
  const travelled = Math.sign(dx) === -dir ? Math.abs(dx) : 0;
  const amount = clamp(travelled / span);
  return dir > 0 ? amount : 1 - amount;
}

/**
 * A pointer that lets go this long after it last moved had come to rest (ms).
 * A flick lets go within a frame or two of its last move, and nobody holds
 * still on purpose for less.
 */
export const FLICK_WITHIN_MS = 100;

/**
 * The speed a drag is let go at, in px/ms: that of its last move, unless the
 * pointer has rested since (`rested`, in ms). A page held still and let go is
 * not flicked, however fast it was brought there.
 */
export function releaseVelocity(velocity: number, rested: number): number {
  return rested > FLICK_WITHIN_MS ? 0 : velocity;
}

/**
 * Whether a released drag finishes the turn or falls back.
 * `velocity` is pointer speed in px/ms (negative is leftward), as the drag
 * was let go (`releaseVelocity`).
 * A flick in the turn's direction always finishes it; otherwise it needs to be
 * about a third of the way and not moving back.
 */
export function settles(progress: number, velocity: number, dir: 1 | -1, cancelled = false): boolean {
  if (cancelled) return false;
  const done = dir > 0 ? progress : 1 - progress;
  const fling = -velocity * dir;
  return fling > 0.45 || (done > 0.3 && fling > -0.3);
}

/** How long a released page takes to come to rest, in ms. */
export function settleDuration(remaining: number, mode: FolioMode): number {
  return Math.max(180, Math.abs(remaining) * (mode === "spread" ? 780 : 560));
}

export function turnDuration(mode: FolioMode): number {
  return mode === "spread" ? 1150 : 850;
}

/** Which way a click at `x` turns the book: the right half forward, the left back. */
export function clickDirection(x: number, left: number, width: number): 1 | -1 {
  return x > left + width / 2 ? 1 : -1;
}

/** The index a turn lands on, or null when there is no page that way. */
export function turnTarget(index: number, dir: 1 | -1, count: number): number | null {
  const target = index + dir;
  return target < 0 || target >= count ? null : target;
}

export function modeForWidth(width: number): FolioMode {
  return width >= SPREAD_MIN_WIDTH ? "spread" : "leaf";
}

const NUMERALS: [number, string][] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Plate numbers are set in roman numerals. */
export function roman(value: number): string {
  let rest = Math.max(0, Math.floor(value));
  let out = "";
  for (const [amount, numeral] of NUMERALS) {
    while (rest >= amount) {
      out += numeral;
      rest -= amount;
    }
  }
  return out;
}
