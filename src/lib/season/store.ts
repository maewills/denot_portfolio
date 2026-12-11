"use client";

/**
 * The season in the browser: one source of truth on <html>
 * (data-season, data-deco), mirrored to React with useSyncExternalStore.
 *
 * Server-rendered visuals switch in CSS from those attributes. Only things
 * that exist in the browser alone (particles, the picker, the prompt, the
 * book's mascots) read useSeason().
 */

import { useSyncExternalStore } from "react";
import { EVENTS, track } from "@/lib/analytics";
import { DEFAULT_SEASON, THEME_COLOR, seasonOrDefault, type Season } from "./season";
import { FESTIVE_KEY, SEASON_KEY, readFestive, readStoredSeason, writeFestive, writeStoredSeason } from "./storage";
import { prefersReducedMotion } from "@/lib/browser/reduced-motion";
import { session } from "@/lib/safe-storage";

/** Fired on window to ask SeasonNight to run dusk; detail: NightDetail. */
export const SEASON_NIGHT_EVENT = "denot:season-night" as const;
/**
 * Fired on window the moment a season is chosen, before dusk falls or the
 * page starts again; detail: ChosenDetail. The opening bookmark takes it as
 * its answer (SeasonPrompt.tsx).
 */
export const SEASON_CHOSEN_EVENT = "denot:season-chosen" as const;

export type ChosenDetail = { season: Season; source: SeasonSource };

export type NightDetail = {
  /** Called at full dark: changes the season, or starts the page again. */
  swap: () => void;
  /** The season being arrived at: the night is its sky. */
  season: Season;
  /** The page starts again at full dark, so day must not break on this one. */
  restart: boolean;
};

// The window's own list of its events, so a listener for either of these is
// handed its detail already typed, and casts nothing.
declare global {
  interface WindowEventMap {
    [SEASON_NIGHT_EVENT]: CustomEvent<NightDetail>;
    [SEASON_CHOSEN_EVENT]: CustomEvent<ChosenDetail>;
  }
}

/**
 * A page that opens on its own night (the home page's hero, Hero.tsx) carries
 * this. There a change of season starts the page again from the very top, so
 * the opening plays again, in the new season.
 */
export const OPENING_SELECTOR = "[data-season-opening]";

/** If the page is somehow still here this long after starting again, the
 *  season changes in place after all, and day breaks (ms). */
export const RESTART_GRACE_MS = 5000;

/** The night's dusk, then dawn (SeasonNight, seasons.css), in milliseconds. */
export const DUSK_MS = 500;
export const DAWN_MS = 2600;

/** In sessionStorage while a page that started again is loading. */
export const STARTED_AGAIN_KEY = "denot-started-again";

/** How a page starts again. An object, so the tests can stand in for it. */
export const pageReload = {
  hasOpening: (): boolean => document.querySelector(OPENING_SELECTOR) !== null,
  /** Reload, at the very top: the browser is told not to put back the scroll
   *  it leaves the page at (smooth scrolling may still be moving it). */
  startAgain: (): void => {
    // storage blocked, the page still starts at the top
    session.set(STARTED_AGAIN_KEY, "1");
    window.history.scrollRestoration = "manual";
    window.location.reload();
  },
  /** On the page that started again, once it has loaded at the top: going
   *  back to it later puts the scroll back, as usual. SeasonNight calls this. */
  settle: (): void => {
    if (session.get(STARTED_AGAIN_KEY) !== "1") return;
    session.remove(STARTED_AGAIN_KEY);
    const restore = () => window.setTimeout(() => (window.history.scrollRestoration = "auto"), 0);
    if (document.readyState === "complete") restore();
    else window.addEventListener("load", restore, { once: true });
  },
};

/** A season chosen but not yet shown (during dusk, or while the page reloads). */
let pending: Season | null = null;

export type SeasonSource = "picker" | "prompt";

const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

/**
 * Calls `listener` after the season (the picker, or the bookmark's switch)
 * or Festive (the lightbulb in the corner) changes, and follows a change
 * made in another tab. Returns how to stop. useSeason and useFestive are
 * how React listens; the tests listen here as React does.
 */
export function subscribeToSeason(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab turned the seasons on: this one follows them too, unless it
  // is previewing a season of its own (a preview is for its tab alone).
  const onStorage = (event: StorageEvent) => {
    if (event.key === SEASON_KEY) {
      const season = readStoredSeason();
      if (season) applySeason(season);
    }
    if (event.key === FESTIVE_KEY) applyFestive(event.newValue === "on");
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function readSeason(): Season {
  return seasonOrDefault(document.documentElement.getAttribute("data-season"));
}

function readFestiveAttr(): boolean {
  return document.documentElement.getAttribute("data-deco") === "on";
}

function setThemeColor(season: Season): void {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = THEME_COLOR[season];
}

/** Write the season to the page, without storing or tracking it. */
function applySeason(season: Season): void {
  if (readSeason() === season) return;
  document.documentElement.setAttribute("data-season", season);
  setThemeColor(season);
  emit();
}

function applyFestive(on: boolean): void {
  if (readFestiveAttr() === on) return;
  document.documentElement.setAttribute("data-deco", on ? "on" : "off");
  emit();
}

/**
 * Put the visitor's season and Festive back on <html>, if anything has taken
 * them off. The boot script writes them before the first paint, but React
 * owns <html>: whenever it has to draw the page again in the browser (a
 * hydration that fails), it writes back the server's autumn and Festive off.
 * SeasonKeeper calls this on mounting, before the browser paints, so a
 * visitor never loses their season, or sees it flicker.
 *
 * It also moves a page left open on: to the new season outside, as the
 * seasons turn, for a visitor following them; and from a preview whose visit
 * is over (its tab away for VISIT_GAP_MS) to the season outside, or autumn.
 * SeasonKeeper calls this again as the visitor comes back to the page. Never while a
 * change of season is on its way (dusk, or the page starting again): that
 * change is the visitor's. Returns whether anything had to be put back.
 */
export function restoreStoredSeason(): boolean {
  if (pending !== null) return false;
  const season = readStoredSeason() ?? DEFAULT_SEASON;
  const festive = readFestive();
  const root = document.documentElement;
  // the theme-color meta may have gone with React's redraw of <head>
  setThemeColor(season);
  if (readSeason() === season && readFestiveAttr() === festive) return false;
  root.setAttribute("data-season", season);
  root.setAttribute("data-deco", festive ? "on" : "off");
  emit();
  return true;
}

function motionAllowed(): boolean {
  try {
    return !prefersReducedMotion();
  } catch {
    return false;
  }
}

/** The season being shown. Autumn on the server and until hydration. */
export function useSeason(): Season {
  return useSyncExternalStore(subscribeToSeason, readSeason, () => DEFAULT_SEASON);
}

/** Whether Festive decorations are on. Off on the server. */
export function useFestive(): boolean {
  return useSyncExternalStore(subscribeToSeason, readFestiveAttr, () => false);
}

/**
 * Change season, with the picker or the bookmark's switch. It turns the
 * seasons on for good, and previews `next` for the rest of the visit unless
 * it is the season outside (writeStoredSeason).
 *
 * With motion allowed the change passes through night: dusk
 * falls, the season swaps under the dark, day breaks (SeasonNight). With
 * reduced motion, or if nothing answers the night event, it swaps at once.
 *
 * On a page with an opening (the home page) the page starts again instead,
 * at full dark (or at once, with reduced motion): it reloads at the very top
 * in the stored season, and the opening breaks into the new season's day.
 */
export function setSeason(next: Season, source: SeasonSource = "picker"): void {
  const from = pending ?? readSeason();
  if (from === next) return;
  pending = next;
  writeStoredSeason(next);
  const restart = pageReload.hasOpening();
  // Starting again, the event must leave before the page does.
  track(EVENTS.seasonChanged, { season: next, from, source }, { beforeUnload: restart });
  window.dispatchEvent(new CustomEvent<ChosenDetail>(SEASON_CHOSEN_EVENT, { detail: { season: next, source } }));

  let swapped = false;
  const swap = () => {
    if (swapped) return;
    swapped = true;
    if (!restart) {
      pending = null;
      applySeason(next);
      return;
    }
    pageReload.startAgain();
    window.setTimeout(() => {
      if (pending !== next) return;
      pending = null;
      applySeason(next);
    }, RESTART_GRACE_MS);
  };
  if (motionAllowed()) {
    const detail: NightDetail = { swap, season: next, restart };
    const event = new CustomEvent<NightDetail>(SEASON_NIGHT_EVENT, { detail, cancelable: true });
    // SeasonNight calls preventDefault() when it takes the change on.
    if (!window.dispatchEvent(event)) return;
  }
  swap();
}

export function setFestive(on: boolean, source: SeasonSource = "picker"): void {
  if (readFestiveAttr() === on) return;
  writeFestive(on);
  applyFestive(on);
  track(EVENTS.festiveToggled, { on, season: readSeason(), source });
}
