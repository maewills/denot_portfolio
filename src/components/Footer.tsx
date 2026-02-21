/* ── Footer ─────────────────────────────────────────────────────────────────
   Leaf pile lives at the very bottom of the page.  The two pile PNGs serve
   as the permanent ground layer that the falling leaves appear to collect on.

   Layout (bottom → up):
     • pile-of-leaves-2  — wide flat spread, 110 % footer width, ground level
     • pile-of-leaves-1  — tall mound accent, right side
     • pile-of-leaves-1  — mirrored smaller mound, left side
     • 10 scattered individual leaves at randomised angles & positions
     • footer text content, elevated above the pile via z-index
   ─────────────────────────────────────────────────────────────────────────── */

/* Individual leaves strewn across the top of the pile */
const SCATTERED: {
  src: string;
  left?: string;
  right?: string;
  bottom: number;
  rot: number;
  size: number;
  opacity?: number;
}[] = [
  { src: "/leaf 2.png",  left:  "2%",   bottom: 72,  rot: -65,  size: 58  },
  { src: "/leaf 7.png",  left:  "11%",  bottom: 48,  rot:  148, size: 42  },
  { src: "/leaf 4.png",  left:  "22%",  bottom: 78,  rot: -28,  size: 64  },
  { src: "/leaf 9.png",  left:  "34%",  bottom: 52,  rot:  88,  size: 36  },
  { src: "/leaf 14.png", left:  "46%",  bottom: 66,  rot: -112, size: 50  },
  { src: "/leaf 6.png",  left:  "58%",  bottom: 48,  rot:  52,  size: 54  },
  { src: "/leaf 11.png", left:  "70%",  bottom: 75,  rot: -78,  size: 40  },
  { src: "/leaf 3.png",  left:  "80%",  bottom: 54,  rot:  35,  size: 60  },
  { src: "/leaf 8.png",  left:  "90%",  bottom: 68,  rot: -138, size: 45  },
  { src: "/leaf 12.png", left:  "50%",  bottom: 88,  rot:  170, size: 38, opacity: 0.7 },
];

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
        paddingBottom: 130,   /* room for the leaf pile */
      }}
    >

      {/* ── Leaf pile — ground level ─────────────────────────────────────── */}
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

        {/* Wide flat ground pile — bleeds 5 % beyond each edge for seamless fill */}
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

        {/* Tall mound — right third */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/pile of leaves 1.png"
          alt=""
          style={{
            position:     "absolute",
            bottom:       0,
            right:        "6%",
            width:        210,
            height:       "auto",
            mixBlendMode: "multiply",
            opacity:      0.90,
          }}
        />

        {/* Mirrored smaller mound — left side */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/pile of leaves 1.png"
          alt=""
          style={{
            position:     "absolute",
            bottom:       0,
            left:         "4%",
            width:        160,
            height:       "auto",
            mixBlendMode: "multiply",
            opacity:      0.78,
            transform:    "scaleX(-1)",   /* mirror for variety */
          }}
        />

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
              right:        leaf.right,
              bottom:       leaf.bottom,
              width:        leaf.size,
              height:       leaf.size,
              objectFit:    "contain",
              transform:    `rotate(${leaf.rot}deg)`,
              mixBlendMode: "multiply",
              opacity:      leaf.opacity ?? 0.88,
            }}
          />
        ))}
      </div>

      {/* ── Footer text content — above the pile ────────────────────────── */}
      <div
        className="max-w-6xl mx-auto px-6 lg:px-16"
        style={{ position: "relative", zIndex: 1 }}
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
            {/* Pumpkin dot */}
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
