// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { mediaSigningSecret, notionWebhookSecret, revalidationSecret, secretMatches } from "./secrets";

describe("secretMatches", () => {
  it("accepts equal strings and equal buffers", () => {
    expect(secretMatches("s3cret-token", "s3cret-token")).toBe(true);
    expect(secretMatches(Buffer.from([1, 2, 3]), Buffer.from([1, 2, 3]))).toBe(true);
    expect(secretMatches("abc", Buffer.from("abc"))).toBe(true);
  });

  it("refuses a different value of the same length", () => {
    expect(secretMatches("s3cret-token", "s3cret-tokeN")).toBe(false);
  });

  it("refuses a value of a different length without throwing", () => {
    expect(secretMatches("short", "shorter")).toBe(false);
    expect(secretMatches("", "x")).toBe(false);
    expect(secretMatches("x", "")).toBe(false);
  });

  it("matches two empty values", () => {
    expect(secretMatches("", "")).toBe(true);
  });
});

describe("the secrets' variables", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("signs media with MEDIA_SIGNING_KEY, else the Notion token as written", () => {
    vi.stubEnv("MEDIA_SIGNING_KEY", " a key ");
    vi.stubEnv("NOTION_TOKEN", "Bearer ntn_x");
    expect(mediaSigningSecret()).toBe("a key");
    vi.stubEnv("MEDIA_SIGNING_KEY", "");
    expect(mediaSigningSecret()).toBe("Bearer ntn_x");
    vi.stubEnv("NOTION_TOKEN", "");
    expect(mediaSigningSecret()).toBeUndefined();
  });

  it("has no revalidation secret when REVALIDATION_SECRET is blank", () => {
    vi.stubEnv("REVALIDATION_SECRET", "  ");
    expect(revalidationSecret()).toBeUndefined();
    vi.stubEnv("REVALIDATION_SECRET", "s3cret");
    expect(revalidationSecret()).toBe("s3cret");
  });

  it("has no Notion webhook secret when NOTION_WEBHOOK_SECRET is blank, and trims one that is set", () => {
    vi.stubEnv("NOTION_WEBHOOK_SECRET", " ");
    expect(notionWebhookSecret()).toBeUndefined();
    vi.stubEnv("NOTION_WEBHOOK_SECRET", " secret_v ");
    expect(notionWebhookSecret()).toBe("secret_v");
  });
});
