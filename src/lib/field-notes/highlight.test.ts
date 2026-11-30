// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { BUNDLED_LANGUAGES, highlight, languageFor } from "./highlight";

describe("highlight", () => {
  it("colours code in the site's inks, as inline styles", async () => {
    const html = await highlight('const moon = "full"; // tonight', "TypeScript");
    expect(html).toContain('class="shiki field-notes"');
    expect(html).toContain("color:#5A2D86"); // the keyword
    expect(html).toContain("color:#3F4A14"); // the string
    expect(html).toContain("font-style:italic"); // the comment
    expect(html).toContain('tabindex="0"'); // a scrolling block a keyboard can reach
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
