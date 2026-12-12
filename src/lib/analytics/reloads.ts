/**
 * Why a page was reloaded, said by the pages themselves (page_reloaded).
 *
 * A page is never told who reloads it. But it can keep watch while it is
 * there (leaving.ts: the navigation that takes it, and the visitor's own
 * hands), and as it goes leave what it saw for the page that loads next: in
 * sessionStorage, which a reload keeps. That page knows it came by a reload
 * (the browser says so), and sends what the page before it saw:
 *
 * - `left_by` `script`, with `left_from`: code in the page asked for it,
 *   there. The site's own is a change of season on the home page
 *   (`startAgain`, src/lib/season/store.ts); code from another origin says
 *   whose it is.
 * - `left_by` `script`, with no `left_from`: asked for from where the page
 *   cannot see: a browser extension's own (content) script, or a
 *   `<meta http-equiv="refresh">`.
 * - `left_by` `browser`, with `reload_key` true or `pointer` `top`: the
 *   visitor, by the keyboard or the browser's reload button.
 * - `left_by` `browser`, with neither: an extension reloading the tab from
 *   its background, the developer tools, or the browser itself. Nothing in
 *   the page, and not the visitor's hands.
 *
 * Each of those was checked in a real Chrome, with a real extension, real
 * key presses and a real click on its reload button (docs/analytics.md, "Why did
 * a page reload?").
 *
 * Kept, and sent, only with analytics accepted.
 */

import { session } from "@/lib/safe-storage";

import { EVENTS, canTrack, track } from "./index";
import { watchLeaving, type Hands, type Leaving, type LeavingWatch } from "./leaving";

/** In sessionStorage from a page going until the next one has loaded. */
export const LEFT_KEY = "denot-left";

/** A reload brings its page back this soon after it went (ms); what an older page left is not this reload's. */
export const RELOADED_WITHIN_MS = 60_000;

/** What a page leaves as it goes. */
export type Left = Leaving &
  Hands & {
    /** When it went (Date.now()), and where it was. */
    at: number;
    path: string;
    /** It was the tab in front. */
    visible: boolean;
    /** How long it had been there (ms). */
    lived_ms: number;
  };

/**
 * As a page goes: writes how it went (Left) to sessionStorage, for the page
 * that loads next. Nothing is kept without analytics accepted, and what an
 * earlier going left (the page came back from the back/forward cache, and
 * analytics were refused on it) goes.
 */
export function writeLeftToStorage(watch: LeavingWatch): void {
  if (!canTrack()) {
    session.remove(LEFT_KEY);
    return;
  }
  const left: Left = {
    ...watch.read("page"),
    ...watch.hands(),
    at: Date.now(),
    path: window.location.pathname,
    visible: document.visibilityState === "visible",
    lived_ms: Math.round(performance.now()),
  };
  // storage blocked, the reload goes unexplained
  session.set(LEFT_KEY, JSON.stringify(left));
}

/** Reads what the page before this one left in sessionStorage, and removes it: it is read once. */
function readAndRemoveLeft(): Partial<Left> | null {
  const value = session.get(LEFT_KEY);
  if (value === null) return null; // none left, or storage blocked
  session.remove(LEFT_KEY);
  try {
    const left: unknown = JSON.parse(value);
    return left && typeof left === "object" ? (left as Partial<Left>) : null;
  } catch {
    return null; // not what a page left
  }
}

/** Reads how this page came from the browser's navigation timing: `reload`, `navigate`, `back_forward` or `prerender`. */
function readNavigationType(): string | undefined {
  try {
    const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    return entry?.type;
  } catch {
    return undefined;
  }
}

/** On a page that came by a reload: sends page_reloaded, with how the page before it went. */
export function trackReload(): void {
  const left = readAndRemoveLeft();
  if (!left || readNavigationType() !== "reload") return;
  // Left by this page, just now: not by another page of the tab, or another visit to it.
  const ago = Date.now() - Number(left.at);
  if (left.path !== window.location.pathname || !(ago >= 0 && ago <= RELOADED_WITHIN_MS)) return;
  const { pulled_down, reload_key, pointer, focused, idle_ms, visible, lived_ms } = left;
  track(EVENTS.pageReloaded, { ...whoReloaded(left), pulled_down, reload_key, pointer, focused, idle_ms, visible, lived_ms });
}

/**
 * Who reloaded the page, from the navigation the page heard before it went:
 * `script`, `browser` or `unknown`, nothing else. Only a reload asked for by
 * script is this reload. A page that heard something else in its last
 * moments (a mail link followed, a navigation that never came about) and
 * was then reloaded did not hear its reload: that came from outside it, as
 * one it heard nothing before did.
 */
function whoReloaded({ left_by, left_as, left_from }: Partial<Left>): Pick<Partial<Left>, "left_by" | "left_as" | "left_from"> {
  if (left_by === "script" && left_as === "reload") return { left_by, left_as, left_from };
  return { left_by: left_by === "unknown" ? "unknown" : "browser" };
}

/**
 * Says how the page before this one went, if this one came by a reload, and
 * keeps watch from here on, to leave the same for the page after it.
 * Returns how to stop.
 */
export function watchReloads(): () => void {
  trackReload();
  const watch = watchLeaving();
  const onHide = () => writeLeftToStorage(watch);
  window.addEventListener("pagehide", onHide);
  return () => {
    window.removeEventListener("pagehide", onHide);
    watch.stop();
  };
}
