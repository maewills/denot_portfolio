"use client";

import { useEffect, useRef, type RefObject } from "react";
import { CONSENT_CLOSED_EVENT, readConsent } from "@/lib/analytics";
import { prefersReducedMotion } from "@/lib/hooks/reduced-motion";
import { wasAsked } from "@/lib/season/storage";
import { canAnimate, flyLeaf } from "./bookmark-motion";

/** The hero's night-to-day opening has finished by now (Hero.tsx: 5.5 s). */
export const PROMPT_AFTER_MS = 5600;
/** With reduced motion there is no opening to wait for, only a moment. */
const REDUCED_AFTER_MS = 1200;
/** After the cookie banner is answered, a breath before the leaf. */
const AFTER_BANNER_MS = 900;
/** After the leaf lands, the picker pulses this long before the bookmark comes. */
const PING_BEFORE_MS = 450;
const PING_MS = 2400;

/** Where the bookmark hangs from: the season picker, if it is shown. */
export type Clasp = { picker: HTMLElement; rect: DOMRect } | null;

/**
 * The wait before the bookmark comes, once per browser (until `wasAsked`):
 * for the opening to play (`PROMPT_AFTER_MS`), then for the cookie banner to
 * be answered, then a leaf (`leafRef`) flies to the season picker, which
 * pulses, and `arrive` is called. `place` runs first, measures where the
 * bookmark is to hang and returns the picker; with no picker shown, reduced
 * motion, or no Web Animations, `arrive` is called with no flight.
 * Unmounting stops it wherever it has got to.
 */
export function useLeafArrival(leafRef: RefObject<HTMLElement | null>, place: () => Clasp, arrive: () => void): void {
  const placeRef = useRef(place);
  const arriveRef = useRef(arrive);
  useEffect(() => {
    placeRef.current = place;
    arriveRef.current = arrive;
  });

  useEffect(() => {
    if (wasAsked()) return;
    const reduced = prefersReducedMotion();
    let cancelled = false;
    const timers: number[] = [];
    const cleanups: (() => void)[] = [];
    const later = (run: () => void, ms: number) => timers.push(window.setTimeout(run, ms));
    const reveal = () => {
      if (!cancelled) arriveRef.current();
    };

    const send = () => {
      if (cancelled || wasAsked()) return;
      const at = placeRef.current();
      const leaf = leafRef.current;
      if (reduced || !at || !leaf || !canAnimate(leaf)) return reveal();
      const { picker, rect } = at;
      const flight = flyLeaf(leaf, rect);
      cleanups.push(() => {
        flight.cancel();
        picker.classList.remove("season-ping");
      });
      flight.onfinish = () => {
        picker.classList.add("season-ping");
        later(reveal, PING_BEFORE_MS);
        later(() => picker.classList.remove("season-ping"), PING_MS);
      };
    };

    const afterOpening = () => {
      if (readConsent() !== "unset") return send();
      // The cookie banner is up: wait until it has been answered.
      const onClosed = () => later(send, AFTER_BANNER_MS);
      window.addEventListener(CONSENT_CLOSED_EVENT, onClosed, { once: true });
      cleanups.push(() => window.removeEventListener(CONSENT_CLOSED_EVENT, onClosed));
    };
    later(afterOpening, reduced ? REDUCED_AFTER_MS : PROMPT_AFTER_MS);

    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [leafRef]);
}
