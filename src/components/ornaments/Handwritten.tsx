"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { prefersReducedMotion } from "@/lib/browser/reduced-motion";

/** How fast the pencil moves: the gap between letters, the time one takes to
 *  appear, and the pause at a space. */
const LETTER_MS = 85;
const STROKE_MS = 150;
const SPACE_MS = 120;

/** When each letter starts, and when the last one is done. */
export function writingTimes(text: string): { starts: number[]; total: number } {
  let at = 0;
  const starts = [...text].map((letter) => {
    const start = at;
    at += letter === " " ? SPACE_MS : LETTER_MS;
    return start;
  });
  return { starts, total: text ? at - LETTER_MS + STROKE_MS : 0 };
}

/**
 * Pencil handwriting that writes itself: each letter is uncovered left to
 * right in turn when the words scroll into view, once, and any pencil line
 * under them is drawn after the last letter (globals.css, ".handwritten").
 *
 * The words are Site Copy, so this works on whatever they say. Until the
 * component has mounted, with scripting off, or with motion reduced, the
 * words are simply there. `delay` holds the pencil back (milliseconds), for
 * handwriting that follows something else.
 */
export function Handwritten({ text, className = "", delay = 0, style }: { text: string; className?: string; delay?: number; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<"plain" | "waiting" | "written">("plain");

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !("IntersectionObserver" in window)) return;
    // cover the letters on the next frame, once the page has been drawn with them
    const cover = requestAnimationFrame(() => setState("waiting"));
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        // a frame after the cover, so the letters have somewhere to be written from
        requestAnimationFrame(() => requestAnimationFrame(() => setState("written")));
        seen.disconnect();
      },
      { threshold: 0.5 },
    );
    seen.observe(el);
    return () => {
      cancelAnimationFrame(cover);
      seen.disconnect();
    };
  }, []);

  const { starts, total } = writingTimes(text);
  return (
    <span
      ref={ref}
      className={`handwritten ${className}`.trim()}
      data-write={state}
      style={{ ...style, "--hw-wait": `${delay}ms`, "--hw-total": `${total}ms` } as CSSProperties}
    >
      {[...text].map((letter, i) =>
        letter === " " ? (
          " "
        ) : (
          <span key={i} className="hw-letter" style={{ "--hw-at": `${starts[i]}ms` } as CSSProperties}>
            {letter}
          </span>
        ),
      )}
    </span>
  );
}
