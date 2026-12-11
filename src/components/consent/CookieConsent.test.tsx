/**
 * The cookie banner slides in when opened and out once a choice is made. A
 * reopening while it slides out wins: the banner the visitor asked for stays.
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
const analytics = vi.hoisted(() => ({ setAnalyticsConsent: vi.fn() }));
vi.mock("@/lib/analytics", () => ({
  CONSENT_CLOSED_EVENT: "consent-closed",
  OPEN_CONSENT_EVENT: "open-consent",
  readConsent: () => "granted",
  setAnalyticsConsent: analytics.setAnalyticsConsent,
}));
vi.mock("next/link", () => ({ default: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { CookieConsent } from "./CookieConsent";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
const banner = () => document.querySelector('[data-testid="cookie-consent"]');
const reopen = () => act(() => window.dispatchEvent(new Event("open-consent")));
const decline = () => act(() => (banner()!.querySelector(".btn-secondary") as HTMLButtonElement).click());
const last = (kind: "in" | "out") => tweens.filter((t) => t.kind === kind).at(-1)!;

beforeEach(() => {
  tweens.length = 0;
  root = createRoot(document.body.appendChild(document.createElement("div")));
  act(() => root.render(<CookieConsent words={DEFAULT_COPY} />));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = "";
});

describe("CookieConsent", () => {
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
