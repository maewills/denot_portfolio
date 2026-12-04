"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { makeT, type Words } from "@/lib/copy/words";
import { setFestive, useFestive, useSeason } from "@/lib/season/store";

/** The owner's drawing: a party guest in a paper hat, blowing a horn. */
const GUEST = "/festive/party.png";

/** The confetti that flies out when Festive goes on: where each piece lands
 *  (px from the horn), how it turns, its colour. */
const CONFETTI = [
  { x: -30, y: -20, turn: 220, ink: "var(--season-accent)" },
  { x: -18, y: -34, turn: -160, ink: "var(--confetti-violet)" },
  { x: -2, y: -40, turn: 300, ink: "var(--confetti-gold)" },
  { x: -38, y: -4, turn: -240, ink: "var(--season-deep)" },
  { x: 14, y: -36, turn: 180, ink: "var(--confetti-blue)" },
  { x: -34, y: 10, turn: -200, ink: "var(--season-accent)" },
  { x: -10, y: -28, turn: 260, ink: "var(--confetti-gold)" },
  { x: -26, y: -42, turn: -280, ink: "var(--confetti-violet)" },
] as const;

/** Whether the visitor has scrolled past it: its bottom edge is above the top of the screen. */
export function scrolledPast(el: Element): boolean {
  return el.getBoundingClientRect().bottom <= 0;
}

/**
 * Festive, as an easter egg: the owner's party guest, small, in the bottom
 * right-hand corner, where a chat helper usually sits. It is a switch
 * (Festive on or off) with no words of its own; its tooltip names what the
 * season brings out (in autumn, "Eyes, pumpkins and a bat"). On, a halo in
 * the season's colour rings the guest's face, and turning it on pops the
 * guest and blows a little confetti out of its horn.
 *
 * Where a page marks a part of itself `data-festive-nudge` (the home page's
 * storybook), the guest pulses twice once the visitor has scrolled past
 * that part: once a page, only while Festive is off, and never with reduced
 * motion.
 */
export function FestiveButton({ words }: { words: Words }) {
  const t = makeT(words);
  const season = useSeason();
  const festive = useFestive();
  // A new burst each time it goes on, so the confetti flies again.
  const [bursts, setBursts] = useState(0);
  const [nudging, setNudging] = useState(false);
  // What the scroll watcher reads: whether Festive is on now
  const on = useRef(festive);
  useEffect(() => {
    on.current = festive;
  }, [festive]);

  useEffect(() => {
    const mark = document.querySelector("[data-festive-nudge]");
    if (!mark || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
      type="button"
      role="switch"
      aria-checked={festive}
      aria-label={t("nav.season.festive")}
      title={t(`nav.season.festive.${season}`)}
      className="festive-button"
      data-festive-button=""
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
      <Image className="festive-guest" src={GUEST} alt="" width={48} height={48} draggable={false} />
      {bursts > 0 && (
        <span key={bursts} className="festive-confetti" aria-hidden="true">
          {CONFETTI.map((piece, i) => (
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
