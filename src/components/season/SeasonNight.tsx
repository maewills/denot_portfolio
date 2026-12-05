"use client";

import { useEffect, useRef } from "react";
import { RESTART_GRACE_MS, SEASON_NIGHT_EVENT, pageReload, type NightDetail } from "@/lib/season/store";
import { NIGHT_RGB } from "@/lib/season/season";
import { ScrollTrigger } from "@/lib/gsap";

/** Dusk, then dawn, in milliseconds. */
export const DUSK_MS = 500;
export const DAWN_MS = 2600;

/**
 * Night between seasons. A change of season is never a colour fade: dusk
 * falls over the whole window, the moon shows, the season swaps underneath
 * in the dark, and day breaks on the new one. The sky is the season being
 * arrived at.
 *
 * On the home page the night does not lift: at full dark the page starts
 * again from the top (store.ts), and the hero's own opening (Hero.tsx), which
 * starts in the dark, is the day breaking on the new season. There the dusk
 * falls exactly as far as the night the page opens on (`data-restart`,
 * seasons.css), and the page's own pieces (its words, the nav, the lightbulb,
 * the cookie pop-up) go with the day (`data-night="restart"` on <html>), so
 * what is left under the night is just the landscape the page that starts
 * again opens on: the reload itself cannot be seen.
 */
export function SeasonNight() {
  const ref = useRef<HTMLDivElement>(null);

  // The page that a change of season started again has loaded: settle it.
  useEffect(() => pageReload.settle(), []);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return;
    const root = document.documentElement;
    let running: Animation | null = null;
    // The swap of the change this took on, until dusk has made it. A newer
    // change replaces it (only the season arrived at is shown); one left when
    // the night goes is made there and then, without the night.
    let unswapped: (() => void) | null = null;
    let comingBack = 0;
    const piecesBack = () => {
      window.clearTimeout(comingBack);
      delete root.dataset.night;
    };

    const onNight = (event: Event) => {
      const { swap, season, restart } = (event as CustomEvent<NightDetail>).detail;
      event.preventDefault(); // this component makes the swap, at full dark
      running?.cancel();
      unswapped = swap;
      el.style.setProperty("--season-night-rgb", NIGHT_RGB[season].replace(/,/g, " "));
      el.toggleAttribute("data-restart", restart);
      piecesBack();
      if (restart) root.dataset.night = "restart";
      el.style.visibility = "visible";
      const from = Number(getComputedStyle(el).opacity) || 0;
      running = el.animate([{ opacity: from }, { opacity: 1 }], { duration: DUSK_MS, easing: "ease-in", fill: "forwards" });
      running.onfinish = () => {
        unswapped = null;
        swap();
        // Sections may have changed height; let scroll-driven motion re-measure.
        if (!restart) requestAnimationFrame(() => ScrollTrigger.refresh());
        // Starting again, the page stays dark until it reloads; day breaks
        // here only if it is somehow still here after the grace, and its
        // pieces come back with it.
        if (restart) comingBack = window.setTimeout(piecesBack, RESTART_GRACE_MS);
        running = el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], {
          duration: DAWN_MS,
          delay: restart ? RESTART_GRACE_MS : 0,
          easing: "ease-in-out",
          fill: "both",
        });
        running.onfinish = () => {
          el.style.visibility = "hidden";
          running?.cancel();
          running = null;
        };
      };
    };

    window.addEventListener(SEASON_NIGHT_EVENT, onNight);
    return () => {
      window.removeEventListener(SEASON_NIGHT_EVENT, onNight);
      running?.cancel();
      piecesBack();
      unswapped?.();
    };
  }, []);

  return (
    <div ref={ref} className="season-night" aria-hidden="true">
      {/* the hero's own moon; a background so it is only fetched when night first falls */}
      <span className="season-night-moon" />
    </div>
  );
}
