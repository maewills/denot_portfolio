// @vitest-environment node
/**
 * The site's redirects (next.config.ts): the pictures filed away from the
 * root of public/, and the paintings encoded to WebP, still answer at their
 * old addresses, each sent for good to a file that is there, and no old
 * address is a file still there itself.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import config from "./next.config";

const PUBLIC = path.join(__dirname, "public");
const there = (served: string) => existsSync(path.join(PUBLIC, decodeURI(served)));

describe("the pictures moved within public/", () => {
  it("send each old address, as a browser asks for it, to its file for good", async () => {
    const moved = (await config.redirects!()).filter(({ permanent, destination }) => permanent && /\.(png|webp)$/.test(destination));
    expect(moved.length).toBeGreaterThan(20);
    for (const { source, destination } of moved) {
      expect(there(destination), destination).toBe(true);
      expect(there(source), source).toBe(false);
      // a space is asked for as %20, and Next matches the address as asked
      expect(source, source).not.toMatch(/ /);
    }
    expect(moved).toContainEqual({ source: "/cat%201.png", destination: "/drawings/cat.png", permanent: true });
    expect(moved).toContainEqual({ source: "/moon.png", destination: "/scenes/moon.webp", permanent: true });
    // the paintings encoded to WebP (scripts/pictures.ts) still answer at their PNG addresses
    expect(moved).toContainEqual({ source: "/scenes/hero-landscape.png", destination: "/scenes/hero-landscape.webp", permanent: true });
    expect(moved).toContainEqual({ source: "/seasons/autumn/leaf-14.png", destination: "/seasons/autumn/leaf-14.webp", permanent: true });
  });
});

describe("the headers", () => {
  it("do not say which server sends the page", () => {
    expect(config.poweredByHeader).toBe(false);
  });
});

describe("the redirects for moved and doubled addresses", () => {
  const rules = async () => config.redirects!();

  it("send /support to the sponsor page for good, as it was renamed for good", async () => {
    expect(await rules()).toContainEqual({ source: "/support", destination: "/sponsor", permanent: true });
  });

  it("give each page one address: a slash on the end leads, for good, to the page without it", async () => {
    // Next's own matcher, as the redirects are matched (strict: the slash is not optional)
    const { getPathMatch } = await import("next/dist/shared/lib/router/utils/path-match");
    const rule = (await rules()).find(({ destination }) => destination === "/:path")!;
    expect(rule.permanent).toBe(true);
    const match = getPathMatch(rule.source, { strict: true, removeUnnamedParams: true });
    expect(match("/about/")).toEqual({ path: "about" });
    expect(match("/field-notes/tag/design/")).toEqual({ path: "field-notes/tag/design" });
    expect(match("/llms.txt/")).toEqual({ path: "llms.txt" });
    // the page itself, and the home page, are left alone
    expect(match("/about")).toBe(false);
    expect(match("/")).toBe(false);
    // PostHog's paths need their slash (skipTrailingSlashRedirect), and the API's are left as they are
    expect(match("/ingest/e/")).toBe(false);
    expect(match("/ingest/flags/")).toBe(false);
    expect(match("/api/revalidate/")).toBe(false);
    expect(config.skipTrailingSlashRedirect).toBe(true);
  });
});
