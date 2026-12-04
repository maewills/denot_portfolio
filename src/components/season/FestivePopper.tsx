"use client";

import { useState } from "react";
import { makeT, type Words } from "@/lib/copy/words";
import { setFestive, useFestive, useSeason } from "@/lib/season/store";

/** The confetti that flies from the popper's mouth when Festive goes on:
 *  where each piece lands (px from the mouth), how it turns, its colour. */
const CONFETTI = [
  { x: 4, y: -24, turn: 220, ink: "var(--season-accent)" },
  { x: 14, y: -22, turn: -160, ink: "var(--color-purple)" },
  { x: 22, y: -14, turn: 300, ink: "var(--color-pumpkin)" },
  { x: 25, y: -3, turn: -240, ink: "var(--season-deep)" },
  { x: -6, y: -20, turn: 180, ink: "var(--color-pumpkin)" },
  { x: 19, y: 6, turn: -200, ink: "var(--season-accent)" },
  { x: 9, y: -28, turn: 260, ink: "var(--season-deep)" },
  { x: 27, y: -18, turn: -280, ink: "var(--color-purple)" },
] as const;

/**
 * Festive, as an easter egg: a party popper on a little paper sticker, an
 * item of its own after Field Notes in the nav. It is a switch (Festive on
 * or off); its tooltip names what the season brings out (in autumn, "Eyes,
 * pumpkins and a bat"). Off, it is drawn in the nav's quiet ink; on, in the season's
 * colours, and turning it on pops it and a little confetti flies out, unless
 * motion is reduced. `id` keeps the nav's copy apart from the phone menu's.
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
        {/* A short, open cone (a long one with rings would be a carrot), and its mouth */}
        <path className="festive-cone" d="M6.6 10.6 2.8 21.2l10.6-3.8" />
        <ellipse className="festive-mouth" cx="10" cy="14" rx="4.6" ry="1.8" transform="rotate(45 10 14)" />
        {/* The burst, fanning wide out of the mouth: streamers, then confetti */}
        <path className="festive-streamer" d="M9.4 10.3c-1.4-2.2 1-3.3-.2-5.7M13.6 14.6c2.4-.9 3.5 1.6 6 .3" />
        <path className="festive-streamer festive-streamer-deep" d="M12.3 11.5c.3-2.5 3.1-2.3 3.6-4.9" />
        <g className="festive-bits">
          <rect x="4.9" y="4.4" width="1.7" height="2.8" rx=".4" transform="rotate(-28 5.75 5.8)" />
          <rect className="festive-bit-deep" x="17.4" y="2.2" width="1.7" height="2.8" rx=".4" transform="rotate(32 18.25 3.6)" />
          <circle className="festive-bit-warm" cx="13" cy="3.6" r="1" />
          <circle cx="21.2" cy="9.4" r="1" />
          <rect className="festive-bit-deep" x="19.6" y="17.6" width="1.7" height="2.8" rx=".4" transform="rotate(-62 20.45 19)" />
        </g>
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
