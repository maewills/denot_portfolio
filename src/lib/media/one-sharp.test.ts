// @vitest-environment node
/**
 * One sharp in the install. Next's image optimizer loads the sharp it asks
 * for, and the media route (src/lib/media/media-resize.ts) loads the site's;
 * were they two versions, each would bring its own build of libvips into the
 * one server. So the site asks for the sharp Next does, and npm keeps one.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (file: string) => JSON.parse(readFileSync(path.join(root, file), "utf8"));
const lock = read("package-lock.json") as { packages: Record<string, { version?: string }> };

/** Every copy of a package the lock installs, by where it goes. */
const copies = (name: string) => Object.keys(lock.packages).filter((at) => at === `node_modules/${name}` || at.endsWith(`/node_modules/${name}`));

describe("sharp", () => {
  it("is installed once, at the top, where both the site and Next find it", () => {
    expect(copies("sharp")).toEqual(["node_modules/sharp"]);
  });

  it("comes with one build of libvips", () => {
    const builds = Object.entries(lock.packages).filter(([at]) => /node_modules\/@img\/sharp-libvips-linux-x64$/.test(at));
    expect(builds.map(([at]) => at)).toEqual(["node_modules/@img/sharp-libvips-linux-x64"]);
  });
});
