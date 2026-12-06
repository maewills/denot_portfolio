// @vitest-environment node
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";

import { notionSignature, secretMatches } from "./secret";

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

describe("notionSignature", () => {
  it("is sha256= and the hex HMAC of the body keyed with the token", () => {
    const body = '{"type":"page.content_updated"}';
    const expected = createHmac("sha256", "verify-token").update(body).digest("hex");
    expect(notionSignature(body, "verify-token")).toBe(`sha256=${expected}`);
    expect(notionSignature(body, "verify-token")).toMatch(/^sha256=[0-9a-f]{64}$/);
  });

  it("changes with the body and with the token", () => {
    const base = notionSignature("body", "token");
    expect(notionSignature("body!", "token")).not.toBe(base);
    expect(notionSignature("body", "token2")).not.toBe(base);
    expect(notionSignature("body", "token")).toBe(base);
  });

  it("verifies through secretMatches only for the same body", () => {
    const sig = notionSignature("raw", "t");
    expect(secretMatches(sig, notionSignature("raw", "t"))).toBe(true);
    expect(secretMatches(sig, notionSignature("raw ", "t"))).toBe(false);
  });
});
