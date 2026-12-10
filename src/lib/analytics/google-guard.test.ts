import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { closeToGoogle, googleClosed, installGoogleGuard, isGoogleTagAddress, openGoogleForTests } from "./google-guard";

// What gtag.js sends, as it sends it (google-guard.ts): a pixel, its own
// script loaded again, a hit by beacon, a report by fetch.
const REPORT = "https://www.googletagmanager.com/a?id=G-YJCZX26GJ8&v=3&e=gtm.linkClick&z=0";
const LAST_REPORT = "https://www.googletagmanager.com/td?id=G-YJCZX26GJ8&fin=1&z=0";
const TAG_AGAIN = "https://www.googletagmanager.com/gtag/js?id=G-YJCZX26GJ8&is_td=1";
const HIT = "https://region1.google-analytics.com/g/collect?v=2&tid=G-YJCZX26GJ8&en=scroll";
const OWN = "https://denot.app/ingest/e/";
const FILM = "https://www.youtube-nocookie.com/embed/abc";

// The browser's own senders, standing in, so what reached them can be read.
const sent = { beacons: [] as string[], fetches: [] as string[] };

beforeAll(() => {
  Object.defineProperty(navigator, "sendBeacon", {
    configurable: true,
    writable: true,
    value: (url: string | URL) => {
      sent.beacons.push(String(url));
      return true;
    },
  });
  window.fetch = async (input: RequestInfo | URL) => {
    sent.fetches.push(input instanceof Request ? input.url : String(input));
    return new Response("from the network");
  };
  installGoogleGuard();
});

beforeEach(() => {
  sent.beacons = [];
  sent.fetches = [];
});

afterEach(() => openGoogleForTests());

describe("isGoogleTagAddress", () => {
  it("knows every host and path gtag.js sends to", () => {
    for (const address of [
      REPORT,
      LAST_REPORT,
      TAG_AGAIN,
      HIT,
      "https://www.google-analytics.com/g/collect",
      "https://analytics.google.com/g/collect",
      "https://region1.analytics.google.com/g/s/collect",
      "https://stats.g.doubleclick.net/g/collect",
      "https://googleads.g.doubleclick.net/pagead/viewthroughconversion/1",
      "https://pagead2.googlesyndication.com/ccm/collect",
      "https://www.googleadservices.com/pagead/conversion/1",
      "https://adservice.google.com/ddm/fls/z",
      "https://www.google.com/ccm/collect",
      "https://www.google.com/measurement/conversion",
      "https://www.google.com/rmkt/collect/1",
      "https://google.com/pagead/form-data/1",
      "//www.googletagmanager.com/a?id=G-YJCZX26GJ8",
      new URL(REPORT),
    ]) {
      expect(isGoogleTagAddress(address), String(address)).toBe(true);
    }
  });

  it("leaves the site, its films and the rest of Google alone", () => {
    for (const address of [
      OWN,
      "/ingest/e/",
      "/work/starboard",
      FILM,
      "https://www.youtube.com/watch?v=abc",
      "https://www.google.com/maps/embed?pb=1",
      "https://fonts.googleapis.com/css2?family=Inter",
      "https://notgoogletagmanager.com/a",
      "https://www.googletagmanager.com.example.org/a",
      "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
      "blob:https://denot.app/1",
      "http://[",
    ]) {
      expect(isGoogleTagAddress(address), String(address)).toBe(false);
    }
  });
});

describe("the guard, open (consent given, or a page that never asked)", () => {
  it("lets everything go", async () => {
    expect(googleClosed()).toBe(false);
    expect(navigator.sendBeacon(HIT)).toBe(true);
    await expect((await fetch(LAST_REPORT)).text()).resolves.toBe("from the network");
    const pixel = new Image(1, 1);
    pixel.src = REPORT;

    expect(sent.beacons).toEqual([HIT]);
    expect(sent.fetches).toEqual([LAST_REPORT]);
    expect(pixel.getAttribute("src")).toBe(REPORT);
  });
});

describe("the guard, closed (consent withdrawn)", () => {
  beforeEach(() => closeToGoogle(true));

  it("drops a beacon to Google, saying it went, so gtag.js tries no other way", () => {
    expect(navigator.sendBeacon(HIT, "en=scroll")).toBe(true);
    expect(sent.beacons).toEqual([]);
  });

  it("answers a fetch to Google itself, with nothing", async () => {
    const answers = await Promise.all([fetch(LAST_REPORT), fetch(new URL(HIT)), fetch(new Request(HIT, { method: "POST" }))]);

    expect(answers.map((answer) => answer.status)).toEqual([204, 204, 204]);
    expect(sent.fetches).toEqual([]);
  });

  it("gives a pixel, a script or a frame no Google address, so none loads", () => {
    const pixel = new Image(1, 1);
    pixel.src = REPORT;
    const script = document.createElement("script");
    script.src = TAG_AGAIN;
    const frame = document.createElement("iframe");
    frame.src = "https://www.googletagmanager.com/static/service_worker/1/sw_iframe.html";

    expect(pixel.getAttribute("src")).toBeNull();
    expect(script.getAttribute("src")).toBeNull();
    expect(frame.getAttribute("src")).toBeNull();
  });

  it("still lets the site's own requests, its films and everything else go", async () => {
    navigator.sendBeacon(OWN);
    await fetch(OWN);
    await fetch("/work/starboard");
    const frame = document.createElement("iframe");
    frame.src = FILM;
    const picture = new Image();
    picture.src = "/media/starboard.webp";

    expect(sent.beacons).toEqual([OWN]);
    expect(sent.fetches).toEqual([OWN, "/work/starboard"]);
    expect(frame.getAttribute("src")).toBe(FILM);
    expect(picture.getAttribute("src")).toBe("/media/starboard.webp");
  });

  it("opens again when consent is given again in the same page view", async () => {
    closeToGoogle(false);
    navigator.sendBeacon(HIT);
    await fetch(LAST_REPORT);
    const pixel = new Image(1, 1);
    pixel.src = REPORT;

    expect(sent.beacons).toEqual([HIT]);
    expect(sent.fetches).toEqual([LAST_REPORT]);
    expect(pixel.getAttribute("src")).toBe(REPORT);
  });
});

describe("installGoogleGuard", () => {
  it("wraps once, however often it is called", () => {
    const beacon = navigator.sendBeacon;
    const fetchNow = window.fetch;
    const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");

    installGoogleGuard();
    installGoogleGuard();

    expect(navigator.sendBeacon).toBe(beacon);
    expect(window.fetch).toBe(fetchNow);
    expect(Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src")).toEqual(src);
    navigator.sendBeacon(HIT);
    expect(sent.beacons).toEqual([HIT]);
  });
});

// Last: it fixes navigator's sendBeacon for good, as some extension might.
describe("a sender the page may not replace", () => {
  it("is left as it is, and the rest is guarded all the same", async () => {
    vi.resetModules();
    const fresh = await import("./google-guard");
    const fixed = (url: string | URL) => {
      sent.beacons.push(String(url));
      return true;
    };
    Object.defineProperty(navigator, "sendBeacon", { value: fixed, configurable: false, writable: false });

    expect(() => fresh.installGoogleGuard()).not.toThrow();
    fresh.closeToGoogle(true);
    navigator.sendBeacon(HIT);
    await fetch(LAST_REPORT);

    expect(navigator.sendBeacon).toBe(fixed);
    expect(sent.beacons).toEqual([HIT]);
    expect(sent.fetches).toEqual([]);
    fresh.closeToGoogle(false);
  });
});
