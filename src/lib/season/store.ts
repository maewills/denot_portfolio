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
import { DEFAULT_SEASON, THEME_COLOR, isSeason, type Season } from "./season";
import { FESTIVE_KEY, SEASON_KEY, writeFestive, writeStoredSeason } from "./storage";

/** Fired on window after the season or the Festive switch changes. */
export const SEASON_CHANGE_EVENT = "denot:season-change";
/** Fired on window to ask SeasonNight to run dusk; detail: { swap(): void }. */
export const SEASON_NIGHT_EVENT = "denot:season-night";

export type SeasonSource = "picker" | "prompt";

const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
  window.dispatchEvent(new Event(SEASON_CHANGE_EVENT));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab changed its mind: follow it.
  const onStorage = (event: StorageEvent) => {
    if (event.key === SEASON_KEY && isSeason(event.newValue)) applySeason(event.newValue);
    if (event.key === FESTIVE_KEY) applyFestive(event.newValue === "on");
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function readSeason(): Season {
  const value = document.documentElement.getAttribute("data-season");
  return isSeason(value) ? value : DEFAULT_SEASON;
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

function motionAllowed(): boolean {
  try {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** The season being shown. Autumn on the server and until hydration. */
export function useSeason(): Season {
  return useSyncExternalStore(subscribe, readSeason, () => DEFAULT_SEASON);
}

/** Whether Festive decorations are on. Off on the server. */
export function useFestive(): boolean {
  return useSyncExternalStore(subscribe, readFestiveAttr, () => false);
}

/**
 * Change season. With motion allowed the change passes through night: dusk
 * falls, the season swaps under the dark, day breaks (SeasonNight). With
 * reduced motion, or if nothing answers the night event, it swaps at once.
 */
export function setSeason(next: Season, source: SeasonSource = "picker"): void {
  const from = readSeason();
  if (from === next) return;
  writeStoredSeason(next);
  track(EVENTS.seasonChanged, { season: next, from, source });

  let swapped = false;
  const swap = () => {
    if (swapped) return;
    swapped = true;
    applySeason(next);
  };
  if (motionAllowed()) {
    const event = new CustomEvent(SEASON_NIGHT_EVENT, { detail: { swap, season: next }, cancelable: true });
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
