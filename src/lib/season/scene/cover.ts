/**
 * Where a point of an illustration lands when the illustration is fitted to
 * a box with `background-size: cover` and a `background-position` focus.
 *
 * Festive pieces are stored as fractions of their illustration and mapped
 * through this, so they stay on the tree tops at every screen size.
 */

export interface CoverMap {
  /** Illustration pixels to box pixels. */
  scale: number;
  /** Fraction (0..1) of the illustration to box x / y. */
  x: (fx: number) => number;
  y: (fy: number) => number;
  /** Size multiplier for drawn pieces, held between 0.7 and 1.3. */
  unit: number;
}

export function coverMap(
  boxW: number,
  boxH: number,
  imgW: number,
  imgH: number,
  focusX = 0.5,
  focusY = 0.5,
): CoverMap {
  const scale = Math.max(boxW / imgW, boxH / imgH);
  const drawnW = imgW * scale;
  const drawnH = imgH * scale;
  const offsetX = (boxW - drawnW) * focusX;
  const offsetY = (boxH - drawnH) * focusY;
  return {
    scale,
    x: (fx) => offsetX + fx * drawnW,
    y: (fy) => offsetY + fy * drawnH,
    // 0.83 is the scale at a 1280 px desktop, where the pieces were drawn.
    unit: Math.min(1.3, Math.max(0.7, scale / 0.83)),
  };
}

/** A small repeatable random source, so a scene lays out the same every time. */
export function sceneRandom(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}
