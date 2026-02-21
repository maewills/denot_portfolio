"use client";

/**
 * FallingLeaves — 14 watercolour leaf PNGs, slow continuous pendulum-sway.
 *
 * Leaves drift gracefully down the full viewport height and loop forever —
 * there is no "settle" phase here.  The footer pile is handled separately
 * by the static LeafPile inside Footer.tsx.
 *
 * Physics:
 *   • Fall speed  — 16–30 s per viewport height (very slow, dreamy)
 *   • Sway        — pendulum sine, 3–7.5 s half-period, 35–110 px amplitude
 *   • Rotation    — tumbles freely, random start + continuous ±110° swing
 *   • Every leaf  — unique starting angle, never upright
 *   • Stagger     — entries spread over 20 s so the air is always full
 */

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/* ── 14 individual leaf PNGs ─────────────────────────────────────────────── */
const LEAF_SRCS = Array.from({ length: 14 }, (_, i) => `/leaf ${i + 1}.png`);

/* ── Per-leaf spawn (reused on each loop) ────────────────────────────────── */
function spawnLeaf(el: HTMLImageElement, containerH: number, delay = 0) {
  gsap.killTweensOf(el);

  /* Fresh horizontal position each cycle */
  el.style.left = `${-5 + Math.random() * 110}%`;

  const startRot = (Math.random() - 0.5) * 360;   // any angle to start
  gsap.set(el, { opacity: 0, y: 0, x: 0, rotation: startRot });

  /* Timing */
  const fallDur = 16 + Math.random() * 14;         // 16–30 s — slow & graceful
  const swayAmt = 35 + Math.random() * 75;         // 35–110 px lateral swing
  const swayDur = 3.0 + Math.random() * 4.5;       // 3–7.5 s per sway half
  const swayDir = Math.random() > 0.5 ? 1 : -1;
  const endRot  = startRot + (Math.random() - 0.5) * 220;

  /* Gentle fade-in as leaf enters from top */
  gsap.to(el, { opacity: 0.88, duration: 2.5, delay, ease: "power1.out" });

  /* Fall — restart on complete so leaves loop forever */
  gsap.to(el, {
    y:          containerH + 160,
    duration:   fallDur,
    delay,
    ease:       "none",
    onComplete: () => spawnLeaf(el, containerH, 0),
  });

  /* Pendulum sway (X) */
  gsap.to(el, {
    x:        `+=${swayAmt * swayDir}`,
    ease:     "sine.inOut",
    yoyo:     true,
    repeat:   -1,
    duration: swayDur,
    delay,
  });

  /* Free tumble — slightly different period from sway for organic feel */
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
    const containerH = isFixed
      ? window.innerHeight
      : (container.clientHeight || window.innerHeight);

    /* Distribute all 14 images evenly then shuffle for visual variety */
    const imgAssignments = Array.from({ length: count }, (_, i) => i % LEAF_SRCS.length);
    for (let i = imgAssignments.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [imgAssignments[i], imgAssignments[j]] = [imgAssignments[j], imgAssignments[i]];
    }

    const leafEls: HTMLImageElement[] = [];

    for (let i = 0; i < count; i++) {
      const t    = Math.pow(Math.random(), 1.5);   // bias toward smaller leaves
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
        mix-blend-mode: multiply;
        filter: drop-shadow(1px 2px 5px rgba(30,16,4,0.20));
      `;
      container.appendChild(img);
      leafEls.push(img);

      /* Stagger entry over 20 s — air is never empty, never looks like a burst */
      spawnLeaf(img, containerH, (i / count) * 20);
    }

    return () => {
      leafEls.forEach(el => {
        gsap.killTweensOf(el);
        el.remove();
      });
    };
  }, [count, isFixed, minSize, maxSize]);

  return (
    <div
      ref={containerRef}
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
