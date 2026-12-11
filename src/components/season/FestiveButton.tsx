"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type Ref } from "react";
import { makeT, type Words } from "@/lib/copy/words";
import { setFestive, useFestive, useSeason } from "@/lib/season/store";
import { prefersReducedMotion } from "@/lib/browser/reduced-motion";

/** The lightbulb: an Edison bulb, its filament alight. Replace the file to
 *  change the drawing; nothing else needs to change. */
const BULB = "/festive/lightbulb.png";

/** The sparkles thrown off when the light goes on: where each lands (px from
 *  the middle of the glass), how it turns, its colour. Up and to the left,
 *  away from the corner of the screen. */
const SPARKS = [
  { x: -34, y: -22, turn: 90, ink: "var(--spark-gold)" },
  { x: -18, y: -38, turn: -45, ink: "var(--season-accent)" },
  { x: -2, y: -44, turn: 135, ink: "var(--spark-light)" },
  { x: -42, y: -4, turn: -90, ink: "var(--spark-gold)" },
  { x: 14, y: -38, turn: 45, ink: "var(--spark-light)" },
  { x: -36, y: 14, turn: -135, ink: "var(--season-accent)" },
  { x: -12, y: -28, turn: 180, ink: "var(--spark-gold)" },
  { x: -28, y: -44, turn: -180, ink: "var(--spark-light)" },
] as const;

/** Whether the visitor has scrolled past it: its bottom edge is above the top of the screen. */
export function scrolledPast(el: Element): boolean {
  return el.getBoundingClientRect().bottom <= 0;
}

/**
 * Festive, as an easter egg: a lightbulb, small, in the bottom right-hand
 * corner, where a chat helper usually sits. It is a switch (Festive on or
 * off) with no words of its own; its tooltip names what the season brings
 * out (in autumn, "Eyes, jack-o'-lanterns and a bat"). Off, the bulb is dim. On, it
 * flickers alight, glows warm with the season's colour round it, and throws
 * off a few sparkles.
 *
 * Where a page marks a part of itself `data-festive-nudge` (the home page's
 * storybook), the bulb pulses twice once the visitor has scrolled past
 * that part: once a page, only while Festive is off, and never with reduced
 * motion.
 *
 * It comes in with the nav's season picker (Nav.tsx, which holds `ref`):
 * unseen from the first paint until then (globals.css, "Entrances").
 */
export function FestiveButton({ words, ref }: { words: Words; ref?: Ref<HTMLButtonElement> }) {
  const t = makeT(words);
  const season = useSeason();
  const festive = useFestive();
  // A new burst each time it goes on, so the sparkles fly again.
  const [bursts, setBursts] = useState(0);
  const [nudging, setNudging] = useState(false);
  // What the scroll watcher reads: whether Festive is on now
  const on = useRef(festive);
  useEffect(() => {
    on.current = festive;
  }, [festive]);

  useEffect(() => {
    const mark = document.querySelector("[data-festive-nudge]");
    if (!mark || prefersReducedMotion()) return;
    let frame = 0;
    const stop = () => {
      window.removeEventListener("scroll", queue);
      if (frame) cancelAnimationFrame(frame);
    };
    const look = () => {
      frame = 0;
      if (!scrolledPast(mark)) return;
      // one chance a page: past the storybook with Festive already on, it stays still
      stop();
      if (!on.current) setNudging(true);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(look);
    };
    window.addEventListener("scroll", queue, { passive: true });
    return stop;
  }, []);

  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={festive}
      aria-label={t("nav.season.festive")}
      title={t(`nav.season.festive.${season}`)}
      className="festive-button"
      data-festive-button=""
      data-entrance="motion"
      data-enter=""
      data-nudging={nudging ? "" : undefined}
      onClick={() => {
        setNudging(false);
        if (!festive) setBursts((n) => n + 1);
        setFestive(!festive, "picker");
      }}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === "festive-nudge") setNudging(false);
      }}
    >
      <span className="festive-ring" aria-hidden="true" />
      {/* on the first screen wherever it shows, and a few KB: fetched at once */}
      <Image className="festive-bulb" src={BULB} alt="" width={48} height={48} loading="eager" draggable={false} />
      {bursts > 0 && (
        <span key={bursts} className="festive-sparks" aria-hidden="true">
          {SPARKS.map((piece, i) => (
            <i
              key={i}
              style={{ "--x": `${piece.x}px`, "--y": `${piece.y}px`, "--turn": `${piece.turn}deg`, "--ink": piece.ink } as React.CSSProperties}
            />
          ))}
        </span>
      )}
    </button>
  );
}
