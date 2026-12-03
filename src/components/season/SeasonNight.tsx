"use client";

import { useEffect, useRef } from "react";
import { SEASON_NIGHT_EVENT } from "@/lib/season/store";
import { NIGHT_RGB, type Season } from "@/lib/season/season";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/** Dusk, then dawn, in milliseconds. */
export const DUSK_MS = 500;
export const DAWN_MS = 2600;

/**
 * Night between seasons. A change of season is never a colour fade: dusk
 * falls over the whole window, the moon shows, the season swaps underneath
 * in the dark, and day breaks on the new one. The sky is the season being
 * arrived at. The hero's own opening (Hero.tsx) is separate and untouched.
 */
export function SeasonNight() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return;
    let running: Animation | null = null;

    const onNight = (event: Event) => {
      const { swap, season } = (event as CustomEvent<{ swap: () => void; season: Season }>).detail;
      event.preventDefault(); // this component makes the swap, at full dark
      running?.cancel();
      el.style.setProperty("--season-night-rgb", NIGHT_RGB[season].replace(/,/g, " "));
      el.style.visibility = "visible";
      const from = Number(getComputedStyle(el).opacity) || 0;
      running = el.animate([{ opacity: from }, { opacity: 1 }], { duration: DUSK_MS, easing: "ease-in", fill: "forwards" });
      running.onfinish = () => {
        swap();
        // Sections may have changed height; let scroll-driven motion re-measure.
        requestAnimationFrame(() => ScrollTrigger.refresh());
        running = el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], {
          duration: DAWN_MS,
          easing: "ease-in-out",
          fill: "forwards",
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
      gsap.killTweensOf(el);
    };
  }, []);

  return (
    <div ref={ref} className="season-night" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- the hero's own moon, same picture */}
      <img src="/moon.png" alt="" />
    </div>
  );
}
