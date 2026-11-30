// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/field-notes/store", () => ({ getFieldNotes: async () => ({ notes: [], copy: {} }) }));

import sitemap from "./sitemap";

describe("the sitemap", () => {
  it("lists the pages about Megan and every case study", async () => {
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls).toEqual(
      expect.arrayContaining([
        "https://denot.app/",
        "https://denot.app/about",
        "https://denot.app/cv",
        "https://denot.app/work",
        "https://denot.app/work/starboard",
        "https://denot.app/work/google-retail-training",
        "https://denot.app/work/world-zombie-day-london",
        "https://denot.app/art",
        "https://denot.app/links",
        "https://denot.app/field-notes",
      ]),
    );
    expect(urls.filter((url) => url.includes("/work/"))).toHaveLength(9);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
