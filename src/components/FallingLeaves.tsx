"use client";

/**
 * FallingLeaves — 6 distinct SVG leaf shapes, pendulum-sway physics.
 *
 * Behaviour:
 *   0–4 s  — leaves spawn and drift down with sinusoidal sway.
 *   4 s    — every leaf transitions into a clumpy pile at the page bottom.
 *            No more respawning after that point.
 *
 * Shapes (all viewBox 0 0 100 130):
 *   1 — Classic English oak   (symmetric, 4 lobe-pairs)
 *   2 — Broad/flat oak        (wider lobes, shorter)
 *   3 — Windswept oak         (asymmetric, tilt-heavy)
 *   4 — Simple ovate leaf     (non-oak, smooth edge, spear tip)
 *   5 — Thin grass wisp       (narrow reed / lance)
 *   6 — Small teardrop seed   (tiny compact oval)
 */

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/* ── Leaf shape library ───────────────────────────────────────────────────── */

interface LeafShape {
  body:  string;
  veins: string[];
}

const SHAPES: LeafShape[] = [

  /* ── 1: Classic English oak — 4 rounded lobe-pairs, deep sinuses ──────────
        The dominant shape in all reference PNGs; broad at mid-leaf.          */
  {
    body: [
      "M50,126",
      // right side up
      "C51,120 56,115 58,110",
      "C61,105 64,101 62,97",   // R lobe 1 tip
      "C60,93 53,91 51,88",     // deep sinus
      "C49,85 63,79 70,71",     // R lobe 2
      "C73,66 72,61 67,58",     // R lobe 2 tip
      "C62,55 53,56 51,53",     // deep sinus
      "C49,50 65,41 72,31",     // R lobe 3 (widest)
      "C75,25 72,18 65,16",     // R lobe 3 tip
      "C59,14 52,18 50,21",     // sinus near apex
      // left side down
      "C48,18 41,14 35,16",
      "C28,18 25,25 28,31",     // L lobe 3
      "C35,41 51,50 49,53",
      "C47,56 38,55 33,58",     // L lobe 2 tip
      "C28,61 27,66 30,71",
      "C37,79 51,85 49,88",     // deep sinus
      "C47,91 40,93 38,97",     // L lobe 1 tip
      "C36,101 39,105 42,110",
      "C44,115 49,120 50,126 Z",
    ].join(" "),
    veins: [
      "M50,124 L50,19",
      "M50,95 Q57,92 62,95",
      "M50,95 Q43,92 38,95",
      "M50,67 Q62,62 68,65",
      "M50,67 Q38,62 32,65",
      "M50,36 Q61,28 66,28",
      "M50,36 Q39,28 34,28",
    ],
  },

  /* ── 2: Broad/flat oak — wider lobes, stockier silhouette ─────────────────
        The large foreground leaves in leaves 2.png / leaves 4.png            */
  {
    body: [
      "M50,126",
      "C52,117 57,110 60,103",
      "C64,96 67,90 65,85",     // R lobe 1
      "C63,80 54,79 51,76",
      "C48,73 66,64 76,54",     // R lobe 2
      "C80,49 79,43 73,40",
      "C67,37 56,40 52,37",
      "C48,34 64,22 72,10",     // R lobe 3
      "C75,5  72,-2 64,-3",
      "C57,-4 51,2  50,6",
      "C49,2  43,-4 36,-3",
      "C28,-2 25,5  28,10",     // L lobe 3
      "C36,22 52,34 48,37",
      "C44,40 33,37 27,40",
      "C21,43 20,49 24,54",     // L lobe 2
      "C34,64 52,73 49,76",
      "C46,79 37,80 35,85",     // L lobe 1
      "C33,90 36,96 40,103",
      "C43,110 48,117 50,126 Z",
    ].join(" "),
    veins: [
      "M50,124 L50,5",
      "M50,83 Q58,78 64,82",
      "M50,83 Q42,78 36,82",
      "M50,52 Q65,45 74,47",
      "M50,52 Q35,45 26,47",
      "M50,18 Q60,9  65,8",
      "M50,18 Q40,9  35,8",
    ],
  },

  /* ── 3: Windswept asymmetric oak — leaf caught mid-tumble ─────────────────
        Appears throughout leaves 3.png / leaves 4.png tilted right.          */
  {
    body: [
      "M48,126",
      "C50,119 56,113 60,107",
      "C64,101 66,95  64,91",   // R lobe 1
      "C62,87 54,86  52,83",
      "C50,80 65,73  72,64",    // R lobe 2
      "C76,59 75,53  69,50",
      "C63,47 53,49  50,46",
      "C47,43 64,34  71,22",    // R lobe 3
      "C75,16 72,9   64,7",
      "C58,5  50,10  48,14",
      "C46,10 41,6   36,8",
      "C29,11 27,19  31,27",    // L lobe 3
      "C37,38 50,43  48,46",
      "C45,49 35,48  30,51",
      "C24,54 22,60  26,66",    // L lobe 2
      "C34,75 50,81  47,84",
      "C44,87 38,89  36,93",    // L lobe 1
      "C34,97 37,103 40,109",
      "C43,115 46,121 48,126 Z",
    ].join(" "),
    veins: [
      "M49,124 L50,10",
      "M50,89 Q58,85 63,88",
      "M50,89 Q42,85 37,88",
      "M50,59 Q63,53 70,56",
      "M50,59 Q37,53 27,57",
      "M50,28 Q62,19 67,18",
      "M50,28 Q39,19 33,20",
    ],
  },

  /* ── 4: Simple ovate leaf — smooth edge, spear tip, gentle curves ─────────
        The rounder non-oak leaves visible in leaves 3.png mid-ground.        */
  {
    body: [
      "M50,118",
      "C53,110 57,100 59,88",
      "C61,78  60,68  62,57",   // slight right bulge
      "C64,47  62,36  58,26",
      "C55,18  52,10  50,6",
      "C48,10  45,18  42,26",
      "C38,36  36,47  38,57",   // slight left bulge
      "C40,68  39,78  41,88",
      "C43,100 47,110 50,118 Z",
    ].join(" "),
    veins: [
      "M50,116 L50,8",
      "M50,82 Q55,75 59,68",
      "M50,82 Q45,75 41,68",
      "M50,54 Q55,45 58,38",
      "M50,54 Q45,45 42,38",
      "M50,28 Q53,20 55,16",
      "M50,28 Q47,20 45,16",
    ],
  },

  /* ── 5: Thin grass wisp / reed ────────────────────────────────────────────
        The narrow lance-like slivers scattered through all reference PNGs.   */
  {
    body: [
      "M50,122",
      "C51,110 53,94  53,76",
      "C53,60  52,44  53,30",
      "C54,18  52,10  50,7",
      "C48,10  46,18  47,30",
      "C48,44  47,60  47,76",
      "C47,94  49,110 50,122 Z",
    ].join(" "),
    veins: [
      "M50,120 C50,80 50,40 50,9",
    ],
  },

  /* ── 6: Small teardrop / seed ─────────────────────────────────────────────
        Tiny oval forms — the small dots/seeds in leaves 2.png / leaves 5.png */
  {
    body: [
      "M50,112",
      "C53,104 58,92  58,78",
      "C58,64  54,50  52,38",
      "C51,28  50,18  50,12",
      "C50,18  49,28  48,38",
      "C46,50  42,64  42,78",
      "C42,92  47,104 50,112 Z",
    ].join(" "),
    veins: [
      "M50,110 L50,14",
    ],
  },
];

/* ── Colour palette ────────────────────────────────────────────────────────
   Warm amber / russet / golden-brown tones traced from the reference PNGs.  */
const COLOURS = [
  "#D4A820",  // bright gold
  "#C8901A",  // warm amber
  "#B87818",  // mid amber
  "#A86218",  // deeper amber
  "#9A6420",  // warm tawny
  "#906018",  // brown-amber
  "#8A4E14",  // russet
  "#7C3C10",  // dark russet
  "#6B3010",  // very dark brown
  "#C4A030",  // pale ochre-gold
];

/* ── Shape size hints — some shapes read better small ─────────────────────
   Multiplied against the randomly drawn base size.                          */
const SHAPE_SCALE = [1.0, 1.1, 1.0, 0.85, 0.70, 0.55];

/* ── Build one SVG leaf element ───────────────────────────────────────────── */
function buildLeaf(baseSize: number): { svg: SVGSVGElement; size: number } {
  const ns       = "http://www.w3.org/2000/svg";
  const shapeIdx = Math.floor(Math.random() * SHAPES.length);
  const shape    = SHAPES[shapeIdx];
  const fill     = COLOURS[Math.floor(Math.random() * COLOURS.length)];
  const size     = baseSize * SHAPE_SCALE[shapeIdx];

  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 100 130");
  svg.setAttribute("xmlns",   ns);
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = `
    position: absolute;
    pointer-events: none;
    overflow: visible;
    width: ${size}px;
    height: ${size * 1.3}px;
    top: -120px;
    left: 0;
    opacity: 0;
    filter: drop-shadow(1px 2px 5px rgba(30,16,4,0.22));
  `;

  /* Body fill */
  const body = document.createElementNS(ns, "path");
  body.setAttribute("d", shape.body);
  body.setAttribute("fill", fill);
  body.setAttribute("fill-opacity", "0.93");

  /* Slightly darker edge */
  const edge = document.createElementNS(ns, "path");
  edge.setAttribute("d", shape.body);
  edge.setAttribute("fill", "none");
  edge.setAttribute("stroke", "rgba(30,12,2,0.20)");
  edge.setAttribute("stroke-width", "0.8");
  edge.setAttribute("stroke-linejoin", "round");

  svg.appendChild(body);
  svg.appendChild(edge);

  /* Veins — midrib slightly bolder than laterals */
  shape.veins.forEach((d, i) => {
    const v = document.createElementNS(ns, "path");
    v.setAttribute("d", d);
    v.setAttribute("fill", "none");
    v.setAttribute("stroke", i === 0 ? "rgba(30,12,2,0.30)" : "rgba(30,12,2,0.17)");
    v.setAttribute("stroke-width",   i === 0 ? "1.1" : "0.65");
    v.setAttribute("stroke-linecap", "round");
    svg.appendChild(v);
  });

  return { svg, size };
}

/* ── Pile position generator ──────────────────────────────────────────────── */
interface PileSlot { absX: number; rot: number; yOffset: number }

function generatePilePositions(count: number, vw: number): PileSlot[] {
  /* 5 clump centres spread across the width with a little jitter */
  const numClumps    = 5;
  const margin       = vw * 0.06;
  const usableWidth  = vw - margin * 2;
  const clumpCentres = Array.from({ length: numClumps }, (_, i) =>
    margin + (usableWidth * i) / (numClumps - 1) + (Math.random() - 0.5) * usableWidth * 0.07
  );

  /* Shuffle so consecutive leaves don't all land in the same clump */
  const slots: PileSlot[] = Array.from({ length: count }, (_, i) => {
    const centre = clumpCentres[i % numClumps];
    return {
      absX:    centre + (Math.random() - 0.5) * 110,
      rot:     (Math.random() - 0.5) * 58,
      yOffset: 12 + Math.random() * 52,
    };
  });

  /* Light shuffle — spread variety within clumps */
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return slots;
}

/* ── Per-leaf record ──────────────────────────────────────────────────────── */
interface LeafRecord {
  el:         SVGSVGElement;
  size:       number;
  pileAbsX:   number;
  pileRot:    number;
  pileYOff:   number;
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
  count   = 18,
  isFixed = false,
  minSize = 18,
  maxSize = 58,
  zIndex  = 15,
}: FallingLeavesProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !containerRef.current) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const container  = containerRef.current;
    const containerH = isFixed ? window.innerHeight : (container.clientHeight || window.innerHeight);
    const containerW = container.clientWidth || window.innerWidth;

    const pileSlots = generatePilePositions(count, containerW);
    const records: LeafRecord[] = [];

    /* ── Spawn leaves — all staggered to finish within ~3.2 s ────────────── */
    for (let i = 0; i < count; i++) {
      const slot = pileSlots[i];

      /* Biased size distribution — more small leaves than large */
      const t        = Math.pow(Math.random(), 1.5);
      const { svg: leaf, size } = buildLeaf(minSize + t * (maxSize - minSize));

      leaf.style.left = `${-5 + Math.random() * 110}%`;
      container.appendChild(leaf);

      const initDelay = (i / count) * 3.0 + Math.random() * 0.35;
      const fallDur   = 7 + Math.random() * 9;
      const swayAmt   = 45 + Math.random() * 85;
      const swayDur   = 1.8 + Math.random() * 3.2;
      const swayDir   = Math.random() > 0.5 ? 1 : -1;
      const startRot  = (Math.random() - 0.5) * 60;
      const maxRot    = startRot + swayAmt * 0.30 * swayDir;

      gsap.set(leaf, {
        opacity:         0,
        y:               0,
        x:               0,
        rotation:        startRot,
        transformOrigin: "50% 50%",
      });

      /* Fall */
      gsap.to(leaf, {
        y:        containerH + 130,
        duration: fallDur,
        delay:    initDelay,
        ease:     "none",
        onStart:  () => { gsap.to(leaf, { opacity: 0.92, duration: 1.3, ease: "power1.out" }); },
      });

      /* Sway (X) */
      gsap.to(leaf, {
        x:        `+=${swayAmt * swayDir}`,
        ease:     "sine.inOut",
        yoyo:     true,
        repeat:   -1,
        duration: swayDur,
        delay:    initDelay,
      });

      /* Rotation tracks sway */
      gsap.to(leaf, {
        rotation: maxRot,
        ease:     "sine.inOut",
        yoyo:     true,
        repeat:   -1,
        duration: swayDur,
        delay:    initDelay,
      });

      records.push({ el: leaf, size, pileAbsX: slot.absX, pileRot: slot.rot, pileYOff: slot.yOffset });
    }

    /* ── Settle timer — fires 4 s after mount ────────────────────────────── */
    const settleTimer = gsap.delayedCall(4, () => {
      records.forEach(({ el, size, pileAbsX, pileRot, pileYOff }) => {
        gsap.killTweensOf(el);

        /* Convert pile absolute-x to a GSAP x-transform relative to leaf's left% */
        const leftPct   = parseFloat(el.style.left);
        const leafLeft  = (leftPct / 100) * containerW;
        const targetX   = pileAbsX - leafLeft;

        /* y-transform so leaf bottom sits yOff px above container bottom
           (top: -120px is the CSS baseline, so +120 offsets it)            */
        const leafH    = size * 1.3;
        const targetY  = containerH - pileYOff - leafH + 120;

        gsap.to(el, {
          x:        targetX,
          y:        targetY,
          rotation: pileRot,
          opacity:  0.88,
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
