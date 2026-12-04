"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PICKER_IN, navEntranceDelay } from "@/components/nav-entrance";
import { EVENTS, readConsent, track } from "@/lib/analytics";
import { CONSENT_CLOSED_EVENT } from "@/lib/analytics/consent";
import { fillIn, makeT, type Words } from "@/lib/copy/words";
import { seasonOutside, type Season } from "@/lib/season/season";
import { isStartingAgain, setFestive, setSeason, useFestive, useSeason } from "@/lib/season/store";
import { bookmarkHeld, holdBookmark, markAsked, releaseBookmark, wasAsked } from "@/lib/season/storage";
import { Switch } from "./SeasonControls";

/** The hero's night-to-day opening has finished by now (Hero.tsx: 5.5 s). */
export const PROMPT_AFTER_MS = 5600;

/**
 * Out when a change of season started the page again, it comes back with its
 * clasp: as the season picker fades in with the nav (Nav.tsx), so does it.
 */
export const BACK_AFTER_MS = (navEntranceDelay(true) + PICKER_IN.after) * 1000;
export const BACK_FADE_MS = PICKER_IN.duration * 1000;
/** The picker's own fade (GSAP's power2.inOut). */
const BACK_EASE = "cubic-bezier(.45,0,.55,1)";

const PICKER = '[data-season-controls="nav"] .season-picker';

/**
 * How the bookmark was put away (season_prompt_closed's `how`): answered
 * with Done or Escape, or rolled up because the visitor went on browsing.
 */
export type PutAway = "done" | "escape" | "clicked_away" | "scrolled" | "tabbed_away" | "left_page";

/** Scrolling this far, either way, while the bookmark is out is browsing on. */
export const SCROLL_AWAY_PX = 48;

/** Rolling the sheet back up into the top of the page. */
const ROLL_UP_MS = 900;
const ROLL_UP_EASE = "cubic-bezier(.55,.05,.35,1)";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Left behind with its page: put away for good, with nothing to roll up. */
function leftBehind(beforeUnload: boolean): void {
  markAsked();
  track(EVENTS.seasonPromptClosed, { how: "left_page" satisfies PutAway }, { beforeUnload });
}

/**
 * The opening bookmark. Once per browser, on the home page, after autumn's
 * opening has played and the cookie banner is out of the way: a leaf flies
 * to the season picker, the picker pulses, and a paper bookmark unrolls
 * from the top of the page with two questions, "Update season?" and "Get
 * festive?". Its ribbon is sewn in at the top edge and runs behind the
 * picker, which holds it like a clasp; the sheet hangs below the nav. It is
 * printed like the rest of the site: its floral corners and swash, its
 * switches, its bookplate button.
 *
 * It is not a modal: the page stays usable. Done or Escape puts it away;
 * so does going on browsing without answering it: a click elsewhere,
 * scrolling or tabbing out of it rolls it back up into the top of the page,
 * and going to another page, reloading or closing the tab leaves it behind.
 * Either way it is put away for good. With reduced motion it simply appears
 * and disappears.
 *
 * Changing season is answering it, not going on browsing: on the home page
 * that starts the page again (store.ts), and the bookmark stays out. It does
 * not fly in or unroll a second time: it comes back with the nav, hanging
 * where it was, its season switch on, Get festive? still to answer.
 */
export function SeasonPrompt({ words }: { words: Words }) {
  const t = makeT(words);
  const season = useSeason();
  const festive = useFestive();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [outside, setOutside] = useState<Season>("autumn");
  const [right, setRight] = useState(12);
  const [drop, setDrop] = useState(64);
  const cardRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const rollRef = useRef<HTMLDivElement>(null);
  const leafRef = useRef<HTMLImageElement>(null);
  /** The unrolling (sheet, roll, swing), so rolling up can turn it round. */
  const unrollRef = useRef<Animation[]>([]);
  const leavingRef = useRef(false);
  /** Out, and not yet put away: shown, and not answered, rolled up or left behind. */
  const outRef = useRef(false);
  /** Out across the page starting again: it comes back rather than unrolling. Read once. */
  const heldRef = useRef<boolean | null>(null);

  // Wait for the opening, then for the cookie banner, then send the leaf.
  // Or, held across the page starting again, come back with the nav.
  useEffect(() => {
    if (wasAsked()) {
      releaseBookmark();
      return;
    }
    const reduced = reducedMotion();
    let cancelled = false;
    const timers: number[] = [];
    const cleanups: (() => void)[] = [];
    const stop = () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      cleanups.forEach((cleanup) => cleanup());
    };

    /** Hangs it under the picker; on a phone the picker is in the menu, so under the nav's right edge. */
    const place = () => {
      const picker = document.querySelector<HTMLElement>(PICKER);
      const rect = picker?.getBoundingClientRect();
      const visible = !!rect && rect.width > 0;
      setRight(visible ? Math.max(8, window.innerWidth - (rect.left + rect.width / 2) - 118) : 12);
      // The ribbon is sewn in at the top of the page; the sheet hangs just below the nav bar.
      setDrop(document.querySelector("nav")?.offsetHeight ?? 64);
      setOutside(seasonOutside());
      return visible ? { picker, rect } : null;
    };

    if ((heldRef.current ??= bookmarkHeld())) {
      // It never went away: no leaf, no unrolling, and not shown again for
      // analytics. The picker comes in with the nav; it comes back with it.
      timers.push(
        window.setTimeout(
          () => {
            if (cancelled) return;
            releaseBookmark();
            if (wasAsked()) return; // put away meanwhile, in another tab
            place();
            outRef.current = true;
            setOpen(true);
          },
          reduced ? 0 : BACK_AFTER_MS,
        ),
      );
      return stop;
    }

    const show = () => {
      if (cancelled || wasAsked()) return;
      const at = place();
      const reveal = () => {
        if (cancelled) return;
        outRef.current = true;
        setOpen(true);
        track(EVENTS.seasonPromptShown, { outside: seasonOutside() });
      };
      const leaf = leafRef.current;
      if (reduced || !at || !leaf || typeof leaf.animate !== "function") return reveal();

      const { picker, rect } = at;
      const endX = rect.left + rect.width / 2 - 23;
      const endY = rect.top + rect.height / 2 - 23;
      const startX = window.innerWidth * 0.22;
      const startY = window.innerHeight * 0.78;
      const flight = leaf.animate(
        [
          { transform: `translate(${startX}px,${startY}px) rotate(0deg) scale(1.3)`, opacity: 0 },
          { transform: `translate(${startX + (endX - startX) * 0.35}px,${startY - 60}px) rotate(140deg) scale(1.3)`, opacity: 1, offset: 0.25 },
          { transform: `translate(${startX + (endX - startX) * 0.7}px,${endY + 190}px) rotate(300deg) scale(1.1)`, opacity: 1, offset: 0.65 },
          { transform: `translate(${endX}px,${endY}px) rotate(520deg) scale(.5)`, opacity: 0 },
        ],
        { duration: 1900, easing: "cubic-bezier(.45,.05,.3,1)" },
      );
      cleanups.push(() => {
        flight.cancel();
        picker?.classList.remove("season-ping");
      });
      flight.onfinish = () => {
        picker?.classList.add("season-ping");
        timers.push(window.setTimeout(reveal, 450));
        timers.push(window.setTimeout(() => picker?.classList.remove("season-ping"), 2400));
      };
    };

    const afterOpening = () => {
      if (readConsent() !== "unset") return show();
      // The cookie banner is up: wait until it has been answered.
      const onClosed = () => timers.push(window.setTimeout(show, 900));
      window.addEventListener(CONSENT_CLOSED_EVENT, onClosed, { once: true });
      cleanups.push(() => window.removeEventListener(CONSENT_CLOSED_EVENT, onClosed));
    };
    timers.push(window.setTimeout(afterOpening, reduced ? 1200 : PROMPT_AFTER_MS));

    return stop;
  }, []);

  /** Puts the bookmark away for good, rolling it back up unless motion is reduced. */
  const close = useCallback((how: PutAway) => {
    if (!outRef.current || leavingRef.current) return;
    outRef.current = false;
    markAsked();
    track(EVENTS.seasonPromptClosed, { how });
    const card = cardRef.current;
    const active = document.activeElement;
    const focusInside = !card || active === document.body || card.contains(active);
    if (how === "done" || how === "escape") {
      // Answered: the keyboard goes back to the picker.
      if (focusInside) document.querySelector<HTMLElement>(`${PICKER} input:checked`)?.focus({ preventScroll: true });
    } else if (card?.contains(active)) {
      // Browsing on: the focus is let go, never handed to the picker, where
      // the next arrow key (say, after scrolling with Space) would change
      // the season.
      (active as HTMLElement).blur();
    }
    const body = bodyRef.current;
    const roll = rollRef.current;
    if (!card || !body || !roll || reducedMotion() || typeof card.animate !== "function") return setOpen(false);

    leavingRef.current = true;
    setLeaving(true);
    const gone = () => {
      card.style.visibility = "hidden"; // no flash of the whole sheet before it unmounts
      leavingRef.current = false;
      setLeaving(false);
      setOpen(false);
    };
    const [sheet, sheetRoll] = unrollRef.current;
    if (sheet?.playState === "running" && sheetRoll) {
      // Still unrolling: turn round and roll back up from where it has got to.
      for (const run of [sheet, sheetRoll]) {
        run.effect?.updateTiming({ fill: "both" }); // hold rolled up at the end
        run.playbackRate = 1.4;
        run.reverse();
      }
      sheet.onfinish = gone;
      return;
    }
    const height = card.offsetHeight;
    const timing = { duration: ROLL_UP_MS, easing: ROLL_UP_EASE, fill: "forwards" as const };
    body.animate(
      [{ clipPath: "inset(0 -40px -40px -40px)" }, { clipPath: "inset(0 -40px 100% -40px)", offset: 0.9 }, { clipPath: "inset(0 -40px 100% -40px)" }],
      timing,
    );
    roll
      .animate(
        [
          { transform: `translateY(${height}px) scaleY(.2)`, opacity: 0 },
          { opacity: 1, offset: 0.12 },
          { transform: "translateY(0) scaleY(1.5)", opacity: 1, offset: 0.9 },
          { transform: "translateY(0) scaleY(.6)", opacity: 0 },
        ],
        timing,
      )
      .finished.then(gone, gone);
  }, []);

  // Unroll behind a paper roll, then settle with a small swing. Started
  // before the first paint, so the whole sheet never shows for a frame.
  useLayoutEffect(() => {
    if (!open) return;
    const card = cardRef.current;
    const body = bodyRef.current;
    const roll = rollRef.current;
    if (!card || !body || !roll) return;
    // Take focus only if the visitor is not already somewhere else. The
    // bookmark itself takes it, so a screen reader reads it out and Tab goes
    // on to its first switch, with no ring drawn round a switch nobody chose.
    if (document.activeElement === document.body) card.focus({ preventScroll: true });
    if (reducedMotion() || typeof card.animate !== "function") return;
    if (heldRef.current) {
      // Back with its clasp, hanging where it was: it fades in with the picker.
      const fade = card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: BACK_FADE_MS, easing: BACK_EASE });
      return () => fade.cancel();
    }
    const ease = "cubic-bezier(.33,.7,.25,1)";
    const height = card.offsetHeight;
    const runs = [
      body.animate([{ clipPath: "inset(0 -40px 100% -40px)" }, { clipPath: "inset(0 -40px -40px -40px)" }], { duration: 1100, easing: ease }),
      roll.animate(
        [
          { transform: "translateY(0) scaleY(1.5)", opacity: 1 },
          { opacity: 1, offset: 0.85 },
          { transform: `translateY(${height}px) scaleY(.2)`, opacity: 0 },
        ],
        { duration: 1100, easing: ease },
      ),
      card.animate(
        [{ transform: "rotate(0)" }, { transform: "rotate(2.2deg)" }, { transform: "rotate(-1.4deg)" }, { transform: "rotate(.6deg)" }, { transform: "rotate(0)" }],
        { duration: 1600, delay: 1050, easing: "ease-in-out" },
      ),
    ];
    unrollRef.current = runs;
    return () => {
      unrollRef.current = [];
      runs.forEach((run) => run.cancel());
    };
  }, [open]);

  // Escape puts it away. Going on browsing without answering it rolls it up:
  // a click anywhere else, scrolling, or Tab taking the focus out of it.
  useEffect(() => {
    if (!open) return;
    const card = cardRef.current;
    // The picker is its clasp, not "elsewhere".
    const inside = (target: EventTarget | null) =>
      target instanceof Node && (!!card?.contains(target) || (target instanceof Element && !!target.closest("[data-season-controls]")));
    const from = window.scrollY;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close("escape");
    };
    const onPointer = (event: PointerEvent) => {
      if (!inside(event.target)) close("clicked_away");
    };
    const onFocus = (event: FocusEvent) => {
      if (!inside(event.target)) close("tabbed_away");
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - from) > SCROLL_AWAY_PX) close("scrolled");
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("focusin", onFocus);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("focusin", onFocus);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open, close]);

  // Going to another page with it still out (a link reached by keyboard,
  // Back) leaves it behind with the page: put away for good all the same.
  // Every page has its own nav, so there is no bookmark left to roll up.
  useEffect(
    () => () => {
      if (!outRef.current) return;
      outRef.current = false;
      leftBehind(false);
    },
    [],
  );

  // So does the page going altogether: a reload, the tab closed, a link out
  // of the site. React has no say as a page unloads, so this listens for it.
  // Only a change of season starting the page again keeps it out: it comes
  // back on the new page (above).
  useEffect(() => {
    const onHide = (event: PageTransitionEvent) => {
      if (!outRef.current) return;
      // Handed over to the page that loads next: this one lets go of it.
      outRef.current = false;
      if (isStartingAgain()) return holdBookmark();
      leftBehind(true);
      // Back from the back/forward cache, it is not still hanging there.
      if (event.persisted) flushSync(() => setOpen(false));
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, []);

  const inSeason = outside === "autumn";
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- one of the falling leaves, already loaded */}
      <img ref={leafRef} className="season-guide" src="/leaf 3.png" alt="" aria-hidden="true" loading="lazy" />
      {open && (
        <div
          ref={cardRef}
          className="season-bookmark"
          role="dialog"
          aria-labelledby="season-bookmark-title"
          tabIndex={-1}
          data-leaving={leaving || undefined}
          inert={leaving}
          style={{ right, "--bm-drop": `${drop}px` } as React.CSSProperties}
        >
          <div ref={bodyRef} className="bm-body">
            {/* Sewn in at the top edge of the page, like a book's ribbon at its
                headband; it runs behind the season picker, its clasp. */}
            <i className="bm-headband" aria-hidden="true" />
            <div className="bm-ribbon" aria-hidden="true" />
            {/* One sheet of paper, printed: the site's corner sprigs and swash in
                pumpkin, a double rule round it, its switches and its bookplate button. */}
            <div className="bm-paper">
              <i className="bm-corner bm-corner-tl" aria-hidden="true" />
              <i className="bm-corner bm-corner-tr" aria-hidden="true" />
              <i className="bm-corner bm-corner-br" aria-hidden="true" />
              <i className="bm-corner bm-corner-bl" aria-hidden="true" />
              <p id="season-bookmark-title" className="bm-motto">
                {t("nav.season.prompt.motto.1")}
                <br />
                {t("nav.season.prompt.motto.2")}
                <br />
                {t("nav.season.prompt.motto.3")}
                <br />
                {t("nav.season.prompt.motto.4")}
              </p>
              <span className="orn-flourish bm-flourish" aria-hidden="true" />
              <p className="bm-label">
                <span className="orn-fleuron" aria-hidden="true" />
                {t("nav.season.prompt.tag")}
                <span className="orn-fleuron orn-fleuron-flip" aria-hidden="true" />
              </p>
              <div className="bm-row">
                <span>
                  <b>{t("nav.season.prompt.update")}</b>
                  <small>
                    {inSeason
                      ? t("nav.season.prompt.update.inSeason")
                      : fillIn(t("nav.season.prompt.update.switch"), { season: t(`nav.season.${outside}`).toLowerCase() })}
                  </small>
                </span>
                {inSeason ? (
                  <button type="button" role="switch" aria-checked="true" aria-label={t("nav.season.prompt.update.label")} className="season-switch" disabled>
                    <i aria-hidden="true" />
                  </button>
                ) : (
                  <Switch on={season === outside} label={t("nav.season.prompt.update.label")} onChange={(on) => setSeason(on ? outside : "autumn", "prompt")} />
                )}
              </div>
              <div className="bm-row">
                <span>
                  <b>{t("nav.season.prompt.festive")}</b>
                  <small>{t(`nav.season.festive.${season}`)}</small>
                </span>
                <Switch on={festive} label={t("nav.season.prompt.festive.label")} onChange={(on) => setFestive(on, "prompt")} />
              </div>
              <button type="button" className="btn btn-primary btn-small bm-done" onClick={() => close("done")}>
                {t("nav.season.prompt.done")}
              </button>
            </div>
          </div>
          <div ref={rollRef} className="bm-roll" aria-hidden="true" />
        </div>
      )}
    </>
  );
}
