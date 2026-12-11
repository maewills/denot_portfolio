/**
 * The cookie banner's pre-paint script marks an undecided visitor on <html>
 * exactly when readConsent() reads "unset": the banner CSS shows from the
 * first paint is the banner script keeps once it runs. Until that script has
 * the banner, a tap on one of its buttons is kept as the banner would keep it.
 */
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { CHOICE_ATTRIBUTE, CONSENT_BOOT_SCRIPT, CONSENT_MARK } from "./boot";
import { ANALYTICS_CONSENT_KEY, CHOICE, CONSENT_CLOSED_EVENT } from "./consent";

const html = document.documentElement;

/** The listeners each run adds to the document, taken off after each test. */
const added: Parameters<typeof document.addEventListener>[] = [];

/** Run the real string against a page whose storage holds `stored`, or throws. */
function boot(stored: string | null | "throws") {
  html.removeAttribute(CONSENT_MARK.attribute);
  const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation((key: string) => {
    if (stored === "throws") throw new DOMException("blocked", "SecurityError");
    return key === ANALYTICS_CONSENT_KEY ? stored : null;
  });
  const listen = vi.spyOn(document, "addEventListener").mockImplementation(function (this: Document, ...args) {
    added.push(args);
    return EventTarget.prototype.addEventListener.apply(this, args);
  });
  new Function(CONSENT_BOOT_SCRIPT)();
  getItem.mockRestore();
  listen.mockRestore();
  return html.getAttribute(CONSENT_MARK.attribute);
}

/** The first visit's banner as the server draws it, or as script has it (`open`), or reopened (no data-first). */
function banner({ first = true, open = false } = {}) {
  const el = document.body.appendChild(document.createElement("div"));
  if (first) el.setAttribute("data-first", "");
  if (open) el.setAttribute("data-open", "");
  el.innerHTML = `<p>Words <a href="/privacy">Read</a></p>
    <button type="button" ${CHOICE_ATTRIBUTE}="${CHOICE.granted}"><span>Accept All</span></button>
    <button type="button" ${CHOICE_ATTRIBUTE}="${CHOICE.denied}">Essential Only</button>`;
  return {
    el,
    // on the words inside the button, as a finger lands
    accept: () => (el.querySelector(`[${CHOICE_ATTRIBUTE}="${CHOICE.granted}"] span`) as HTMLElement).click(),
    decline: () => (el.querySelector(`[${CHOICE_ATTRIBUTE}="${CHOICE.denied}"]`) as HTMLElement).click(),
  };
}

/** What storage holds, key by key. */
const stored = () => Object.fromEntries(Object.keys(window.localStorage).map((key) => [key, window.localStorage.getItem(key)]));

/** Counts CONSENT_CLOSED_EVENT from here on. */
function closings() {
  const heard = { count: 0 };
  const listener = () => heard.count++;
  window.addEventListener(CONSENT_CLOSED_EVENT, listener);
  onTestFinished(() => window.removeEventListener(CONSENT_CLOSED_EVENT, listener));
  return heard;
}

afterEach(() => {
  for (const args of added.splice(0)) document.removeEventListener(...args);
  vi.restoreAllMocks();
  vi.resetModules();
  html.removeAttribute(CONSENT_MARK.attribute);
  document.body.innerHTML = "";
  window.localStorage.clear();
});

describe("the cookie banner's pre-paint script", () => {
  const STORED = [null, "true", "false", "", "yes", "TRUE", "undefined"] as const;

  it("marks a visitor who has not chosen, and only them", () => {
    expect(boot(null)).toBe("unset");
    expect(boot("true")).toBeNull();
    expect(boot("false")).toBeNull();
    expect(boot("maybe")).toBe("unset");
    // storage blocked: undecided until they choose, as readConsent() has it
    expect(boot("throws")).toBe("unset");
  });

  it.each(STORED)("agrees with readConsent() when storage holds %j", async (value) => {
    if (value === null) window.localStorage.removeItem(ANALYTICS_CONSENT_KEY);
    else window.localStorage.setItem(ANALYTICS_CONSENT_KEY, value);
    const { readConsent } = await import("./consent");
    const marked = boot(value) === CONSENT_MARK.undecided;
    expect(marked).toBe(readConsent() === "unset");
  });

  it("agrees with readConsent() when storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const { readConsent } = await import("./consent");
    expect(readConsent()).toBe("unset");
    vi.restoreAllMocks();
    expect(boot("throws")).toBe(CONSENT_MARK.undecided);
  });

  it("is plain old script: no arrow, no let or const, no template", () => {
    expect(CONSENT_BOOT_SCRIPT).not.toMatch(/=>|\blet\b|\bconst\b|`/);
    expect(CONSENT_BOOT_SCRIPT.startsWith("(function(){")).toBe(true);
  });
});

describe("a tap on the first visit's banner before the page's script has it", () => {
  it.each([true, false])("is kept as writeConsent() keeps it (granted: %s), and read back by readConsent()", async (granted) => {
    const { readConsent, writeConsent } = await import("./consent");
    writeConsent(granted);
    const asTheBannerKeepsIt = stored();
    window.localStorage.clear();

    const heard = closings();
    boot(null);
    const { accept, decline } = banner();
    if (granted) accept();
    else decline();

    expect(stored()).toEqual(asTheBannerKeepsIt);
    expect(html.getAttribute(CONSENT_MARK.attribute)).toBe(granted ? CHOICE.granted : CHOICE.denied);
    expect(readConsent()).toBe(granted ? "granted" : "denied");
    // as the banner sends it: the season's bookmark waits for it
    expect(heard.count).toBe(1);
  });

  it("is read back by readConsent() from <html> where storage is blocked", async () => {
    boot("throws");
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const { readConsent } = await import("./consent");
    banner().decline();
    expect(html.getAttribute(CONSENT_MARK.attribute)).toBe(CHOICE.denied);
    expect(readConsent()).toBe("denied");
  });

  it("is the page's script's once it has the banner, and a reopened banner is only ever script's", () => {
    const heard = closings();
    boot(null);
    banner({ open: true }).decline();
    banner({ first: false, open: true }).decline();
    banner({ first: false }).decline();
    expect(stored()).toEqual({});
    expect(html.getAttribute(CONSENT_MARK.attribute)).toBe(CONSENT_MARK.undecided);
    expect(heard.count).toBe(0);
  });

  it("counts once: a second tap, or another click, changes nothing", () => {
    const heard = closings();
    boot(null);
    const { el, accept, decline } = banner();
    (el.querySelector("p") as HTMLElement).click();
    expect(heard.count).toBe(0);
    decline();
    accept();
    expect(html.getAttribute(CONSENT_MARK.attribute)).toBe(CHOICE.denied);
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_KEY)).toBe("false");
    expect(heard.count).toBe(1);
  });

  it("is nothing to a visitor who has chosen: the script stops before it listens", () => {
    boot("false");
    expect(added).toEqual([]);
  });
});
