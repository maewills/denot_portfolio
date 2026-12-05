"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { entrancePlays } from "@/lib/motion/entrance";
import { flightAt, flightProgress, flightState, type LineOfType } from "@/lib/motion/title-flight";

/**
 * The home page's first scroll: the hero title shrinks and travels up into the
 * nav and becomes the logo. Neither the real heading nor the real logo moves;
 * this decorative copy does the flying, and `data-title` on <html> (resting,
 * flying, landed) tells globals.css which of the three to show. With reduced
 * motion, with no scripting, or with script so late that the page has shown
 * itself without it (docs/entrances.md), the attribute is never set and the
 * logo is simply in the nav. See docs/title-flight.md.
 */

function typeOf(el: HTMLElement): LineOfType {
  const box = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  const fontSize = parseFloat(style.fontSize) || 0;
  const spacing = parseFloat(style.letterSpacing);
  return {
    left: box.left,
    centerY: box.top + box.height / 2,
    fontSize,
    letterSpacing: fontSize > 0 && Number.isFinite(spacing) ? spacing / fontSize : 0,
    weight: Number(style.fontWeight) || 400,
  };
}

/**
 * The intro reveals the title (letter by letter on a desktop, as a whole on a
 * touch screen); the flight waits for it. Asked only until it is true: once
 * flying, the heading is hidden (globals.css), which is not the intro
 * hiding it again.
 */
function revealed(heading: HTMLElement): boolean {
  const letters = heading.querySelectorAll<HTMLElement>(".split-char");
  const last = letters.length ? letters[letters.length - 1] : heading;
  return Number(getComputedStyle(last).opacity) > 0.9 && heading.style.opacity !== "0";
}

export function TitleFlight({ text }: { text: string }) {
  const copy = useRef<HTMLSpanElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // The flight is the end of the opening. With reduced motion, or if script
    // came so late that CSS has shown the nav already (globals.css,
    // "Entrances"), there is no flight: the logo is simply in the nav.
    const logo = document.querySelector("[data-nav-logo]");
    if (!entrancePlays("motion", logo?.closest("[data-entrance]") ?? null)) return;
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    const heading = document.querySelector<HTMLElement>("[data-hero-title]");
    const logo = document.querySelector<HTMLElement>("[data-nav-logo]");
    const span = copy.current;
    if (!heading || !logo || !span) return;

    let queued = 0;
    let shown = false;
    const place = () => {
      queued = 0;
      // The screen's height without a phone's toolbars coming and going
      // (the root's own height, not innerHeight, which grows as Safari's
      // toolbar slides away mid-scroll and would throw the title back)
      const screen = root.clientHeight || window.innerHeight;
      let progress = flightProgress(window.scrollY, screen);
      // mid-intro there is no whole title to fly yet: it stays where it is.
      // Once shown it stays shown: the flight's own hiding of the heading
      // is not the intro (asked again, it set the title flickering between
      // the two on a touch screen, whose intro fades the heading as a whole)
      if (!shown) shown = revealed(heading);
      if (progress < 1 && !shown) progress = 0;
      const state = flightState(progress);
      if (state === "flying") {
        // it leaves from wherever the page has carried the heading, so it only
        // ever rises faster than the words beneath it; on a phone the heading
        // reaches the nav early, and the copy waits there to finish shrinking
        const to = typeOf(logo);
        const from = typeOf(heading);
        from.centerY = Math.max(from.centerY, to.centerY);
        const at = flightAt(progress, from, to);
        span.style.fontSize = `${from.fontSize}px`;
        span.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) scale(${at.scale})`;
        span.style.letterSpacing = `${at.letterSpacing}em`;
        span.style.fontWeight = String(Math.round(at.weight));
        span.style.fontVariationSettings = `"opsz" ${at.opticalSize.toFixed(1)}`;
      }
      root.dataset.title = state;
      root.style.setProperty("--title-p", progress.toFixed(4));
      logo.inert = state !== "landed";
    };
    const queue = () => {
      if (!queued) queued = requestAnimationFrame(place);
    };

    place();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    // the intro finishing is not a scroll: look again while it plays
    const watch = setInterval(queue, 250);
    const settle = setTimeout(() => clearInterval(watch), 9000);

    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      clearInterval(watch);
      clearTimeout(settle);
      if (queued) cancelAnimationFrame(queued);
      delete root.dataset.title;
      root.style.removeProperty("--title-p");
      logo.inert = false;
    };
  }, [mounted]);

  if (!mounted) return null;
  return createPortal(
    <span ref={copy} className="title-flight text-display" aria-hidden="true">
      {text}
    </span>,
    document.body,
  );
}
