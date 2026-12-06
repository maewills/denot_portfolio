// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { BUNDLED_LANGUAGES, TOKENIZE_TIME_LIMIT, highlight, languageFor } from "./highlight";

describe("highlight", () => {
  it("colours code in the site's inks, as inline styles", async () => {
    const html = await highlight('const moon = "full"; // tonight', "TypeScript");
    expect(html).toContain('class="shiki field-notes"');
    expect(html).toContain("color:#5A2D86"); // the keyword
    expect(html).toContain("color:#3F4A14"); // the string
    expect(html).toContain("font-style:italic"); // the comment
    expect(html).toContain('tabindex="0"'); // a scrolling block a keyboard can reach
  });

  it("draws the block's paper, ink and comments in the visitor's season, and never touches the code", async () => {
    const html = (await highlight('a { color: #efe0bb; } /* #6b4f2c */', "css")) ?? "";
    expect(html).toContain("background-color:var(--k-efe0bb);color:var(--k-1a0f02)");
    expect(html).toContain("color:var(--k-6b4f2c);font-style:italic"); // the comment
    // the hex in her stylesheet is her code: it stays as she wrote it
    expect(html).toContain("#efe0bb");
    expect(html).toContain("#6b4f2c");
    expect(html).not.toMatch(/style="[^"]*#(efe0bb|1a0f02|6b4f2c)/i);
  });

  it("still colours every line on a slow machine, where shiki's own half second runs out", async () => {
    await highlight("warm", "TypeScript"); // the grammar loaded, as on any page after the first
    // the clock jumps 120ms each time shiki reads it, as on a busy build machine:
    // past half a second within a line, well short of the limit
    let now = 0;
    const clock = vi.spyOn(Date, "now").mockImplementation(() => (now += 120));
    try {
      const html = (await highlight('const moon = "full"; // tonight', "TypeScript")) ?? "";
      expect(html).toContain("color:#5A2D86");
      expect(html).toContain("color:#3F4A14");
      expect(html).toContain("font-style:italic");
    } finally {
      clock.mockRestore();
    }
    expect(TOKENIZE_TIME_LIMIT).toBeGreaterThanOrEqual(5_000);
  });

  it("escapes the code, so a note's code can never be markup", async () => {
    const html = (await highlight("const a = b < c && '<script>'", "javascript")) ?? "";
    expect(html).not.toContain("<script>");
    expect(html).toMatch(/&#x3C;|&lt;/);
  });

  it("knows Notion's names for languages", () => {
    expect(languageFor("Shell")).toBe("bash");
    expect(languageFor("C++")).toBe("cpp");
    expect(BUNDLED_LANGUAGES).toContain("css");
  });

  it("gives null for a language it has no grammar for, so the code shows plain", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await highlight("anything", "plain text")).toBeNull();
    expect(await highlight("x", "cobol")).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
});
