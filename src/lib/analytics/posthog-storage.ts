/**
 * The cookie and Web Storage keys posthog-js (1.354) writes, so withdrawing
 * consent can remove all of them. No imports: the end-to-end tests use this
 * too, outside the browser.
 */

/** Exact keys posthog-js stores outside its `ph_` / `__ph_` namespaces. */
const POSTHOG_STORAGE_KEYS = ["lastSeenSurveyDate", "_postHogToolbarParams"];

const POSTHOG_STORAGE_PREFIXES = [
  "ph_", // persistence (ph_<key>_posthog), window/session ids, ph_debug, product tours
  "__ph_", // consent flag (__ph_opt_in_out_<key>)
  "seenSurvey_",
  "inProgressSurvey_",
  "abandonedSurvey_",
];

/** True for any cookie or localStorage / sessionStorage key posthog-js writes. */
export function isPostHogStorageKey(key: string): boolean {
  return POSTHOG_STORAGE_KEYS.includes(key) || POSTHOG_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix));
}
