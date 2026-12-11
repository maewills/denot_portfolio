// @vitest-environment node
/**
 * The end-to-end suite's setup (playwright.config.ts): the site it tests is
 * a production build that reads only stand-ins, so a run needs no account
 * and sends nothing anywhere real, unless E2E_LIVE asks for live analytics.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

type Server = { command: string; url: string; env?: Record<string, string> };

async function load(live: boolean) {
  vi.resetModules();
  vi.stubEnv("E2E_LIVE", live ? "1" : "");
  const config = (await import("./playwright.config")).default;
  const servers = config.webServer as Server[];
  return { config, servers, site: servers.find((server) => server.command.includes("next build"))! };
}

afterEach(() => vi.unstubAllEnvs());

describe("the end-to-end setup", () => {
  it("builds the site against the stand-in Notion and PostHog, started before it", async () => {
    const { servers, site } = await load(false);
    expect(servers.map((server) => server.command)).toEqual([
      expect.stringContaining("e2e/support/fake-notion.mts"),
      expect.stringContaining("e2e/support/fake-posthog.mts"),
      expect.stringContaining("next build"),
    ]);
    expect(site.env?.NOTION_API_BASE_URL).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    expect(site.env?.NOTION_TOKEN).toBe("ntn_e2e_stand_in");
    expect(site.env?.POSTHOG_INGEST_STAND_IN).toBe(servers[1].url.replace(/\/__requests$/, ""));
  });

  it("gives the stand-in Notion the code's own words to serve", async () => {
    const { servers } = await load(false);
    const file = servers[0].env!.FAKE_NOTION_SITE_COPY;
    const { DEFAULT_COPY } = await import("./src/lib/copy/site-copy");
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual(JSON.parse(JSON.stringify(DEFAULT_COPY)));
  });

  it("makes the revalidation secret for this run, the one the specs send", async () => {
    const { site } = await load(false);
    const { STAND_IN_REVALIDATION_SECRET } = await import("./e2e/support/revalidation");
    expect(site.env?.REVALIDATION_SECRET).toBe(STAND_IN_REVALIDATION_SECRET);
    expect(STAND_IN_REVALIDATION_SECRET).toMatch(/^[0-9a-f]{32}$/);
  });

  it("sends analytics for real only when asked to, E2E_LIVE", async () => {
    const { servers, site } = await load(true);
    expect(servers.some((server) => server.command.includes("fake-posthog"))).toBe(false);
    expect(site.env?.POSTHOG_INGEST_STAND_IN).toBeUndefined();
  });
});
