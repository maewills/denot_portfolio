/**
 * Consent-gated analytics for denot.app: PostHog (EU) + Google Analytics 4.
 *
 * Nothing is loaded, stored or sent until the visitor clicks "Accept All":
 * posthog-js itself is fetched only then (a dynamic import), so a visitor
 * who never accepts is never sent the SDK.
 * "Essential Only" (now or later, via "Cookie settings", in any open tab)
 * stops both tools and removes their cookies; PostHog's storage goes too.
 *
 * Usage:  track(EVENTS.caseStudyOpened, { project: "Starboard" })
 * Debug:  add ?analytics_debug to any URL: PostHog logs to the console and
 *         GA4 events show up in Admin → DebugView.
 */

import type { PostHog } from "posthog-js";

import { local, session } from "@/lib/safe-storage";
import {
  GA4_MEASUREMENT_ID,
  POSTHOG_API_HOST,
  POSTHOG_KEY,
  POSTHOG_UI_HOST,
  isTrackedHostname,
} from "./config";
import { ANALYTICS_CONSENT_KEY, readConsent, writeConsent } from "./consent";
import { deleteCookies, disableGA, loadGA, sendGAEvent } from "./ga";
import { isPostHogStorageKey } from "./posthog-storage";

export { openConsentSettings, readConsent, CONSENT_CLOSED_EVENT, OPEN_CONSENT_EVENT } from "./consent";
export { isPostHogStorageKey } from "./posthog-storage";
export type { ConsentState } from "./consent";

/** Custom events. Page views, clicks, scroll and outbound links are automatic. */
export const EVENTS = {
  /** A mailto: link was clicked: the site's main conversion. */
  contactClicked: "contact_clicked",
  /** A link to the Work page (/work, or /portfolio, which redirects there)
   *  was clicked. */
  portfolioOpened: "portfolio_opened",
  /** A case study was shown, as a panel over the book or on its own page. */
  caseStudyOpened: "case_study_opened",
  /** A page of the Selected Work book was turned (src/components/folio/Folio.tsx). */
  workPageTurned: "work_page_turned",
  sliderDragged: "before_after_slider_dragged",
  /** A Field Notes note was shown (src/components/field-notes/FieldNoteTracker.tsx). */
  fieldNoteOpened: "field_note_opened",
  /** A link to one of Megan's profiles (marked data-social="linkedin"), or to
   *  her art elsewhere (data-social="youtube", "etsy"), was clicked. */
  socialClicked: "social_clicked",
  /** A button on the link-in-bio page (/links) was clicked. */
  linkInBioClicked: "link_in_bio_clicked",
  /** A season was chosen in the nav picker or the opening prompt (src/lib/season/store.ts). */
  seasonChanged: "season_changed",
  /** Festive was turned on or off, with the lightbulb in the corner (FestiveButton.tsx). */
  festiveToggled: "decorations_toggled",
  /** The opening bookmark asking "Update season?" was shown (src/components/season/SeasonPrompt.tsx). */
  seasonPromptShown: "season_prompt_shown",
  /** The opening bookmark was put away: answered (`how` switched: a season
   *  chosen with its switch or the picker, or escape) or put away
   *  as the visitor went on browsing (clicked_away / scrolled / tabbed_away:
   *  the third action, once it had been out STAY_MS (src/lib/season/bookmark-stay.ts);
   *  left_page: another page, a reload, the tab closed, said with how the
   *  page went: left_by, left_as, left_from, pulled_down, from
   *  src/lib/analytics/leaving.ts, and drops_again: true when it
   *  went before it could be read, so it drops again on the next load).
   *  Always with out_ms (how long it was out) and actions (the visitor's
   *  scrolls, clicks elsewhere and Tabs out of it meanwhile). */
  seasonPromptClosed: "season_prompt_closed",
  /** A page was reloaded: said by the page that loaded, with what the one
   *  before it saw as it went (src/lib/analytics/reloads.ts). Who asked for
   *  it (left_by, left_as, left_from, pulled_down, as above), whether it
   *  could have been the visitor's own hands (reload_key, pointer, focused,
   *  idle_ms), and whether that page was the tab in front (visible) and how
   *  long it had been there (lived_ms). */
  pageReloaded: "page_reloaded",
  /** A way to support the work was clicked (marked data-support: a tipping
   *  page's id, Ko-fi's being the button that opens its panel in a popup on
   *  /sponsor; "involved" for joining a project in, or "page" for a link to
   *  /sponsor). */
  supportClicked: "support_clicked",
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];
export type EventProperties = Record<string, string | number | boolean | null | undefined>;

/** Whether ?analytics_debug is on the address: PostHog then logs what it does. */
const isDebug = (): boolean => new URLSearchParams(window.location.search).has("analytics_debug");

/** True only in a browser, on a production hostname, with consent given. */
export function canTrack(): boolean {
  return (
    typeof window !== "undefined" &&
    isTrackedHostname(window.location.hostname) &&
    readConsent() === "granted"
  );
}

/** posthog-js, once fetched (the first time analytics start, with consent). */
let posthog: PostHog | null = null;
/** posthog-js on its way, from the first start until it has arrived and been started. */
let loading: Promise<void> | null = null;
/**
 * What was asked of PostHog while posthog-js was on its way: run in order
 * once it arrives, if consent still holds then, and dropped if it no longer
 * does, or the SDK cannot be fetched. An event tracked as the page goes, by
 * beacon, before the SDK has arrived goes with the page.
 */
let waiting: ((ph: PostHog) => void)[] = [];
/** So a page whose SDK never arrives does not keep every event it tracks. */
const MAX_WAITING = 50;

/** Runs `run` with PostHog now, or once posthog-js has arrived (fetching it the first time). */
function withPostHog(run: (ph: PostHog) => void): void {
  if (posthog) {
    run(posthog);
    return;
  }
  if (waiting.length < MAX_WAITING) waiting.push(run);
  loading ??= import("posthog-js").then(
    ({ default: ph }) => {
      posthog = ph;
      const ready = waiting;
      waiting = [];
      // "Essential Only" while it came: start nothing, send nothing.
      if (canTrack()) ready.forEach((next) => next(ph));
    },
    () => {
      // Not fetched (offline, or blocked): what waited goes; a later start tries again.
      waiting = [];
      loading = null;
    },
  );
}

/**
 * Resolves once posthog-js, if on its way, has arrived and what waited for
 * it has run. For tests, and for anything that must know PostHog is there.
 */
export function postHogSettled(): Promise<void> {
  return loading ?? Promise.resolve();
}

/** Starts PostHog, opted in. Safe to call repeatedly. */
function startPostHog(ph: PostHog): void {
  if (!ph.__loaded) {
    const debug = isDebug();
    ph.init(POSTHOG_KEY, {
      api_host: POSTHOG_API_HOST,
      ui_host: POSTHOG_UI_HOST,
      // 2026-01-30 defaults: SPA page views on history changes (+ page leave),
      // rage-click ignore list, scripts injected into <head>.
      defaults: "2026-01-30",
      person_profiles: "identified_only",
      // PostHog stays opted out, storing and sending nothing, until we opt it
      // in below. While opted out its persistence is switched off: it deletes
      // its cookie and storage and every later write is a no-op. Without this,
      // session replay (which keeps running after opt-out) rewrote the
      // ph_<key>_posthog cookie on the next DOM change after "Essential Only".
      opt_out_capturing_by_default: true,
      opt_out_persistence_by_default: true,
      loaded: (loaded) => {
        if (debug) loaded.debug(true);
      },
    });
  }

  // Covers the first "Accept All", accepting again after withdrawing (same
  // page view or a later visit) and an opt-out flag left by an older version.
  // The initial $pageview is sent here, once per page load.
  if (ph.has_opted_out_capturing()) ph.opt_in_capturing({ captureEventName: false });
}

/**
 * Start both providers. Safe to call repeatedly; no-op without consent.
 * GA4 starts at once; PostHog as soon as posthog-js has been fetched, the
 * first time, then at once too.
 */
export function startAnalytics(): void {
  if (!canTrack()) return;
  withPostHog(startPostHog);
  loadGA(GA4_MEASUREMENT_ID, { debug: isDebug() });
}

/** Stop both providers and remove their identifiers from this browser. */
export function stopAnalytics(): void {
  // Nothing asked of a PostHog still on its way is sent.
  waiting = [];
  if (posthog?.__loaded) {
    // Forget this visitor: new anonymous id, no flags, no session.
    posthog.reset();
    // Switches PostHog's persistence off, which deletes its cookie and storage
    // and stops it writing them again.
    posthog.opt_out_capturing();
    // opt_out_capturing() leaves session replay running; this stops it (the
    // same call opt_in_capturing() makes to start it again).
    posthog.sessionRecording?.startIfEnabledOrStop();
  }
  // Sweep whatever is left, including PostHog's own opt-out flag: opted out
  // is PostHog's configured default, so it stays opted out without the flag.
  // Also covers storage from a page view where PostHog never loaded.
  deleteCookies(isPostHogStorageKey);
  removeStorage(isPostHogStorageKey);
  disableGA(GA4_MEASUREMENT_ID);
}

/** Record the visitor's choice and apply it immediately. */
export function setAnalyticsConsent(granted: boolean): void {
  writeConsent(granted);
  if (granted) startAnalytics();
  else stopAnalytics();
}

/**
 * window "storage" listener: applies a choice made in another tab of the site,
 * so no other open tab keeps tracking (or recreates the cookies) after
 * "Essential Only". A null key means that tab cleared all storage.
 */
export function syncConsentFromStorage(event: StorageEvent): void {
  if (event.key !== ANALYTICS_CONSENT_KEY && event.key !== null) return;
  if (readConsent() === "granted") startAnalytics();
  else stopAnalytics();
}

export type TrackOptions = {
  /** The page goes straight after (it reloads): PostHog sends the event at
   *  once, by beacon, instead of keeping it in its batch. GA4 needs nothing:
   *  gtag sends what it has queued, by beacon, as the page is hidden. */
  beforeUnload?: boolean;
};

/**
 * Send a custom event to PostHog and GA4 (only with consent). An event sent
 * before the providers have started (a page's own mount effect runs before
 * AnalyticsProvider's) starts them first. Sent before posthog-js has
 * arrived, it waits for it (see `waiting`), so it is not dropped.
 */
export function track(event: EventName, properties: EventProperties = {}, { beforeUnload = false }: TrackOptions = {}): void {
  if (!canTrack()) return;
  if (!posthog?.__loaded) startAnalytics();
  withPostHog((ph) => {
    if (!ph.__loaded) return;
    if (beforeUnload) ph.capture(event, properties, { send_instantly: true, transport: "sendBeacon" });
    else ph.capture(event, properties);
  });
  sendGAEvent(event, toGAParams(properties));
}

/**
 * GA4 parameter rules: snake_case names ≤ 40 chars, string values ≤ 100 chars,
 * at most 25 parameters, no nested values.
 */
export function toGAParams(properties: EventProperties): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  for (const [rawKey, value] of Object.entries(properties)) {
    if (Object.keys(params).length >= 25) break;
    if (value === null || value === undefined) continue;
    const key = rawKey
      .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
      .replace(/[^A-Za-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .toLowerCase()
      .slice(0, 40);
    if (!key) continue;
    if (typeof value === "number") {
      if (Number.isFinite(value)) params[key] = value;
    } else {
      params[key] = String(value).slice(0, 100);
    }
  }
  return params;
}

/** The Work page's address (WORK_PATH in src/lib/site/person.ts, written out
 *  here as analytics sits below the site's facts), and its old one, which
 *  redirects there. */
const PORTFOLIO_PATHS = ["/work", "/portfolio"];

/** Whether a link opens the Work page; a piece of work's own page is not it. */
const opensPortfolio = (href: string): boolean => PORTFOLIO_PATHS.includes(href.split(/[?#]/)[0]);

/**
 * Document-level click listener (capture phase) that tracks the links worth
 * counting: every "Say hello" and Work page link, and the link-in-bio,
 * profile and support links marked for it, without wiring each component. Mark a region with data-track-location="hero" to say where
 * the click came from; otherwise the page path is used.
 */
export function trackLinkClick(event: MouseEvent): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const link = target.closest("a[href]");
  if (!link) return;

  const href = link.getAttribute("href") ?? "";
  const location =
    link.closest("[data-track-location]")?.getAttribute("data-track-location") ??
    window.location.pathname;
  const text = (link.textContent ?? "").replace(/\s+/g, " ").trim();
  // Never send an email address to GA (its terms forbid PII in event data).
  const label = text.includes("@") ? "email address" : text;

  const bioPosition = link.getAttribute("data-bio-position");
  if (bioPosition) {
    track(EVENTS.linkInBioClicked, {
      label: link.getAttribute("data-bio-label") ?? label,
      position: Number(bioPosition),
    });
  }
  const network = link.getAttribute("data-social");
  if (network) {
    track(EVENTS.socialClicked, { network, location });
  }
  const support = link.getAttribute("data-support");
  if (support) {
    const project = link.getAttribute("data-support-project");
    track(EVENTS.supportClicked, { method: support, ...(project ? { project } : {}), location });
  }

  if (href.startsWith("mailto:")) {
    track(EVENTS.contactClicked, { method: "email", location, label });
  } else if (opensPortfolio(href)) {
    track(EVENTS.portfolioOpened, { location, label });
  }
}

/** Remove matching keys from localStorage and sessionStorage. */
function removeStorage(predicate: (key: string) => boolean): void {
  // storage blocked: only what was held for this page view
  for (const area of [local, session]) area.keys().filter(predicate).forEach(area.remove);
}
