// @vitest-environment node
/**
 * The end-to-end tests' PostHog: the build's /ingest rewrite (next.config.ts)
 * goes to the stand-in (e2e/support/fake-posthog.mts) when built with
 * POSTHOG_INGEST_STAND_IN, and to PostHog EU otherwise. What a page sends as
 * it goes slips past Playwright's page.route, so without it a test run's
 * events reached the real project.
 */
import { gunzipSync, gzipSync } from "node:zlib";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import nextConfig from "../../../next.config";
import { answer, startFakePostHog, type FakePostHog, type HeardRequest } from "../../../e2e/support/fake-posthog.mts";
import { POSTHOG_ASSETS_ORIGIN, POSTHOG_INGEST_ORIGIN } from "./config";

/** Each /ingest rule's destination, by what it passes on (next.config.ts,
 *  whose own test holds which paths each one takes). */
async function rewrites() {
  const all = await nextConfig.rewrites!();
  if (!Array.isArray(all)) throw new Error("expected a plain list of rewrites");
  const ingest = all.filter((r) => r.source.startsWith("/ingest/"));
  const one = (start: string) => {
    const found = ingest.filter((r) => r.source.startsWith(start));
    expect(found, start).toHaveLength(1);
    return found[0].destination;
  };
  return {
    static: one("/ingest/static/"),
    config: one("/ingest/array/"),
    events: one("/ingest/:path("),
    count: ingest.length,
  };
}

describe("the /ingest rewrite", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("sends events to PostHog EU, scripts and remote config from its assets host", async () => {
    vi.stubEnv("POSTHOG_INGEST_STAND_IN", "");
    const r = await rewrites();
    expect(r.count).toBe(3);
    expect(r.events).toBe(`${POSTHOG_INGEST_ORIGIN}/:path`);
    expect(r.static).toBe(`${POSTHOG_ASSETS_ORIGIN}/static/:path`);
    expect(r.config.startsWith(`${POSTHOG_ASSETS_ORIGIN}/array/`)).toBe(true);
  });

  it("built for the end-to-end tests, sends events to the stand-in and nothing to PostHog", async () => {
    vi.stubEnv("POSTHOG_INGEST_STAND_IN", " http://127.0.0.1:3198/ ");
    const r = await rewrites();
    expect(r.events).toBe("http://127.0.0.1:3198/:path");
    // Scripts carry no visitor data: still PostHog's own.
    expect(r.static).toBe(`${POSTHOG_ASSETS_ORIGIN}/static/:path`);
    expect(r.config.startsWith(`${POSTHOG_ASSETS_ORIGIN}/array/`)).toBe(true);
  });
});

describe("the stand-in PostHog", () => {
  let fake: FakePostHog;
  const heard = async (): Promise<HeardRequest[]> => (await fetch(`${fake.url}/__requests`)).json();
  const post = (path: string, body: Uint8Array | string) =>
    fetch(`${fake.url}${path}`, { method: "POST", body: typeof body === "string" ? body : new Blob([new Uint8Array(body)]) });

  beforeEach(async () => {
    fake = await startFakePostHog({ limit: 3 });
  });
  afterEach(() => fake.close());

  it("answers as PostHog does: no feature flags, every event accepted", async () => {
    expect(await (await post("/flags/?v=2", "{}")).json()).toEqual({ flags: {} });
    expect(await (await post("/i/v0/e/?compression=gzip-js", "x")).json()).toEqual({ status: "Ok" });
    expect(answer("/s/")).toBe('{"status":"Ok"}');
  });

  it("keeps every request raw, gzip and all, for GET /__requests (which it does not keep)", async () => {
    const event = { event: "season_prompt_closed", properties: { how: "left_page", distinct_id: "d1" } };
    await post("/i/v0/e/?compression=gzip-js&beacon=1", gzipSync(JSON.stringify([event])));
    await heard();
    const [request, ...rest] = await heard();
    expect(rest).toEqual([]);
    expect(request.method).toBe("POST");
    expect(request.url).toBe("/i/v0/e/?compression=gzip-js&beacon=1");
    expect(JSON.parse(gunzipSync(Buffer.from(request.body, "base64")).toString())).toEqual([event]);
  });

  it("keeps the newest requests once past its limit", async () => {
    for (const n of [1, 2, 3, 4, 5]) await post(`/e/?n=${n}`, "");
    expect((await heard()).map((r) => r.url)).toEqual(["/e/?n=3", "/e/?n=4", "/e/?n=5"]);
  });
});
