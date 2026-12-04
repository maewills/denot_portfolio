"use client";

import { useImperativeHandle, useLayoutEffect, useRef, type ReactNode, type Ref } from "react";

import {
  castShadows,
  leafOpacity,
  leafReach,
  stripAngles,
  stripCount,
  stripRotations,
  stripShade,
  type FolioMode,
} from "./flip-math";
import styles from "./Folio.module.css";

export interface LeafHandle {
  /** Pose the page: 0 lying on the right, 1 turned over to the left. */
  set(progress: number): void;
}

interface PageLeafProps {
  ref?: Ref<LeafHandle>;
  /** The side facing up before the turn, and the side facing up after it. */
  front: ReactNode;
  back: ReactNode;
  /** Width of one page in px. */
  width: number;
  mode: FolioMode;
  /** The pose to mount in, so a page turning back never flashes on the right. */
  start: number;
}

/** Strips overlap by a hair so no seam shows between them. */
const OVERLAP = 0.8;
/** The page's shadow: autumn's dark brown, in the visitor's season (season-tokens.css). */
const shadeStop = (value: number) => `rgb(var(--k-40-20-4) / ${value.toFixed(3)})`;

/**
 * The page in mid-turn. It is cut into strips nested hinge-first, each showing
 * its slice of the front and of the back, so rotating every strip a little
 * bends the whole sheet (see flip-math.ts). It is posed directly, outside
 * React's render, because it moves every frame. Mounted only while turning.
 */
export function PageLeaf({ ref, front, back, width, mode, start }: PageLeafProps) {
  const count = stripCount(mode);
  const strip = width / count;
  const leaf = useRef<HTMLDivElement>(null);
  const shadowL = useRef<HTMLDivElement>(null);
  const shadowR = useRef<HTMLDivElement>(null);
  const strips = useRef<(HTMLDivElement | null)[]>([]);
  const fronts = useRef<(HTMLElement | null)[]>([]);
  const backs = useRef<(HTMLElement | null)[]>([]);

  const set = (progress: number) => {
    const angles = stripAngles(progress, count);
    const rotations = stripRotations(angles);
    const shades = angles.map(stripShade);
    shades.push(shades[count - 1]);
    for (let k = 0; k < count; k++) {
      const el = strips.current[k];
      if (el) el.style.transform = `rotateY(${rotations[k]}deg)`;
      // Shading runs smoothly from one strip to the next, so the curl has no bands.
      const near = shadeStop(shades[k]);
      const far = shadeStop(shades[k + 1]);
      const f = fronts.current[k];
      const b = backs.current[k];
      if (f) f.style.background = `linear-gradient(90deg, ${near}, ${far})`;
      if (b) b.style.background = `linear-gradient(90deg, ${far}, ${near})`;
    }
    const shadows = castShadows(progress, leafReach(angles));
    if (shadowR.current) {
      shadowR.current.style.opacity = String(shadows.opacity);
      shadowR.current.style.transform = `scaleX(${shadows.right})`;
    }
    if (shadowL.current) {
      shadowL.current.style.opacity = String(shadows.opacity);
      shadowL.current.style.transform = `scaleX(${shadows.left})`;
    }
    leaf.current?.style.setProperty("--fade", String(leafOpacity(progress, mode)));
  };

  useImperativeHandle(ref, () => ({ set }));
  useLayoutEffect(() => {
    set(start);
    // Posed once on mount; after that the turn engine drives it through the handle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  let nested: ReactNode = null;
  for (let k = count - 1; k >= 0; k--) {
    nested = (
      <div
        className={styles.strip}
        style={{ width: strip, left: k ? strip : 0 }}
        ref={(el) => {
          strips.current[k] = el;
        }}
      >
        <div className={styles.face} style={{ width: strip + OVERLAP }}>
          <div className={styles.clone} style={{ transform: `translateX(${-k * strip}px)` }}>
            {front}
          </div>
          <i
            className={styles.shade}
            ref={(el) => {
              fronts.current[k] = el;
            }}
          />
        </div>
        <div
          className={`${styles.face} ${styles.back}`}
          style={{ width: strip + OVERLAP, transformOrigin: `${strip / 2}px 50%` }}
        >
          <div className={styles.clone} style={{ transform: `translateX(${-(width - (k + 1) * strip)}px)` }}>
            {back}
          </div>
          <i
            className={styles.shade}
            ref={(el) => {
              backs.current[k] = el;
            }}
          />
        </div>
        {nested}
      </div>
    );
  }

  return (
    <>
      <div ref={shadowL} className={`${styles.shadow} ${styles.shadowL}`} />
      <div ref={shadowR} className={`${styles.shadow} ${styles.shadowR}`} />
      <div ref={leaf} className={styles.leaf} aria-hidden="true" inert>
        {nested}
      </div>
    </>
  );
}
