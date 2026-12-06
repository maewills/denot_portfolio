import { describe, expect, it } from "vitest";

import { SITE_URL, bareHost, parseUrl, sameSite } from "./site-url";

describe("bareHost", () => {
  it("names a host without its www., in lower case", () => {
    expect(bareHost(new URL("https://WWW.Example.com/a/b"))).toBe("example.com");
    expect(bareHost(new URL(SITE_URL))).toBe("denot.app");
  });
});

describe("sameSite", () => {
  const site = new URL(SITE_URL);

  it.each([
    ["https://denot.app/cv", true],
    ["https://www.denot.app/cv", true],
    ["http://DENOT.app", true],
    ["https://sub.denot.app", false],
    ["https://example.com", false],
  ])("%j is on the site: %s", (href, same) => {
    expect(sameSite(new URL(href), site)).toBe(same);
    // the same whichever side carries the www.
    expect(sameSite(site, new URL(href))).toBe(same);
  });

  it("holds www. on the site's side too", () => {
    expect(sameSite(new URL("https://example.com/x"), new URL("https://www.example.com"))).toBe(true);
  });
});

describe("parseUrl", () => {
  it("reads an address, against a base if given, and gives null for words that are not one", () => {
    expect(parseUrl("https://denot.app/cv?x=1")?.pathname).toBe("/cv");
    expect(parseUrl("/work", SITE_URL)?.href).toBe("https://denot.app/work");
    expect(parseUrl("not an address")).toBeNull();
    expect(parseUrl("")).toBeNull();
  });

  it("answers the same in a browser with no URL.parse, from the constructor", () => {
    const parse = URL.parse;
    // an older browser: the constructor alone
    (URL as { parse?: unknown }).parse = undefined;
    try {
      expect(parseUrl("https://denot.app/cv")?.pathname).toBe("/cv");
      expect(parseUrl("/work", "https://denot.app")?.href).toBe("https://denot.app/work");
      expect(parseUrl("not an address")).toBeNull();
    } finally {
      URL.parse = parse;
    }
  });
});
