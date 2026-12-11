"use client";

import Image from "next/image";
import { useRef } from "react";
import { useFadeAway, type FadeAway } from "@/lib/motion/use-fade-away";

/** The moon shows just long enough to register, then sets. */
const SETTING: FadeAway = { after: 1500, transition: "opacity 2s cubic-bezier(0.4, 0, 0.6, 1)", goneAfter: 2100 };

export function MoonMinimal({ alt }: { alt: string }) {
  const moonRef = useRef<HTMLDivElement>(null);
  const isVisible = useFadeAway(moonRef, SETTING);

  // Don't render if not visible
  if (!isVisible) {
    return null;
  }

  return (
    <div
      ref={moonRef}
      // the opening's moon: not drawn with reduced motion, set by CSS with scripting off (globals.css, entrance.ts)
      className="hero-moon"
      style={{
        position: "absolute",
        left: "50%",
        top: "15%",
        transform: "translateX(-50%)",
        opacity: 0.85,
        zIndex: 10,
        filter: "drop-shadow(0 0 30px rgba(255, 255, 255, 1))",
        WebkitBackfaceVisibility: "hidden", // Prevent flicker on mobile
        backfaceVisibility: "hidden",
        willChange: "opacity", // Optimize for animation
      }}
    >
      <Image
        src="/scenes/moon.webp"
        alt={alt}
        width={160}
        height={160}
        // it is up at once, on the opening's first frames: the largest thing
        // a phone paints first, so asked for ahead of the rest, not after the
        // stylesheet and fonts (docs/performance.md, "Which pictures load first")
        preload
        fetchPriority="high"
        style={{
          width: "160px",
          height: "160px",
          objectFit: "contain",
          filter: "brightness(1.5) contrast(1.3) saturate(1.2)",
        }}
      />
    </div>
  );
}
