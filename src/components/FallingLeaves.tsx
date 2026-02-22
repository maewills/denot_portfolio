"use client";

/**
 * FallingLeaves — 14 watercolour leaf PNGs, continuous fall + footer settle.
 *
 * Phase 1 (always): leaves drift through the full viewport, looping.
 *   Every leaf starts at a random angle — none are upright.
 *   Fall speed 7.5–8.5 s, pendulum sway 35–110 px, free tumble rotation.
 *
 * Phase 2 (on scroll): ScrollTrigger fires when the footer's BOTTOM edge
 *   reaches the viewport's bottom edge — i.e. the user is at the very end
 *   of the page and can see the real footer floor.  Every in-flight leaf
 *   then sweeps to its pile position at the viewport bottom (= footer floor).
 *   No more looping after that point.
 */

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/* ── 14 individual leaf PNGs ─────────────────────────────────────────────── */
const LEAF_SRCS = Array.from({ length: 14 }, (_, i) => `/leaf ${i + 1}.png`);

/* ── Pile slot generator ──────────────────────────────────────────────────── */
interface PileSlot { absX: number; rot: number; yOffset: number }

function generatePilePositions(count: number, vw: number): PileSlot[] {
  const center    = vw / 2;
  const halfWidth = vw * 0.48;   // spans almost full width

  const slots: PileSlot[] = Array.from({ length: count }, () => {
    const absX      = center + (Math.random() - 0.5) * 2 * halfWidth;
    const dist      = Math.abs(absX - center) / halfWidth;
    const moundPeak = 15 + 120 * (dist * dist);  // dramatically edge-heavy: very tall at edges, very low at center
    return {
      absX,
      rot:     Math.random() * 360 - 180,
      yOffset: 5 + Math.random() * (moundPeak + 10),
    };
  });

  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return slots;
}

/* ── Per-leaf continuous fall (loops until settled flag flips) ───────────── */
function startFall(
  el:        HTMLImageElement,
  containerH: number,
  delay       = 0,
  settled:    { value: boolean },
  isFixed:    boolean = false,
) {
  gsap.killTweensOf(el);

  el.style.left = `${-5 + Math.random() * 110}%`;
  const startRot = (Math.random() - 0.5) * 360;
  gsap.set(el, { opacity: 0, y: 0, x: 0, rotation: startRot });

  const fallDur = 20 + Math.random() * 2.0;     // 20-22 s base duration
  const actualFallDur = isFixed 
    ? fallDur * (document.documentElement.scrollHeight / window.innerHeight) // Scale duration by distance ratio
    : fallDur;
  const swayAmt = 35 + Math.random() * 75;
  const swayDur = 2.5 + Math.random() * 2.0;
  const swayDir = Math.random() > 0.5 ? 1 : -1;
  const endRot  = startRot + (Math.random() - 0.5) * 220;

  gsap.to(el, { opacity: 0.88, duration: 0.9, delay, ease: "power1.out" });

  gsap.to(el, {
    y:          containerH + 160,
    duration:   actualFallDur,
    delay,
    ease:       "none",
    onComplete: () => {
      if (!settled.value) startFall(el, containerH, 0, settled, isFixed);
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
    const containerH = isFixed
      ? document.documentElement.scrollHeight // Full document height
      : (container.clientHeight || window.innerHeight);
    const containerW = container.clientWidth || window.innerWidth;

    const pileSlots = generatePilePositions(count, containerW);
    const settled   = { value: false };

    /* Distribute all 14 images evenly then shuffle */
    const imgAssignments = Array.from({ length: count }, (_, i) => i % LEAF_SRCS.length);
    for (let i = imgAssignments.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [imgAssignments[i], imgAssignments[j]] = [imgAssignments[j], imgAssignments[i]];
    }

    interface LeafRec { el: HTMLImageElement; size: number; slot: PileSlot }
    const records: LeafRec[] = [];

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
        mix-blend-mode: multiply;
        filter: drop-shadow(1px 2px 5px rgba(30,16,4,0.20));
      `;
      container.appendChild(img);
      startFall(img, containerH, (i / count) * 5, settled, isFixed);
      records.push({ el: img, size, slot: pileSlots[i] });
    }

    /* ── Settle: fires when footer bottom hits viewport bottom ───────────── */
    const triggerSettle = () => {
      if (settled.value) return;
      settled.value = true;

      // Calculate actual fall duration for consistent speed
      const baseFallDur = 20 + Math.random() * 2.0;     // 20-22 s base duration
      const actualFallDur = isFixed 
        ? baseFallDur * (document.documentElement.scrollHeight / window.innerHeight) // Scale duration by distance ratio
        : baseFallDur;

      records.forEach(({ el, size }) => {
        // Get current animation state
        const currentX = gsap.getProperty(el, "x") as number;
        const currentY = gsap.getProperty(el, "y") as number;
        const currentRot = gsap.getProperty(el, "rotation") as number;
        
        // Calculate remaining fall distance and time for consistent speed
        const remainingFallDistance = (containerH + 160) - currentY;
        const baseFallDur = 20 + Math.random() * 2.0;     // 20-22 s base duration
        const actualFallDur = isFixed 
          ? baseFallDur * (document.documentElement.scrollHeight / window.innerHeight)
          : baseFallDur;
        const remainingFallTime = (remainingFallDistance / (containerH + 160)) * actualFallDur;

        // Only kill the vertical fall animation, preserve sway and rotation
        gsap.killTweensOf(el, { y: true });
        
        // Continue the vertical fall with same slow speed
        gsap.to(el, {
          y: containerH + 160,
          duration: remainingFallTime,
          ease: "none",
          overwrite: "auto",
          onComplete: () => {
            // Quick fade out at bottom
            gsap.to(el, {
              opacity: 0,
              duration: 0.5,
              ease: "power1.out",
              onComplete: () => {
                el.remove();
              }
            });
          }
        });
      });
    };

    /* Auto-settle after 8 s regardless of scroll */
    const autoSettle = setTimeout(triggerSettle, 8000);

    /* ScrollTrigger: "footer bottom" == "viewport bottom" → user is at page end */
    const st = ScrollTrigger.create({
      trigger: "footer",
      start:   "bottom bottom",
      onEnter: triggerSettle,
      once:    true,
    });

    return () => {
      clearTimeout(autoSettle);
      st.kill();
      settled.value = true;
      records.forEach(({ el }) => { gsap.killTweensOf(el); el.remove(); });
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
