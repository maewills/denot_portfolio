"use client";

/**
 * FallingLeaves — individual SVG autumn leaves with pendulum physics.
 *
 * Motion model (two independent axes):
 *   Y  — constant-velocity fall, ease:"none"
 *   X  — sinusoidal sway, ease:"sine.inOut", yoyo, repeat:-1
 *   rot — follows X sway (leaf tilts into its horizontal motion)
 *
 * Shapes are traced from the reference PNG illustrations:
 *   four English-oak variants (Quercus robur – 4 rounded lobe pairs)
 *   plus one narrow lance/elongated type visible in the PNGs.
 * ViewBox: 0 0 100 130 for all shapes.
 */

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/* ── Leaf shape library ───────────────────────────────────────────────────── */

interface LeafShape {
  body:  string;    // main fill path (viewBox 0 0 100 130)
  veins: string[];  // midrib first, then lateral veins
}

const SHAPES: LeafShape[] = [
  /* ── 1: Classic symmetric English oak, 4 lobe-pairs ─────────────────────
        Traced from the large central leaves in leaves 2.png / leaves 5.png  */
  {
    body: [
      "M50,126",
      // right side — up from stem
      "C52,120 57,116 59,111",   // slight rightward base flare
      "C61,106 63,103 62,100",   // first right lobe peak
      "C61,97 57,95 54,93",      // back into sinus
      "C51,91 64,86 68,80",      // second right lobe
      "C70,76 70,72 67,69",      // round lobe tip
      "C64,66 56,65 54,63",      // sinus
      "C52,61 67,54 72,46",      // third right lobe (largest)
      "C74,42 72,37 67,34",      // round lobe tip
      "C62,31 54,31 51,28",      // sinus
      "C50,25 60,18 62,12",      // fourth right lobe near tip
      "C63,8 60,6 56,6",         // round lobe tip
      "C53,6 51,8 50,10",        // approach tip
      // left side — down from tip to stem (mirror)
      "C49,8 47,6 44,6",
      "C40,6 37,8 38,12",        // fourth left lobe
      "C40,18 50,25 49,28",
      "C46,31 38,31 33,34",
      "C28,37 26,42 28,46",      // third left lobe (largest)
      "C34,54 48,61 46,63",
      "C44,65 36,66 33,69",
      "C30,72 30,76 32,80",      // second left lobe
      "C36,86 49,91 46,93",
      "C43,95 38,97 38,100",     // first left lobe
      "C37,103 39,106 41,111",
      "C43,116 48,120 50,126 Z",
    ].join(" "),
    veins: [
      "M50,124 L50,10",            // midrib
      "M50,97 Q57,97 61,100",      // R lobe 1
      "M50,97 Q43,97 39,100",      // L lobe 1
      "M50,75 Q62,73 67,78",       // R lobe 2
      "M50,75 Q38,73 33,78",       // L lobe 2
      "M50,50 Q64,46 70,48",       // R lobe 3
      "M50,50 Q36,46 30,48",       // L lobe 3
      "M50,20 Q57,16 61,13",       // R lobe 4
      "M50,20 Q43,16 39,13",       // L lobe 4
    ],
  },

  /* ── 2: Broader oak — wider lobes, used for the large foreground leaves ── */
  {
    body: [
      "M50,126",
      // right side
      "C52,118 56,114 58,109",
      "C61,104 64,100 63,96",    // first right lobe
      "C62,92 56,90 53,87",
      "C50,84 65,78 72,70",      // second right lobe
      "C75,66 74,62 70,59",
      "C66,56 55,56 52,53",
      "C49,50 66,42 74,32",      // third right lobe (widest)
      "C77,27 74,21 68,19",
      "C62,17 53,20 50,22",      // near-tip sinus / fourth lobe
      // left side
      "C47,20 38,17 32,19",
      "C26,21 23,27 26,32",      // third left lobe
      "C34,42 51,50 48,53",
      "C45,56 34,56 30,59",
      "C26,62 25,66 28,70",      // second left lobe
      "C35,78 50,84 47,87",
      "C44,90 38,92 37,96",      // first left lobe
      "C36,100 40,104 43,109",
      "C45,114 49,118 50,126 Z",
    ].join(" "),
    veins: [
      "M50,124 L50,21",
      "M50,94 Q59,91 62,93",
      "M50,94 Q41,91 38,93",
      "M50,66 Q64,62 71,64",
      "M50,66 Q36,62 29,64",
      "M50,34 Q63,28 68,30",
      "M50,34 Q37,28 32,30",
    ],
  },

  /* ── 3: Slightly smaller / more compact oak (common in mid-ground) ──────── */
  {
    body: [
      "M50,124",
      // right side
      "C52,117 57,113 59,108",
      "C62,103 63,99 62,96",
      "C61,93 56,91 53,89",
      "C50,87 63,82 67,75",
      "C70,71 69,67 66,64",
      "C63,61 54,61 51,59",
      "C48,57 62,50 66,42",
      "C69,37 67,32 62,30",
      "C58,28 52,30 50,32",
      // left side
      "C48,30 42,28 38,30",
      "C33,32 31,37 34,42",
      "C38,50 52,57 49,59",
      "C46,61 37,61 34,64",
      "C31,67 30,71 33,75",
      "C37,82 50,87 47,89",
      "C44,91 39,93 38,96",
      "C37,99 38,103 41,108",
      "C43,113 48,117 50,124 Z",
    ].join(" "),
    veins: [
      "M50,122 L50,32",
      "M50,94 Q57,91 61,93",
      "M50,94 Q43,91 39,93",
      "M50,68 Q61,64 65,67",
      "M50,68 Q39,64 35,67",
      "M50,43 Q61,38 65,41",
      "M50,43 Q39,38 35,41",
    ],
  },

  /* ── 4: Windswept / asymmetric oak (leaf caught mid-tumble) ─────────────── */
  {
    body: [
      "M48,126",
      // right side (shifted right = windswept look)
      "C50,118 56,114 60,108",
      "C63,103 65,99 64,95",
      "C63,91 57,89 54,87",
      "C51,85 65,79 70,72",
      "C73,68 72,64 68,61",
      "C64,58 54,58 51,56",
      "C48,54 64,46 70,37",
      "C73,32 70,26 64,24",
      "C59,22 52,25 50,27",
      // left side
      "C48,25 43,23 39,26",
      "C33,30 32,37 36,44",
      "C40,51 52,54 50,56",
      "C47,58 37,59 33,63",
      "C29,67 29,72 32,77",
      "C38,85 50,86 47,89",
      "C44,92 39,95 38,99",
      "C37,103 40,108 43,113",
      "C45,118 47,122 48,126 Z",
    ].join(" "),
    veins: [
      "M49,124 L50,26",
      "M50,92 Q57,89 63,92",
      "M50,92 Q43,89 39,92",
      "M50,66 Q62,62 68,64",
      "M50,66 Q38,62 34,65",
      "M50,42 Q61,37 68,39",
      "M50,42 Q40,37 37,40",
    ],
  },

  /* ── 5: Narrow elongated leaf (the thin lance-type in the PNGs) ─────────── */
  {
    body: [
      "M50,124",
      "C52,116 55,108 55,96",
      "C55,84 53,72 52,60",
      "C51,50 54,40 55,28",
      "C56,18 54,10 50,8",
      "C46,10 44,18 45,28",
      "C46,40 49,50 48,60",
      "C47,72 45,84 45,96",
      "C45,108 48,116 50,124 Z",
    ].join(" "),
    veins: [
      "M50,122 L50,10",
      "M50,80 Q54,76 55,72",
      "M50,80 Q46,76 45,72",
      "M50,50 Q54,44 55,40",
      "M50,50 Q46,44 45,40",
    ],
  },
];

/* ── Colour palette — traced from the reference PNG illustrations ──────────
   Warm amber / russet / golden-brown tones; no reds, no greens.            */
const COLOURS = [
  "#C8901A",   // warm golden amber   (light leaves, common)
  "#B87818",   // mid amber
  "#A86218",   // deeper amber
  "#906018",   // warm brown-amber
  "#8A4E14",   // russet
  "#7A3E10",   // dark russet
  "#C4A030",   // bright gold         (the very pale golden leaves)
  "#D4A828",   // light ochre-gold
  "#6B3010",   // very dark brown     (the darkest leaves in ref)
];

/* ── Build one SVG leaf element ───────────────────────────────────────────── */
function buildLeaf(size: number): SVGSVGElement {
  const ns    = "http://www.w3.org/2000/svg";
  const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  const fill  = COLOURS[Math.floor(Math.random() * COLOURS.length)];

  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 100 130");
  svg.setAttribute("xmlns", ns);
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = `
    position: absolute;
    pointer-events: none;
    overflow: visible;
    width: ${size}px;
    height: ${size * 1.3}px;
    top: -100px;
    left: 0;
    opacity: 0;
    filter: drop-shadow(1px 2px 4px rgba(30,16,4,0.20));
  `;

  /* Body fill */
  const body = document.createElementNS(ns, "path");
  body.setAttribute("d", shape.body);
  body.setAttribute("fill", fill);
  body.setAttribute("fill-opacity", "0.92");

  /* Slightly darker edge outline for depth */
  const edge = document.createElementNS(ns, "path");
  edge.setAttribute("d", shape.body);
  edge.setAttribute("fill", "none");
  edge.setAttribute("stroke", "rgba(30,12,2,0.18)");
  edge.setAttribute("stroke-width", "0.8");
  edge.setAttribute("stroke-linejoin", "round");

  svg.appendChild(body);
  svg.appendChild(edge);

  /* Veins */
  shape.veins.forEach((d, i) => {
    const v = document.createElementNS(ns, "path");
    v.setAttribute("d", d);
    v.setAttribute("fill", "none");
    // Midrib (i=0) is slightly more visible than laterals
    v.setAttribute("stroke", i === 0 ? "rgba(30,12,2,0.28)" : "rgba(30,12,2,0.16)");
    v.setAttribute("stroke-width", i === 0 ? "1.0" : "0.65");
    v.setAttribute("stroke-linecap", "round");
    svg.appendChild(v);
  });

  return svg;
}

/* ── Per-leaf animation state ─────────────────────────────────────────────── */
interface LeafAnim {
  el:        SVGSVGElement;
  fallTween: gsap.core.Tween;
  swayTween: gsap.core.Tween;
  rotTween:  gsap.core.Tween;
}

/* ── Props ────────────────────────────────────────────────────────────────── */
interface FallingLeavesProps {
  count?:   number;
  /** When true the container is position:fixed so leaves fall across all sections */
  isFixed?: boolean;
  /** Min/max leaf size in px */
  minSize?: number;
  maxSize?: number;
  /** zIndex for the container */
  zIndex?:  number;
}

/* ── Component ────────────────────────────────────────────────────────────── */
export function FallingLeaves({
  count   = 18,
  isFixed = false,
  minSize = 20,
  maxSize = 52,
  zIndex  = 15,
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
      const size = minSize + Math.random() * (maxSize - minSize);
      const leaf = buildLeaf(size);

      leaf.style.left = `${-5 + Math.random() * 110}%`;
      container.appendChild(leaf);

      const containerH = isFixed
        ? window.innerHeight
        : (container.clientHeight || window.innerHeight);

      const fallDur  = 9 + Math.random() * 12;       // 9–21 s
      const swayAmt  = 55 + Math.random() * 95;      // ±55–150 px
      const swayDur  = 2.2 + Math.random() * 3.4;    // 2.2–5.6 s half-swing
      const swayDir  = Math.random() > 0.5 ? 1 : -1;
      const startRot = (Math.random() - 0.5) * 50;   // −25° → +25°
      const maxRot   = startRot + swayAmt * 0.28 * swayDir;

      gsap.set(leaf, {
        opacity:         0,
        y:               0,
        x:               0,
        rotation:        startRot,
        transformOrigin: "50% 50%",
      });

      /* Respawn after reaching bottom */
      const respawn = () => {
        gsap.set(leaf, {
          y:        0,
          x:        0,
          opacity:  0,
          left:     `${-5 + Math.random() * 110}%`,
          rotation: (Math.random() - 0.5) * 50,
        });
        const delay = Math.random() * 5;
        gsap.to(leaf, { opacity: 0.92, duration: 1.2, ease: "power1.out", delay });
        gsap.to(leaf, {
          y:        containerH + 110,
          duration: 9 + Math.random() * 12,
          delay,
          ease:     "none",
          onComplete: respawn,
        });
      };

      /* ── Y: constant-velocity fall ───────────────────────────────────── */
      const fallTween = gsap.to(leaf, {
        y:        containerH + 110,
        duration: fallDur,
        delay:    initDelay,
        ease:     "none",
        onStart:  () => { gsap.to(leaf, { opacity: 0.92, duration: 1.4, ease: "power1.out" }); },
        onComplete: respawn,
      });

      /* ── X: sinusoidal sway — independent of Y ───────────────────────── */
      const swayTween = gsap.to(leaf, {
        x:        `+=${swayAmt * swayDir}`,
        ease:     "sine.inOut",
        yoyo:     true,
        repeat:   -1,
        duration: swayDur,
        delay:    initDelay,
      });

      /* ── Rotation tracks sway (leaf tilts into motion) ───────────────── */
      const rotTween = gsap.to(leaf, {
        rotation: maxRot,
        ease:     "sine.inOut",
        yoyo:     true,
        repeat:   -1,
        duration: swayDur,
        delay:    initDelay,
      });

      anims.push({ el: leaf, fallTween, swayTween, rotTween });
    };

    /* Stagger initial spawns across a ~18 s window */
    for (let i = 0; i < count; i++) {
      spawnLeaf(i * 0.6 + Math.random() * 3);
    }

    return () => {
      anims.forEach(({ el }) => {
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
