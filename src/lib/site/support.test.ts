import { describe, expect, it } from "vitest";

import { findProject } from "@/lib/site/projects";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";

import { BIO_LINKS } from "./links";
import { GITHUB_SPONSORS, INVOLVED, SPONSORED, SPONSOR_PATH, WAYS, githubSponsorsUrl, involvedUrl, isInvolved, isSponsored, kofiPanelUrl, wayUrl } from "./support";

describe("supporting the work", () => {
  it("offers a tipping page only at a real https address on that page's own site", () => {
    expect(WAYS).toEqual(["kofi", "githubsponsors"]);
    expect(wayUrl("kofi", " https://ko-fi.com/maewills ")).toBe("https://ko-fi.com/maewills");
    expect(wayUrl("kofi", "https://www.ko-fi.com/maewills")).toBe("https://www.ko-fi.com/maewills");
    expect(wayUrl("githubsponsors", "https://github.com/sponsors/maewills")).toBe("https://github.com/sponsors/maewills");
    expect(wayUrl("githubsponsors", "https://github.com/maewills")).toBeUndefined();
    expect(wayUrl("kofi", "http://ko-fi.com/maewills")).toBeUndefined();
    expect(wayUrl("kofi", "https://ko-fi.com.evil.example/x")).toBeUndefined();
    expect(wayUrl("kofi", "https://buymeacoffee.com/maewills")).toBeUndefined();
    expect(wayUrl("kofi", "javascript:alert(1)")).toBeUndefined();
    expect(wayUrl("kofi", "")).toBeUndefined();
  });

  it("finds the GitHub Sponsors page in its Site Copy row's Link, and only a real one", () => {
    expect(githubSponsorsUrl({ "support.way.githubsponsors": "https://github.com/sponsors/maewills" })).toBe("https://github.com/sponsors/maewills");
    expect(githubSponsorsUrl({ "support.way.githubsponsors": "https://github.com/sponsors/someone-else" })).toBe("https://github.com/sponsors/someone-else");
    // a slip, or no row, falls back to Megan's page, never to nothing
    expect(GITHUB_SPONSORS).toBe("https://github.com/sponsors/maewills");
    expect(githubSponsorsUrl({ "support.way.githubsponsors": "https://github.com/maewills" })).toBe(GITHUB_SPONSORS);
    expect(githubSponsorsUrl({})).toBe(GITHUB_SPONSORS);
    expect(githubSponsorsUrl(undefined)).toBe(GITHUB_SPONSORS);
  });

  it("makes Ko-fi's own panel from the Ko-fi page's address, and nothing from anything else", () => {
    const panel = "https://ko-fi.com/maewills/?hidefeed=true&widget=true&embed=true&preview=true";
    expect(kofiPanelUrl("https://ko-fi.com/maewills")).toBe(panel);
    expect(kofiPanelUrl("https://www.ko-fi.com/maewills/")).toBe(panel);
    expect(kofiPanelUrl("https://ko-fi.com/maewills/shop")).toBe(panel);
    expect(kofiPanelUrl("https://ko-fi.com/denot-test")).toBe("https://ko-fi.com/denot-test/?hidefeed=true&widget=true&embed=true&preview=true");
    expect(kofiPanelUrl("https://ko-fi.com/")).toBeUndefined();
    expect(kofiPanelUrl("https://ko-fi.com/a%22b")).toBeUndefined();
    expect(kofiPanelUrl("http://ko-fi.com/maewills")).toBeUndefined();
    expect(kofiPanelUrl("https://ko-fi.com.evil.example/maewills")).toBeUndefined();
    expect(kofiPanelUrl("")).toBeUndefined();
  });

  it("has words for every way's button", () => {
    for (const way of WAYS) expect(DEFAULT_COPY[`support.way.${way}`]).toBeTruthy();
  });

  it("asks sponsors for REPO THEM alone", () => {
    expect([...SPONSORED]).toEqual(["repothem"]);
    for (const id of SPONSORED) expect(findProject(id), id).toBeDefined();
    expect(isSponsored("repothem")).toBe(true);
    for (const id of ["sea-buddies", "deadgoodclub", "mobilefreemondays", "starboard"]) expect(isSponsored(id), id).toBe(false);
  });

  it("asks people to join The Dead Good Club and take the Mobile Free Mondays pledge, each on its own site", () => {
    expect(INVOLVED.map((item) => item.id)).toEqual(["deadgoodclub", "mobilefreemondays"]);
    for (const { id, url } of INVOLVED) {
      expect(findProject(id), id).toBeDefined();
      expect(DEFAULT_COPY[`support.involved.${id}`]).toBeTruthy();
      expect(involvedUrl(id, {})).toBe(url);
      // no project is both: a sponsor's letter or joining in
      expect(isSponsored(id)).toBe(false);
    }
    expect(involvedUrl("deadgoodclub", undefined)).toBe("https://deadgoodclub.com/memberships");
    expect(isInvolved("mobilefreemondays")).toBe(true);
    expect(isInvolved("repothem")).toBe(false);
  });

  it("lets Notion move a project's page, on its own site only", () => {
    const moved = (link: string) => involvedUrl("deadgoodclub", { "support.involved.deadgoodclub": link });
    expect(moved("https://deadgoodclub.com/join")).toBe("https://deadgoodclub.com/join");
    expect(moved("https://www.deadgoodclub.com/join")).toBe("https://www.deadgoodclub.com/join");
    expect(moved("https://mobilefreemondays.com/pledge")).toBe("https://deadgoodclub.com/memberships");
    expect(moved("http://deadgoodclub.com/join")).toBe("https://deadgoodclub.com/memberships");
    expect(moved("https://deadgoodclub.com.evil.example/join")).toBe("https://deadgoodclub.com/memberships");
    expect(moved("not an address")).toBe("https://deadgoodclub.com/memberships");
    expect(involvedUrl("mobilefreemondays", { "support.involved.mobilefreemondays": "https://mobilefreemondays.com/pledge" })).toBe("https://mobilefreemondays.com/pledge");
  });

  it("is linked from the link-in-bio page, after its older buttons", () => {
    expect(BIO_LINKS.at(-1)?.href).toBe(SPONSOR_PATH);
    expect(BIO_LINKS.findIndex((link) => link.href === SPONSOR_PATH)).toBe(7);
  });
});
