import { describe, expect, it } from "vitest";

import { SITE_URL, bareHost, sameSite } from "./site-url";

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
