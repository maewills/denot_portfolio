// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => ({ notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, workWords: {}, artPictures: {}, artOff: [] }) }));

import sitemap from "./sitemap";

describe("the sitemap", () => {
  it("lists the pages about Megan and every case study search may show", async () => {
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls).toEqual(
      expect.arrayContaining([
        "https://denot.app/",
        "https://denot.app/about",
        "https://denot.app/cv",
        "https://denot.app/work",
        "https://denot.app/work/starboard",
        "https://denot.app/work/deadgoodclub",
        "https://denot.app/work/oracle-cards",
        "https://denot.app/work/world-zombie-day-london",
        "https://denot.app/art",
        "https://denot.app/links",
        "https://denot.app/field-notes",
      ]),
    );
    // six Selected Work studies and two more; client work's case studies are left out of search
    expect(urls.filter((url) => url.includes("/work/"))).toHaveLength(8);
    for (const slug of ["google-retail-training", "waymo-learning-journeys", "learn-chromebook"]) expect(urls).not.toContain(`https://denot.app/work/${slug}`);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
