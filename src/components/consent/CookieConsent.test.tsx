/**
 * The cookie banner slides in when opened and out once a choice is made. A
 * reopening while it slides out wins: the banner the visitor asked for stays.
 * The first visit's is in the server's HTML, and CSS shows and slides it in.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** GSAP as the banner uses it: each tween kept, to be finished or killed by hand. */
const tweens = vi.hoisted(() => [] as { kind: "in" | "out"; killed: boolean; finish: () => void }[]);
vi.mock("@/lib/gsap", () => {
  const tween = (kind: "in" | "out", vars: { onComplete?: () => void }) => {
    const t = { kind, killed: false, finish: () => !t.killed && vars.onComplete?.(), kill: () => void (t.killed = true) };
    tweens.push(t);
    return t;
  };
  return { gsap: { fromTo: (_el: unknown, _from: unknown, to: object) => tween("in", to), to: (_el: unknown, vars: object) => tween("out", vars) } };
});
const analytics = vi.hoisted(() => ({ setAnalyticsConsent: vi.fn(), consent: "granted" as "granted" | "denied" | "unset" }));
vi.mock("@/lib/analytics", () => ({
  CONSENT_CLOSED_EVENT: "consent-closed",
  OPEN_CONSENT_EVENT: "open-consent",
  readConsent: () => analytics.consent,
  setAnalyticsConsent: analytics.setAnalyticsConsent,
}));
vi.mock("next/link", () => ({ default: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));

import { renderToString } from "react-dom/server";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { CONSENT_BOOT_SCRIPT } from "@/lib/analytics/boot";
import { CHOICE, CONSENT_MARK } from "@/lib/analytics/consent";
import { CookieConsent } from "./CookieConsent";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
const banner = () => document.querySelector('[data-testid="cookie-consent"]');
const reopen = () => act(() => window.dispatchEvent(new Event("open-consent")));
const decline = () => act(() => (banner()!.querySelector(".btn-secondary") as HTMLButtonElement).click());
const last = (kind: "in" | "out") => tweens.filter((t) => t.kind === kind).at(-1)!;

/** The page as a visitor who has chosen `consent` (or not) opens it. */
const mount = (consent: typeof analytics.consent) => {
  act(() => root.unmount());
  analytics.consent = consent;
  root = createRoot(document.body.appendChild(document.createElement("div")));
  act(() => root.render(<CookieConsent words={DEFAULT_COPY} />));
};

beforeEach(() => {
  tweens.length = 0;
  analytics.consent = "granted";
  root = createRoot(document.body.appendChild(document.createElement("div")));
  act(() => root.render(<CookieConsent words={DEFAULT_COPY} />));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = "";
  document.documentElement.removeAttribute(CONSENT_MARK.attribute);
});

describe("CookieConsent", () => {
  it("is in the server's HTML, for CSS to show an undecided visitor from the first paint", () => {
    const html = renderToString(<CookieConsent words={DEFAULT_COPY} />);
    expect(html).toContain('data-testid="cookie-consent"');
    // the first visit's banner, shown by CSS only under <html data-consent="unset">
    expect(html).toMatch(/data-first=""/);
    expect(html).not.toMatch(/data-open/);
    expect(html).toContain(DEFAULT_COPY["cookie.accept"]);
  });

  it("as the server draws it, is answered by the pre-paint script until this script has it", () => {
    act(() => root.unmount());
    document.body.innerHTML = renderToString(<CookieConsent words={DEFAULT_COPY} />);
    const listen = vi.spyOn(document, "addEventListener");
    new Function(CONSENT_BOOT_SCRIPT)();
    const [early] = listen.mock.calls;
    listen.mockRestore();
    const buttons = [...document.querySelectorAll("button")];
    expect(buttons.map((b) => [b.textContent, b.getAttribute("data-consent-choice")])).toEqual([
      [DEFAULT_COPY["cookie.accept"], CHOICE.granted],
      [DEFAULT_COPY["cookie.essential"], CHOICE.denied],
    ]);
    buttons[1].click();
    document.removeEventListener(...early);
    expect(document.documentElement.getAttribute(CONSENT_MARK.attribute)).toBe(CHOICE.denied);
    expect(window.localStorage.getItem("analytics-consent")).toBe("false");
    window.localStorage.clear();
    root = createRoot(document.body.appendChild(document.createElement("div")));
  });

  it("keeps the first visit's banner for a visitor who has not chosen: CSS slides it in, not GSAP", () => {
    mount("unset");
    expect(banner()).not.toBeNull();
    expect(banner()!.hasAttribute("data-first")).toBe(true);
    // and by script once it has read the choice, should <html> have lost its mark
    expect(banner()!.hasAttribute("data-open")).toBe(true);
    expect(tweens).toEqual([]);
  });

  it("takes it away for a visitor who has chosen", () => {
    mount("denied");
    expect(banner()).toBeNull();
    mount("granted");
    expect(banner()).toBeNull();
  });

  it("takes the undecided mark off <html> once a choice is made, so CSS's slide in gives way to the slide out", () => {
    document.documentElement.setAttribute(CONSENT_MARK.attribute, CONSENT_MARK.undecided);
    mount("unset");
    decline();
    expect(document.documentElement.hasAttribute(CONSENT_MARK.attribute)).toBe(false);
    expect(tweens.map((t) => t.kind)).toEqual(["out"]);
    // shown by script until it has slid out
    expect(banner()!.hasAttribute("data-open")).toBe(true);
    act(() => last("out").finish());
    expect(banner()).toBeNull();
  });

  it("reopened over the first visit's banner, is script's: it slides in by GSAP", () => {
    mount("unset");
    reopen();
    expect(banner()!.hasAttribute("data-first")).toBe(false);
    expect(tweens.map((t) => t.kind)).toEqual(["in"]);
  });

  it("slides in when reopened, and out once a choice is made", () => {
    expect(banner()).toBeNull();
    reopen();
    expect(banner()).not.toBeNull();
    expect(tweens.map((t) => t.kind)).toEqual(["in"]);
    decline();
    expect(analytics.setAnalyticsConsent).toHaveBeenCalledWith(false);
    act(() => last("out").finish());
    expect(banner()).toBeNull();
  });

  it("is a landmark of its own, headed at the level after the page's title", () => {
    reopen();
    expect(banner()!.getAttribute("role")).toBe("region");
    expect(banner()!.getAttribute("aria-label")).toBe(DEFAULT_COPY["cookie.region.label"]);
    // an h2: an h3 skipped a level on a page whose next heading is its h1's (WCAG 1.3.1)
    const heading = banner()!.querySelector(".slip-head")!;
    expect(heading.tagName).toBe("H2");
    expect(heading.textContent).toBe(DEFAULT_COPY["cookie.title"]);
  });

  it("reopened as it slides out, stays, and slides in afresh", () => {
    reopen();
    decline();
    const out = last("out");
    reopen();
    expect(out.killed).toBe(true);
    act(() => out.finish());
    expect(banner()).not.toBeNull();
    expect(tweens.map((t) => t.kind)).toEqual(["in", "out", "in"]);
  });

  it("stops its slide out when the page goes", () => {
    reopen();
    decline();
    const out = last("out");
    act(() => root.unmount());
    expect(out.killed).toBe(true);
    root = createRoot(document.body.appendChild(document.createElement("div")));
  });
});
