import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// posthog-js stand-in: records calls and mimics __loaded / consent state.
// (posthog-consent.test.ts runs the same flows against the real SDK, and
// posthog-lazy.test.ts what happens while posthog-js is on its way.)
const ph = vi.hoisted(() => ({
  __loaded: false,
  config: {} as { opt_out_capturing_by_default?: boolean },
  init: vi.fn(),
  capture: vi.fn(),
  opt_in_capturing: vi.fn(),
  opt_out_capturing: vi.fn(),
  has_opted_out_capturing: vi.fn(),
  reset: vi.fn(),
  debug: vi.fn(),
  sessionRecording: { startIfEnabledOrStop: vi.fn() },
}));
vi.mock("posthog-js", () => ({ default: ph }));

import {
  EVENTS,
  canTrack,
  syncConsentFromStorage,
  trackLinkClick,
  isPostHogStorageKey,
  postHogSettled,
  setAnalyticsConsent,
  startAnalytics,
  stopAnalytics,
  toGAParams,
  track,
} from "./index";
import { GA4_MEASUREMENT_ID, POSTHOG_KEY, isTrackedHostname } from "./config";
import {
  ANALYTICS_CONSENT_KEY,
  CHOICE,
  CONSENT_MARK,
  COOKIE_CONSENT_KEY,
  OPEN_CONSENT_EVENT,
  openConsentSettings,
  readConsent,
  writeConsent,
} from "./consent";
import { GTAG_SCRIPT_ID } from "./ga";
import { googleClosed, openGoogleForTests } from "./google-guard";
import { WORK_PATH } from "@/lib/site/person";
import { forgetHeldForTests } from "@/lib/safe-storage";

const PH_OPT_OUT_FLAG = `__ph_opt_in_out_${POSTHOG_KEY}`;
const PH_PERSISTENCE = `ph_${POSTHOG_KEY}_posthog`;

const dataLayer = () => (window.dataLayer ?? []).map((args) => Array.from(args as ArrayLike<unknown>));
const gtagScripts = () => document.querySelectorAll(`script#${GTAG_SCRIPT_ID}`);
const cookieNames = () =>
  document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter(Boolean);

function clearCookies() {
  for (const name of cookieNames()) {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=.denot.app`;
  }
}

beforeEach(() => {
  ph.__loaded = false;
  ph.config = {};
  ph.init.mockImplementation((_key: string, config: typeof ph.config & { loaded?: (p: typeof ph) => void }) => {
    ph.__loaded = true;
    ph.config = config;
    config.loaded?.(ph);
  });
  // Like the real SDK: the choice is a localStorage flag ("1" / "0"); with no
  // flag, PostHog falls back to opt_out_capturing_by_default. reset() removes it.
  ph.opt_in_capturing.mockImplementation(() => localStorage.setItem(PH_OPT_OUT_FLAG, "1"));
  ph.opt_out_capturing.mockImplementation(() => localStorage.setItem(PH_OPT_OUT_FLAG, "0"));
  ph.reset.mockImplementation(() => localStorage.removeItem(PH_OPT_OUT_FLAG));
  ph.has_opted_out_capturing.mockImplementation(() => {
    const flag = localStorage.getItem(PH_OPT_OUT_FLAG);
    return flag === null ? Boolean(ph.config.opt_out_capturing_by_default) : flag !== "1";
  });

  localStorage.clear();
  sessionStorage.clear();
  clearCookies();
  delete window.gtag;
  delete window.dataLayer;
  delete window[`ga-disable-${GA4_MEASUREMENT_ID}`];
  openGoogleForTests();
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  history.replaceState(null, "", "/");
});

// posthog-js is fetched the first time analytics start: fetch it once here,
// so every test below sees PostHog as a page does once it has arrived.
beforeAll(async () => {
  writeConsent(true);
  startAnalytics();
  await postHogSettled();
});

afterEach(() => {
  vi.unstubAllEnvs();
  forgetHeldForTests();
});

/** Storage as private browsing or switched-off cookies leave it: every use throws. */
function blockStorage() {
  for (const method of ["getItem", "setItem", "removeItem", "key"] as const) {
    vi.spyOn(Storage.prototype, method).mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
  }
  // The stand-in keeps its own consent flag in storage; blocked, it keeps it here.
  let phFlag: boolean | null = null;
  ph.opt_in_capturing.mockImplementation(() => void (phFlag = true));
  ph.opt_out_capturing.mockImplementation(() => void (phFlag = false));
  ph.reset.mockImplementation(() => void (phFlag = null));
  ph.has_opted_out_capturing.mockImplementation(() => phFlag !== true);
}

describe("consent storage", () => {
  it("is unset until the visitor chooses", () => {
    expect(readConsent()).toBe("unset");
  });

  it("keeps the original banner's storage keys and values", () => {
    writeConsent(true);
    expect(localStorage.getItem(ANALYTICS_CONSENT_KEY)).toBe("true");
    expect(localStorage.getItem(COOKIE_CONSENT_KEY)).toBe("all");
    expect(readConsent()).toBe("granted");

    writeConsent(false);
    expect(localStorage.getItem(ANALYTICS_CONSENT_KEY)).toBe("false");
    expect(localStorage.getItem(COOKIE_CONSENT_KEY)).toBe("essential");
    expect(readConsent()).toBe("denied");
  });

  it("treats unknown values as undecided", () => {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, "maybe");
    expect(readConsent()).toBe("unset");
  });

  it("survives blocked storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    expect(readConsent()).toBe("unset");
    expect(() => writeConsent(true)).not.toThrow();
  });

  it("holds the choice for this page view where storage is blocked", () => {
    blockStorage();
    expect(readConsent()).toBe("unset");
    writeConsent(true);
    expect(readConsent()).toBe("granted");
    writeConsent(false);
    expect(readConsent()).toBe("denied");
  });

  it("reopens the banner via a window event", () => {
    const listener = vi.fn();
    window.addEventListener(OPEN_CONSENT_EVENT, listener);
    openConsentSettings();
    expect(listener).toHaveBeenCalledOnce();
    window.removeEventListener(OPEN_CONSENT_EVENT, listener);
  });
});

describe("tracked hostnames", () => {
  it("tracks only the production domains", () => {
    expect(isTrackedHostname("denot.app")).toBe(true);
    expect(isTrackedHostname("www.denot.app")).toBe(true);
    expect(isTrackedHostname("localhost")).toBe(false);
    expect(isTrackedHostname("denot-portfolio-git-main-guttermoons-projects.vercel.app")).toBe(false);
  });

  it("can be forced on for end-to-end tests", () => {
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS_FORCE", "true");
    expect(isTrackedHostname("localhost")).toBe(true);
  });
});

describe("startAnalytics", () => {
  it("loads nothing before consent", () => {
    startAnalytics();
    expect(canTrack()).toBe(false);
    expect(ph.init).not.toHaveBeenCalled();
    expect(window.gtag).toBeUndefined();
    expect(gtagScripts()).toHaveLength(0);
  });

  it("loads nothing after Essential Only", () => {
    writeConsent(false);
    startAnalytics();
    expect(ph.init).not.toHaveBeenCalled();
    expect(gtagScripts()).toHaveLength(0);
  });

  it("initialises PostHog through the EU first-party proxy", () => {
    writeConsent(true);
    startAnalytics();
    expect(ph.init).toHaveBeenCalledOnce();
    const [key, config] = ph.init.mock.calls[0];
    expect(key).toBe(POSTHOG_KEY);
    expect(key).toMatch(/^phc_/);
    expect(config).toMatchObject({
      api_host: "/ingest",
      ui_host: "https://eu.posthog.com",
      defaults: "2026-01-30",
      person_profiles: "identified_only",
    });
  });

  it("starts PostHog opted out with persistence off, then opts it in", () => {
    writeConsent(true);
    startAnalytics();
    // Both flags are load-bearing: without them PostHog keeps (and rewrites)
    // its cookie after "Essential Only", or can't stay opted out once its
    // consent flag is removed.
    expect(ph.init.mock.calls[0][1]).toMatchObject({
      opt_out_capturing_by_default: true,
      opt_out_persistence_by_default: true,
    });
    expect(ph.opt_in_capturing).toHaveBeenCalledOnce();
    expect(ph.opt_in_capturing).toHaveBeenCalledWith({ captureEventName: false });
    expect(ph.opt_in_capturing.mock.invocationCallOrder[0]).toBeGreaterThan(ph.init.mock.invocationCallOrder[0]);
    expect(ph.has_opted_out_capturing()).toBe(false);
  });

  it("loads GA4 with Consent Mode v2 (analytics granted, ads always denied)", () => {
    writeConsent(true);
    startAnalytics();

    const scripts = gtagScripts();
    expect(scripts).toHaveLength(1);
    expect((scripts[0] as HTMLScriptElement).src).toBe(
      `https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}`
    );
    expect(window[`ga-disable-${GA4_MEASUREMENT_ID}`]).toBe(false);

    const ads = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
    const calls = dataLayer();
    expect(calls[0]).toEqual(["consent", "default", { ...ads, analytics_storage: "denied" }]);
    expect(calls[1]).toEqual(["consent", "update", { ...ads, analytics_storage: "granted" }]);
    expect(calls[2][0]).toBe("js");
    expect(calls[3]).toEqual(["config", GA4_MEASUREMENT_ID, {}]);
  });

  it("is idempotent", () => {
    writeConsent(true);
    startAnalytics();
    startAnalytics();
    expect(ph.init).toHaveBeenCalledOnce();
    expect(ph.opt_in_capturing).toHaveBeenCalledOnce();
    expect(gtagScripts()).toHaveLength(1);
  });

  it("opts in over a PostHog opt-out flag left by an older version", () => {
    localStorage.setItem(PH_OPT_OUT_FLAG, "0");
    writeConsent(true);
    startAnalytics();
    expect(ph.opt_in_capturing).toHaveBeenCalledOnce();
    expect(ph.has_opted_out_capturing()).toBe(false);
  });

  it("enables debug output with ?analytics_debug", () => {
    history.replaceState(null, "", "/?analytics_debug");
    writeConsent(true);
    startAnalytics();
    expect(ph.debug).toHaveBeenCalledWith(true);
    expect(dataLayer()).toContainEqual(["config", GA4_MEASUREMENT_ID, { debug_mode: true }]);
  });
});

describe("stopAnalytics", () => {
  it("opts out of both tools and removes their cookies and storage", () => {
    writeConsent(true);
    startAnalytics();
    document.cookie = "_ga=GA1.1.123; path=/";
    document.cookie = "_ga_YJCZX26GJ8=GS1.1.123; path=/";
    document.cookie = `${PH_PERSISTENCE}=%7B%7D; path=/`;
    document.cookie = `${PH_PERSISTENCE}=%7B%7D; path=/; domain=.denot.app`;
    document.cookie = "unrelated=keep; path=/";
    const posthogKeys = [
      PH_PERSISTENCE,
      "ph_debug",
      "seenSurvey_01a22326",
      "inProgressSurvey_01a22326",
      "abandonedSurvey_01a22326",
      "lastSeenSurveyDate",
      "_postHogToolbarParams",
    ];
    posthogKeys.forEach((key) => localStorage.setItem(key, "{}"));
    sessionStorage.setItem(PH_PERSISTENCE, "{}");
    sessionStorage.setItem(`ph_${POSTHOG_KEY}_window_id`, '"0193"');
    sessionStorage.setItem(`ph_${POSTHOG_KEY}_primary_window_exists`, "true");
    localStorage.setItem("unrelated", "keep");
    sessionStorage.setItem("unrelated", "keep");

    setAnalyticsConsent(false);

    // Order matters: reset() starts a fresh anonymous identity and clears
    // PostHog's consent flag; opting out afterwards switches persistence off.
    expect(ph.reset).toHaveBeenCalledOnce();
    expect(ph.opt_out_capturing).toHaveBeenCalledOnce();
    expect(ph.reset.mock.invocationCallOrder[0]).toBeLessThan(ph.opt_out_capturing.mock.invocationCallOrder[0]);
    expect(ph.sessionRecording.startIfEnabledOrStop).toHaveBeenCalledOnce();
    // The opt-out flag is swept too; PostHog stays opted out by default.
    expect(localStorage.getItem(PH_OPT_OUT_FLAG)).toBeNull();
    expect(ph.has_opted_out_capturing()).toBe(true);
    expect(window[`ga-disable-${GA4_MEASUREMENT_ID}`]).toBe(true);
    expect(dataLayer().at(-1)).toEqual([
      "consent",
      "update",
      { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" },
    ]);
    expect(cookieNames()).toEqual(["unrelated"]);
    posthogKeys.forEach((key) => expect(localStorage.getItem(key)).toBeNull());
    expect(Object.keys(localStorage).sort()).toEqual([ANALYTICS_CONSENT_KEY, COOKIE_CONSENT_KEY, "unrelated"]);
    expect(Object.keys(sessionStorage)).toEqual(["unrelated"]);
    expect(readConsent()).toBe("denied");
  });

  it("cleans up even when PostHog never loaded in this page view", () => {
    localStorage.setItem(PH_OPT_OUT_FLAG, "0");
    document.cookie = `${PH_PERSISTENCE}=%7B%7D; path=/`;
    setAnalyticsConsent(false);
    expect(ph.reset).not.toHaveBeenCalled();
    expect(ph.opt_out_capturing).not.toHaveBeenCalled();
    expect(cookieNames()).toEqual([]);
    expect(Object.keys(localStorage).sort()).toEqual([ANALYTICS_CONSENT_KEY, COOKIE_CONSENT_KEY]);
  });

  it("removes GA cookies set on the parent domain", () => {
    document.cookie = "_ga=GA1.1.123; path=/; domain=.denot.app";
    stopAnalytics();
    expect(cookieNames()).not.toContain("_ga");
  });

  it("resumes both tools when consent is given again without a reload", () => {
    setAnalyticsConsent(true);
    setAnalyticsConsent(false);
    setAnalyticsConsent(true);

    expect(ph.init).toHaveBeenCalledOnce();
    expect(ph.opt_in_capturing).toHaveBeenCalledTimes(2);
    expect(ph.has_opted_out_capturing()).toBe(false);
    expect(window[`ga-disable-${GA4_MEASUREMENT_ID}`]).toBe(false);
    expect(dataLayer().at(-1)).toEqual([
      "consent",
      "update",
      { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" },
    ]);
    expect(gtagScripts()).toHaveLength(1);
  });

  it("closes the page to Google's tag at once, its reports on itself included, and opens it again on Accept All", () => {
    const report = `https://www.googletagmanager.com/a?id=${GA4_MEASUREMENT_ID}&v=3&e=gtm.linkClick`;
    setAnalyticsConsent(true);
    expect(googleClosed()).toBe(false);

    setAnalyticsConsent(false);
    expect(googleClosed()).toBe(true);
    // gtag.js's report on itself, as it sends it: a pixel (google-guard.test.ts has the rest).
    const pixel = new Image(1, 1);
    pixel.src = report;
    expect(pixel.getAttribute("src")).toBeNull();

    setAnalyticsConsent(true);
    expect(googleClosed()).toBe(false);
    pixel.src = report;
    expect(pixel.getAttribute("src")).toBe(report);
  });

  it("closes it before the tag hears consent is withdrawn, so not even its answer reaches Google", () => {
    setAnalyticsConsent(true);
    const closedWhenTold: boolean[] = [];
    const push = window.dataLayer!.push.bind(window.dataLayer);
    window.dataLayer!.push = (...items: unknown[]) => {
      closedWhenTold.push(googleClosed());
      return push(...items);
    };

    setAnalyticsConsent(false);

    expect(closedWhenTold).toEqual([true]);
    expect(dataLayer().at(-1)).toEqual(["consent", "update", expect.objectContaining({ analytics_storage: "denied" })]);
  });
});

describe("with storage blocked (private browsing, cookies switched off)", () => {
  it("Accept All still starts both tools for this page view", () => {
    blockStorage();
    setAnalyticsConsent(true);
    expect(canTrack()).toBe(true);
    expect(ph.init).toHaveBeenCalledOnce();
    expect(ph.opt_in_capturing).toHaveBeenCalledOnce();
    expect(gtagScripts()).toHaveLength(1);
    expect(window[`ga-disable-${GA4_MEASUREMENT_ID}`]).toBe(false);
    track(EVENTS.contactClicked, { method: "email" });
    expect(ph.capture).toHaveBeenCalledWith("contact_clicked", { method: "email" });
  });

  it("Essential Only still starts nothing, and stops what Accept All started", () => {
    blockStorage();
    setAnalyticsConsent(false);
    expect(canTrack()).toBe(false);
    expect(ph.init).not.toHaveBeenCalled();
    expect(gtagScripts()).toHaveLength(0);

    setAnalyticsConsent(true);
    setAnalyticsConsent(false);
    expect(canTrack()).toBe(false);
    expect(ph.opt_out_capturing).toHaveBeenCalledOnce();
    expect(window[`ga-disable-${GA4_MEASUREMENT_ID}`]).toBe(true);
    track(EVENTS.contactClicked, { method: "email" });
    expect(ph.capture).not.toHaveBeenCalled();
  });
});

describe("isPostHogStorageKey", () => {
  it("matches every key posthog-js writes", () => {
    for (const key of [
      PH_PERSISTENCE,
      PH_OPT_OUT_FLAG,
      `ph_${POSTHOG_KEY}_window_id`,
      `ph_${POSTHOG_KEY}_primary_window_exists`,
      "ph_debug",
      "ph_product_tour_shown_abc",
      "seenSurvey_abc",
      "inProgressSurvey_abc",
      "abandonedSurvey_abc",
      "lastSeenSurveyDate",
      "_postHogToolbarParams",
    ]) {
      expect(isPostHogStorageKey(key), key).toBe(true);
    }
  });

  it("leaves everything else alone", () => {
    for (const key of [ANALYTICS_CONSENT_KEY, COOKIE_CONSENT_KEY, "_ga", "_ga_YJCZX26GJ8", "phone", "graph_ph_", "unrelated"]) {
      expect(isPostHogStorageKey(key), key).toBe(false);
    }
  });
});

describe("consent changes from other tabs", () => {
  const storageEvent = (key: string | null, newValue: string | null) =>
    new StorageEvent("storage", { key, newValue, storageArea: localStorage });

  it("stops both tools when another tab withdraws consent", () => {
    setAnalyticsConsent(true);
    localStorage.setItem(ANALYTICS_CONSENT_KEY, "false"); // written by the other tab
    syncConsentFromStorage(storageEvent(ANALYTICS_CONSENT_KEY, "false"));

    expect(ph.reset).toHaveBeenCalledOnce();
    expect(ph.opt_out_capturing).toHaveBeenCalledOnce();
    expect(window[`ga-disable-${GA4_MEASUREMENT_ID}`]).toBe(true);
    expect(googleClosed()).toBe(true);
  });

  it("starts both tools when another tab accepts", () => {
    localStorage.setItem(ANALYTICS_CONSENT_KEY, "true");
    syncConsentFromStorage(storageEvent(ANALYTICS_CONSENT_KEY, "true"));

    expect(ph.init).toHaveBeenCalledOnce();
    expect(ph.has_opted_out_capturing()).toBe(false);
    expect(gtagScripts()).toHaveLength(1);
  });

  it("stops both tools when another tab clears all storage", () => {
    setAnalyticsConsent(true);
    localStorage.clear();
    syncConsentFromStorage(storageEvent(null, null));

    expect(ph.opt_out_capturing).toHaveBeenCalledOnce();
    expect(window[`ga-disable-${GA4_MEASUREMENT_ID}`]).toBe(true);
  });

  describe("after a choice made before the page's script ran", () => {
    const html = document.documentElement;
    afterEach(() => html.removeAttribute(CONSENT_MARK.attribute));

    // The pre-paint script kept the tap in storage and marked <html> with it (boot.ts).
    const choseEarly = (granted: boolean) => {
      writeConsent(granted);
      html.setAttribute(CONSENT_MARK.attribute, granted ? CHOICE.granted : CHOICE.denied);
    };

    it.each([
      ["clears all storage", null],
      ["removes the choice", ANALYTICS_CONSENT_KEY],
    ])("stops both tools, and keeps them stopped, when another tab %s", (_, key) => {
      choseEarly(true);
      startAnalytics();
      ph.init.mockClear();
      if (key) localStorage.removeItem(key);
      else localStorage.clear();
      syncConsentFromStorage(storageEvent(key, null));

      expect(ph.opt_out_capturing).toHaveBeenCalled();
      expect(window[`ga-disable-${GA4_MEASUREMENT_ID}`]).toBe(true);
      // the early mark no longer stands for a choice, so nothing starts them again
      expect(html.hasAttribute(CONSENT_MARK.attribute)).toBe(false);
      expect(readConsent()).toBe("unset");
      track(EVENTS.workPageTurned, { work: "starboard" });
      expect(ph.init).not.toHaveBeenCalled();
    });

    it("follows another tab that accepts, after an early Essential Only", () => {
      choseEarly(false);
      localStorage.setItem(ANALYTICS_CONSENT_KEY, "true");
      syncConsentFromStorage(storageEvent(ANALYTICS_CONSENT_KEY, "true"));
      expect(readConsent()).toBe("granted");
      expect(ph.has_opted_out_capturing()).toBe(false);
    });

    it("leaves an undecided visitor's mark, so their banner stays up", () => {
      html.setAttribute(CONSENT_MARK.attribute, CONSENT_MARK.undecided);
      localStorage.clear();
      syncConsentFromStorage(storageEvent(null, null));
      expect(html.getAttribute(CONSENT_MARK.attribute)).toBe(CONSENT_MARK.undecided);
    });
  });

  it("ignores unrelated storage changes", () => {
    setAnalyticsConsent(true);
    syncConsentFromStorage(storageEvent("something-else", "1"));

    expect(ph.reset).not.toHaveBeenCalled();
    expect(ph.opt_out_capturing).not.toHaveBeenCalled();
    expect(ph.init).toHaveBeenCalledOnce();
  });
});

describe("track", () => {
  it("sends nothing without consent", () => {
    track(EVENTS.contactClicked, { location: "hero" });
    expect(ph.capture).not.toHaveBeenCalled();
    expect(window.dataLayer).toBeUndefined();
  });

  it("sends nothing after consent is withdrawn", () => {
    setAnalyticsConsent(true);
    setAnalyticsConsent(false);
    track(EVENTS.contactClicked, { location: "hero" });
    expect(ph.capture).not.toHaveBeenCalled();
    expect(dataLayer().some((call) => call[0] === "event")).toBe(false);
  });

  it("sends the same event to PostHog and GA4", () => {
    setAnalyticsConsent(true);
    track(EVENTS.caseStudyOpened, { project: "Starboard", project_index: 0 });
    expect(ph.capture).toHaveBeenCalledWith("case_study_opened", { project: "Starboard", project_index: 0 });
    expect(dataLayer().at(-1)).toEqual(["event", "case_study_opened", { project: "Starboard", project_index: 0 }]);
  });

  it("sent with consent before analytics has started, starts it and is sent", () => {
    writeConsent(true);
    expect(ph.init).not.toHaveBeenCalled();
    track(EVENTS.caseStudyOpened, { project: "Starboard", project_index: 0 });
    expect(ph.init).toHaveBeenCalledOnce();
    expect(ph.capture).toHaveBeenCalledWith("case_study_opened", { project: "Starboard", project_index: 0 });
    expect(dataLayer().at(-1)).toEqual(["event", "case_study_opened", { project: "Starboard", project_index: 0 }]);
    track(EVENTS.contactClicked, { location: "hero" });
    expect(ph.init).toHaveBeenCalledOnce();
  });

  it("sends an event at once, by beacon, when the page is about to go", () => {
    setAnalyticsConsent(true);
    const props = { season: "winter", from: "autumn", source: "picker" };
    track(EVENTS.seasonChanged, props, { beforeUnload: true });
    expect(ph.capture).toHaveBeenCalledWith("season_changed", props, { send_instantly: true, transport: "sendBeacon" });
    expect(dataLayer().at(-1)).toEqual(["event", "season_changed", props]);
  });

  it("uses GA4-valid event names", () => {
    for (const name of Object.values(EVENTS)) {
      expect(name).toMatch(/^[a-z][a-z0-9_]{0,39}$/);
    }
  });
});

describe("toGAParams", () => {
  it("normalises names and values to GA4's rules", () => {
    expect(
      toGAParams({
        projectIndex: 2,
        "cta label": "Say hello!",
        isMobile: true,
        missing: undefined,
        empty: null,
        notANumber: Number.NaN,
        long: "x".repeat(150),
      })
    ).toEqual({
      project_index: 2,
      cta_label: "Say hello!",
      is_mobile: "true",
      long: "x".repeat(100),
    });
  });

  it("caps parameter count and name length", () => {
    const many = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`p${i}`, i]));
    expect(Object.keys(toGAParams(many))).toHaveLength(25);
    expect(Object.keys(toGAParams({ ["a".repeat(60)]: 1 }))[0]).toHaveLength(40);
  });
});

describe("conversion link tracking", () => {
  const click = (el: Element) => el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  const stopNavigation = (e: Event) => e.preventDefault();

  beforeEach(() => {
    document.addEventListener("click", trackLinkClick, true);
    document.addEventListener("click", stopNavigation);
    setAnalyticsConsent(true);
  });

  afterEach(() => {
    document.removeEventListener("click", trackLinkClick, true);
    document.removeEventListener("click", stopNavigation);
  });

  it("tracks mailto clicks with the section they came from", () => {
    document.body.innerHTML = `
      <div data-track-location="hero">
        <a href="mailto:hello@denot.app" class="btn"><span>Say</span> hello!</a>
      </div>`;
    click(document.querySelector("span")!);
    expect(ph.capture).toHaveBeenCalledWith("contact_clicked", {
      method: "email",
      location: "hero",
      label: "Say hello!",
    });
    expect(dataLayer().at(-1)).toEqual([
      "event",
      "contact_clicked",
      { method: "email", location: "hero", label: "Say hello!" },
    ]);
  });

  it("tracks a click through to one of Megan's profiles, by network", () => {
    document.body.innerHTML = `
      <div data-track-location="about">
        <a href="https://www.threads.com/@maewills" data-social="threads" rel="me">Threads</a>
      </div>`;
    click(document.querySelector("a")!);
    expect(ph.capture).toHaveBeenCalledWith("social_clicked", { network: "threads", location: "about" });
    expect(dataLayer().at(-1)).toEqual(["event", "social_clicked", { network: "threads", location: "about" }]);
  });

  it("tracks a way to support the work, and which project a sponsor backs", () => {
    document.body.innerHTML = `
      <main data-track-location="support">
        <a href="https://ko-fi.com/maewills" data-support="kofi">Ko-fi</a>
        <a href="/sponsor#sea-buddies" data-support="sponsor" data-support-project="sea-buddies">Sponsor this project</a>
      </main>`;
    const [coffee, sponsor] = [...document.querySelectorAll("a")];
    click(coffee);
    expect(ph.capture).toHaveBeenCalledWith("support_clicked", { method: "kofi", location: "support" });
    click(sponsor);
    expect(ph.capture).toHaveBeenCalledWith("support_clicked", { method: "sponsor", project: "sea-buddies", location: "support" });
    expect(dataLayer().at(-1)).toEqual(["event", "support_clicked", { method: "sponsor", project: "sea-buddies", location: "support" }]);
  });

  it("tracks the link-in-bio page's buttons by label and position", () => {
    document.body.innerHTML = `
      <main data-track-location="links">
        <a href="/work" data-bio-position="1" data-bio-label="See my work"><span>See my work</span><span>Nine projects</span></a>
        <a href="mailto:hello@denot.app" data-bio-position="7" data-bio-label="Say hello"><span>Say hello</span></a>
      </main>`;
    click(document.querySelector("span")!);
    expect(ph.capture).toHaveBeenCalledWith("link_in_bio_clicked", { label: "See my work", position: 1 });
    // The hello button is both a link-in-bio click and a contact.
    click(document.querySelectorAll("a")[1]);
    expect(ph.capture).toHaveBeenCalledWith("link_in_bio_clicked", { label: "Say hello", position: 7 });
    expect(ph.capture).toHaveBeenCalledWith("contact_clicked", { method: "email", location: "links", label: "Say hello" });
  });

  it("never sends an email address as the label", () => {
    document.body.innerHTML = `<div data-track-location="footer"><a href="mailto:hello@denot.app">hello@denot.app</a></div>`;
    click(document.querySelector("a")!);
    expect(ph.capture).toHaveBeenCalledWith("contact_clicked", {
      method: "email",
      location: "footer",
      label: "email address",
    });
    expect(JSON.stringify(dataLayer())).not.toContain("@");
  });

  it("tracks portfolio clicks, falling back to the page path", () => {
    history.replaceState(null, "", "/cv");
    document.body.innerHTML = `<a href="/portfolio" target="_blank">Portfolio</a>`;
    click(document.querySelector("a")!);
    expect(ph.capture).toHaveBeenCalledWith("portfolio_opened", { location: "/cv", label: "Portfolio" });
  });

  it("tracks the Work page's own links as portfolio clicks too, but not a piece of work's page", () => {
    document.body.innerHTML = `
      <nav data-track-location="nav"><a href="${WORK_PATH}">Work</a></nav>
      <footer data-track-location="footer"><a href="${WORK_PATH}#plates">All the work</a></footer>
      <a href="${WORK_PATH}/starboard">Starboard</a>`;
    const [nav, footer, piece] = [...document.querySelectorAll("a")];
    click(nav);
    expect(ph.capture).toHaveBeenCalledWith("portfolio_opened", { location: "nav", label: "Work" });
    click(footer);
    expect(ph.capture).toHaveBeenCalledWith("portfolio_opened", { location: "footer", label: "All the work" });
    ph.capture.mockClear();
    click(piece);
    expect(ph.capture).not.toHaveBeenCalled();
  });

  it("ignores other links", () => {
    document.body.innerHTML = `<a href="https://github.com/maewills">GitHub</a><a href="/privacy">Privacy</a>`;
    document.querySelectorAll("a").forEach(click);
    expect(ph.capture).not.toHaveBeenCalled();
  });
});
