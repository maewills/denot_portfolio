// @vitest-environment node
/**
 * The pictures of the work: which one each frame shows (src/lib/site/shots.ts), and the
 * addresses on this site that the pictures set in Notion are given
 * (./work-pictures.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { projects } from "@/lib/site/projects";
import { pagesCopyDefaults } from "@/lib/copy/pages-copy";
import { entriesWithWords } from "@/lib/copy/portfolio";
import { projectCopyDefaults, projectsWithWords } from "@/lib/copy/projects";
import { verifyMedia } from "@/lib/media/media";
import type { MediaRef } from "@/lib/notion/types";
import { ENTRIES } from "@/lib/site/portfolio";
import { shotsFor } from "@/lib/site/shots";
import { workShots } from "./work-pictures";

/** A page's ID as Notion gives it, from a short name. */
const pageId = (name: string) => {
  const hex = Buffer.from(name).toString("hex").padEnd(32, "0").slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
const ref = (id: string, prop: string, name?: string): MediaRef => ({ owner: "page", id: pageId(id), field: "prop", prop, index: 0, v: "v1", ...(name ? { name } : {}) });

/** A slot reader over the code's words, with any changed. */
const words = (changed: Record<string, string> = {}) => {
  const all: Record<string, string> = { ...projectCopyDefaults(), ...pagesCopyDefaults(), ...changed };
  return (key: string) => all[key] ?? "";
};

beforeEach(() => vi.stubEnv("MEDIA_SIGNING_KEY", "a key for the tests"));
afterEach(() => vi.unstubAllEnvs());

describe("which picture a frame shows", () => {
  const file = { src: "/work/x-desktop.jpg", alt: "The file's words", width: 1440, height: 900 };

  it("is the one set in Notion before the code's file, either way described by its slot", () => {
    const shots = shotsFor({ desktop: file }, { phone: "/media/t.s/phone.png" }, (device) => `slot ${device}`);
    expect(shots).toEqual({
      desktop: { ...file, alt: "slot desktop" },
      phone: { src: "/media/t.s/phone.png", alt: "slot phone", remote: true },
    });
    expect(shotsFor({ desktop: file }, { desktop: "/media/t.s/new.png" }, () => "")?.desktop).toMatchObject({ src: "/media/t.s/new.png", remote: true });
  });

  it("is none at all when neither has one, so the frames say pictures are coming", () => {
    expect(shotsFor(undefined, undefined, () => "")).toBeUndefined();
    expect(shotsFor({}, {}, () => "")).toBeUndefined();
  });
});

describe("the pictures set in Notion", () => {
  it("come from the work's own row first, then from the frame's Site Copy row", () => {
    const shots = workShots({
      workPictures: {
        "google-retail-training": { desktop: ref("w1", "Desktop Image", "Home page.PNG") },
        starboard: { phone: ref("w2", "Mobile Image") },
      },
      pictures: {
        "portfolio.entry.google-retail-training.shot.desktop": ref("c1", "Image"), // loses to the row
        "portfolio.entry.google-retail-training.shot.phone": ref("c2", "Image"), // fills the other frame
        "book.project.sea-buddies.shot.desktop": ref("c3", "Image"),
        "meta.site.image": ref("c4", "Image"), // a share picture, not the work's
        "book.project.sea-buddies.shotCaption": ref("c5", "Image"), // not a frame
      },
    });
    expect(Object.keys(shots).sort()).toEqual(["google-retail-training", "sea-buddies", "starboard"]);
    const owner = (src: string | undefined) => verifyMedia(src!.split("/")[2]);
    expect(owner(shots["google-retail-training"].desktop)).toMatchObject({ id: pageId("w1"), prop: "Desktop Image" });
    expect(owner(shots["google-retail-training"].phone)).toMatchObject({ id: pageId("c2"), prop: "Image" });
    expect(owner(shots["sea-buddies"].desktop)).toMatchObject({ id: pageId("c3") });
    expect(owner(shots.starboard.phone)).toMatchObject({ id: pageId("w2"), prop: "Mobile Image" });
    // named by the file as uploaded, or else by the work and its screen
    expect(shots["google-retail-training"].desktop).toMatch(/\/home-page\.png$/);
    expect(shots.starboard.phone).toMatch(/\/starboard-phone$/);
    expect(shots.starboard).not.toHaveProperty("desktop");
  });

  it("are none when Notion has none", () => {
    expect(workShots({ workPictures: {}, pictures: {} })).toEqual({});
  });
});

describe("the work, drawn with them", () => {
  it("gives a case study's frames Notion's pictures, described by its slots", () => {
    const shots = { starboard: { desktop: "/media/t.s/board.png" } };
    const [starboard] = projectsWithWords(words({ "book.project.starboard.shot.desktop": "The new home page" }), { list: projects.filter((p) => p.id === "starboard"), shots });
    expect(starboard.shots?.desktop).toEqual({ src: "/media/t.s/board.png", alt: "The new home page", remote: true });
    expect(starboard.shots?.phone?.src).toBe(projects.find((p) => p.id === "starboard")?.shots?.phone?.src);
  });

  it("has words for every case study's frames, so a picture added from Notion alone is described", () => {
    const defaults = projectCopyDefaults();
    for (const project of projects) {
      for (const device of ["desktop", "phone"] as const) {
        const key = `book.project.${project.id}.shot.${device}` as keyof typeof defaults;
        expect(defaults[key], key).toBe(project.shots?.[device]?.alt ?? `${project.name}, on ${device === "desktop" ? "a computer" : "a phone"}`);
      }
    }
  });

  it("gives other work's frames Notion's pictures, or keeps its drawing when it has none", () => {
    const entry = ENTRIES.find((e) => e.slug === "world-zombie-day-london")!;
    const drawn = entriesWithWords(words()).find((e) => e.slug === entry.slug)!;
    expect(drawn.shots).toEqual(entry.shots && expect.objectContaining({ desktop: expect.objectContaining({ src: entry.shots.desktop?.src }) }));
    const pictured = entriesWithWords(words(), { shots: { "world-zombie-day-london": { phone: "/media/t.s/donate.png" } } }).find((e) => e.slug === entry.slug)!;
    expect(pictured.shots?.phone).toMatchObject({ src: "/media/t.s/donate.png", remote: true, alt: pagesCopyDefaults()["portfolio.entry.world-zombie-day-london.shot.phone"] });
  });
});
