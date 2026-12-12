// @vitest-environment node
/**
 * SECURITY.md is the page GitHub's Security tab shows a stranger who has found
 * a hole. It must send them somewhere that answers: GitHub's private form for
 * this repository (private vulnerability reporting is on in its settings) or
 * the site's own public address, and no other, and it must name the routes
 * the site really has.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { PERSON } from "@/lib/site/person";

const ROOT = path.resolve(__dirname, "../..");
const POLICY = readFileSync(path.join(ROOT, "SECURITY.md"), "utf8");

/** Where each route the policy names is answered from. */
const ROUTE_FILES: Record<string, string> = {
  "/api/revalidate": "src/app/api/revalidate/route.ts",
  "/api/notion-webhook": "src/app/api/notion-webhook/route.ts",
  "/media": "src/app/media/[...parts]/route.ts",
};

describe("SECURITY.md", () => {
  it("sends a report to the site's own public address, and names no other", () => {
    expect(POLICY).toContain(`**${PERSON.email}**`);
    expect(POLICY.match(/[\w.+-]+@[\w-]+\.[\w.]+/g)).toEqual([PERSON.email]);
  });

  it("names only routes the site has", () => {
    const named = [...POLICY.matchAll(/`(\/[a-z/-]+)`/g)].map(([, route]) => route);
    expect(named.length).toBeGreaterThan(0);
    for (const route of named) {
      if (route === "/ingest") expect(readFileSync(path.join(ROOT, "next.config.ts"), "utf8"), route).toContain("source: `/ingest/");
      else expect(existsSync(path.join(ROOT, ROUTE_FILES[route] ?? "missing")), route).toBe(true);
    }
  });

  it("offers GitHub's private report form for this repository", () => {
    expect(POLICY).toContain("(https://github.com/maewills/denot_portfolio/security/advisories/new)");
  });

  it("asks for a private report, never a public issue", () => {
    expect(POLICY).toMatch(/privately/);
    expect(POLICY).toMatch(/don't open a public issue/);
  });
});
