"use client";

import { useState } from "react";
import { makeT, type Words } from "@/lib/copy/words";
import { setFestive, useFestive, useSeason } from "@/lib/season/store";

/** The confetti that flies from the popper's mouth when Festive goes on:
 *  where each piece lands (px from the mouth), how it turns, its colour. */
const CONFETTI = [
  { x: 4, y: -24, turn: 220, ink: "var(--season-accent)" },
  { x: 14, y: -22, turn: -160, ink: "var(--confetti-violet)" },
  { x: 22, y: -14, turn: 300, ink: "var(--confetti-gold)" },
  { x: 25, y: -3, turn: -240, ink: "var(--season-deep)" },
  { x: -6, y: -20, turn: 180, ink: "var(--confetti-blue)" },
  { x: 19, y: 6, turn: -200, ink: "var(--season-accent)" },
  { x: 9, y: -28, turn: 260, ink: "var(--confetti-gold)" },
  { x: 27, y: -18, turn: -280, ink: "var(--confetti-violet)" },
] as const;

/**
 * Festive, as an easter egg: a party popper on a little paper sticker, an
 * item of its own after Field Notes in the nav. It is drawn as a popper is
 * usually drawn: a striped cone, its open mouth, and a burst of streamers,
 * a star and confetti flying clear of it. It is a switch (Festive on or
 * off); its tooltip names what the season brings out (in autumn, "Eyes,
 * pumpkins and a bat"). Off, it is drawn in the nav's quiet ink; on, in
 * colour (the season's stripes and outline, a gold star, purple and season
 * confetti), and turning it on pops it and a little confetti flies out,
 * unless motion is reduced. `id` keeps the nav's copy apart from the phone
 * menu's.
 */
export function FestivePopper({ id, words }: { id: string; words: Words }) {
  const t = makeT(words);
  const season = useSeason();
  const festive = useFestive();
  // A new burst each time it goes on, so the confetti flies again.
  const [bursts, setBursts] = useState(0);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={festive}
      aria-label={t("nav.season.festive")}
      title={t(`nav.season.festive.${season}`)}
      className="festive-popper"
      data-festive-popper={id}
      onClick={() => {
        if (!festive) setBursts((n) => n + 1);
        setFestive(!festive, "picker");
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        {/* The cone, tip down and mouth up, with two bold stripes wrapping it */}
        <path className="festive-cone" d="M8.63 9.43 2.9 21.1l11.67-5.73Z" />
        <path className="festive-band" d="M5.08 20.03 5.14 16.55 6.25 14.27 7.36 18.91Z" />
        <path className="festive-band" d="M9.25 17.98 7.18 12.37 8.3 10.1 11.53 16.86Z" />
        <path className="festive-cone-line" d="M8.63 9.43 2.9 21.1l11.67-5.73" />
        {/* Its open mouth */}
        <ellipse className="festive-mouth" cx="11.6" cy="12.4" rx="4.2" ry="1.7" transform="rotate(45 11.6 12.4)" />
        {/* The burst, flying clear of the mouth: two curling streamers, a
            streak, a star, dots and a triangle of confetti */}
        <path className="festive-curl festive-violet" d="M9.4 8c-1.9-.7-1.4-3 .3-2.9 1.6.1 1.6-2.2-.2-2.9" />
        <path className="festive-curl" d="M16.2 13.9c.8-1.8 3.1-1.3 2.9.3-.1 1.6 2.1 1.6 2.9-.1" />
        <path className="festive-streak festive-deep" d="M14.7 10.3 16.7 8.3" />
        <path className="festive-star" d="M18.6 1.8 19.25 3.51 21.07 3.6 19.65 4.74 20.13 6.5 18.6 5.5 17.07 6.5 17.55 4.74 16.13 3.6 17.95 3.51Z" />
        <circle className="festive-bit festive-blue" cx="13.2" cy="2.6" r="1.1" />
        <circle className="festive-bit festive-deep" cx="22" cy="10.4" r="1" />
        <circle className="festive-bit" cx="5.4" cy="4.4" r=".95" />
        <path className="festive-bit festive-violet" d="M20.2 15.4 22.6 16.2 20.8 18Z" />
      </svg>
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
