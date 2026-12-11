// @vitest-environment node
/** robots.txt (./robots.ts): the AI assistants' crawlers let in by name, every crawler kept out of the private paths. */
import { describe, expect, it } from "vitest";

import robots, { AI_CRAWLERS } from "./robots";

describe("AI search", () => {
  it("lets the assistants' crawlers in by name, and keeps them out of the private paths", () => {
    const rules = robots().rules as { userAgent: string | string[]; allow: string; disallow: string[] }[];
    const named = rules.find((rule) => Array.isArray(rule.userAgent))!;
    expect(named.userAgent).toEqual([...AI_CRAWLERS]);
    expect(named.userAgent).toEqual(expect.arrayContaining(["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "OAI-SearchBot"]));
    for (const rule of rules) {
      expect(rule.allow).toBe("/");
      expect(rule.disallow).toEqual(["/ingest/", "/api/"]);
    }
  });
});
