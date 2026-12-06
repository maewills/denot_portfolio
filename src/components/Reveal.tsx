"use client";

import type React from "react";
import { useEffect, useRef } from "react";

import { gsap } from "@/lib/gsap";
import { entrancePlays } from "@/lib/motion/entrance";

/**
 * The inner pages' entrance, born in Field Notes and now the site's own:
 * PageFrame wraps every page but the home page in it, so it sits here beside
 * PageFrame. Each `[data-fn-reveal]` element rises into place as it scrolls
 * into view (GSAP, as the home page's sections do).
 * Skipped on touch screens and for readers who ask for less motion. Where it
 * plays, each element is unseen from the very first paint until it rises
 * (globals.css, "Entrances"), rather than drawn, hidden once script loads and
 * drawn again; with scripting off, or if script never comes, it is simply
 * there (src/lib/motion/entrance.ts).
 */
export function Reveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || !entrancePlays("desktop", root)) return;
    const ctx = gsap.context(() => {
      root.querySelectorAll<HTMLElement>("[data-fn-reveal]").forEach((el, i) => {
        gsap.fromTo(el, { opacity: 0, y: 30 }, {
          opacity: 1,
          y: 0,
          duration: 1,
          delay: el.getBoundingClientRect().top < window.innerHeight ? Math.min(i, 6) * 0.08 : 0,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} data-entrance="desktop">
      {children}
    </div>
  );
}
