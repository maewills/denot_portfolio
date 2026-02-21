"use client";

/**
 * FallingLeaves — 14 real watercolour leaf PNGs, pendulum-sway physics.
 *
 * Behaviour:
 *   0–4 s  — leaves spawn and drift down with sinusoidal sway.
 *   4 s    — every leaf sweeps into a dense mound-pile at the page bottom.
 *            mix-blend-mode: multiply removes the white PNG backgrounds.
 *
 * Pile shape:
 *   Leaves at the horizontal centre stack highest (bell-curve mound).
 *   Every leaf lands at a fully random orientation (0–360°).
 */

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/* ── 14 individual leaf PNGs ─────────────────────────────────────────────── */
const LEAF_SRCS = Array.from({ length: 14 }, (_, i) => `/leaf ${i + 1}.png`);

/* ── Pile slot ────────────────────────────────────────────────────────────── */
interface PileSlot { absX: number; rot: number; yOffset: number }

function generatePilePositions(count: number, vw: number): PileSlot[] {
  const center    = vw / 2;
  const halfWidth = vw * 0.47;   // pile spans ~94 % of viewport width

  const slots: PileSlot[] = Array.from({ length: count }, () => {
    const absX = center + (Math.random() - 0.5) * 2 * halfWidth;

    /* Bell-curve mound: centre piles highest, edges just above the ground */
    const dist      = Math.abs(absX - center) / halfWidth;  // 0 = centre, 1 = edge
    const moundPeak = 90 * (1 - dist * dist);               // up to 90 px at centre

    return {
      absX,
      rot:     Math.random() * 360 - 180,          // true random orientation
      yOffset: 5 + Math.random() * (moundPeak + 10),
    };
  });

  /* shuffle so consecutive leaves land at varied positions */
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return slots;
}

/* ── Per-leaf record ──────────────────────────────────────────────────────── */
interface LeafRecord {
  el:       HTMLImageElement;
  size:     number;
  pileAbsX: number;
  pileRot:  number;
  pileYOff: number;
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
  count   = 24,
  isFixed = false,
  minSize = 22,
  maxSize = 72,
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
    const containerW = container.clientWidth || window.innerWidth;

    const pileSlots = generatePilePositions(count, containerW);
    const records: LeafRecord[] = [];

    /* Cycle through all 14 images then shuffle — every image guaranteed to appear */
    const imgAssignments = Array.from({ length: count }, (_, i) => i % LEAF_SRCS.length);
    for (let i = imgAssignments.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [imgAssignments[i], imgAssignments[j]] = [imgAssignments[j], imgAssignments[i]];
    }

    /* ── Spawn leaves ────────────────────────────────────────────────────── */
    for (let i = 0; i < count; i++) {
      const slot = pileSlots[i];
      const t    = Math.pow(Math.random(), 1.5);   // bias toward smaller sizes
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
        filter: drop-shadow(1px 2px 5px rgba(30,16,4,0.22));
      `;
      container.appendChild(img);

      const initDelay = (i / count) * 3.0 + Math.random() * 0.35;
      const fallDur   = 7 + Math.random() * 9;
      const swayAmt   = 45 + Math.random() * 85;
      const swayDur   = 1.8 + Math.random() * 3.2;
      const swayDir   = Math.random() > 0.5 ? 1 : -1;
      const startRot  = (Math.random() - 0.5) * 360;
      const maxRot    = startRot + swayAmt * 0.35 * swayDir;

      gsap.set(img, {
        opacity:         0,
        y:               0,
        x:               0,
        rotation:        startRot,
        transformOrigin: "50% 50%",
      });

      /* Fall */
      gsap.to(img, {
        y:        containerH + 130,
        duration: fallDur,
        delay:    initDelay,
        ease:     "none",
        onStart:  () => { gsap.to(img, { opacity: 0.92, duration: 1.3, ease: "power1.out" }); },
      });

      /* Sway (X) */
      gsap.to(img, {
        x:        `+=${swayAmt * swayDir}`,
        ease:     "sine.inOut",
        yoyo:     true,
        repeat:   -1,
        duration: swayDur,
        delay:    initDelay,
      });

      /* Rotation tracks sway */
      gsap.to(img, {
        rotation: maxRot,
        ease:     "sine.inOut",
        yoyo:     true,
        repeat:   -1,
        duration: swayDur,
        delay:    initDelay,
      });

      records.push({
        el:       img,
        size,
        pileAbsX: slot.absX,
        pileRot:  slot.rot,
        pileYOff: slot.yOffset,
      });
    }

    /* ── Settle into mound-pile after 4 s ────────────────────────────────── */
    const settleTimer = gsap.delayedCall(4, () => {
      records.forEach(({ el, size, pileAbsX, pileRot, pileYOff }) => {
        gsap.killTweensOf(el);

        /* x: move leaf from its spawned left-% to the pile x position */
        const leftPct  = parseFloat(el.style.left);
        const leafLeft = (leftPct / 100) * containerW;
        const targetX  = pileAbsX - leafLeft;

        /* y: with top:-120px, +120 aligns the leaf bottom with container bottom.
           Subtract pileYOff to raise it above the bottom, subtract size so the
           leaf bottom (not top) sits at that height.                            */
        const targetY = containerH - pileYOff - size + 120;

        gsap.to(el, {
          x:        targetX,
          y:        targetY,
          rotation: pileRot,
          opacity:  0.93,
          duration: 2.2 + Math.random() * 2.4,
          ease:     "power2.inOut",
        });
      });
    });

    return () => {
      settleTimer.kill();
      records.forEach(({ el }) => {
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
