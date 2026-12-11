"use client";

/* ── Footer: leaf pile anchor ────────────────────────────────────────────────
   The pile renders inside this zero-height footer rather than inside the
   BeforeAfterSlider section so it lives at GROUND_LAYER in the root stacking
   context (> slider section's z:1) and can therefore overlay the slider images
   on both mobile and desktop without fighting the section's own stacking
   context. GROUND_LAYER keeps it under everything that floats over the page:
   the nav with its phone menu and bookmark, the Festive bulb and bat.

   The pile container uses a negative top to reach upward into the section
   above (pileH pixels), so the pile straddles the section/footer boundary:
   top half overlays the slider, bottom portion sits at the boundary.

   Leaf pile across the full bottom edge.

   Pile images are width-based so their rendered height scales with the
   viewport. On mobile we need wider piles (80-90 %) so the images stay
   tall enough to fill the container; on desktop 40-45 % is enough.
   ─────────────────────────────────────────────────────────────────────────── */

import type { CSSProperties } from "react";
import { useIsMobile } from "@/lib/browser/use-is-mobile";
import { GroundGlow } from "@/components/season/GroundGlow";
import { GROUND_ART_SEASONS, GROUND_LAYER, PILE_STRIP, groundArtSrc } from "@/lib/season/scene/ground";

/* Desktop: 9 piles, each ~40-45 % of container width. The middle pile fills
   the dip between its neighbours; none sits high enough to show the edge of
   the panel beneath it. */
const DESKTOP_PILES = [
  { src: "/seasons/autumn/pile-main.webp", left: "-20%", w: "44%", flip: false, op: 1.00, bottom: 0 },
  { src: "/seasons/autumn/pile-main.webp", left: "-4%",  w: "44%", flip: false, op: 1.00, bottom: 0 },
  { src: "/seasons/autumn/pile-main.webp", left: "14%",  w: "40%", flip: true,  op: 1.00, bottom: 4 },
  { src: "/seasons/autumn/pile-main.webp", left: "31%",  w: "38%", flip: false, op: 1.00, bottom: 0 },
  { src: "/seasons/autumn/pile-main.webp", left: "46%",  w: "36%", flip: true,  op: 0.96, bottom: 3 },
  { src: "/seasons/autumn/pile-main.webp", left: "60%",  w: "34%", flip: false, op: 1.00, bottom: 2 },
  { src: "/seasons/autumn/pile-alt.webp", left: "74%",  w: "38%", flip: true,  op: 1.00, bottom: 4 },
  { src: "/seasons/autumn/pile-main.webp", left: "90%",  w: "44%", flip: false, op: 1.00, bottom: 0 },
  { src: "/seasons/autumn/pile-main.webp", left: "106%", w: "20%", flip: true,  op: 1.00, bottom: 2 },
] as const;

/* Mobile: 5 piles, each ~75-90 % of container width so they stay tall */
const MOBILE_PILES = [
  { src: "/seasons/autumn/pile-main.webp", left: "-25%", w: "88%", flip: false, op: 1.00, bottom: 0 },
  { src: "/seasons/autumn/pile-main.webp", left: "-8%",  w: "88%", flip: false, op: 1.00, bottom: 0 },
  { src: "/seasons/autumn/pile-main.webp", left: "18%",  w: "84%", flip: true,  op: 1.00, bottom: 0 },
  { src: "/seasons/autumn/pile-main.webp", left: "48%",  w: "72%", flip: false, op: 1.00, bottom: 2 },
  { src: "/seasons/autumn/pile-main.webp", left: "92%",  w: "28%", flip: false, op: 1.00, bottom: 0 },
] as const;

/* Scattered leaves: desktop only, they become invisible slivers on mobile */
const SCATTERED_LEAVES = [
  { src: "/seasons/autumn/leaf-1.webp",  left: "5%",  bottom: 115, rot:  35, size: 40 },
  { src: "/seasons/autumn/leaf-7.webp",  left: "22%", bottom: 95,  rot:  78, size: 36 },
  { src: "/seasons/autumn/leaf-4.webp",  left: "40%", bottom: 78,  rot: -23, size: 40 },
  { src: "/seasons/autumn/leaf-9.webp",  left: "57%", bottom: 65,  rot: 134, size: 34 },
  { src: "/seasons/autumn/leaf-6.webp",  left: "74%", bottom: 90,  rot:  45, size: 38 },
  { src: "/seasons/autumn/leaf-11.webp", left: "90%", bottom: 112, rot: -67, size: 36 },
] as const;

export function Footer() {
  const isMobile = useIsMobile();

  const piles = isMobile ? MOBILE_PILES : DESKTOP_PILES;
  const strip = PILE_STRIP[isMobile ? "mobile" : "desktop"];
  const pileH = strip.height;
  // Straddling the boundary: the foot reaches overFooter below the footer's
  // top edge (half the strip on a phone; on a desktop the pile sits 40px higher)
  const pileTopOffset = strip.overFooter - pileH;

  return (
    // The ground the leaf pile stands on: a picture, not the page's footer,
    // whose landmark is the strip under it (UnderLeafSection.tsx)
    <footer
      role="presentation"
      style={{
        /* Zero-height transparent anchor: the pile container uses a
           negative top to climb up over the before/after section above.
           No paper background, no spacing: pile goes flush to the edge. */
        height:          0,
        backgroundColor: "transparent",
        position:        "relative",
        zIndex:          GROUND_LAYER,
        overflow:        "visible",
      }}
    >
      {/* ── Leaf pile container ──────────────────────────────────────────── */}
      <div
        aria-hidden="true"
        style={{
          position:      "absolute",
          top:           pileTopOffset,   /* straddle boundary: top half in slider, bottom half below - moved up 40px on desktop */
          left:          0,
          right:         0,
          height:        pileH,
          pointerEvents: "none",
          zIndex:        25,
          overflow:      "visible",
        }}
      >
        {/* Autumn's ground: shown only in autumn (seasons.css). display: contents
            keeps every piece laid out exactly as before the wrapper existed. */}
        <div className="season-autumn-ground">
        {/* ── Hand-drawn ground line ───────────────────────────────────── */}
        <svg
          viewBox="0 0 1000 24"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position:      "absolute",
            bottom:        10,
            left:          0,
            width:         "100%",
            height:        24,
            pointerEvents: "none",
            zIndex:        0,
          }}
        >
          <path
            d="M-5,14 C35,10 75,17 115,13 C155,10 195,16 235,12
               C275,9 315,16 355,13 C395,10 435,16 475,12
               C515,9 555,16 595,13 C635,10 675,15 715,12
               C755,9 795,16 835,13 C875,10 915,15 955,12
               C975,11 990,14 1005,13"
            stroke="rgb(var(--k-205-133-63) / 0.6)"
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
            stroke="rgb(var(--k-222-184-135) / 0.7)"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* ── Pile images ──────────────────────────────────────────────── */}
        {/* Fetched up front, but low: a pile is a long scroll down every page
            it is on, and asked for at the usual priority React put it in the
            page's head, where it held back the page's scripts on a slow
            connection (docs/performance.md, "Which pictures load first"). */}
        {piles.map((pile, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`pile-${i}`}
            src={pile.src}
            alt=""
            fetchPriority="low"
            style={{
              position:  "absolute",
              bottom:    pile.bottom,
              left:      pile.left,
              width:     pile.w,
              height:    "auto",
              opacity:   pile.op * 0.85,
              transform: pile.flip ? "scaleX(-1)" : undefined,
              filter:    "blur(0.3px) contrast(1.05) saturate(1.1)",
              zIndex:    2 + (i % 2),
            }}
          />
        ))}

        {/* ── Scattered individual leaves: desktop only ───────────────── */}
        {!isMobile && SCATTERED_LEAVES.map((leaf, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`leaf-${i}`}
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

        {/* Other seasons: the owner's illustrated ground (GROUND_ART_SEASONS),
            in the same places as autumn's piles. */}
        {GROUND_ART_SEASONS.map(([season, art]) => {
          const glow = art.glow?.[isMobile ? "mobile" : "desktop"];
          return (
          <div
            key={season}
            className="season-ground-art"
            data-ground={season}
            style={glow && ({ "--glow-halo": glow.halo } as CSSProperties)}
          >
            {/* Behind everything: a soft light rising from the grass, clear of
                the words above it, which also gives each standing piece after
                it its halo (seasons.css). */}
            {glow && <GroundGlow bottom={strip.overFooter} height={glow.height} />}
            {(art.standing?.[isMobile ? "mobile" : "desktop"] ?? []).map((piece, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${season}-standing-${i}`}
                className="season-ground-standing"
                src={piece.src}
                alt=""
                loading="lazy"
                style={{
                  position: "absolute",
                  left: piece.left,
                  bottom: piece.bottom,
                  height: piece.height,
                  width: "auto",
                  // leaning about its foot, then mirrored
                  transform: [piece.tilt && `rotate(${piece.tilt}deg)`, piece.flip && "scaleX(-1)"].filter(Boolean).join(" ") || undefined,
                  transformOrigin: "50% 100%",
                  zIndex: 1,
                }}
              />
            ))}
            {/* Over the standing clocks' feet, under the piles (which stack at 2). */}
            {(art.behind?.[isMobile ? "mobile" : "desktop"] ?? []).map((piece, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${season}-behind-${i}`}
                className="season-ground-behind"
                src={piece.src}
                alt=""
                loading="lazy"
                style={{
                  position: "absolute",
                  left: piece.left,
                  bottom: piece.bottom,
                  width: piece.width,
                  height: "auto",
                  transform: piece.flip ? "scaleX(-1)" : undefined,
                  zIndex: 1,
                }}
              />
            ))}
            <div className="season-ground-piles">
            {/* A season with no pile pictures (summer) has its tufts for ground. */}
            {art.main && piles.map((pile, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${season}-${i}`}
                src={groundArtSrc(season, pile.src, i)}
                alt=""
                loading="lazy"
                style={{
                  position: "absolute",
                  bottom: pile.bottom,
                  left: pile.left,
                  width: pile.w,
                  height: "auto",
                  opacity: art.solid ? 1 : pile.op * 0.85,
                  transform: pile.flip ? "scaleX(-1)" : undefined,
                  zIndex: 2 + (i % 2),
                }}
              />
            ))}
            </div>
            {(art.front?.[isMobile ? "mobile" : "desktop"] ?? []).map((piece, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${season}-front-${i}`}
                className="season-ground-front"
                src={piece.src}
                alt=""
                loading="lazy"
                style={{
                  position: "absolute",
                  left: piece.left,
                  bottom: piece.bottom,
                  width: piece.width,
                  height: "auto",
                  transform: piece.flip ? "scaleX(-1)" : undefined,
                  zIndex: 4,
                }}
              />
            ))}
          </div>
          );
        })}
      </div>
    </footer>
  );
}
