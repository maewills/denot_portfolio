"use client";

import { useEffect, type RefObject } from "react";

import { gsap } from "@/lib/gsap";
import { entrancePlays } from "./entrance";

/** How a section's pieces rise into place. Define one outside the component,
 *  so it is the same object on every render. */
export type Rise = {
  /** How far below its place each piece starts (px). */
  y: number;
  /** How long each piece takes (s). */
  duration: number;
  ease: string;
  /** The pieces inside the content that rise, one after another; without
   *  it the content rises as one. */
  pieces?: string;
  /** The gap between one piece starting and the next (s). */
  stagger?: number;
};

/**
 * A home page section's entrance: as `section` (the element carrying
 * `data-entrance="desktop"`) comes into view, its `content` rises into place,
 * once. Not on touch screens, where ScrollTrigger can fail to fire without
 * Lenis driving it, nor with reduced motion: there the pieces are on show as
 * drawn. Where it plays, they wait unseen from the first paint (globals.css,
 * "Entrances").
 */
export function useScrollEntrance(section: RefObject<HTMLElement | null>, content: RefObject<HTMLElement | null>, rise: Rise): void {
  useEffect(() => {
    if (!entrancePlays("desktop", section.current)) return;

    const ctx = gsap.context(() => {
      const targets = rise.pieces ? content.current?.querySelectorAll(rise.pieces) : content.current;
      if (!targets) return;
      gsap.fromTo(targets, { opacity: 0, y: rise.y }, {
        opacity: 1,
        y: 0,
        duration: rise.duration,
        ...(rise.stagger === undefined ? {} : { stagger: rise.stagger }),
        ease: rise.ease,
        scrollTrigger: {
          trigger: section.current,
          start: "top 80%",
          once: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, [section, content, rise]);
}
