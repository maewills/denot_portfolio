/**
 * Consent lifecycle against the real posthog-js SDK (no mock), in jsdom.
 *
 * analytics.test.ts checks our own logic with posthog-js mocked out. This file
 * checks what PostHog itself does with cookies and storage, because that's
 * where the "Essential Only leaves ph_<key>_posthog behind" bug lived: PostHog
 * kept persistence switched on after opting out, and session replay (still
 * running) rewrote the session id, recreating the cookie right after we had
 * deleted it.
 *
 * The network is stubbed: nothing leaves the test process.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PostHog } from "posthog-js";
import { ANALYTICS_CONSENT_KEY, COOKIE_CONSENT_KEY } from "./consent";
import { POSTHOG_KEY } from "./config";

type Analytics = typeof import("./index");

/** A regular desktop Chrome: PostHog drops events from user agents it thinks are bots. */
const CHROME_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const PERSISTENCE_NAME = `ph_${POSTHOG_KEY}_posthog`;
/** The only keys allowed to survive withdrawal: the visitor's own choice. */
const CONSENT_KEYS = [ANALYTICS_CONSENT_KEY, COOKIE_CONSENT_KEY].sort();

let analytics: Analytics;
let posthog: PostHog;
/** URLs PostHog requested in the current test. */
let requests: string[];

const cookieNames = () =>
  document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter(Boolean);

const storageKeys = (storage: Storage) => Array.from({ length: storage.length }, (_, i) => storage.key(i)!);

/** Everything in localStorage + sessionStorage, sorted. */
const allStorageKeys = () => [...storageKeys(localStorage), ...storageKeys(sessionStorage)].sort();

const isCaptureRequest = (url: string) => /\/ingest\/(e|i\/v0\/e)\//.test(url);

function clearBrowserState() {
  for (const name of cookieNames()) {
    for (const domain of ["", "; domain=denot.app", "; domain=.denot.app"]) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
  }
  localStorage.clear();
  sessionStorage.clear();
}

/** A fresh page load: new posthog-js instance, new copy of our module. */
async function loadPage() {
  // Each page gets its own log, so stray requests from an earlier test's
  // instance can't land in this test's list.
  const log: string[] = [];
  requests = log;
  const respond = async (input: RequestInfo | URL) => {
    log.push(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    return new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } });
  };
  // posthog-js picks its transport when the module loads, so stub first.
  vi.stubGlobal("fetch", vi.fn(respond));
  vi.stubGlobal("XMLHttpRequest", undefined);
  Object.defineProperty(navigator, "sendBeacon", { value: vi.fn(() => true), configurable: true });

  vi.resetModules();
  analytics = await import("./index");
  posthog = (await import("posthog-js")).default;
  vi.spyOn(posthog, "capture");
}

/** Wait for posthog-js to arrive, if it is on its way (it is fetched the
 *  first time analytics start), then run PostHog's timed work that is
 *  waiting now (the initial page view, a request flush), and what that work
 *  starts in turn: the clock is the test's, so this waits on the work, not
 *  on a guess at how long it takes. */
const settle = async () => {
  await analytics.postHogSettled();
  await vi.runOnlyPendingTimersAsync();
};

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
  Object.defineProperty(navigator, "userAgent", { get: () => CHROME_UA, configurable: true });
  clearBrowserState();
  history.replaceState(null, "", "/");
  await loadPage();
});

afterEach(() => {
  // Leave this instance inert so it can't touch the next test's cookies.
  analytics.setAnalyticsConsent(false);
  clearBrowserState();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("PostHog consent lifecycle (real SDK)", () => {
  it("stores nothing before consent, and its identity only after Accept All", async () => {
    analytics.startAnalytics();
    await settle();
    expect(posthog.__loaded).toBeFalsy();
    expect(cookieNames()).toEqual([]);
    expect(allStorageKeys()).toEqual([]);
    expect(requests).toEqual([]);

    analytics.setAnalyticsConsent(true);
    await settle();

    expect(posthog.__loaded).toBe(true);
    expect(posthog.has_opted_out_capturing()).toBe(false);
    expect(cookieNames()).toContain(PERSISTENCE_NAME);
    expect(localStorage.getItem(PERSISTENCE_NAME)).not.toBeNull();
    expect(posthog.capture).toHaveBeenCalledWith("$pageview", expect.anything(), expect.anything());
    await vi.waitFor(() => expect(requests.some(isCaptureRequest)).toBe(true));
  });

  it("Essential Only leaves no PostHog cookie or storage behind", async () => {
    analytics.setAnalyticsConsent(true);
    await settle();
    expect(cookieNames()).toContain(PERSISTENCE_NAME);

    analytics.setAnalyticsConsent(false);

    expect(posthog.has_opted_out_capturing()).toBe(true);
    expect(cookieNames()).toEqual([]);
    expect(allStorageKeys()).toEqual(CONSENT_KEYS);
    expect(analytics.readConsent()).toBe("denied");
  });

  it("PostHog can't write them back afterwards, even as session replay updates the session id", async () => {
    analytics.setAnalyticsConsent(true);
    await settle();
    analytics.setAnalyticsConsent(false);
    await settle();
    const sentBefore = requests.length;

    // What the still-running replay recorder does on every rrweb event (this
    // is the call that recreated the cookie in the browser), plus the other
    // ways PostHog writes to persistence.
    posthog.sessionManager!.checkAndGetSessionAndWindowId(false, Date.now());
    posthog.register({ written_after_opt_out: true });
    posthog.capture("$autocapture", { $event_type: "click" });
    history.pushState(null, "", "/privacy");
    await settle();

    expect(posthog.has_opted_out_capturing()).toBe(true);
    expect(cookieNames()).toEqual([]);
    expect(allStorageKeys()).toEqual(CONSENT_KEYS);
    expect(requests.slice(sentBefore)).toEqual([]);
  });

  it("stays withdrawn on a later visit", async () => {
    analytics.setAnalyticsConsent(true);
    await settle();
    analytics.setAnalyticsConsent(false);

    await loadPage();
    analytics.startAnalytics();
    await settle();

    expect(posthog.__loaded).toBeFalsy();
    expect(cookieNames()).toEqual([]);
    expect(allStorageKeys()).toEqual(CONSENT_KEYS);
    expect(requests).toEqual([]);
  });

  it("consent given again in the same page view starts a fresh anonymous identity", async () => {
    analytics.setAnalyticsConsent(true);
    await settle();
    const firstId = posthog.get_distinct_id();
    analytics.setAnalyticsConsent(false);

    analytics.setAnalyticsConsent(true);
    await settle();

    expect(posthog.has_opted_out_capturing()).toBe(false);
    expect(cookieNames()).toContain(PERSISTENCE_NAME);
    expect(posthog.get_distinct_id()).not.toBe(firstId);
    const sentBefore = requests.length;
    posthog.capture("after_reconsent", {}, { send_instantly: true });
    await vi.waitFor(() => expect(requests.slice(sentBefore).some(isCaptureRequest)).toBe(true));
  });

  it("consent given again on a later visit counts that page view, even over an old opt-out flag", async () => {
    // What a withdrawal under the previous version left behind.
    localStorage.setItem(`__ph_opt_in_out_${POSTHOG_KEY}`, "0");
    analytics.setAnalyticsConsent(true);
    await settle();

    expect(posthog.has_opted_out_capturing()).toBe(false);
    expect(posthog.capture).toHaveBeenCalledWith("$pageview", expect.anything(), expect.anything());
    await vi.waitFor(() => expect(requests.some(isCaptureRequest)).toBe(true));
  });

  it("applies a choice made in another tab", async () => {
    analytics.setAnalyticsConsent(true);
    await settle();

    // Another tab chose Essential Only: storage changes, then a storage event.
    localStorage.setItem(ANALYTICS_CONSENT_KEY, "false");
    analytics.syncConsentFromStorage(
      new StorageEvent("storage", { key: ANALYTICS_CONSENT_KEY, oldValue: "true", newValue: "false" })
    );
    posthog.sessionManager!.checkAndGetSessionAndWindowId(false, Date.now());

    expect(posthog.has_opted_out_capturing()).toBe(true);
    expect(cookieNames()).toEqual([]);
    expect(allStorageKeys()).toEqual(CONSENT_KEYS);

    // ...and later Accept All.
    localStorage.setItem(ANALYTICS_CONSENT_KEY, "true");
    analytics.syncConsentFromStorage(
      new StorageEvent("storage", { key: ANALYTICS_CONSENT_KEY, oldValue: "false", newValue: "true" })
    );
    expect(posthog.has_opted_out_capturing()).toBe(false);
    expect(cookieNames()).toContain(PERSISTENCE_NAME);
  });
});
