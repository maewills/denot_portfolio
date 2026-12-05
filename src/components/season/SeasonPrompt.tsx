"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { EVENTS, readConsent, track } from "@/lib/analytics";
import { CONSENT_CLOSED_EVENT } from "@/lib/analytics/consent";
import { watchLeaving, type Going, type LeavingWatch } from "@/lib/analytics/leaving";
import { fillIn, makeT, type Words } from "@/lib/copy/words";
import { seasonOutside, type Season } from "@/lib/season/season";
import { SEASON_CHOSEN_EVENT, setSeason, useSeason, type ChosenDetail } from "@/lib/season/store";
import { ACTION_GAP_MS, ROLL_UP_ON_ACTION, SCROLL_AWAY_PX, STAY_MS } from "@/lib/season/bookmark-stay";
import { ASKED_KEY, READ_MS, markAsked, markGlimpsed, wasAsked } from "@/lib/season/storage";
import { Switch } from "./SeasonControls";

/** The hero's night-to-day opening has finished by now (Hero.tsx: 5.5 s). */
export const PROMPT_AFTER_MS = 5600;

const PICKER = '[data-season-controls="nav"] .season-picker';

/**
 * How the bookmark was put away (season_prompt_closed's `how`): answered
 * by changing season (with its switch or the picker, its clasp) or with
 * Escape, or rolled up because the visitor went on browsing (named for the
 * action that rolled it up).
 */
export type PutAway = "escape" | "switched" | "clicked_away" | "scrolled" | "tabbed_away" | "left_page";

/** Answered: the keyboard goes back to the picker. */
const ANSWERED: ReadonlySet<PutAway> = new Set(["escape", "switched"]);

/** Rolling the sheet back up into the top of the page. */
const ROLL_UP_MS = 900;
const ROLL_UP_EASE = "cubic-bezier(.55,.05,.35,1)";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Left behind with its page: put away for good, with nothing to roll up,
 * unless the page went before it could be read (`READ_MS`), whatever took it
 * (a reload, Back, another page): then it drops again on the next page load,
 * once (`markGlimpsed`), and says so (`drops_again`). Said with how the page
 * went, as far as it can tell (leaving.ts), how long it had been out
 * (`out_ms`) and the visitor's actions on the page meanwhile (`actions`).
 *
 * `cleared`: the site's storage was emptied under the page while it was
 * there. The visitor is to be asked afresh, so nothing is written back into
 * the storage they have just emptied, and it drops again on the next load.
 */
function leftBehind(going: Going, watch: LeavingWatch | null, shownAt: number, actions: number, cleared: boolean): void {
  watch?.stop();
  const out_ms = Date.now() - shownAt;
  const drops_again = cleared || (out_ms < READ_MS ? markGlimpsed() : (markAsked(), false));
  const leaving = watch?.read(going) ?? { left_by: "unknown", pulled_down: false };
  track(
    EVENTS.seasonPromptClosed,
    { how: "left_page" satisfies PutAway, ...leaving, out_ms, actions, drops_again },
    { beforeUnload: going === "page" },
  );
}

/**
 * The opening bookmark. Once per browser, on the home page, after autumn's
 * opening has played and the cookie banner is out of the way: a leaf flies
 * to the season picker, the picker pulses, and a paper bookmark unrolls
 * from the top of the page asking "Update season?". Its ribbon is sewn in
 * at the top edge and runs behind the picker, which holds it like a clasp;
 * the sheet hangs below the nav. It is printed like the rest of the site:
 * its floral corners and swash, and its switch. (Festive is not asked: it
 * is the lightbulb in the corner, an easter egg.)
 *
 * It is not a modal: the page stays usable, and it has no button to put it
 * away. Changing season answers it (below), and Escape puts it away; so
 * does going on browsing without answering it, but not in a hurry: it
 * stays out for `STAY_MS` whatever the visitor does, and after that rolls
 * back up into the top of the page on their third action on the page
 * (`ROLL_UP_ON_ACTION`: a scroll, a click elsewhere, Tab out of it), never
 * while they keep still. Going to another page, reloading or closing the
 * tab leaves it behind. Either way it is put away for good, unless its
 * page went before it could be read: then it drops again on the next page
 * load, once. With reduced motion it simply appears and disappears.
 *
 * Changing season, with its switch or the picker, answers it: it rolls up
 * as night falls, and the page that starts again (store.ts) does not bring
 * it back. It drops once.
 */
export function SeasonPrompt({ words }: { words: Words }) {
  const t = makeT(words);
  const season = useSeason();
  const [open, setOpen] = useState(false);
  /** The season just chosen from it: shown on its switch as it rolls up, before the page has it. */
  const [chosen, setChosen] = useState<Season | null>(null);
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
  /** While it is out: how the page might go, when it came out (Date.now()), and the visitor's actions on the page since. */
  const watchRef = useRef<LeavingWatch | null>(null);
  const shownAtRef = useRef(0);
  const actionsRef = useRef(0);
  /** The site's storage was emptied under the page: by the browser's own "Delete browsing data", its developer tools, or another tab. */
  const clearedRef = useRef(false);
  /** Its page went with it out: put away for good, said with how the page went. */
  const leaveBehind = useCallback((going: Going) => {
    if (!outRef.current) return;
    outRef.current = false;
    const watch = watchRef.current;
    watchRef.current = null;
    leftBehind(going, watch, shownAtRef.current, actionsRef.current, clearedRef.current);
  }, []);

  // Emptied storage tells every open page of the site, with no key (all of
  // it went) or with this one's key and no value. A page that then went on to
  // write "asked" as it left would put back what the visitor had just
  // cleared: the reload after "Delete browsing data" found the bookmark
  // already answered, and never dropped it.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea && event.storageArea !== window.localStorage) return;
      if (event.key === null || (event.key === ASKED_KEY && event.newValue === null)) clearedRef.current = true;
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Wait for the opening, then for the cookie banner, then send the leaf.
  useEffect(() => {
    if (wasAsked()) return;
    const reduced = reducedMotion();
    let cancelled = false;
    const timers: number[] = [];
    const cleanups: (() => void)[] = [];
    const stop = () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      cleanups.forEach((cleanup) => cleanup());
    };

    /** Hangs it under the picker, in the bar at every width; were the picker ever hidden, under the nav's right edge. */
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

    const show = () => {
      if (cancelled || wasAsked()) return;
      const at = place();
      const reveal = () => {
        if (cancelled) return;
        outRef.current = true;
        watchRef.current = watchLeaving();
        shownAtRef.current = Date.now();
        actionsRef.current = 0;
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
    watchRef.current?.stop();
    watchRef.current = null;
    markAsked();
    // Answered by changing season, the home page starts again straight after.
    track(
      EVENTS.seasonPromptClosed,
      { how, out_ms: Date.now() - shownAtRef.current, actions: actionsRef.current },
      { beforeUnload: how === "switched" },
    );
    const card = cardRef.current;
    const active = document.activeElement;
    const focusInside = !card || active === document.body || card.contains(active);
    if (ANSWERED.has(how)) {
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

  // Changing season answers it, with its switch or the picker, its clasp:
  // it rolls up as night falls over the page. Escape puts it away. Going on
  // browsing without answering it rolls it up, but only once it has been
  // out for STAY_MS, and only on the visitor's third action on the page
  // (ROLL_UP_ON_ACTION): a scroll, a click anywhere else, Tab taking the
  // focus out of it. Actions before STAY_MS count; it waits for the next
  // one after it, so it never goes by itself while the visitor keeps still.
  useEffect(() => {
    if (!open) return;
    const card = cardRef.current;
    // The picker is its clasp, not "elsewhere".
    const inside = (target: EventTarget | null) =>
      target instanceof Node && (!!card?.contains(target) || (target instanceof Element && !!target.closest("[data-season-controls]")));
    /** When the last action went on; what runs on from it within ACTION_GAP_MS is the same action. */
    let actedAt = -Infinity;
    const acted = (how: PutAway) => {
      const now = Date.now();
      if (now - actedAt > ACTION_GAP_MS) actionsRef.current += 1;
      actedAt = now;
      if (actionsRef.current >= ROLL_UP_ON_ACTION && now - shownAtRef.current >= STAY_MS) close(how);
    };
    /** A scroll starts where the page last came to rest, and is an action once it has gone SCROLL_AWAY_PX from there. */
    let y = window.scrollY;
    let from = y;
    let scrolledAt = -Infinity;
    const onScroll = () => {
      const now = Date.now();
      if (now - scrolledAt > ACTION_GAP_MS) from = y;
      scrolledAt = now;
      y = window.scrollY;
      if (Math.abs(y - from) > SCROLL_AWAY_PX) acted("scrolled");
    };
    const onChosen = (event: Event) => {
      setChosen((event as CustomEvent<ChosenDetail>).detail.season);
      close("switched");
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close("escape");
    };
    // A click, not a press: on a touch screen every swipe starts with a
    // press, and a swipe is a scroll. A press is only remembered, so that
    // the focus a click gives (before the click itself comes) is named for
    // the click, not for Tab.
    let pressedAt = -Infinity;
    const onPress = () => {
      pressedAt = Date.now();
    };
    const onClick = (event: MouseEvent) => {
      if (!inside(event.target)) acted("clicked_away");
    };
    const onFocus = (event: FocusEvent) => {
      if (!inside(event.target)) acted(Date.now() - pressedAt <= ACTION_GAP_MS ? "clicked_away" : "tabbed_away");
    };
    window.addEventListener(SEASON_CHOSEN_EVENT, onChosen);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("focusin", onFocus, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener(SEASON_CHOSEN_EVENT, onChosen);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("focusin", onFocus, true);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open, close]);

  // Going to another page with it still out (a link reached by keyboard,
  // Back) leaves it behind with the page: put away for good all the same,
  // unless it had only just come (leftBehind).
  // Every page has its own nav, so there is no bookmark left to roll up.
  useEffect(() => () => leaveBehind("route"), [leaveBehind]);

  // So does the page going altogether: a reload, the tab closed, a link out
  // of the site. React has no say as a page unloads, so this listens for it;
  // without it, the next load flew the leaf in and dropped it all over again.
  useEffect(() => {
    const onHide = (event: PageTransitionEvent) => {
      if (!outRef.current) return;
      leaveBehind("page");
      // Back from the back/forward cache, it is not still hanging there.
      if (event.persisted) flushSync(() => setOpen(false));
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [leaveBehind]);

  const inSeason = outside === "autumn";
  const shown = chosen ?? season;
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
                pumpkin, a double rule round it, and its switch. */}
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
                  <Switch on={shown === outside} label={t("nav.season.prompt.update.label")} onChange={(on) => setSeason(on ? outside : "autumn", "prompt")} />
                )}
              </div>
            </div>
          </div>
          <div ref={rollRef} className="bm-roll" aria-hidden="true" />
        </div>
      )}
    </>
  );
}
