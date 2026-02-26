"use client";

/* ── Footer ─────────────────────────────────────────────────────────────────
   U-shaped leaf pile design using PNG assets:
     • Hand-drawn ground line behind all leaves
     • Pile PNGs arranged naturally: overlapping, varied positions, both pile types
     • Individual scattered leaves for detail
     • Footer text elevated above the pile
   ─────────────────────────────────────────────────────────────────────────── */

/* Pile PNGs arranged naturally — overlapping, varied positions, all three pile types */
const PILE_ARRANGEMENT = [
  // Left edge - big pile moved all the way to left
  { src: "/pile of leaves 3.png", left: "-35%", w: "57%", flip: false, op: 0.90, bottom: 0 },
  { src: "/pile of leaves 3.png", left: "-25%", w: "51%", flip: true, op: 0.92, bottom: 2 },
  { src: "/pile of leaves 3.png", left: "-15%", w: "46%", flip: false, op: 0.88, bottom: 5 },
  { src: "/pile of leaves 1.png", left: "5%", w: "30%", flip: true, op: 0.85, bottom: 8 },
  
  // Center-left - mostly pile-3 with flips
  { src: "/pile of leaves 3.png", left: "18%", w: "38%", flip: true, op: 0.82, bottom: 12 },
  { src: "/pile of leaves 3.png", left: "28%", w: "32%", flip: false, op: 0.78, bottom: 15 },
  { src: "/pile of leaves 1.png", left: "38%", w: "18%", flip: true, op: 0.75, bottom: 18 },
  { src: "/pile of leaves 3.png", left: "45%", w: "27%", flip: true, op: 0.70, bottom: 25 },
  { src: "/pile of leaves 3.png", left: "52%", w: "30%", flip: false, op: 0.72, bottom: 20 },
  { src: "/pile of leaves 3.png", left: "60%", w: "24%", flip: true, op: 0.68, bottom: 22 },
  { src: "/pile of leaves 3.png", left: "68%", w: "32%", flip: false, op: 0.74, bottom: 15 },
  
  // Right edge - more pile-3 with flips
  { src: "/pile of leaves 3.png", left: "75%", w: "38%", flip: true, op: 0.81, bottom: 4 },
  { src: "/pile of leaves 1.png", left: "85%", w: "32%", flip: false, op: 0.84, bottom: 2 },
  { src: "/pile of leaves 3.png", left: "92%", w: "49%", flip: true, op: 0.86, bottom: 0 },
  { src: "/pile of leaves 3.png", left: "100%", w: "43%", flip: false, op: 0.88, bottom: 3 },
  { src: "/pile of leaves 3.png", left: "108%", w: "46%", flip: true, op: 0.91, bottom: 5 },
  { src: "/pile of leaves 2.png", left: "118%", w: "47%", flip: true, op: 0.87, bottom: 2 },
  { src: "/pile of leaves 1.png", left: "125%", w: "22%", flip: false, op: 0.85, bottom: 3 },  // cut in half, peak flush with edge
] as const;

/* Individual scattered leaves for added detail */
const SCATTERED_LEAVES = [
  { src: "/leaf 1.png", left: "-8%", bottom: 150, rot:  35, size: 45 },
  { src: "/leaf 2.png", left: "-5%", bottom: 135, rot: -45, size: 42 },
  { src: "/leaf 7.png", left: "12%", bottom: 115, rot:  78,  size: 40 },
  { src: "/leaf 4.png", left: "28%", bottom: 85, rot: -23, size: 44 },
  { src: "/leaf 9.png", left: "45%", bottom: 65, rot:  134, size: 38 },
  { src: "/leaf 14.png", left: "62%", bottom: 80, rot: -89, size: 41 },
  { src: "/leaf 6.png", left: "78%", bottom: 120, rot:  45, size: 43 },
  { src: "/leaf 11.png", left: "92%", bottom: 140, rot: -67, size: 39 },
  { src: "/leaf 3.png", left: "105%", bottom: 125, rot:  112, size: 42 },
] as const;

import { useState, useEffect } from "react";

export function Footer() {
  const [isMobile, setIsMobile] = useState(false);
  const year = new Date().getFullYear();

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <footer
      className=""
      style={{
        backgroundColor: "rgb(215, 192, 144)",
        paddingTop: "0rem",
        paddingBottom: "4rem",
        position: "relative",
        zIndex: 20,
        overflowX: "hidden",  // Prevent horizontal scroll from pile images (left >100%)
        overflowY: "visible", // Allow the pile to bleed upward over the section above
      }}
    >

      {/* ── Leaf pile container ───────────────────────────────────────────────── */}
      <div
        aria-hidden="true"
        style={{
          position:      "absolute",
          bottom:        0,
          left:          0,
          right:         0,
          pointerEvents: "none",
          zIndex:        25,  /* Above FallingLeaves (12) and footer text (20) */
          height:        isMobile ? "140px" : "180px",  /* Taller so pile bleeds upward */
        }}
      >
                {/* ── Darker tint background behind hand-drawn line ──────────────────────── */}
        <div
          style={{
            position:      "absolute",
            bottom:        8,  // positioned behind the hand-drawn line
            left:          "-10%",  // extend beyond edges
            right:         "-10%",
            height:        40,
            background:    "linear-gradient(180deg, rgba(139,69,19,0.15) 0%, rgba(101,67,33,0.25) 100%)",
            pointerEvents: "none",
            zIndex:        -1,  // behind the hand-drawn line
            filter:        "blur(4px)",  // softer edge effect
          }}
        />

        {/* ── Hand-drawn ground line — BEHIND all leaves ──────────────────────── */}
        <svg
          viewBox="0 0 1000 24"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position:      "absolute",
            bottom:        13,  // moved up 3px from 10
            left:          0,
            width:         "100%",
            height:        24,
            pointerEvents: "none",
            zIndex:        0,  // behind all pile elements
          }}
        >
          <path
            d="M-5,14 C35,10 75,17 115,13 C155,10 195,16 235,12
               C275,9 315,16 355,13 C395,10 435,16 475,12
               C515,9 555,16 595,13 C635,10 675,15 715,12
               C755,9 795,16 835,13 C875,10 915,15 955,12
               C975,11 990,14 1005,13"
            stroke="rgba(205,133,63,0.6)"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M-5,13 C35,9 75,16 115,12 C155,9 195,15 235,11
               C275,8 315,15 355,12 C395,9 435,15 475,11
               C515,8 555,15 595,12 C635,9 675,14 715,11
               C755,8 795,15 835,12 C875,9 915,14 955,11
               C975,10 990,13 1005,12"
            stroke="rgba(222,184,135,0.7)"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* ── Natural overlapping pile arrangement ─────────────────────────────── */}
        {PILE_ARRANGEMENT.map((pile, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`pile-${i}`}
            src={pile.src}
            alt=""
            style={{
              position:     "absolute",
              bottom:       pile.bottom,
              left:         pile.left,
              width:        pile.w,
              height:       "auto",
              filter:       "blur(0.3px) contrast(1.05) saturate(1.1)",
              opacity:      pile.op * 0.65, // Reduced opacity for faded effect
              transform:    pile.flip ? "scaleX(-1)" : undefined,
              zIndex:       2 + i % 2,  // slight z-index variation for depth
            }}
          />
        ))}

        {/* ── Individual scattered leaves for detail ─────────────────────────────── */}
        {SCATTERED_LEAVES.map((leaf, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`leaf-${i}`}
            src={leaf.src}
            alt=""
            style={{
              position:     "absolute",
              left:         leaf.left,
              bottom:       leaf.bottom,
              width:        leaf.size,
              height:       leaf.size,
              objectFit:    "contain",
              transform:    `rotate(${leaf.rot}deg)`,
              filter:       "blur(0.3px) contrast(1.05) saturate(1.1)",
              opacity:      0.88 * 0.65, // Reduced opacity for faded effect
              zIndex:       3,  // above pile PNGs
            }}
          />
        ))}
      </div>

      {/* ── Footer text — elevated above the pile ────────────────────────── */}
      <div
        className="max-w-6xl mx-auto px-6 lg:px-16"
        style={{
          position: "relative",
          paddingBottom: "0rem",
          backgroundColor: "rgb(215, 192, 144)",
          paddingTop: "0rem",
          zIndex: 20,
        }}
      >
        {/* Footer content moved to UnderLeafSection */}
      </div>
    </footer>
  );
}
