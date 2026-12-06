// @vitest-environment node
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";

import { secretMatches } from "@/lib/http/secrets";
import { notionSignature } from "./secret";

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
