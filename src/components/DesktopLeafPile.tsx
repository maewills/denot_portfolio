"use client";

/* ── Desktop leaf pile ────────────────────────────────────────────────────
   Rendered in page.tsx OUTSIDE of BeforeAfterSlider so it lives in the
   root stacking context (z:20) instead of inside the section's stacking
   context (z:1). This lets it paint above the slider's draggable layers
   while still straddling the section boundary.
   ──────────────────────────────────────────────────────────────────────── */

const DESKTOP_PILES = [
  { src: "/pile of leaves 3.png", left: "-4%",  w: "44%", flip: false, op: 0.90, bottom: 0 },
  { src: "/pile of leaves 3.png", left: "14%",  w: "40%", flip: true,  op: 0.87, bottom: 4 },
  { src: "/pile of leaves 1.png", left: "30%",  w: "34%", flip: false, op: 0.83, bottom: 9 },
  { src: "/pile of leaves 3.png", left: "46%",  w: "36%", flip: true,  op: 0.80, bottom: 13 },
  { src: "/pile of leaves 3.png", left: "60%",  w: "34%", flip: false, op: 0.83, bottom: 9 },
  { src: "/pile of leaves 2.png", left: "74%",  w: "38%", flip: true,  op: 0.87, bottom: 4 },
  { src: "/pile of leaves 3.png", left: "90%",  w: "44%", flip: false, op: 0.90, bottom: 0 },
  { src: "/pile of leaves 3.png", left: "106%", w: "20%", flip: true,  op: 0.88, bottom: 2 },
] as const;

const SCATTERED_LEAVES = [
  { src: "/leaf 1.png",  left: "5%",  bottom: 115, rot:  35, size: 40 },
  { src: "/leaf 7.png",  left: "22%", bottom: 95,  rot:  78, size: 36 },
  { src: "/leaf 4.png",  left: "40%", bottom: 78,  rot: -23, size: 40 },
  { src: "/leaf 9.png",  left: "57%", bottom: 65,  rot: 134, size: 34 },
  { src: "/leaf 6.png",  left: "74%", bottom: 90,  rot:  45, size: 38 },
  { src: "/leaf 11.png", left: "90%", bottom: 112, rot: -67, size: 36 },
] as const;

export function DesktopLeafPile() {
  return (
    <div
      aria-hidden="true"
      style={{
        position:      "absolute",
        bottom:        0,
        left:          0,
        right:         0,
        height:        160,
        pointerEvents: "none",
        zIndex:        20,
        overflow:      "visible",
      }}
    >
      {/* Hand-drawn ground line */}
      <svg
        viewBox="0 0 1000 24"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ position: "absolute", bottom: 10, left: 0, width: "100%", height: 24, pointerEvents: "none", zIndex: 0 }}
      >
        <path d="M-5,14 C35,10 75,17 115,13 C155,10 195,16 235,12 C275,9 315,16 355,13 C395,10 435,16 475,12 C515,9 555,16 595,13 C635,10 675,15 715,12 C755,9 795,16 835,13 C875,10 915,15 955,12 C975,11 990,14 1005,13" stroke="rgba(205,133,63,0.6)" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-5,13 C35,9 75,16 115,12 C155,9 195,15 235,11 C275,8 315,15 355,12 C395,9 435,15 475,11 C515,8 555,15 595,12 C635,9 675,14 715,11 C755,8 795,15 835,12 C875,9 915,14 955,11 C975,10 990,13 1005,12" stroke="rgba(222,184,135,0.7)" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      {/* Pile images */}
      {DESKTOP_PILES.map((pile, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`desktop-pile-${i}`}
          src={pile.src}
          alt=""
          style={{
            position:  "absolute",
            bottom:    pile.bottom,
            left:      pile.left,
            width:     pile.w,
            height:    "auto",
            opacity:   pile.op * 0.65,
            transform: pile.flip ? "scaleX(-1)" : undefined,
            filter:    "blur(0.3px) contrast(1.05) saturate(1.1)",
            zIndex:    2 + (i % 2),
          }}
        />
      ))}

      {/* Scattered leaves */}
      {SCATTERED_LEAVES.map((leaf, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`desktop-leaf-${i}`}
          src={leaf.src}
          alt=""
          style={{
            position:  "absolute",
            left:      leaf.left,
            bottom:    leaf.bottom,
            width:     leaf.size,
            height:    leaf.size,
            objectFit: "contain",
            transform: `rotate(${leaf.rot}deg)`,
            filter:    "blur(0.3px) contrast(1.05) saturate(1.1)",
            opacity:   0.88 * 0.65,
            zIndex:    3,
          }}
        />
      ))}
    </div>
  );
}
