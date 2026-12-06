import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { OUTFITS, illustrationFor } from "./illustrations";
import { projects } from "./projects";

const SEASONS = ["autumn", "winter", "spring", "summer"] as const;

describe("the book's characters", () => {
  // WagScouts (the dog) and Jungr.Dryas (the alien) are hidden from the book for now.
  it("each project has the character drawn for it", () => {
    const cast = Object.fromEntries(projects.map((project) => [project.id, illustrationFor(project).src]));
    expect(cast).toEqual({
      starboard: "/drawings/witch.png",
      deadgoodclub: "/storybook/ghost.webp",
      "sea-buddies": "/storybook/diver.webp",
      "how-to-puzzle-out-ai-writing": "/storybook/owl.webp",
      mobilefreemondays: "/storybook/squirrel.webp",
      repothem: "/storybook/car.webp",
    });
  });

  it("every picture is in public/ with a real size", () => {
    for (const project of projects) {
      const art = illustrationFor(project);
      expect(existsSync(join(process.cwd(), "public", art.src)), art.src).toBe(true);
      expect(art.width).toBeGreaterThan(0);
      expect(art.height).toBeGreaterThan(0);
    }
  });

  it("is the same character in every season", () => {
    expect(OUTFITS).toEqual({});
    for (const project of projects) {
      for (const season of SEASONS) expect(illustrationFor(project, season)).toEqual(illustrationFor(project));
    }
  });
});
