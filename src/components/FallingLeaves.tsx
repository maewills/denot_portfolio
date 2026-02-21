"use client";

/**
 * FallingLeaves — individual SVG autumn leaves with CodePen-style pendulum physics.
 *
 * Motion model (two independent axes, like the MAW codepen):
 *   Y  — constant-velocity fall, ease:"none"
 *   X  — sinusoidal sway, ease:"sine.inOut", yoyo, repeat:-1
 *   rot — follows X sway (leaf tilts into its horizontal motion)
 *
 * Shapes are hand-crafted SVG paths based on the oak / beech / lance leaves
 * visible in the PNG illustration sheets. Five varieties + colour palette.
 */

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/* ── Leaf shape library (50 × 70 viewBox) ─────────────────────────────────── */

interface LeafShape {
  body: string;          // main fill path
  midrib: string;        // central vein  x1,y1,x2,y2
  laterals?: string[];   // optional side veins (path d strings)
}

const SHAPES: LeafShape[] = [
  /* 1 — Classic autumn oak, ~7 lobes */
  {
    body: [
      "M25,66",
      "C23,58 17,55 13,49",
      "C9,43 10,35 15,32",
      "C11,26 11,18 16,16",
      "C18,10 23,10 25,15",
      "C27,10 32,10 34,16",
      "C39,18 39,26 35,32",
      "C40,35 41,43 37,49",
      "C33,55 27,58 25,66 Z",
    ].join(" "),
    midrib: "M25,64 L25,14",
    laterals: [
      "M25,50 Q18,47 13,49",
      "M25,50 Q32,47 37,49",
      "M25,36 Q18,32 15,32",
      "M25,36 Q32,32 35,32",
      "M25,22 Q20,18 16,16",
      "M25,22 Q30,18 34,16",
    ],
  },

  /* 2 — Slightly wider, more rounded oak variant */
  {
    body: [
      "M25,66",
      "C22,59 15,56 10,49",
      "C5,42 7,33 13,30",
      "C9,24 10,16 16,14",
      "C18,8 24,8 26,13",
      "C28,8 34,8 36,14",
      "C42,16 43,24 39,30",
      "C45,33 47,42 42,49",
      "C37,56 28,59 25,66 Z",
    ].join(" "),
    midrib: "M25,64 L25,11",
    laterals: [
      "M25,52 Q16,48 10,49",
      "M25,52 Q34,48 42,49",
      "M25,34 Q16,29 13,30",
      "M25,34 Q34,29 39,30",
    ],
  },

  /* 3 — Rounder, simpler leaf (beech / hornbeam silhouette) */
  {
    body: [
      "M25,66",
      "C13,56 5,45 5,31",
      "C5,17 13,7 25,6",
      "C37,7 45,17 45,31",
      "C45,45 37,56 25,66 Z",
    ].join(" "),
    midrib: "M25,63 L25,9",
    laterals: [
      "M25,40 Q15,36 7,38",
      "M25,40 Q35,36 43,38",
      "M25,26 Q18,22 12,23",
      "M25,26 Q32,22 38,23",
    ],
  },

  /* 4 — Narrow lance leaf (willow-oak / elongated birch) */
  {
    body: [
      "M25,68",
      "C20,56 17,44 17,31",
      "C17,18 20,8 25,5",
      "C30,8 33,18 33,31",
      "C33,44 30,56 25,68 Z",
    ].join(" "),
    midrib: "M25,65 L25,8",
    laterals: [
      "M25,42 Q20,38 17,40",
      "M25,42 Q30,38 33,40",
      "M25,26 Q20,22 17,24",
      "M25,26 Q30,22 33,24",
    ],
  },

  /* 5 — Asymmetric windswept oak (adds organic variety) */
  {
    body: [
      "M24,66",
      "C22,59 16,56 12,50",
      "C8,44 9,36 14,33",
      "C10,27 11,19 17,17",
      "C19,11 24,12 26,17",
      "C28,11 33,11 36,16",
      "C42,19 41,27 37,33",
      "C43,36 44,44 40,50",
      "C36,56 28,59 24,66 Z",
    ].join(" "),
    midrib: "M25,64 L25.5,14",
    laterals: [
      "M25,51 Q17,47 12,50",
      "M25,51 Q33,47 40,50",
      "M25,36 Q17,32 14,33",
      "M25,36 Q33,32 37,33",
    ],
  },
];

/* ── Colour palette — warm autumn, matching the PNG illustration palette ──── */
const COLOURS = [
  "#c4853a",   // amber orange
  "#a86820",   // russet
  "#d4962a",   // golden amber
  "#b07015",   // dark amber
  "#8a4c10",   // deep brown
  "#c89830",   // warm gold
  "#9c6018",   // mid-brown amber
  "#d4a040",   // light gold
];

/* ── Build one SVG leaf element ───────────────────────────────────────────── */
function buildLeaf(size: number): SVGSVGElement {
  const ns   = "http://www.w3.org/2000/svg";
  const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  const fill  = COLOURS[Math.floor(Math.random() * COLOURS.length)];

  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 50 70");
  svg.setAttribute("xmlns", ns);
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = `
    position: absolute;
    pointer-events: none;
    overflow: visible;
    width: ${size}px;
    height: ${size * 1.4}px;
    top: -90px;
    left: 0;
    opacity: 0;
    filter: drop-shadow(1px 2px 3px rgba(26,15,2,0.18));
  `;

  /* Body */
  const body = document.createElementNS(ns, "path");
  body.setAttribute("d", shape.body);
  body.setAttribute("fill", fill);
  body.setAttribute("fill-opacity", "0.9");

  /* Slight darker edge */
  const edge = document.createElementNS(ns, "path");
  edge.setAttribute("d", shape.body);
  edge.setAttribute("fill", "none");
  edge.setAttribute("stroke", "rgba(26,15,2,0.15)");
  edge.setAttribute("stroke-width", "0.7");

  /* Midrib */
  const [mx1, my1, mx2, my2] = shape.midrib
    .replace(/[ML]/g, "")
    .trim()
    .split(/\s+/)
    .map(Number);
  const midrib = document.createElementNS(ns, "line");
  midrib.setAttribute("x1", String(mx1));
  midrib.setAttribute("y1", String(my1));
  midrib.setAttribute("x2", String(mx2));
  midrib.setAttribute("y2", String(my2));
  midrib.setAttribute("stroke", "rgba(26,15,2,0.22)");
  midrib.setAttribute("stroke-width", "0.9");
  midrib.setAttribute("stroke-linecap", "round");

  svg.appendChild(body);
  svg.appendChild(edge);
  svg.appendChild(midrib);

  /* Lateral veins */
  if (shape.laterals) {
    shape.laterals.forEach((d) => {
      const v = document.createElementNS(ns, "path");
      v.setAttribute("d", d);
      v.setAttribute("fill", "none");
      v.setAttribute("stroke", "rgba(26,15,2,0.14)");
      v.setAttribute("stroke-width", "0.6");
      v.setAttribute("stroke-linecap", "round");
      svg.appendChild(v);
    });
  }

  return svg;
}

/* ── Per-leaf animation state ─────────────────────────────────────────────── */
interface LeafAnim {
  el:         SVGSVGElement;
  fallTween:  gsap.core.Tween;
  swayTween:  gsap.core.Tween;
  rotTween:   gsap.core.Tween;
}

/* ── Props ────────────────────────────────────────────────────────────────── */
interface FallingLeavesProps {
  count?:    number;
  /** When true the container is position:fixed so leaves fall across all sections */
  isFixed?:  boolean;
  /** Min/max leaf size in px */
  minSize?:  number;
  maxSize?:  number;
  /** zIndex for the container */
  zIndex?:   number;
  /** Add a few bats (bat PNG sprites) into the mix */
  includeBats?: boolean;
}

/* ── Component ────────────────────────────────────────────────────────────── */
export function FallingLeaves({
  count     = 18,
  isFixed   = false,
  minSize   = 16,
  maxSize   = 44,
  zIndex    = 15,
  includeBats = false,
}: FallingLeavesProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !containerRef.current) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const container = containerRef.current;
    const anims: LeafAnim[] = [];

    /* ── Spawn a single leaf ─────────────────────────────────────────────── */
    const spawnLeaf = (initDelay: number) => {
      const size       = minSize + Math.random() * (maxSize - minSize);
      const leaf       = buildLeaf(size);

      /* Random horizontal starting position */
      const startLeftPct = -5 + Math.random() * 110;
      leaf.style.left    = `${startLeftPct}%`;

      container.appendChild(leaf);

      const containerH = isFixed ? window.innerHeight : (container.clientHeight || window.innerHeight);

      /* Motion parameters — each leaf is unique */
      const fallDur    = 9 + Math.random() * 12;        // 9–21 s to cross viewport
      const swayAmt    = 55 + Math.random() * 95;       // ±55–150 px horizontal swing
      const swayDur    = 2.2 + Math.random() * 3.4;     // 2.2–5.6 s per half-swing
      const swayDir    = Math.random() > 0.5 ? 1 : -1;  // initial direction
      const startRot   = (Math.random() - 0.5) * 50;    // −25° → +25° initial tilt
      const maxRot     = startRot + swayAmt * 0.28 * swayDir; // tilt tracks sway

      /* Set initial state */
      gsap.set(leaf, {
        opacity:         0,
        y:               0,
        x:               0,
        rotation:        startRot,
        transformOrigin: "50% 50%",
      });

      /* ── Y: constant-velocity fall ─────────────────────────────────────── */
      const respawn = () => {
        gsap.set(leaf, {
          y:        0,
          x:        0,
          opacity:  0,
          left:     `${-5 + Math.random() * 110}%`,
          rotation: (Math.random() - 0.5) * 50,
        });
        gsap.to(leaf, {
          opacity:  0.9,
          duration: 1.2,
          ease:     "power1.out",
          delay:    Math.random() * 5,
        });
        gsap.to(leaf, {
          y:        containerH + 100,
          duration: 9 + Math.random() * 12,
          delay:    Math.random() * 5,
          ease:     "none",
          onComplete: respawn,
        });
      };

      const fallTween = gsap.to(leaf, {
        y:        containerH + 100,
        duration: fallDur,
        delay:    initDelay,
        ease:     "none",
        onStart:  () => { gsap.to(leaf, { opacity: 0.9, duration: 1.4, ease: "power1.out" }); },
        onComplete: respawn,
      });

      /* ── X: sinusoidal sway — independent of Y ─────────────────────────── */
      const swayTween = gsap.to(leaf, {
        x:             `+=${swayAmt * swayDir}`,
        ease:          "sine.inOut",
        yoyo:          true,
        repeat:        -1,
        duration:      swayDur,
        delay:         initDelay,
      });

      /* ── Rotation follows sway (leaf tilts into its horizontal motion) ─── */
      const rotTween = gsap.to(leaf, {
        rotation:      maxRot,
        ease:          "sine.inOut",
        yoyo:          true,
        repeat:        -1,
        duration:      swayDur,
        delay:         initDelay,
      });

      anims.push({ el: leaf, fallTween, swayTween, rotTween });
    };

    /* ── Spawn bat PNG sprites if requested ──────────────────────────────── */
    const spawnBat = (initDelay: number) => {
      const ns  = "http://www.w3.org/2000/svg";
      const img = document.createElement("img");
      const idx = Math.floor(Math.random() * 5) + 1;
      img.src   = `/bat%20${idx}.png`;
      img.alt   = "";
      img.setAttribute("aria-hidden", "true");
      const size = 30 + Math.random() * 30;
      const containerH = isFixed ? window.innerHeight : (container.clientHeight || window.innerHeight);

      img.style.cssText = `
        position: absolute;
        pointer-events: none;
        width: ${size}px;
        height: ${size * 0.7}px;
        left: ${Math.random() * 110 - 5}%;
        top: -80px;
        opacity: 0;
      `;
      container.appendChild(img);

      const fallDur  = 6 + Math.random() * 8;
      const swayAmt  = 80 + Math.random() * 120;
      const swayDur  = 1.5 + Math.random() * 2;
      const swayDir  = Math.random() > 0.5 ? 1 : -1;

      gsap.set(img, { y: 0, x: 0, opacity: 0, rotation: swayDir * 10 });

      const respawnBat = () => {
        gsap.set(img, { y: 0, x: 0, opacity: 0, left: `${Math.random() * 110 - 5}%` });
        const d2 = 4 + Math.random() * 8;
        gsap.to(img, { opacity: 0.75, duration: 0.8, delay: Math.random() * 8, ease: "power1.out" });
        gsap.to(img, { y: containerH + 80, duration: d2, delay: Math.random() * 8, ease: "none", onComplete: respawnBat });
      };

      gsap.to(img, { opacity: 0.75, duration: 0.8, delay: initDelay, ease: "power1.out" });
      gsap.to(img, { y: containerH + 80, duration: fallDur, delay: initDelay, ease: "none", onComplete: respawnBat });
      gsap.to(img, { x: `+=${swayAmt * swayDir}`, ease: "sine.inOut", yoyo: true, repeat: -1, duration: swayDur, delay: initDelay });
      gsap.to(img, { rotation: swayDir * -15, ease: "sine.inOut", yoyo: true, repeat: -1, duration: swayDur, delay: initDelay });

      anims.push({ el: img as unknown as SVGSVGElement, fallTween: gsap.core.Tween.prototype, swayTween: gsap.core.Tween.prototype, rotTween: gsap.core.Tween.prototype });
    };

    /* ── Stagger initial spawns so they don't all start at once ─────────── */
    for (let i = 0; i < count; i++) {
      spawnLeaf(i * 0.6 + Math.random() * 3);
    }
    if (includeBats) {
      for (let b = 0; b < 3; b++) {
        spawnBat(5 + b * 4 + Math.random() * 6);
      }
    }

    return () => {
      anims.forEach(({ el }) => {
        gsap.killTweensOf(el);
        el.remove();
      });
    };
  }, [count, isFixed, minSize, maxSize, includeBats]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        position:       isFixed ? "fixed" : "absolute",
        inset:          0,
        pointerEvents:  "none",
        overflow:       "hidden",
        zIndex,
      }}
    />
  );
}
