/**
 * posthog-js is fetched only once the visitor accepts (index.ts): never
 * before consent, and what is tracked while it is on its way waits for it,
 * or goes, if consent is withdrawn meanwhile or it cannot be fetched.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ph = vi.hoisted(() => ({
  __loaded: false,
  init: vi.fn(),
  capture: vi.fn(),
  opt_in_capturing: vi.fn(),
  opt_out_capturing: vi.fn(),
  has_opted_out_capturing: vi.fn(() => true),
  reset: vi.fn(),
  sessionRecording: { startIfEnabledOrStop: vi.fn() },
}));

/** The fetch of posthog-js: each test says when it arrives, or that it fails. */
const sdk = vi.hoisted(() => {
  const sdk = {
    fetched: 0,
    arrival: Promise.resolve(),
    arrive: () => {},
    fail: (() => {}) as (error: Error) => void,
    /** A new fetch, not yet arrived. */
    reset() {
      sdk.arrival = new Promise<void>((resolve, reject) => {
        sdk.arrive = resolve;
        sdk.fail = reject;
      });
      sdk.arrival.catch(() => {});
    },
  };
  return sdk;
});

/** A fresh posthog-js to fetch, not yet arrived, as on a new page load. */
function newFetch() {
  sdk.reset();
  vi.doMock("posthog-js", async () => {
    sdk.fetched += 1;
    await sdk.arrival;
    return { default: ph };
  });
}

/** Waits until posthog-js has been asked for `times` times: the module loader
 *  starts a dynamic import some ticks later, more of them on a busy machine,
 *  so this waits for the fetch itself, not for a guess at how many ticks. */
const begun = (times = 1) => vi.waitFor(() => expect(sdk.fetched).toBe(times));

import * as analytics from "./index";

beforeEach(async () => {
  analytics.resetForTests();
  sdk.fetched = 0;
  newFetch();
  ph.__loaded = false;
  let optedIn = false;
  ph.init.mockImplementation(() => {
    ph.__loaded = true;
  });
  ph.opt_in_capturing.mockImplementation(() => void (optedIn = true));
  ph.opt_out_capturing.mockImplementation(() => void (optedIn = false));
  ph.has_opted_out_capturing.mockImplementation(() => !optedIn);
  localStorage.clear();
  delete window.gtag;
  delete window.dataLayer;
  document.head.innerHTML = "";
});

afterEach(() => {
  vi.clearAllMocks();
});

const accept = () => analytics.setAnalyticsConsent(true);

describe("posthog-js, fetched on consent", () => {
  it("is never fetched before the visitor accepts, whatever is tracked", async () => {
    analytics.startAnalytics();
    analytics.track(analytics.EVENTS.contactClicked, { method: "email" });
    analytics.setAnalyticsConsent(false);
    analytics.track(analytics.EVENTS.contactClicked, { method: "email" });
    await analytics.postHogSettled();
    expect(sdk.fetched).toBe(0);
    expect(ph.init).not.toHaveBeenCalled();
  });

  it("is fetched on Accept All; an event tracked before it arrives is sent once it has, after PostHog starts", async () => {
    accept();
    analytics.track(analytics.EVENTS.contactClicked, { method: "email" });
    await begun();
    expect(sdk.fetched).toBe(1);
    expect(ph.init).not.toHaveBeenCalled();
    expect(ph.capture).not.toHaveBeenCalled();
    // GA4 does not wait for it
    expect(window.dataLayer?.some((call) => Array.from(call as ArrayLike<unknown>)[1] === "contact_clicked")).toBe(true);

    sdk.arrive();
    await analytics.postHogSettled();
    expect(ph.init).toHaveBeenCalledOnce();
    expect(ph.opt_in_capturing).toHaveBeenCalledOnce();
    expect(ph.capture).toHaveBeenCalledWith("contact_clicked", { method: "email" });
    expect(ph.opt_in_capturing.mock.invocationCallOrder[0]).toBeLessThan(ph.capture.mock.invocationCallOrder[0]);

    // once here, it is used at once
    analytics.track(analytics.EVENTS.portfolioOpened, { location: "hero" });
    expect(ph.capture).toHaveBeenLastCalledWith("portfolio_opened", { location: "hero" });
    expect(sdk.fetched).toBe(1);
  });

  it("starts nothing and sends nothing if Essential Only is chosen while it is on its way", async () => {
    accept();
    analytics.track(analytics.EVENTS.contactClicked, { method: "email" });
    analytics.setAnalyticsConsent(false);
    sdk.arrive();
    await analytics.postHogSettled();
    expect(ph.init).not.toHaveBeenCalled();
    expect(ph.capture).not.toHaveBeenCalled();

    // accepted again later, it starts then, without what waited before
    accept();
    expect(ph.init).toHaveBeenCalledOnce();
    expect(ph.capture).not.toHaveBeenCalled();
  });

  it("drops what waited if it cannot be fetched, and tries again on the next start", async () => {
    accept();
    analytics.track(analytics.EVENTS.contactClicked, { method: "email" });
    await begun();
    sdk.fail(new Error("offline"));
    await analytics.postHogSettled();
    expect(ph.init).not.toHaveBeenCalled();

    newFetch(); // the next start fetches it afresh, as a browser would
    analytics.startAnalytics();
    await begun(2);
    sdk.arrive();
    await analytics.postHogSettled();
    expect(sdk.fetched).toBe(2);
    expect(ph.init).toHaveBeenCalledOnce();
    expect(ph.capture).not.toHaveBeenCalled();
  });
});
