"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";

interface WalkingSpriteProps {
  frames: string[];
  frameRate?: number;   // ms per frame
  duration?: number;    // seconds to walk across the full viewport
  bottom?: string;      // CSS bottom offset
  direction?: "ltr" | "rtl";
  scale?: number;
  delay?: number;       // seconds before first walk starts
  width?: number;
  height?: number;
}

export function WalkingSprite({
  frames,
  frameRate = 160,
  duration = 20,
  bottom = "0px",
  direction = "ltr",
  scale = 1,
  delay = 0,
  width = 120,
  height = 100,
}: WalkingSpriteProps) {
  const [frame, setFrame] = useState(0);
  const walkerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !walkerRef.current) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const el = walkerRef.current;
    const scaledW = width * scale;
    const vw = window.innerWidth;

    const startX = direction === "ltr" ? -(scaledW + 80) : vw + 80;
    const endX   = direction === "ltr" ? vw + 80 : -(scaledW + 80);

    let tween: gsap.core.Tween;

    const walk = () => {
      gsap.set(el, { x: startX });
      tween = gsap.to(el, {
        x: endX,
        duration: duration + Math.random() * 6,
        delay,
        ease: "none",
        onComplete: () => {
          gsap.delayedCall(Math.random() * 8 + 4, walk);
        },
      });
    };

    walk();

    const interval = setInterval(() => {
      setFrame((f) => (f + 1) % frames.length);
    }, frameRate);

    return () => {
      clearInterval(interval);
      if (tween) tween.kill();
      gsap.killTweensOf(el);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={walkerRef}
      className="absolute pointer-events-none"
      style={{ bottom, left: 0, zIndex: 20 }}
      aria-hidden="true"
    >
      {/* Inner div handles the horizontal flip for RTL; outer div is moved by GSAP */}
      <div
        style={{
          transform: `scaleX(${direction === "rtl" ? -1 : 1}) scale(${scale})`,
          transformOrigin: "left bottom",
          width,
          height,
        }}
      >
        <Image
          src={frames[frame]}
          alt=""
          width={width}
          height={height}
          unoptimized
          priority={false}
          style={{ display: "block", width: "100%", height: "100%" }}
        />
      </div>
    </div>
  );
}
