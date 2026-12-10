"use client";

import { BAT_ART } from "@/lib/season/scene/scenery";
import { useFestive, useSeason } from "@/lib/season/store";

/**
 * Autumn's Festive bat: it hangs from a branch that reaches in from the right
 * edge of the screen, and stays there as the page scrolls. Only with Festive
 * on, only in autumn; it takes no clicks and is hidden from screen readers.
 */
export function FestiveBat() {
  const season = useSeason();
  const festive = useFestive();
  if (season !== "autumn" || !festive) return null;
  return (
    <div className="season-bat" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={BAT_ART.src} alt="" width={BAT_ART.width} height={BAT_ART.height} decoding="async" />
    </div>
  );
}
