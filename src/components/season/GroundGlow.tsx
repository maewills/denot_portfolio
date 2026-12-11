"use client";

import { useEffect, useRef } from "react";
import { glowCeiling, glowClearance, type Box } from "@/lib/season/scene/ground";

/** Words that must stay clear of the glow: the home page's closing words, and
 *  every other page's own words (PageFrame, FieldNotesFrame). */
export const CLEAR_OF_GLOW = "[data-ground-clear]";
/** The bar fixed along the top of the window (the nav's), which the glow must never rise behind. */
export const GLOW_CEILING = "[data-ground-ceiling]";

/** The lines of words in `root`, as boxes on screen: one per line of each run
 *  of text, leaving out what is only ornament (hidden from screen readers). */
function linesIn(root: Element, below: number): Box[] {
  const lines: Box[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!node.textContent?.trim() || !parent || parent.closest('[aria-hidden="true"]')) continue;
    // a whole run above the glow has no line in it
    if (parent.getBoundingClientRect().bottom <= below) continue;
    range.selectNodeContents(node);
    for (const line of range.getClientRects()) lines.push({ left: line.left, right: line.right, top: line.top, bottom: line.bottom });
  }
  return lines;
}

/**
 * A soft light behind the ground (GROUND_ART.glow; seasons.css,
 * .season-ground-glow): its foot `bottom` px above the pile strip's, `height`
 * tall. It is drawn in front of the page above the foot and of the nav, so:
 * it never rises so high that, scrolled to the foot of the page, it would be
 * behind the nav's bar (glowCeiling); and wherever words marked
 * `data-ground-clear` reach down into it, the light across them rises only
 * to their lowest line (glowClearance), so they read as clearly as without
 * it. Measured again whenever the window, the glow, the words or the page
 * change size.
 */
export function GroundGlow({ bottom, height }: { bottom: number; height: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const glow = ref.current;
    if (!glow) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const foot = glow.getBoundingClientRect().bottom;
        const bar = document.querySelector(GLOW_CEILING);
        if (bar) {
          const ceiling = glowCeiling({
            height: window.innerHeight,
            scrollHeight: document.documentElement.scrollHeight,
            foot: foot + window.scrollY,
            bar: bar.getBoundingClientRect().bottom,
          });
          glow.style.setProperty("--glow-max", `${ceiling}px`);
        }
        const box = glow.getBoundingClientRect();
        // out of season, the glow is not drawn and has no box
        const words = box.height > 0 ? [...document.querySelectorAll(CLEAR_OF_GLOW)].flatMap((root) => linesIn(root, box.top)) : [];
        const clear = glowClearance(box, words);
        if (!clear) {
          delete glow.dataset.clear;
          return;
        }
        glow.style.setProperty("--clear-left", `${clear.left}px`);
        glow.style.setProperty("--clear-right", `${clear.right}px`);
        glow.style.setProperty("--clear-height", `${clear.height}px`);
        glow.dataset.clear = "";
      });
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    // the glow (drawn when its season comes in), the words, and the page,
    // whose height changes whenever anything above the foot moves
    for (const target of [glow, document.body, ...document.querySelectorAll(CLEAR_OF_GLOW)]) observer?.observe(target);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return <div ref={ref} className="season-ground-glow" aria-hidden="true" style={{ bottom, height }} />;
}
