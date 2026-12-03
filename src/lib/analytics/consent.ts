/**
 * Cookie-consent state, persisted in localStorage.
 *
 * Storage keys and values are unchanged from the original banner so visitors
 * who already chose keep their choice.
 */

export type ConsentState = "granted" | "denied" | "unset";

export const ANALYTICS_CONSENT_KEY = "analytics-consent"; // "true" | "false"
export const COOKIE_CONSENT_KEY = "cookie-consent"; // "all" | "essential"

/** Window event that reopens the consent banner (e.g. from "Cookie settings"). */
export const OPEN_CONSENT_EVENT = "denot:open-consent";

/** Window event fired once a choice is made and the banner goes away. */
export const CONSENT_CLOSED_EVENT = "denot:consent-closed";

export function readConsent(): ConsentState {
  try {
    const value = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
    if (value === "true") return "granted";
    if (value === "false") return "denied";
  } catch {
    // Storage blocked (private mode, disabled cookies) — treat as undecided.
  }
  return "unset";
}

export function writeConsent(granted: boolean): void {
  try {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, granted ? "all" : "essential");
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, granted ? "true" : "false");
  } catch {
    // Storage blocked — the choice still applies for this page view.
  }
}

export function openConsentSettings(): void {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}
