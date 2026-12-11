"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { EVENTS, track } from "@/lib/analytics";
import { watchLeaving, type Going, type LeavingWatch } from "@/lib/analytics/leaving";
import { fillIn } from "@/lib/copy/reader";
import { makeT, type Words } from "@/lib/copy/words";
import { seasonOutside, type Season } from "@/lib/season/season";
import { SEASON_CHOSEN_EVENT, setSeason, useSeason, type ChosenDetail } from "@/lib/season/store";
import { ACTION_GAP_MS, ROLL_UP_ON_ACTION, SCROLL_AWAY_PX, STAY_MS } from "@/lib/season/bookmark-stay";
import { ASKED_KEY, READ_MS, markAsked, markGlimpsed } from "@/lib/season/storage";
import { Switch } from "./SeasonControls";
import { prefersReducedMotion } from "@/lib/browser/reduced-motion";
import { canAnimate, rollUp, unroll } from "./bookmark-motion";
import { useLeafArrival, type Clasp } from "./use-leaf-arrival";

const PICKER = '[data-season-controls="nav"] .season-picker';
/**
 * The picker's control the keyboard goes back to: the season's own radio on
 * a desktop, the one glyph on a phone (SeasonControls.tsx), whichever is
 * drawn.
 */
const pickerControl = () =>
  [...document.querySelectorAll<HTMLElement>(`${PICKER} input:checked, ${PICKER} .season-turn`)].find((el) => el.getClientRects().length > 0);

/**
 * How the bookmark was put away (season_prompt_closed's `how`): answered
 * by changing season (with its switch or the picker, its clasp) or with
 * Escape, or rolled up because the visitor went on browsing (named for the
 * action that rolled it up).
 */
export type PutAway = "escape" | "switched" | "clicked_away" | "scrolled" | "tabbed_away" | "left_page";

/**
 * One time out, from the moment it is shown until it is put away: how the
 * page might go, when it came out (Date.now()), and the visitor's actions on
 * the page since.
 */
type Outing = { watch: LeavingWatch; shownAt: number; actions: number };

/** Answered: the keyboard goes back to the picker. */
const ANSWERED: ReadonlySet<PutAway> = new Set(["escape", "switched"]);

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
function leftBehind(going: Going, { watch, shownAt, actions }: Outing, cleared: boolean): void {
  const out_ms = Date.now() - shownAt;
  const drops_again = cleared || (out_ms < READ_MS ? markGlimpsed() : (markAsked(), false));
  const leaving = watch.read(going);
  track(
    EVENTS.seasonPromptClosed,
    { how: "left_page" satisfies PutAway, ...leaving, out_ms, actions, drops_again },
    { beforeUnload: going === "page" },
  );
}

/**
 * The opening bookmark. Once per browser, on the home page, and only to ask
 * a visitor still in autumn, in a season outside that is not autumn
 * (bookmarkDue in storage.ts), whether they would like the seasons: after
 * autumn's opening has played and the cookie banner is out of the way, a leaf flies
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
 * Changing season, with its switch or the picker, answers it, and turns the
 * seasons on (writeStoredSeason in storage.ts): it rolls up as night falls,
 * and the page that starts again (store.ts) does not bring it back. It drops
 * once.
 */
/**
 * `card` takes the focus now if nothing has it, or later if what has it
 * leaves the page while it is still out and the focus falls to nowhere.
 * Browsers say nothing as a focused element is removed (no blur), so the
 * page is watched until the focus goes anywhere, or the card goes. Returns
 * the call that stops watching.
 */
export function keepFocusFrom(card: HTMLElement): () => void {
  const take = () => card.focus({ preventScroll: true });
  const holder = document.activeElement;
  if (!holder || holder === document.body) {
    take();
    return () => {};
  }
  const stop = () => {
    watch.disconnect();
    document.removeEventListener("focusin", stop, true);
  };
  const watch = new MutationObserver(() => {
    if (holder.isConnected) return;
    stop();
    if (card.isConnected && (!document.activeElement || document.activeElement === document.body)) take();
  });
  watch.observe(document.body, { childList: true, subtree: true });
  document.addEventListener("focusin", stop, true);
  return stop;
}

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
  const sheetRef = useRef<HTMLDivElement>(null);
  const rollRef = useRef<HTMLDivElement>(null);
  const leafRef = useRef<HTMLImageElement>(null);
  /** The unrolling (window, sheet, roll, swing), so rolling up can turn it round. */
  const unrollRef = useRef<Animation[]>([]);
  /** While it is out (shown, and not yet answered, rolled up or left behind): this time out. Else null. */
  const outingRef = useRef<Outing | null>(null);
  /** The site's storage was emptied under the page: by the browser's own "Delete browsing data", its developer tools, or another tab. */
  const clearedRef = useRef(false);

  /** Ends this time out, however it ends: the one place it is let go. Returns it, or null if it was not out. */
  const putAway = useCallback((): Outing | null => {
    const outing = outingRef.current;
    outingRef.current = null;
    outing?.watch.stop();
    return outing;
  }, []);

  /** Its page went with it out: put away for good, said with how the page went. */
  const leaveBehind = useCallback(
    (going: Going) => {
      const outing = putAway();
      if (outing) leftBehind(going, outing, clearedRef.current);
    },
    [putAway],
  );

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

  /** Hangs it under the picker, in the bar at every width; were the picker ever hidden, under the nav's right edge. */
  const place = useCallback((): Clasp => {
    const picker = document.querySelector<HTMLElement>(PICKER);
    const rect = picker?.getBoundingClientRect();
    const visible = !!picker && !!rect && rect.width > 0;
    setRight(visible ? Math.max(8, window.innerWidth - (rect.left + rect.width / 2) - 118) : 12);
    // The ribbon is sewn in at the top of the page; the sheet hangs just below the nav bar.
    setDrop(document.querySelector("nav")?.offsetHeight ?? 64);
    setOutside(seasonOutside());
    return visible ? { picker, rect } : null;
  }, []);

  const reveal = useCallback(() => {
    outingRef.current = { watch: watchLeaving(), shownAt: Date.now(), actions: 0 };
    setOpen(true);
    track(EVENTS.seasonPromptShown, { outside: seasonOutside() });
  }, []);

  // Wait for the opening, then for the cookie banner, then send the leaf.
  useLeafArrival(leafRef, place, reveal);

  /** Puts the bookmark away for good, rolling it back up unless motion is reduced. */
  const close = useCallback((how: PutAway) => {
    // Not out: never shown, or already put away (rolling up, or gone).
    const outing = putAway();
    if (!outing) return;
    markAsked();
    // Answered by changing season, the home page starts again straight after.
    track(
      EVENTS.seasonPromptClosed,
      { how, out_ms: Date.now() - outing.shownAt, actions: outing.actions },
      { beforeUnload: how === "switched" },
    );
    const card = cardRef.current;
    const active = document.activeElement;
    const focusInside = !card || active === document.body || card.contains(active);
    if (ANSWERED.has(how)) {
      // Answered: the keyboard goes back to the picker.
      if (focusInside) pickerControl()?.focus({ preventScroll: true });
    } else if (card?.contains(active)) {
      // Browsing on: the focus is let go, never handed to the picker, where
      // the next arrow key (say, after scrolling with Space) would change
      // the season.
      (active as HTMLElement).blur();
    }
    const body = bodyRef.current;
    const sheet = sheetRef.current;
    const roll = rollRef.current;
    if (!card || !body || !sheet || !roll || prefersReducedMotion() || !canAnimate(card)) return setOpen(false);

    setLeaving(true);
    rollUp(card, body, sheet, roll, unrollRef.current, () => {
      card.style.visibility = "hidden"; // no flash of the whole sheet before it unmounts
      setLeaving(false);
      setOpen(false);
    });
  }, [putAway]);

  // Unroll behind a paper roll, then settle with a small swing. Started
  // before the first paint, so the whole sheet never shows for a frame.
  useLayoutEffect(() => {
    if (!open) return;
    const card = cardRef.current;
    const body = bodyRef.current;
    const sheet = sheetRef.current;
    const roll = rollRef.current;
    if (!card || !body || !sheet || !roll) return;
    // Take focus only if the visitor is not already somewhere else. The
    // bookmark itself takes it, so a screen reader reads it out and Tab goes
    // on to its first switch, with no ring drawn round a switch nobody chose.
    // Where the visitor is can go away under them: the consent banner's
    // button, pressed as the bookmark drops, leaves with its banner. The
    // focus then falls to the page, which is nowhere, and the bookmark takes
    // it as though it had been there all along.
    const stopWatching = keepFocusFrom(card);
    if (prefersReducedMotion() || !canAnimate(card)) return stopWatching;
    const runs = unroll(card, body, sheet, roll);
    unrollRef.current = runs;
    return () => {
      stopWatching();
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
  // Listening from before the first paint, as the count starts (`reveal`):
  // after it, a busy machine could show the bookmark a moment deaf, and a
  // click in that moment went uncounted.
  useLayoutEffect(() => {
    if (!open) return;
    const card = cardRef.current;
    // The picker is its clasp, not "elsewhere".
    const inside = (target: EventTarget | null) =>
      target instanceof Node && (!!card?.contains(target) || (target instanceof Element && !!target.closest("[data-season-controls]")));
    /** When the last action went on; what runs on from it within ACTION_GAP_MS is the same action. */
    let actedAt = -Infinity;
    const acted = (how: PutAway) => {
      const outing = outingRef.current;
      if (!outing) return;
      const now = Date.now();
      if (now - actedAt > ACTION_GAP_MS) outing.actions += 1;
      actedAt = now;
      if (outing.actions >= ROLL_UP_ON_ACTION && now - outing.shownAt >= STAY_MS) close(how);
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
    const onChosen = (event: CustomEvent<ChosenDetail>) => {
      setChosen(event.detail.season);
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
      if (!outingRef.current) return;
      leaveBehind("page");
      // Back from the back/forward cache, it is not still hanging there.
      if (event.persisted) flushSync(() => setOpen(false));
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [leaveBehind]);

  const shown = chosen ?? season;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- one of the falling leaves, already loaded */}
      <img ref={leafRef} className="season-guide" src="/seasons/autumn/leaf-3.webp" width={256} height={351} alt="" aria-hidden="true" loading="lazy" />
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
            {/* The sheet: it stands still as its window opens down over it (bookmark-motion.ts). */}
            <div ref={sheetRef} className="bm-sheet">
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
                    <small>{fillIn(t("nav.season.prompt.update.switch"), { season: t(`nav.season.${outside}`).toLowerCase() })}</small>
                  </span>
                  <Switch on={shown === outside} label={t("nav.season.prompt.update.label")} onChange={(on) => setSeason(on ? outside : "autumn", "prompt")} />
                </div>
              </div>
            </div>
          </div>
          <div ref={rollRef} className="bm-roll" aria-hidden="true" />
        </div>
      )}
    </>
  );
}
