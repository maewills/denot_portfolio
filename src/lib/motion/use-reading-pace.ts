"use client";

import { useEffect, type RefObject } from "react";

import { prefersReducedMotion } from "@/lib/browser/reduced-motion";

/** How long each line is read before the next, in milliseconds. */
export const READING_PACE = 2400;

/** Where the list is read as the page scrolls, not at a pace: a phone's width (Tailwind's md, less a hair). */
export const READ_BY_SCROLL = "(max-width: 767.98px)";

/** Where the reading line is as the page scrolls, as a share of the window's height from its top. */
export const READ_AT = 0.5;

/**
 * Reads a list to the visitor one line at a time: the line being read is in
 * full ink and the others are faint, and a thread down the list's margin
 * runs from its top towards the foot of that line.
 *
 * At a reading pace (wider than a phone): on to the next line every `pace`
 * ms, from the last back to the first, but only while the list is on screen
 * and the tab is open, the thread to the foot of the line being read. Under
 * the mouse (or a tap) a line is read at once, and held there until the
 * pointer leaves the list; then the pace goes on from it.
 *
 * As the page scrolls (a phone, READ_BY_SCROLL): the page's own scroll
 * reads it, and nothing moves while the visitor does not. A reading line
 * across the window (READ_AT, its middle) is the thread's tip, which follows
 * it down the list pixel for pixel, and the line it is on is read: from the
 * first, before the list reaches it, to the last, once the list has passed.
 * Each line reaches halfway across the gap to the next.
 *
 * It sets on the list `data-pace` ("" at a pace, "scroll" as the page
 * scrolls) and `--thread` (how far down the thread runs, 0 to 1), and on
 * each line `data-read`: "past", "now" or "next". CSS draws the rest
 * (globals.css, "What Denot builds"). With reduced motion, with no
 * IntersectionObserver, with no script or with one line, nothing is set and
 * every line is drawn in full ink with the whole thread beside it.
 */
export function useReadingPace(element: RefObject<HTMLElement | null>, pace = READING_PACE): void {
  useEffect(() => {
    const list = element.current;
    if (!list || typeof IntersectionObserver === "undefined") return;
    if (prefersReducedMotion()) return;
    if (list.children.length < 2) return;

    // a phone turned, or a window narrowed past a phone's width, reads it the other way
    const phone = window.matchMedia?.(READ_BY_SCROLL);
    const start = () => (phone?.matches ? readByScroll(list) : readAtPace(list, pace));
    let stop = start();
    const swap = () => {
      stop();
      stop = start();
    };
    phone?.addEventListener?.("change", swap);
    return () => {
      phone?.removeEventListener?.("change", swap);
      stop();
    };
  }, [element, pace]);
}

const linesOf = (list: HTMLElement) => [...list.children] as HTMLElement[];

/** Marks the line read now, those above it past and those below it next. */
function mark(list: HTMLElement, now: number) {
  linesOf(list).forEach((line, i) => line.setAttribute("data-read", i < now ? "past" : i === now ? "now" : "next"));
}

/** Sets the thread, 0 to 1, to four places: the same value is not set again. */
function setThread(list: HTMLElement, share: number) {
  const value = String(Math.round(Math.min(1, Math.max(0, share)) * 10000) / 10000);
  if (list.style.getPropertyValue("--thread") !== value) list.style.setProperty("--thread", value);
}

/** Leaves the list as it is drawn without script. */
function unmark(list: HTMLElement) {
  list.removeAttribute("data-pace");
  list.style.removeProperty("--thread");
  for (const line of linesOf(list)) line.removeAttribute("data-read");
}

/** At a reading pace: a line every `pace` ms while on screen, a line under the pointer at once. */
function readAtPace(list: HTMLElement, pace: number): () => void {
  let now = 0;
  let onScreen = false;
  let held = false;
  let timer: ReturnType<typeof setInterval> | undefined;

  // the thread runs to the foot of the line being read, as a share of the list's height
  const measure = () => {
    const line = linesOf(list)[now];
    const height = list.clientHeight;
    if (!line || !height) return;
    setThread(list, (line.offsetTop + line.offsetHeight) / height);
  };

  const read = (index: number) => {
    const count = linesOf(list).length;
    now = ((index % count) + count) % count;
    mark(list, now);
    measure();
  };

  const halt = () => {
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
      else halt();
    },
    { threshold: 0.35 },
  );
  const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);

  // a line under the pointer is read at once, and held while it stays
  const hold = (event: Event) => {
    const line = (event.target as Element | null)?.closest?.("li");
    if (!line || line.parentElement !== list) return;
    held = true;
    halt();
    const index = linesOf(list).indexOf(line as HTMLElement);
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
    halt();
    view.disconnect();
    resize?.disconnect();
    list.removeEventListener("pointerover", hold);
    list.removeEventListener("pointerleave", release);
    unmark(list);
  };
}

/** As the page scrolls: the line at the reading line is read, the thread's tip on it. Measured once a frame, while on screen. */
function readByScroll(list: HTMLElement): () => void {
  let now = -1;
  let frame = 0;
  let listening = false;

  const measure = () => {
    const box = list.getBoundingClientRect();
    if (!box.height) return;
    const at = window.innerHeight * READ_AT;
    setThread(list, (at - box.top) / box.height);
    const lines = linesOf(list);
    let index = lines.length - 1;
    for (let i = 0; i < lines.length - 1; i++) {
      if (at < (lines[i].getBoundingClientRect().bottom + lines[i + 1].getBoundingClientRect().top) / 2) {
        index = i;
        break;
      }
    }
    if (index === now) return;
    now = index;
    mark(list, now);
  };
  const soon = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      measure();
    });
  };

  // listening to the scroll only while the list is on screen
  const view = new IntersectionObserver((entries) => {
    const onScreen = entries[entries.length - 1].isIntersecting;
    if (onScreen === listening) return;
    listening = onScreen;
    if (onScreen) {
      window.addEventListener("scroll", soon, { passive: true });
      measure();
    } else {
      window.removeEventListener("scroll", soon);
    }
  });
  const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(soon);

  list.setAttribute("data-pace", "scroll");
  measure();
  view.observe(list);
  resize?.observe(list);
  window.addEventListener("resize", soon);

  return () => {
    cancelAnimationFrame(frame);
    view.disconnect();
    resize?.disconnect();
    window.removeEventListener("scroll", soon);
    window.removeEventListener("resize", soon);
    unmark(list);
  };
}
