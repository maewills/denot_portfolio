"use client";

/**
 * FallingLeaves: 14 watercolour leaf PNGs, falling in two waves.
 *
 * Leaves start over 5 s and drift down through the viewport: every leaf at a
 * random angle (none upright), a 12 to 16 s fall, a pendulum sway of 35 to
 * 110 px and a free tumble. Each leaf falls WAVES times (src/lib/season/
 * drift.ts: the first wave and one more), then fades at the bottom and is
 * gone, so the leaves are over in about 30 to 37 s. The container is then
 * marked data-drift="over".
 */

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { WAVES } from "@/lib/season/drift";
import { isMobileWidth } from "@/lib/hooks/use-is-mobile";

/* ── 14 individual leaf PNGs ─────────────────────────────────────────────── */
const LEAF_SRCS = Array.from({ length: 14 }, (_, i) => `/leaf ${i + 1}.png`);

/* ── One leaf's fall; it falls again until its waves are used up ────────── */
function startFall(
  el:         HTMLImageElement,
  containerH: number,
  delay:      number,
  falls:      { left: number },
  isDesktop:  boolean,
  done:       () => void,
) {
  gsap.killTweensOf(el);

  el.style.left = `${-5 + Math.random() * 110}%`;
  const startRot = (Math.random() - 0.5) * 360;
  gsap.set(el, { opacity: 0, y: 0, x: 0, rotation: startRot });

  const actualFallDur = 12 + Math.random() * 4.0;     // 12-16 s: same on all devices
  const swayAmt = 35 + Math.random() * 75;
  const swayDur = 2.5 + Math.random() * 2.0;
  const swayDir = Math.random() > 0.5 ? 1 : -1;
  const endRot  = startRot + (Math.random() - 0.5) * 220;

  gsap.to(el, { opacity: 0.88, duration: 0.9, delay, ease: "power1.out" });

  // Move pile up 40px on desktop (larger screens)
  const finalY = containerH + (isDesktop ? 120 : 160);

  gsap.to(el, {
    y:          finalY,
    duration:   actualFallDur,
    delay,
    ease:       "none",
    onComplete: () => {
      falls.left -= 1;
      if (falls.left > 0) return startFall(el, containerH, 0, falls, isDesktop, done);
      // Its last fall: fade at the bottom and go.
      gsap.to(el, {
        opacity: 0,
        duration: 0.5,
        ease: "power1.out",
        onComplete: () => {
          gsap.killTweensOf(el);
          el.remove();
          done();
        },
      });
    },
  });

  gsap.to(el, {
    x:        `+=${swayAmt * swayDir}`,
    ease:     "sine.inOut",
    yoyo:     true,
    repeat:   -1,
    duration: swayDur,
    delay,
  });

  gsap.to(el, {
    rotation: endRot,
    ease:     "sine.inOut",
    yoyo:     true,
    repeat:   -1,
    duration: swayDur * 1.15,
    delay,
  });
}

/* ── Props ────────────────────────────────────────────────────────────────── */
interface FallingLeavesProps {
  count?:   number;
  isFixed?: boolean;
  minSize?: number;
  maxSize?: number;
  zIndex?:  number;
}

/* ── Component ────────────────────────────────────────────────────────────── */
export function FallingLeaves({
  count   = 40,
  isFixed = false,
  minSize = 22,
  maxSize = 68,
  zIndex  = 15,
}: FallingLeavesProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !containerRef.current) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const container  = containerRef.current;
    // Fixed overlay lives in viewport coordinate space: leaves only need to
    // traverse the viewport height, not the full document scroll height.
    const containerH = isFixed
      ? window.innerHeight
      : (container.clientHeight || window.innerHeight);
    const isDesktop  = !isMobileWidth();
    // Once the last leaf has made its last fall, the leaves are over.
    let falling = count;
    const done = () => {
      falling -= 1;
      if (falling === 0) container.dataset.drift = "over";
    };

    /* Distribute all 14 images evenly then shuffle */
    const imgAssignments = Array.from({ length: count }, (_, i) => i % LEAF_SRCS.length);
    for (let i = imgAssignments.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [imgAssignments[i], imgAssignments[j]] = [imgAssignments[j], imgAssignments[i]];
    }

    const leaves: HTMLImageElement[] = [];

    for (let i = 0; i < count; i++) {
      const t    = Math.pow(Math.random(), 1.5);
      const size = Math.round(minSize + t * (maxSize - minSize));

      const img = document.createElement("img");
      img.src       = LEAF_SRCS[imgAssignments[i]];
      img.draggable = false;
      img.alt       = "";
      img.style.cssText = `
        position: absolute;
        pointer-events: none;
        width: ${size}px;
        height: ${size}px;
        object-fit: contain;
        top: -120px;
        left: ${-5 + Math.random() * 110}%;
        opacity: 0;
        mix-blend-mode: normal;
        filter: drop-shadow(1px 2px 5px rgba(30,16,4,0.20));
      `;
      container.appendChild(img);
      startFall(img, containerH, (i / count) * 5, { left: WAVES }, isDesktop, done);
      leaves.push(img);
    }

    return () => {
      leaves.forEach((el) => { gsap.killTweensOf(el); el.remove(); });
      delete container.dataset.drift;
    };
  }, [count, isFixed, minSize, maxSize]);

  return (
    <div
      ref={containerRef}
      data-falling-leaves=""
      aria-hidden="true"
      style={{
        position:      isFixed ? "fixed" : "absolute",
        inset:         0,
        pointerEvents: "none",
        overflow:      "hidden",
        zIndex,
      }}
    />
  );
}
