"use client";

import { useEffect, type RefObject } from "react";

/**
 * Where the Experience Design page's words end, measured
 * (BeforeAfterSlider.tsx). It sets `--words-end` on the page to the right
 * edge of its words' box, in px from the page's left, so the wash holds and
 * the ghost of the world's letters stays faint under every word and no
 * further: on a wide screen the words take far less than their column may.
 * Until it is measured, and without script, the stylesheet's own value
 * stands: the column's widest (BeforeAfterSlider.module.css, `.after`).
 * It measures again whenever the words or the page change size (a resize,
 * a turned phone, a font arriving, other words from Notion).
 */
export function useWordsEnd(pageRef: RefObject<HTMLElement | null>, wordsRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const page = pageRef.current;
    const words = wordsRef.current;
    if (!page || !words) return;

    const measure = () => {
      const end = words.getBoundingClientRect().right - page.getBoundingClientRect().left;
      if (end > 0) page.style.setProperty("--words-end", `${Math.ceil(end)}px`);
    };
    measure();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(words);
    observer.observe(page);
    return () => observer.disconnect();
  }, [pageRef, wordsRef]);
}
