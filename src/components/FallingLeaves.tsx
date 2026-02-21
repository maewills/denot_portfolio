"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

const LEAF_SRCS = [
  "/leaves%201.png",
  "/leaves%202.png",
  "/leaves%203.png",
  "/leaves%204.png",
  "/leaves%205.png",
];

const BAT_SRCS = [
  "/bat%201.png",
  "/bat%202.png",
  "/bat%203.png",
];

interface FallingLeavesProps {
  count?: number;
  includeBats?: boolean;
}

export function FallingLeaves({ count = 12, includeBats = false }: FallingLeavesProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !containerRef.current) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const container = containerRef.current;
    const sources = includeBats ? [...LEAF_SRCS, ...BAT_SRCS] : LEAF_SRCS;
    const created: HTMLImageElement[] = [];

    const spawn = (i: number) => {
      const img = document.createElement("img");
      const src = sources[Math.floor(Math.random() * sources.length)];
      img.src = src;
      img.alt = "";
      img.setAttribute("aria-hidden", "true");

      const size = 26 + Math.random() * 38;
      const startLeft = Math.random() * 105 - 2;
      const xDrift = (Math.random() - 0.5) * 320;
      const spinDeg = (Math.random() - 0.5) * 600;
      const fallDuration = 7 + Math.random() * 9;
      const initDelay = Math.random() * 18;

      Object.assign(img.style, {
        position: "absolute",
        width: `${size}px`,
        height: `${size}px`,
        left: `${startLeft}%`,
        top: "-70px",
        opacity: "0",
        pointerEvents: "none",
        zIndex: "5",
      });

      container.appendChild(img);
      created.push(img);

      const containerH = container.clientHeight || 600;

      gsap.to(img, {
        y: containerH + 100,
        x: xDrift,
        rotation: spinDeg,
        opacity: 0.72,
        duration: fallDuration,
        delay: initDelay + i * 0.3,
        ease: "none",
        repeat: -1,
        repeatDelay: Math.random() * 6 + 2,
        onRepeat: () => {
          gsap.set(img, {
            y: 0,
            x: 0,
            opacity: 0,
            left: `${Math.random() * 105 - 2}%`,
            top: "-70px",
          });
        },
      });
    };

    for (let i = 0; i < count; i++) spawn(i);

    return () => {
      created.forEach((img) => {
        gsap.killTweensOf(img);
        img.remove();
      });
    };
  }, [count, includeBats]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden pointer-events-none"
      aria-hidden="true"
    />
  );
}
