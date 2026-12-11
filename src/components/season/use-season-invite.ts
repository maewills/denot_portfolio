"use client";

import { useEffect, useState, type RefObject } from "react";
import { CONSENT_CLOSED_EVENT, readConsent } from "@/lib/analytics";
import { prefersReducedMotion } from "@/lib/browser/reduced-motion";
import { AFTER_BANNER_MS } from "@/lib/season/bookmark-stay";
import { INVITE_AFTER_MS, INVITE_STEP_MS, INVITE_STEPS } from "@/lib/season/picker";
import { inviteDue, markInvited, markPickerFound } from "@/lib/season/storage";

/** What finding the picker is: a pointer over it or on it, or the keyboard's focus in it. */
const FOUND = ["pointerenter", "pointerdown", "focusin"] as const;

/**
 * The picker's invite (picker.ts): the step it is at, 0 to INVITE_STEPS - 1,
 * while it plays, and null the rest of the time. While it is due
 * (`inviteDue`; `bookmarkHere` says whether the opening bookmark can drop on
 * this page), it waits INVITE_AFTER_MS for the opening, then for the cookie
 * banner to be answered, then, were the tab hidden, for the visitor to come
 * back to it, and plays once, counted (`markInvited`). Never with reduced
 * motion. A visitor who finds the picker first (`FOUND`, on `ref`) needs no
 * invite: it stops, wherever it has got to, and never plays for them again
 * (`markPickerFound`). Unmounting stops it too.
 */
export function useSeasonInvite(ref: RefObject<HTMLElement | null>, bookmarkHere: boolean): number | null {
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => {
    const picker = ref.current;
    if (!picker || prefersReducedMotion() || !inviteDue(bookmarkHere)) return;
    let over = false;
    const timers: number[] = [];
    const cleanups: (() => void)[] = [];
    const later = (run: () => void, ms: number) => timers.push(window.setTimeout(run, ms));
    const stop = () => {
      over = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      cleanups.forEach((cleanup) => cleanup());
    };
    const listen = (target: EventTarget, type: string, run: () => void) => {
      target.addEventListener(type, run, { once: true });
      cleanups.push(() => target.removeEventListener(type, run));
    };

    const found = () => {
      markPickerFound();
      stop();
      setStep(null);
    };
    for (const type of FOUND) listen(picker, type, found);

    const play = () => {
      if (over || !inviteDue(bookmarkHere) || picker.getClientRects().length === 0) return;
      // Played in a tab no one is looking at, it would be counted and never seen.
      if (document.hidden) return listen(document, "visibilitychange", play);
      markInvited();
      for (let n = 0; n < INVITE_STEPS; n++) later(() => setStep(n), n * INVITE_STEP_MS);
      later(() => setStep(null), INVITE_STEPS * INVITE_STEP_MS);
    };
    const afterOpening = () => {
      if (readConsent() !== "unset") return play();
      // The cookie banner is up: wait until it has been answered.
      listen(window, CONSENT_CLOSED_EVENT, () => later(play, AFTER_BANNER_MS));
    };
    later(afterOpening, INVITE_AFTER_MS);

    return stop;
  }, [ref, bookmarkHere]);

  return step;
}
