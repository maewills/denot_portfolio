/**
 * The first scroll of the home page: the hero's title shrinks and travels up
 * into the nav, where it becomes the logo. These are the sums; the component
 * that measures the page and moves the travelling copy is
 * src/components/TitleFlight.tsx.
 */

/** Where a line of type sits: its left edge, its vertical middle, and its
 *  size, spacing and weight. */
export type Type = {
  left: number;
  centerY: number;
  /** px */
  fontSize: number;
  /** em */
  letterSpacing: number;
  weight: number;
};

/** The travelling copy at one moment. It is set at the heading's size with its
 *  top-left corner at the origin, then moved and scaled down from there. */
export type Flight = {
  x: number;
  y: number;
  scale: number;
  /** em */
  letterSpacing: number;
  weight: number;
  /** Fraunces's optical size, so the copy lands drawn as the logo is drawn. */
  opticalSize: number;
};

/** The share of a screen's height the flight is spread over. */
export const FLIGHT_SPAN = 0.55;

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const mix = (from: number, to: number, at: number) => from + (to - from) * at;
/** Slow away, slow to land. */
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
/** The optical sizes Fraunces is drawn for. */
const optical = (px: number) => clamp(px, 9, 144);

/** How far through the flight a scroll position is, 0 to 1. */
export function flightProgress(scrollY: number, viewportHeight: number): number {
  const span = viewportHeight * FLIGHT_SPAN;
  if (!(span > 0)) return scrollY > 0 ? 1 : 0;
  return clamp(scrollY / span, 0, 1);
}

/** The travelling copy at `progress`, between the heading and the logo. At 0
 *  it lies exactly on the heading, at 1 exactly on the logo. */
export function flightAt(progress: number, from: Type, to: Type): Flight {
  const at = ease(clamp(Number.isFinite(progress) ? progress : 0, 0, 1));
  const landed = from.fontSize > 0 ? to.fontSize / from.fontSize : 1;
  const scale = mix(1, landed, at);
  const centerY = mix(from.centerY, to.centerY, at);
  return {
    x: mix(from.left, to.left, at),
    // the copy's line is as tall as its type, so its middle is half a size down
    y: centerY - (from.fontSize * scale) / 2,
    scale,
    letterSpacing: mix(from.letterSpacing, to.letterSpacing, at),
    weight: mix(from.weight, to.weight, at),
    opticalSize: mix(optical(from.fontSize), optical(to.fontSize), at),
  };
}

export type FlightState = "resting" | "flying" | "landed";

export function flightState(progress: number): FlightState {
  if (progress <= 0) return "resting";
  if (progress >= 1) return "landed";
  return "flying";
}
