"use client";

import type React from "react";
import { useEffect, useRef } from "react";

import { gsap } from "@/lib/gsap";

/**
 * Field Notes' entrance, the site's own: each `[data-fn-reveal]` element rises
 * into place as it scrolls into view (GSAP, as the home page's sections do).
 * Skipped on touch screens and for readers who ask for less motion, and only
 * ever applied after the page is drawn, so nothing is hidden without script.
 */
export function Reveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = ref.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      root.querySelectorAll<HTMLElement>("[data-fn-reveal]").forEach((el, i) => {
        gsap.from(el, {
          opacity: 0,
          y: 30,
          duration: 1,
          delay: el.getBoundingClientRect().top < window.innerHeight ? Math.min(i, 6) * 0.08 : 0,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return <div ref={ref}>{children}</div>;
}
