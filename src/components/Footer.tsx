/* ── Footer ─────────────────────────────────────────────────────────────────
   Simple leaf pile design:
     • Hand-drawn ground line behind all leaves
     • Individual leaves positioned to create higher edges, lower center
     • Consistent leaf sizes throughout
     • Footer text elevated above the pile
   ─────────────────────────────────────────────────────────────────────────── */

/* Individual leaves arranged in U-shaped pile pattern — higher at edges, lower at center */
const LEAF_PILE = [
  // Left edge - higher pile
  { src: "/leaf 2.png",  left: "-2%", bottom: 120, rot: -45, size: 42 },
  { src: "/leaf 7.png",  left: "3%",  bottom: 115, rot:  78,  size: 40 },
  { src: "/leaf 4.png",  left: "8%",  bottom: 108, rot: -23, size: 44 },
  { src: "/leaf 9.png",  left: "12%", bottom: 95,  rot:  134, size: 38 },
  
  // Left-mid - getting lower
  { src: "/leaf 14.png", left: "18%", bottom: 75,  rot: -89, size: 41 },
  { src: "/leaf 6.png",  left: "24%", bottom: 65,  rot:  45, size: 43 },
  { src: "/leaf 11.png", left: "30%", bottom: 55,  rot: -67, size: 39 },
  
  // Center - lowest pile
  { src: "/leaf 3.png",  left: "38%", bottom: 45,  rot:  112, size: 42 },
  { src: "/leaf 8.png",  left: "45%", bottom: 42,  rot: -34, size: 40 },
  { src: "/leaf 12.png", left: "52%", bottom: 45,  rot:  156, size: 38 },
  { src: "/leaf 5.png",  left: "58%", bottom: 50,  rot: -78, size: 41 },
  
  // Right-mid - getting higher
  { src: "/leaf 10.png", left: "65%", bottom: 65,  rot:  23, size: 43 },
  { src: "/leaf 13.png", left: "72%", bottom: 80,  rot: -145, size: 39 },
  { src: "/leaf 1.png",  left: "78%", bottom: 95,  rot:  67, size: 42 },
  
  // Right edge - higher pile
  { src: "/leaf 2.png",  left: "85%", bottom: 110, rot: -123, size: 40 },
  { src: "/leaf 7.png",  left: "91%", bottom: 118, rot:  89,  size: 44 },
  { src: "/leaf 4.png",  left: "96%", bottom: 125, rot: -12, size: 41 },
  { src: "/leaf 9.png",  left: "102%", bottom: 120, rot:  145, size: 38 },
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
        paddingBottom: 0,   /* pile is flush at page bottom */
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
          zIndex:        1,
        }}
      >
        {/* ── Hand-drawn ground line — BEHIND all leaves ──────────────────────── */}
        <svg
          viewBox="0 0 1000 24"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position:      "absolute",
            bottom:        15,
            left:          0,
            width:         "100%",
            height:        24,
            pointerEvents: "none",
            zIndex:        0,  // behind leaves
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

        {/* ── Individual leaves arranged in U-shaped pile ──────────────────────── */}
        {LEAF_PILE.map((leaf, i) => (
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
              zIndex:       2,  // above ground line
            }}
          />
        ))}
      </div>

      {/* ── Footer text — elevated above the pile ────────────────────────── */}
      <div
        className="max-w-6xl mx-auto px-6 lg:px-16"
        style={{
          position:      "relative",
          zIndex:        3,  // above all pile elements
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
