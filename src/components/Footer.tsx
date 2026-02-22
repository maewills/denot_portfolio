/* ── Footer ─────────────────────────────────────────────────────────────────
   Visual structure (bottom → up):
     • pile of leaves 2   — wide flat spread, 110 % footer width, ground level
     • pile of leaves 1   — compact mound tiled 8× across full width
     • 10 scattered individual leaves at unique angles
     • hand-drawn SVG ground line  — visual "floor" separator
     • footer text content, z-indexed above the pile
   No padding below the pile — it sits flush at the very bottom of the page.
   ─────────────────────────────────────────────────────────────────────────── */

/* ── Pile instances ───────────────────────────────────────────────────────────
   Two pile-2 halves flank the centred base, then 12 pile-1 mounds are tiled
   every ~9 % so there is zero gap across the full footer width.
   ─────────────────────────────────────────────────────────────────────────── */

/* Extra pile-2 half-sections that fill the left and right thirds */
const PILE2_EXTRAS = [
  { left: "-10%", w: "68%", flip: false, op: 0.85 },  // left — wider for edge bulk
  { left:  "42%", w: "68%", flip: true,  op: 0.80 },  // right — wider for edge bulk
] as const;

/* 12 compact mounds — dramatically higher at edges, very low at center */
const MOUNDS = [
  { left:  "-8%", w: "26%", flip: false, op: 1.0 },   // left edge — tallest
  { left:   "2%", w: "22%", flip: true,  op: 0.95 },
  { left:  "12%", w: "18%", flip: false, op: 0.90 },
  { left:  "22%", w: "14%", flip: true,  op: 0.85 },
  { left:  "32%", w: "10%", flip: false, op: 0.80 },  // center-left — very low
  { left:  "42%", w: "8%",  flip: true,  op: 0.78 },   // center — lowest
  { left:  "52%", w: "8%",  flip: false, op: 0.78 },  // center — lowest
  { left:  "62%", w: "10%", flip: true,  op: 0.80 },   // center-right — very low
  { left:  "72%", w: "14%", flip: false, op: 0.85 },
  { left:  "82%", w: "18%", flip: true,  op: 0.90 },
  { left:  "92%", w: "22%", flip: false, op: 0.95 },
  { left: "102%", w: "26%", flip: true,  op: 1.0 },   // right edge — tallest
] as const;

/* Individual leaves — consistent sizes, no dramatic scaling */
const SCATTERED = [
  { src: "/leaf 2.png",  left: "3%",  bottom: 95,  rot: -65,  size: 45 },
  { src: "/leaf 7.png",  left: "13%", bottom: 70,  rot:  148, size: 42 },
  { src: "/leaf 4.png",  left: "23%", bottom: 102, rot: -28, size: 48 },
  { src: "/leaf 9.png",  left: "35%", bottom: 74,  rot:  88,  size: 38 },
  { src: "/leaf 14.png", left: "47%", bottom: 88, rot: -112, size: 40 },
  { src: "/leaf 6.png",  left: "59%", bottom: 70,  rot:  52,  size: 44 },
  { src: "/leaf 11.png", left: "71%", bottom: 98, rot: -78, size: 39 },
  { src: "/leaf 3.png",  left: "81%", bottom: 76,  rot:  35,  size: 46 },
  { src: "/leaf 8.png",  left: "91%", bottom: 90,  rot: -138, size: 41 },
  { src: "/leaf 12.png", left: "50%", bottom: 114, rot:  170, size: 37 },
] as const;

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="pt-12"
      style={{
        borderTop:     "1px solid var(--color-rule)",
        background:    "linear-gradient(180deg, var(--color-paper) 0%, var(--color-paper-dark) 100%)",
        position:      "relative",
        overflow:      "hidden",
        paddingBottom: 0,   /* pile is flush at page bottom — no space underneath */
      }}
    >

      {/* ── Full-width leaf pile — ground level ──────────────────────────── */}
      <div
        aria-hidden="true"
        style={{
          position:      "absolute",
          bottom:        0,
          left:          0,
          right:         0,
          pointerEvents: "none",
          zIndex:        0,
        }}
      >
        {/* ── Hand-drawn ground line — sits BEHIND all leaves ──────────────
             Placed first in DOM so all leaf images render on top of it.
             Positioned very low (bottom: 20) so it's clearly behind all pile elements.
             ──────────────────────────────────────────────────────────────── */}
        <svg
          viewBox="0 0 1000 24"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position:      "absolute",
            bottom:        20,
            left:          0,
            width:         "100%",
            height:        24,
            pointerEvents: "none",
            zIndex:        0,  // ensure it's behind all leaf elements
          }}
        >
          <path
            d="M-5,14 C35,10 75,17 115,13 C155,10 195,16 235,12
               C275,9 315,16 355,13 C395,10 435,16 475,12
               C515,9 555,16 595,13 C635,10 675,15 715,12
               C755,9 795,16 835,13 C875,10 915,15 955,12
               C975,11 990,14 1005,13"
            stroke="rgba(55,22,4,0.18)"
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
            stroke="rgba(85,42,10,0.58)"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* ── Layer 1: wide flat base — centred, 110 % width ───────────────── */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/pile of leaves 2.png"
          alt=""
          style={{
            display:      "block",
            position:     "absolute",
            bottom:       0,
            left:         "50%",
            transform:    "translateX(-50%)",
            width:        "110%",
            height:       "auto",
            mixBlendMode: "multiply",
            opacity:      0.95,
          }}
        />

        {/* ── Layer 2: two pile-2 half-sections — left & right fills ──────── */}
        {PILE2_EXTRAS.map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`p2x-${i}`}
            src="/pile of leaves 2.png"
            alt=""
            style={{
              position:     "absolute",
              bottom:       0,
              left:         p.left,
              width:        p.w,
              height:       "auto",
              mixBlendMode: "multiply",
              opacity:      p.op,
              transform:    p.flip ? "scaleX(-1)" : undefined,
            }}
          />
        ))}

        {/* ── Layer 3: 12 compact mounds, one every ~9 % for zero gaps ─────── */}
        {MOUNDS.map((m, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src="/pile of leaves 1.png"
            alt=""
            style={{
              position:     "absolute",
              bottom:       0,
              left:         m.left,
              width:        m.w,
              height:       "auto",
              mixBlendMode: "multiply",
              opacity:      m.op,
              transform:    m.flip ? "scaleX(-1)" : undefined,
            }}
          />
        ))}

        {/* Scattered individual leaves resting on top of the pile */}
        {SCATTERED.map((leaf, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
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
              mixBlendMode: "multiply",
              opacity:      0.88,
            }}
          />
        ))}
      </div>

      {/* ── Footer text — elevated above the pile ────────────────────────── */}
      <div
        className="max-w-6xl mx-auto px-6 lg:px-16"
        style={{
          position:      "relative",
          zIndex:        2,
          paddingBottom: 140,   /* clears the pile area below */
        }}
      >
        {/* Ornament rule */}
        <div className="ornament-line mb-8" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
          <p
            className="text-xs"
            style={{ color: "var(--color-mist)", fontFamily: "var(--font-sans)" }}
          >
            © {year} Elias Vann. Made with intention.
          </p>

          {/* Sigil */}
          <div
            className="flex items-center gap-4"
            style={{ color: "var(--color-mist)" }}
          >
            <div className="w-12 h-px" style={{ background: "linear-gradient(90deg, transparent, var(--color-rule))" }} />
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: "var(--color-pumpkin)", opacity: 0.6 }}
            />
            <span
              className="font-display italic text-base"
              style={{
                fontFamily:    "var(--font-display)",
                letterSpacing: "0.06em",
                color:         "var(--color-mist)",
              }}
            >
              EV
            </span>
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: "var(--color-pumpkin)", opacity: 0.6 }}
            />
            <div className="w-12 h-px" style={{ background: "linear-gradient(90deg, var(--color-rule), transparent)" }} />
          </div>

          <p
            className="text-xs"
            style={{ color: "var(--color-mist)", fontFamily: "var(--font-sans)" }}
          >
            Built with Next.js · Portland, OR
          </p>
        </div>

        {/* Bottom GSAP credit */}
        <div className="mt-6 flex justify-center">
          <p
            className="text-xs"
            style={{ color: "var(--color-rule)", fontFamily: "var(--font-sans)", letterSpacing: "0.1em" }}
          >
            Animated with GSAP · Three.js · Lenis
          </p>
        </div>
      </div>
    </footer>
  );
}
