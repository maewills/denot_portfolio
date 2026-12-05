"use client";

import { useEffect, type RefObject } from "react";

/**
 * Marks an element for a CSS entrance that plays once, as it comes into view:
 * `data-seen="wait"` from the moment script runs, `data-seen="in"` once
 * `share` of it is on screen (and for good). CSS hides its pieces under
 * "wait" and brings them in under "in".
 *
 * With reduced motion, or in a browser with no IntersectionObserver, the
 * attribute is never set and the element is on show as drawn, as it is with
 * scripting off. Unlike a home page section's entrance (use-scroll-entrance),
 * this plays on touch screens too. Use it for what starts below the fold: what
 * is on screen at the first paint would show, go and come back.
 */
export function useSeen(element: RefObject<HTMLElement | null>, share = 0.35): void {
  useEffect(() => {
    const el = element.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    el.setAttribute("data-seen", "wait");
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        el.setAttribute("data-seen", "in");
        watch.disconnect();
      },
      { threshold: share },
    );
    watch.observe(el);
    return () => {
      watch.disconnect();
      el.removeAttribute("data-seen");
    };
  }, [element, share]);
}
