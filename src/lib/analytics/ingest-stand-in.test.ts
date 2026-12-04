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

async function rewrites() {
  const all = await nextConfig.rewrites!();
  if (!Array.isArray(all)) throw new Error("expected a plain list of rewrites");
  return Object.fromEntries(all.map((r) => [r.source, r.destination]));
}

describe("the /ingest rewrite", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("sends events to PostHog EU, scripts and remote config from its assets host", async () => {
    vi.stubEnv("POSTHOG_INGEST_STAND_IN", "");
    expect(await rewrites()).toEqual({
      "/ingest/static/:path*": `${POSTHOG_ASSETS_ORIGIN}/static/:path*`,
      "/ingest/array/:path*": `${POSTHOG_ASSETS_ORIGIN}/array/:path*`,
      "/ingest/:path*": `${POSTHOG_INGEST_ORIGIN}/:path*`,
    });
  });

  it("built for the end-to-end tests, sends events to the stand-in and nothing to PostHog", async () => {
    vi.stubEnv("POSTHOG_INGEST_STAND_IN", " http://127.0.0.1:3198/ ");
    const r = await rewrites();
    expect(r["/ingest/:path*"]).toBe("http://127.0.0.1:3198/:path*");
    // Scripts carry no visitor data: still PostHog's own.
    expect(r["/ingest/static/:path*"]).toBe(`${POSTHOG_ASSETS_ORIGIN}/static/:path*`);
    expect(r["/ingest/array/:path*"]).toBe(`${POSTHOG_ASSETS_ORIGIN}/array/:path*`);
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
