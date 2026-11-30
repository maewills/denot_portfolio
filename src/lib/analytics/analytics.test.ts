import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// posthog-js stand-in: records calls and mimics __loaded / opt-out state.
const ph = vi.hoisted(() => ({
  __loaded: false,
  optedOut: false,
  init: vi.fn(),
  capture: vi.fn(),
  opt_in_capturing: vi.fn(),
  opt_out_capturing: vi.fn(),
  has_opted_out_capturing: vi.fn(),
  reset: vi.fn(),
  debug: vi.fn(),
}));
vi.mock("posthog-js", () => ({ default: ph }));

import {
  EVENTS,
  canTrack,
  handleLinkClick,
  setAnalyticsConsent,
  startAnalytics,
  stopAnalytics,
  toGAParams,
  track,
} from "./index";
import { GA4_MEASUREMENT_ID, POSTHOG_KEY, isTrackedHostname } from "./config";
import {
  ANALYTICS_CONSENT_KEY,
  COOKIE_CONSENT_KEY,
  OPEN_CONSENT_EVENT,
  openConsentSettings,
  readConsent,
  writeConsent,
} from "./consent";
import { GTAG_SCRIPT_ID } from "./ga";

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
  ph.optedOut = false;
  ph.init.mockImplementation((_key: string, config: { loaded?: (p: typeof ph) => void }) => {
    ph.__loaded = true;
    config.loaded?.(ph);
  });
  ph.opt_out_capturing.mockImplementation(() => {
    ph.optedOut = true;
  });
  ph.opt_in_capturing.mockImplementation(() => {
    ph.optedOut = false;
  });
  ph.has_opted_out_capturing.mockImplementation(() => ph.optedOut);
  // Like the real SDK, reset() also clears the opt-in/out flag.
  ph.reset.mockImplementation(() => {
    ph.optedOut = false;
  });

  localStorage.clear();
  clearCookies();
  delete window.gtag;
  delete window.dataLayer;
  delete window[`ga-disable-${GA4_MEASUREMENT_ID}`];
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  history.replaceState(null, "", "/");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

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

  it("keeps PostHog from writing its cookie back while opted out", () => {
    writeConsent(true);
    startAnalytics();
    const [, config] = ph.init.mock.calls[0];
    expect(config).toMatchObject({ opt_out_persistence_by_default: true });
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
    expect(ph.opt_in_capturing).not.toHaveBeenCalled();
    expect(gtagScripts()).toHaveLength(1);
  });

  it("clears a stale PostHog opt-out flag before initialising", () => {
    localStorage.setItem(`__ph_opt_in_out_${POSTHOG_KEY}`, "0");
    writeConsent(true);
    startAnalytics();
    expect(localStorage.getItem(`__ph_opt_in_out_${POSTHOG_KEY}`)).toBeNull();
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
    document.cookie = `ph_${POSTHOG_KEY}_posthog=%7B%7D; path=/`;
    document.cookie = "unrelated=keep; path=/";
    localStorage.setItem(`ph_${POSTHOG_KEY}_posthog`, "{}");
    localStorage.setItem("unrelated", "keep");

    setAnalyticsConsent(false);

    expect(ph.reset).toHaveBeenCalledOnce();
    expect(ph.opt_out_capturing).toHaveBeenCalledOnce();
    expect(ph.has_opted_out_capturing()).toBe(true);
    expect(window[`ga-disable-${GA4_MEASUREMENT_ID}`]).toBe(true);
    expect(dataLayer().at(-1)).toEqual([
      "consent",
      "update",
      { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" },
    ]);
    expect(cookieNames()).toEqual(["unrelated"]);
    expect(localStorage.getItem(`ph_${POSTHOG_KEY}_posthog`)).toBeNull();
    expect(localStorage.getItem("unrelated")).toBe("keep");
    expect(readConsent()).toBe("denied");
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
    expect(ph.opt_in_capturing).toHaveBeenCalledOnce();
    expect(window[`ga-disable-${GA4_MEASUREMENT_ID}`]).toBe(false);
    expect(dataLayer().at(-1)).toEqual([
      "consent",
      "update",
      { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" },
    ]);
    expect(gtagScripts()).toHaveLength(1);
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
    document.addEventListener("click", handleLinkClick, true);
    document.addEventListener("click", stopNavigation);
    setAnalyticsConsent(true);
  });

  afterEach(() => {
    document.removeEventListener("click", handleLinkClick, true);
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
    history.replaceState(null, "", "/merge");
    document.body.innerHTML = `<a href="/portfolio" target="_blank">Portfolio</a>`;
    click(document.querySelector("a")!);
    expect(ph.capture).toHaveBeenCalledWith("portfolio_opened", { location: "/merge", label: "Portfolio" });
  });

  it("ignores other links", () => {
    document.body.innerHTML = `<a href="https://github.com/guttermoon">GitHub</a><a href="/privacy">Privacy</a>`;
    document.querySelectorAll("a").forEach(click);
    expect(ph.capture).not.toHaveBeenCalled();
  });
});
