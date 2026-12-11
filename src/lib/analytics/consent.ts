/**
 * Cookie-consent state, persisted in localStorage.
 *
 * Storage keys and values are unchanged from the original banner so visitors
 * who already chose keep their choice.
 */

import { local } from "@/lib/safe-storage";

export type ConsentState = "granted" | "denied" | "unset";

export const ANALYTICS_CONSENT_KEY = "analytics-consent"; // "true" | "false"
export const COOKIE_CONSENT_KEY = "cookie-consent"; // CHOICE's values

/** The choices as COOKIE_CONSENT_KEY keeps them, and as <html> is marked with one made early. */
export const CHOICE = { granted: "all", denied: "essential" } as const;

/**
 * <html>'s consent mark, set by the pre-paint script (boot.ts) for a visitor
 * who has not chosen: `undecided` until they do. Chosen on the first visit's
 * banner before the page's script has run, it is that choice (CHOICE's
 * value) for the rest of the page view, until another tab changes the
 * choice storage keeps (forgetEarlyChoice()).
 */
export const CONSENT_MARK = { attribute: "data-consent", undecided: "unset" } as const;

/** Window event that reopens the consent banner (e.g. from "Cookie settings"). */
export const OPEN_CONSENT_EVENT = "denot:open-consent";

/** Window event fired once a choice is made and the banner goes away. */
export const CONSENT_CLOSED_EVENT = "denot:consent-closed";

/**
 * The visitor's choice. Where storage is blocked (private mode, disabled
 * cookies) it is undecided until they choose, then their choice for this
 * page view (src/lib/safe-storage.ts holds it, or, made before the page's
 * script ran, CONSENT_MARK).
 */
export function readConsent(): ConsentState {
  const value = local.get(ANALYTICS_CONSENT_KEY);
  if (value === "true") return "granted";
  if (value === "false") return "denied";
  const early = typeof document === "undefined" ? null : document.documentElement.getAttribute(CONSENT_MARK.attribute);
  if (early === CHOICE.granted) return "granted";
  if (early === CHOICE.denied) return "denied";
  return "unset";
}

/**
 * Another tab has changed the choice storage keeps, so storage works here and
 * what it keeps is the choice: one made on this page before its script ran
 * (CONSENT_MARK, read where storage holds none) no longer stands. Without
 * this, a choice cleared in another tab would still read as the early one.
 * An undecided visitor's mark stays, and with it their banner.
 */
export function forgetEarlyChoice(): void {
  const html = document.documentElement;
  const mark = html.getAttribute(CONSENT_MARK.attribute);
  if (mark === CHOICE.granted || mark === CHOICE.denied) html.removeAttribute(CONSENT_MARK.attribute);
}

/** Keeps the visitor's choice. Storage blocked, it still applies for this page view. */
export function writeConsent(granted: boolean): void {
  local.set(COOKIE_CONSENT_KEY, granted ? CHOICE.granted : CHOICE.denied);
  local.set(ANALYTICS_CONSENT_KEY, granted ? "true" : "false");
}

export function openConsentSettings(): void {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}
