// @vitest-environment node
/**
 * src/lib's packages are layers: each imports only from the ones below it
 * (docs/architecture.md). This reads every import and holds them to that, so
 * a cycle between packages cannot come back unnoticed.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import { describe, expect, it } from "vitest";

const SRC = resolve(__dirname, "..");
const LIB = join(SRC, "lib");

/** Lowest first. A package may import from any package on an earlier line, never a later one. */
const LAYERS: string[][] = [
  // on their own: they import no other package of src/lib
  ["analytics", "bio-scene", "frames", "hooks", "html", "http", "log"],
  // Notion as it is (the client, rows, blocks and properties); the seasons, which report a change
  ["notion", "motion", "season"],
  // files and pictures kept in Notion, served from this site
  ["media"],
  // the site's facts, as the code has them
  ["site"],
  // every word, by slot: the code's, with Notion's over them
  ["copy"],
  // a row's page body, read and laid over its page's slots
  ["pages"],
  // everything Notion says, read once and cached
  ["content"],
  // what is made from all of it
  ["seo", "field-notes", "brand"],
];

const layerOf = (pkg: string) => LAYERS.findIndex((layer) => layer.includes(pkg));

const PACKAGES = readdirSync(LIB).filter((name) => statSync(join(LIB, name)).isDirectory());

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/** The package of src/lib a file is in, or undefined for a file at its root or outside it. */
function packageOf(path: string): string | undefined {
  const parts = relative(LIB, path).split("/");
  if (parts[0] === "..") return undefined;
  // a package's index is imported by the package's own name
  return parts.length > 1 || PACKAGES.includes(parts[0]) ? parts[0] : undefined;
}

const SOURCES = walk(LIB).filter((path) => /\.(ts|tsx)$/.test(path) && !/\.test\.(ts|tsx)$/.test(path));

/** Every file of src a file imports. */
function imports(path: string): string[] {
  const found: string[] = [];
  for (const [, spec] of readFileSync(path, "utf8").matchAll(/(?:from|import)\s+["']([^"']+)["']/g)) {
    if (spec.startsWith("@/")) found.push(join(SRC, spec.slice(2)));
    else if (spec.startsWith(".")) found.push(resolve(dirname(path), spec));
  }
  return found;
}

describe("src/lib's layers", () => {
  it("name every package there is", () => {
    expect(PACKAGES.filter((pkg) => layerOf(pkg) < 0)).toEqual([]);
    expect(LAYERS.flat().filter((pkg) => !PACKAGES.includes(pkg))).toEqual([]);
  });

  it("import only downwards, never from a package above or beside them", () => {
    const upward: string[] = [];
    for (const path of SOURCES) {
      const from = packageOf(path);
      if (!from) continue;
      for (const target of imports(path)) {
        const to = packageOf(target);
        if (!to || to === from) continue;
        if (layerOf(to) >= layerOf(from)) upward.push(`${relative(SRC, path)} imports ${relative(SRC, target)}`);
      }
    }
    expect(upward).toEqual([]);
  });

  it("leave the few modules at src/lib's root importing nothing of src/lib, so any layer may read them", () => {
    // a root module sits outside every package, so the check above passes it by
    const roots = SOURCES.filter((path) => dirname(path) === LIB);
    expect(roots.map((path) => relative(LIB, path)).sort()).toEqual(["clamp.ts", "gsap.ts", "safe-storage.ts", "site-url.ts", "text-key.ts"]);
    const reaching = roots.flatMap((path) =>
      imports(path)
        .filter((target) => !relative(LIB, target).startsWith(".."))
        .map((target) => `${relative(SRC, path)} imports ${relative(SRC, target)}`),
    );
    expect(reaching).toEqual([]);
  });

  it("never import a component, but for the one stamp drawn at build time", () => {
    const up = SOURCES.flatMap((path) =>
      imports(path)
        .filter((target) => relative(SRC, target).startsWith("components/"))
        .map((target) => `${relative(SRC, path)} imports ${relative(SRC, target)}`),
    );
    // scripts/brand.ts draws the bookplate into the brand's files (lib/brand/stamp.ts)
    expect(up).toEqual(["lib/brand/stamp.ts imports components/ornaments/Ornaments"]);
  });
});
