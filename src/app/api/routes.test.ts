// @vitest-environment node
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cache = vi.hoisted(() => ({ tags: [] as [string, unknown][], paths: [] as string[] }));
vi.mock("next/cache", () => ({
  revalidateTag: (tag: string, profile: unknown) => cache.tags.push([tag, profile]),
  revalidatePath: (path: string, type?: string) => cache.paths.push(type ? `${path} (${type})` : path),
  unstable_cache: (fn: () => unknown) => fn,
}));

import { forgetCallers } from "@/lib/http/rate-limit";
import { POST as webhook } from "./notion-webhook/route";
import * as revalidateRoute from "./revalidate/route";
import { POST as revalidate } from "./revalidate/route";

const SECRET = "secret_verification_token_123";
const sign = (body: string, key = SECRET) => `sha256=${createHmac("sha256", key).update(body).digest("hex")}`;

const post = (url: string, body: string, headers: Record<string, string> = {}) =>
  new Request(`https://denot.app${url}`, { method: "POST", body, headers: { "content-type": "application/json", ...headers } });

beforeEach(() => {
  cache.tags = [];
  cache.paths = [];
  forgetCallers();
});
afterEach(() => vi.unstubAllEnvs());

describe("/api/notion-webhook", () => {
  it("logs a real verification token once, and never a forged multi-line one", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    expect((await webhook(post("/api/notion-webhook", JSON.stringify({ verification_token: "secret_abc123" })))).status).toBe(200);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("secret_abc123"));
    log.mockClear();
    await webhook(post("/api/notion-webhook", JSON.stringify({ verification_token: "x\n[notion] forged line" })));
    expect(log).not.toHaveBeenCalled();
    expect(cache.tags).toEqual([]);
  });

  it("answers a handshake once a secret is set, but writes no stranger's token to the log", async () => {
    vi.stubEnv("NOTION_WEBHOOK_SECRET", SECRET);
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    expect((await webhook(post("/api/notion-webhook", JSON.stringify({ verification_token: "secret_from_anyone" })))).status).toBe(200);
    expect(log).not.toHaveBeenCalled();
    expect(cache.tags).toEqual([]);
  });

  it("refuses events until NOTION_WEBHOOK_SECRET is set", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const body = JSON.stringify({ type: "page.content_updated" });
    expect((await webhook(post("/api/notion-webhook", body, { "x-notion-signature": sign(body) }))).status).toBe(503);
    expect(cache.tags).toEqual([]);
  });

  it("refuses an event whose signature is not over these exact bytes", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("NOTION_WEBHOOK_SECRET", SECRET);
    const body = JSON.stringify({ type: "page.content_updated" });
    expect((await webhook(post("/api/notion-webhook", body))).status).toBe(401);
    expect(warn).toHaveBeenLastCalledWith("[notion-webhook] refused an event: its x-notion-signature header was missing");
    expect((await webhook(post("/api/notion-webhook", body, { "x-notion-signature": sign(`${body} `) }))).status).toBe(401);
    expect((await webhook(post("/api/notion-webhook", body, { "x-notion-signature": sign(body, "other") }))).status).toBe(401);
    expect(warn).toHaveBeenLastCalledWith("[notion-webhook] refused an event: its x-notion-signature header was not signed with NOTION_WEBHOOK_SECRET");
    // the signature sent is never written down
    expect(warn.mock.calls.flat().join(" ")).not.toContain("sha256=");
    expect(cache.tags).toEqual([]);
    warn.mockRestore();
  });

  it("refreshes the notes and that note's body, at once, on a signed page event", async () => {
    vi.stubEnv("NOTION_WEBHOOK_SECRET", SECRET);
    const body = JSON.stringify({ type: "page.content_updated", entity: { id: "1046f6cc-b2c1-826d-8f66-01b419bf949b", type: "page" } });
    const res = await webhook(post("/api/notion-webhook", body, { "x-notion-signature": sign(body) }));
    expect(res.status).toBe(200);
    expect(cache.tags).toEqual([
      ["notion", { expire: 0 }],
      ["field-note:1046f6ccb2c1826d8f6601b419bf949b", { expire: 0 }],
    ]);
    // a Site Copy row can change words on any page, so every page is drawn afresh
    expect(cache.paths).toEqual(["/ (layout)", "/sitemap.xml"]);
  });

  it("refreshes every body on an event about the database", async () => {
    vi.stubEnv("NOTION_WEBHOOK_SECRET", SECRET);
    const body = JSON.stringify({ type: "data_source.schema_updated", entity: { id: "x", type: "data_source" } });
    await webhook(post("/api/notion-webhook", body, { "x-notion-signature": sign(body) }));
    expect(cache.tags.map(([tag]) => tag)).toEqual(["notion", "field-notes-bodies"]);
  });

  it("refuses a body that is not JSON", async () => {
    expect((await webhook(post("/api/notion-webhook", "not json"))).status).toBe(400);
  });
});

describe("/api/revalidate", () => {
  it("answers only a POST: there is no GET to find it by (Next answers 405)", () => {
    expect(Object.keys(revalidateRoute).filter((name) => /^[A-Z]+$/.test(name))).toEqual(["POST"]);
  });

  it("fails closed with no secret set, and refuses a wrong or missing one", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await revalidate(post("/api/revalidate", "{}", { "x-revalidation-secret": "anything" }))).status).toBe(503);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("REVALIDATION_SECRET", "s3cret");
    expect((await revalidate(post("/api/revalidate", "{}"))).status).toBe(401);
    expect(warn).toHaveBeenLastCalledWith("[revalidate] refused a call: its x-revalidation-secret header was missing");
    expect((await revalidate(post("/api/revalidate", "{}", { "x-revalidation-secret": "wrong" }))).status).toBe(401);
    expect(warn).toHaveBeenLastCalledWith("[revalidate] refused a call: its x-revalidation-secret header was not the secret");
    // the value sent is never written down
    expect(warn.mock.calls.flat().join(" ")).not.toContain("wrong");
    expect(cache.tags).toEqual([]);
    warn.mockRestore();
  });

  it("refreshes everything with the right secret in its header, and takes none from a body", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("REVALIDATION_SECRET", "s3cret");
    expect((await revalidate(post("/api/revalidate", "", { "x-revalidation-secret": "s3cret" }))).status).toBe(200);
    expect((await revalidate(post("/api/revalidate", JSON.stringify({ secret: "s3cret" })))).status).toBe(401);
    // once: the body's secret refreshed nothing
    expect(cache.tags.map(([tag]) => tag)).toEqual(["notion", "field-notes-bodies"]);
  });

  it("is rate limited", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("REVALIDATION_SECRET", "s3cret");
    const statuses: number[] = [];
    for (let i = 0; i < 22; i++) statuses.push((await revalidate(post("/api/revalidate", "", { "x-revalidation-secret": "nope" }))).status);
    expect(statuses.slice(0, 20).every((s) => s === 401)).toBe(true);
    expect(statuses.slice(20)).toEqual([429, 429]);
  });
});
