// @vitest-environment node
/**
 * The web app manifest (./manifest.ts): Denot's name, and the stamp on a home
 * screen, each icon one of the brand's files (src/lib/brand, docs/brand.md).
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => ({ notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [] }) }));

import { BRAND_FILES } from "@/lib/brand/files";
import { HOME_SCREEN_ICONS, PAPER } from "@/lib/brand/icons";
import { THEME_COLOR } from "@/lib/season/season";
import manifestRoute from "./manifest";

describe("the web app manifest", () => {
  it("names Denot and shows the stamp on a home screen", async () => {
    const made = await manifestRoute();
    expect(made).toMatchObject({
      name: "Denot",
      short_name: "Denot",
      start_url: "/",
      display: "browser",
      background_color: PAPER,
      theme_color: THEME_COLOR.autumn,
    });
    expect(made.description).toMatch(/^Denot is the London studio of Megan Aileen Williams/);
    expect(made.icons).toEqual([
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ]);
    for (const { src } of HOME_SCREEN_ICONS) expect(BRAND_FILES.some((f) => f.path === `public${src}`), src).toBe(true);
  });
});
