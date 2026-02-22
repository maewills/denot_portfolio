/* ── Footer ─────────────────────────────────────────────────────────────────
   Visual structure (bottom → up):
     • pile of leaves 2   — wide flat spread, 110 % footer width, ground level
     • pile of leaves 1   — compact mound tiled 8× across full width
     • 10 scattered individual leaves at unique angles
     • hand-drawn SVG ground line  — visual "floor" separator
     • footer text content, z-indexed above the pile
   No padding below the pile — it sits flush at the very bottom of the page.
   ─────────────────────────────────────────────────────────────────────────── */

/* Eight compact mounds tiled edge-to-edge across the footer width */
const MOUNDS = [
  { left: "-3%",  w: "21%", flip: false, op: 0.88 },
  { left: "11%",  w: "18%", flip: true,  op: 0.82 },
  { left: "25%",  w: "20%", flip: false, op: 0.86 },
  { left: "39%",  w: "17%", flip: true,  op: 0.80 },
  { left: "52%",  w: "19%", flip: false, op: 0.84 },
  { left: "65%",  w: "18%", flip: true,  op: 0.81 },
  { left: "78%",  w: "20%", flip: false, op: 0.87 },
  { left: "90%",  w: "18%", flip: true,  op: 0.83 },
] as const;

/* Ten individual leaves strewn across the pile surface */
const SCATTERED = [
  { src: "/leaf 2.png",  left: "3%",  bottom: 92,  rot: -65,  size: 55 },
  { src: "/leaf 7.png",  left: "13%", bottom: 68,  rot:  148, size: 40 },
  { src: "/leaf 4.png",  left: "23%", bottom: 98,  rot: -28,  size: 62 },
  { src: "/leaf 9.png",  left: "35%", bottom: 72,  rot:  88,  size: 34 },
  { src: "/leaf 14.png", left: "47%", bottom: 86,  rot: -112, size: 48 },
  { src: "/leaf 6.png",  left: "59%", bottom: 68,  rot:  52,  size: 52 },
  { src: "/leaf 11.png", left: "71%", bottom: 95,  rot: -78,  size: 38 },
  { src: "/leaf 3.png",  left: "81%", bottom: 74,  rot:  35,  size: 58 },
  { src: "/leaf 8.png",  left: "91%", bottom: 88,  rot: -138, size: 43 },
  { src: "/leaf 12.png", left: "50%", bottom: 110, rot:  170, size: 36 },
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
        {/* Wide flat ground spread — bleeds 5 % past each edge */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/pile of leaves 2.png"
          alt=""
          style={{
            display:         "block",
            position:        "absolute",
            bottom:          0,
            left:            "50%",
            transform:       "translateX(-50%)",
            width:           "110%",
            height:          "auto",
            mixBlendMode:    "multiply",
            opacity:         0.95,
          }}
        />

        {/* Compact mounds tiled edge-to-edge for full floor coverage */}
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

      {/* ── Hand-drawn ground line — visual floor indicator ──────────────── */}
      <svg
        viewBox="0 0 1000 18"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          position:      "absolute",
          bottom:        125,
          left:          0,
          width:         "100%",
          height:        18,
          pointerEvents: "none",
          zIndex:        1,
        }}
      >
        {/* Slightly wobbly, organic ground line */}
        <path
          d="M-5,11 C35,7 75,14 115,10 C155,7 195,13 235,9
             C275,6 315,13 355,10 C395,7 435,13 475,9
             C515,6 555,13 595,10 C635,7 675,12 715,9
             C755,6 795,13 835,10 C875,7 915,12 955,9
             C975,8 990,11 1005,10"
          stroke="rgba(90,48,14,0.30)"
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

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
