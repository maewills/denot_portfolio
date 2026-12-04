import { describe, expect, it } from "vitest";

import { findProject } from "@/data/projects";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";

import { BIO_LINKS } from "./links";
import { SPONSORED, SPONSOR_PATH, WAYS, isSponsored, sponsorMail, wayUrl } from "./support";

describe("supporting the work", () => {
  it("offers a tipping page only at a real https address on that page's own site", () => {
    expect(wayUrl("buymeacoffee", " https://buymeacoffee.com/maewills ")).toBe("https://buymeacoffee.com/maewills");
    expect(wayUrl("buymeacoffee", "https://www.buymeacoffee.com/maewills")).toBe("https://www.buymeacoffee.com/maewills");
    expect(wayUrl("kofi", "https://ko-fi.com/maewills")).toBe("https://ko-fi.com/maewills");
    expect(wayUrl("githubsponsors", "https://github.com/sponsors/maewills")).toBe("https://github.com/sponsors/maewills");
    expect(wayUrl("githubsponsors", "https://github.com/maewills")).toBeUndefined();
    expect(wayUrl("buymeacoffee", "http://buymeacoffee.com/maewills")).toBeUndefined();
    expect(wayUrl("buymeacoffee", "https://buymeacoffee.com.evil.example/x")).toBeUndefined();
    expect(wayUrl("kofi", "https://buymeacoffee.com/maewills")).toBeUndefined();
    expect(wayUrl("kofi", "javascript:alert(1)")).toBeUndefined();
    expect(wayUrl("kofi", "")).toBeUndefined();
  });

  it("has words for every way's button", () => {
    for (const way of WAYS) expect(DEFAULT_COPY[`support.way.${way}`]).toBeTruthy();
  });

  it("asks sponsors for the free and open work only, every one a real project", () => {
    for (const id of SPONSORED) expect(findProject(id), id).toBeDefined();
    expect(isSponsored("sea-buddies")).toBe(true);
    expect(isSponsored("starboard")).toBe(false);
  });

  it("writes the sponsor's email, its subject and first line filled in", () => {
    const href = sponsorMail("Sponsoring Sea-Buddies", "Hello Megan,\n\nI would like to sponsor Sea-Buddies.");
    expect(href.startsWith("mailto:hello@denot.app?subject=Sponsoring%20Sea-Buddies&body=Hello%20Megan%2C%0A%0A")).toBe(true);
  });

  it("is linked from the link-in-bio page, after its older buttons", () => {
    expect(BIO_LINKS.at(-1)?.href).toBe(SPONSOR_PATH);
    expect(BIO_LINKS.findIndex((link) => link.href === SPONSOR_PATH)).toBe(7);
  });
});
