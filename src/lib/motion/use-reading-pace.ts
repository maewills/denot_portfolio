"use client";

import { useEffect, type RefObject } from "react";

import { prefersReducedMotion } from "@/lib/browser/reduced-motion";

/** How long each line is read before the next, in milliseconds. */
export const READING_PACE = 2400;

/**
 * Reads a list to the visitor one line at a time, at a reading pace: the line
 * being read is in full ink and the others are faint, and a thread down the
 * list's margin runs from its top to the foot of that line. On to the next
 * every `pace` ms, from the last back to the first, but only while the list is
 * on screen and the tab is open.
 *
 * Under the mouse (or a tap) a line is read at once, and held there until the
 * pointer leaves the list; then the pace goes on from it.
 *
 * It sets on the list `data-pace` and `--thread` (how far down the thread
 * runs, 0 to 1), and on each line `data-read`: "past", "now" or "next". CSS
 * draws the rest (globals.css, "What Denot builds"). With reduced motion,
 * with no IntersectionObserver, with no script or with one line, nothing is
 * set and every line is drawn in full ink with the whole thread beside it.
 */
export function useReadingPace(element: RefObject<HTMLElement | null>, pace = READING_PACE): void {
  useEffect(() => {
    const list = element.current;
    if (!list || typeof IntersectionObserver === "undefined") return;
    if (prefersReducedMotion()) return;
    const lines = () => [...list.children] as HTMLElement[];
    if (lines().length < 2) return;

    let now = 0;
    let onScreen = false;
    let held = false;
    let timer: ReturnType<typeof setInterval> | undefined;

    // the thread runs to the foot of the line being read, as a share of the list's height
    const measure = () => {
      const line = lines()[now];
      const height = list.clientHeight;
      if (!line || !height) return;
      const share = Math.min(1, (line.offsetTop + line.offsetHeight) / height);
      list.style.setProperty("--thread", String(Math.round(share * 10000) / 10000));
    };

    const read = (index: number) => {
      const all = lines();
      now = ((index % all.length) + all.length) % all.length;
      all.forEach((line, i) => line.setAttribute("data-read", i < now ? "past" : i === now ? "now" : "next"));
      measure();
    };

    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };
    const go = () => {
      if (timer !== undefined || held || !onScreen) return;
      timer = setInterval(() => {
        if (!document.hidden) read(now + 1);
      }, pace);
    };

    const view = new IntersectionObserver(
      (entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        if (onScreen) go();
        else stop();
      },
      { threshold: 0.35 },
    );
    const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);

    // a line under the pointer is read at once, and held while it stays
    const hold = (event: Event) => {
      const line = (event.target as Element | null)?.closest?.("li");
      if (!line || line.parentElement !== list) return;
      held = true;
      stop();
      const index = lines().indexOf(line as HTMLElement);
      if (index !== now) read(index);
    };
    const release = () => {
      held = false;
      go();
    };

    list.setAttribute("data-pace", "");
    read(0);
    view.observe(list);
    resize?.observe(list);
    list.addEventListener("pointerover", hold);
    list.addEventListener("pointerleave", release);

    return () => {
      stop();
      view.disconnect();
      resize?.disconnect();
      list.removeEventListener("pointerover", hold);
      list.removeEventListener("pointerleave", release);
      list.removeAttribute("data-pace");
      list.style.removeProperty("--thread");
      for (const line of lines()) line.removeAttribute("data-read");
    };
  }, [element, pace]);
}
